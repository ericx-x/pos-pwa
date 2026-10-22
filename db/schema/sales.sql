CREATE TABLE sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE RESTRICT,
  device_id UUID NOT NULL REFERENCES devices(id) ON DELETE RESTRICT,
  cashier_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,

  -- Critical offline-first identity:
  client_sale_id UUID NOT NULL,

  sale_number BIGINT GENERATED ALWAYS AS IDENTITY,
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

  CONSTRAINT sales_client_sale_unique UNIQUE (client_sale_id),
  CONSTRAINT sales_completed_requires_time CHECK (
    status <> 'completed' OR completed_at IS NOT NULL
  )
);

ALTER TABLE inventory_movements
  ADD CONSTRAINT inventory_movements_sale_fk
  FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE SET NULL;

  -- Sale lines: immutable snapshots
  CREATE TABLE sale_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    product_variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,

    client_sale_item_id UUID NOT NULL,
    item_name_snapshot TEXT NOT NULL,
    variant_name_snapshot TEXT,

    quantity NUMERIC(14,4) NOT NULL CHECK (quantity > 0),
    unit_price_snapshot NUMERIC(14,4) NOT NULL CHECK (unit_price_snapshot >= 0),
    discount_amount NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    tax_amount NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
    line_total NUMERIC(14,4) NOT NULL CHECK (line_total >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT sale_items_sale_client_unique UNIQUE (sale_id, client_sale_item_id)
  );

  CREATE TABLE sale_item_taxes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_item_id UUID NOT NULL REFERENCES sale_items(id) ON DELETE CASCADE,
    tax_rate_id UUID NOT NULL REFERENCES tax_rates(id) ON DELETE RESTRICT,
    tax_name_snapshot TEXT NOT NULL,
    rate_percent_snapshot NUMERIC(7,4) NOT NULL,
    tax_amount NUMERIC(14,4) NOT NULL CHECK (tax_amount >= 0),

    CONSTRAINT sale_item_taxes_unique UNIQUE (sale_item_id, tax_rate_id)
  );

  CREATE TABLE sale_discounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    discount_id UUID REFERENCES discounts(id) ON DELETE SET NULL,
    name_snapshot TEXT NOT NULL,
    discount_type_snapshot TEXT NOT NULL,
    value_snapshot NUMERIC(14,4) NOT NULL,
    amount NUMERIC(14,4) NOT NULL CHECK (amount >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
