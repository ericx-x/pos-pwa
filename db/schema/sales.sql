-- Per-store receipt numbering. The counter row is updated transactionally so
-- concurrent completions cannot reuse a sale number.
CREATE TABLE IF NOT EXISTS store_sale_counters (
  store_id UUID PRIMARY KEY REFERENCES stores(id) ON DELETE CASCADE,
  last_sale_number BIGINT NOT NULL DEFAULT 0 CHECK (last_sale_number >= 0)
);

CREATE TABLE IF NOT EXISTS sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE RESTRICT,
  device_id UUID NOT NULL,
  cashier_id UUID NOT NULL,

  -- Critical offline-first identity.
  client_sale_id UUID NOT NULL,

  -- Assigned at completion, not on draft creation.
  sale_number BIGINT,
  status sale_status NOT NULL DEFAULT 'draft',

  subtotal NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount_total NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (discount_total >= 0),
  tax_total NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (tax_total >= 0),
  total NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (total >= 0),
  amount_paid NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  change_due NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (change_due >= 0),

  currency_code CHAR(3) NOT NULL,
  customer_name TEXT,
  customer_email TEXT,
  notes TEXT,

  completed_at TIMESTAMPTZ,
  voided_at TIMESTAMPTZ,
  client_created_at TIMESTAMPTZ NOT NULL,
  client_updated_at TIMESTAMPTZ NOT NULL,
  synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT sales_store_client_unique UNIQUE (store_id, client_sale_id),
  CONSTRAINT sales_store_sale_number_unique UNIQUE (store_id, sale_number),
  CONSTRAINT sales_store_id_unique UNIQUE (store_id, id),
  CONSTRAINT sales_id_currency_unique UNIQUE (id, currency_code),
  CONSTRAINT sales_store_currency_fk FOREIGN KEY (store_id, currency_code)
    REFERENCES stores (id, currency_code)
    ON DELETE RESTRICT,
  CONSTRAINT sales_device_fk FOREIGN KEY (store_id, device_id)
    REFERENCES devices (store_id, id)
    ON DELETE RESTRICT,
  CONSTRAINT sales_cashier_fk FOREIGN KEY (store_id, cashier_id)
    REFERENCES users (store_id, id)
    ON DELETE RESTRICT,
  CONSTRAINT sales_completed_requires_time CHECK (
    status <> 'completed' OR completed_at IS NOT NULL
  ),
  CONSTRAINT sales_voided_requires_time CHECK (
    status <> 'voided' OR voided_at IS NOT NULL
  ),
  CONSTRAINT sales_completed_requires_number CHECK (
    status = 'draft' OR sale_number IS NOT NULL
  ),
  CONSTRAINT sales_completed_requires_payment CHECK (
    status <> 'completed' OR amount_paid >= total
  )
);

-- Sale lines are immutable snapshots. line_total is the final charged amount
-- for the line, including exclusive taxes and after line discounts.
CREATE TABLE IF NOT EXISTS sale_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL,
  sale_id UUID NOT NULL,
  product_id UUID NOT NULL,
  product_variant_id UUID NOT NULL,

  client_sale_item_id UUID NOT NULL,
  item_name_snapshot TEXT NOT NULL,
  variant_name_snapshot TEXT,

  quantity NUMERIC(14,4) NOT NULL CHECK (quantity > 0),
  unit_price_snapshot NUMERIC(14,4) NOT NULL CHECK (unit_price_snapshot >= 0),
  cost_price_snapshot NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (cost_price_snapshot >= 0),
  discount_amount NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  tax_amount NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  line_total NUMERIC(14,4) NOT NULL CHECK (line_total >= 0),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT sale_items_sale_client_unique UNIQUE (sale_id, client_sale_item_id),
  CONSTRAINT sale_items_store_id_unique UNIQUE (store_id, id),
  CONSTRAINT sale_items_sale_fk FOREIGN KEY (store_id, sale_id)
    REFERENCES sales (store_id, id)
    ON DELETE CASCADE,
  CONSTRAINT sale_items_product_fk FOREIGN KEY (store_id, product_id)
    REFERENCES products (store_id, id)
    ON DELETE RESTRICT,
  CONSTRAINT sale_items_variant_store_fk FOREIGN KEY (store_id, product_variant_id)
    REFERENCES product_variants (store_id, id)
    ON DELETE RESTRICT,
  CONSTRAINT sale_items_variant_product_fk FOREIGN KEY (product_id, product_variant_id)
    REFERENCES product_variants (product_id, id)
    ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS sale_item_taxes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL,
  sale_item_id UUID NOT NULL,
  tax_rate_id UUID NOT NULL,
  tax_name_snapshot TEXT NOT NULL,
  rate_percent_snapshot NUMERIC(7,4) NOT NULL CHECK (
    rate_percent_snapshot >= 0 AND rate_percent_snapshot <= 100
  ),
  is_inclusive_snapshot BOOLEAN NOT NULL DEFAULT FALSE,
  tax_amount NUMERIC(14,4) NOT NULL CHECK (tax_amount >= 0),

  CONSTRAINT sale_item_taxes_unique UNIQUE (sale_item_id, tax_rate_id),
  CONSTRAINT sale_item_taxes_item_fk FOREIGN KEY (store_id, sale_item_id)
    REFERENCES sale_items (store_id, id)
    ON DELETE CASCADE,
  CONSTRAINT sale_item_taxes_tax_fk FOREIGN KEY (store_id, tax_rate_id)
    REFERENCES tax_rates (store_id, id)
    ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS sale_discounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL,
  sale_id UUID NOT NULL,
  discount_id UUID,
  client_discount_id UUID NOT NULL,
  name_snapshot TEXT NOT NULL,
  discount_type_snapshot TEXT NOT NULL CHECK (
    discount_type_snapshot IN ('percentage', 'fixed_amount')
  ),
  value_snapshot NUMERIC(14,4) NOT NULL CHECK (value_snapshot >= 0),
  amount NUMERIC(14,4) NOT NULL CHECK (amount >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT sale_discounts_sale_client_unique UNIQUE (sale_id, client_discount_id),
  CONSTRAINT sale_discounts_sale_fk FOREIGN KEY (store_id, sale_id)
    REFERENCES sales (store_id, id)
    ON DELETE CASCADE,
  CONSTRAINT sale_discounts_discount_fk FOREIGN KEY (store_id, discount_id)
    REFERENCES discounts (store_id, id)
    ON DELETE SET NULL (discount_id),
  CONSTRAINT sale_discounts_value_check CHECK (
    (discount_type_snapshot = 'percentage' AND value_snapshot <= 100)
    OR discount_type_snapshot = 'fixed_amount'
  )
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'inventory_movements_sale_fk'
  ) THEN
    ALTER TABLE inventory_movements
      ADD CONSTRAINT inventory_movements_sale_fk
      FOREIGN KEY (store_id, sale_id)
      REFERENCES sales (store_id, id)
      ON DELETE SET NULL (sale_id);
  END IF;
END $$;
