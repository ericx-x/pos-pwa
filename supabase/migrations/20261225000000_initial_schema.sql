-- Generated from db/schema/*.sql by scripts/generate-supabase.mjs.
-- Do not edit manually; run npm run db:generate-supabase after schema changes.

-- Required PostgreSQL extensions.
-- PGlite requires these modules to be registered in the client/worker
-- options; CREATE EXTENSION alone is not enough in the WASM runtime.
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$
BEGIN
  CREATE TYPE sale_status AS ENUM (
    'draft',
    'completed',
    'voided',
    'refunded'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE payment_status AS ENUM (
    'pending',
    'authorized',
    'captured',
    'failed',
    'refunded',
    'voided'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE payment_method AS ENUM (
    'cash',
    'card',
    'mobile_wallet',
    'store_credit',
    'other'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE sync_status AS ENUM (
    'pending',
    'processing',
    'synced',
    'failed',
    'dead_letter'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE inventory_reason AS ENUM (
    'sale',
    'sale_return',
    'purchase_receive',
    'manual_adjustment',
    'shrinkage',
    'stock_count',
    'transfer',
    'initial_stock',
    'return_to_supplier',
    'damage'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE user_role AS ENUM (
    'owner',
    'manager',
    'cashier'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS stores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  currency_code CHAR(3) NOT NULL DEFAULT 'USD',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT stores_id_currency_unique UNIQUE (id, currency_code)
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  email CITEXT UNIQUE,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'cashier',
  pin_hash TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT users_store_id_unique UNIQUE (store_id, id)
);

CREATE TABLE IF NOT EXISTS devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  device_name TEXT NOT NULL,
  device_secret_hash TEXT NOT NULL,
  last_seen_at TIMESTAMPTZ,
  last_sync_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT devices_store_name_unique UNIQUE (store_id, device_name),
  CONSTRAINT devices_store_id_unique UNIQUE (store_id, id)
);

-- Customer directory and loyalty snapshot.
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  loyalty_points INTEGER NOT NULL DEFAULT 0 CHECK (loyalty_points >= 0),
  total_spent NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (total_spent >= 0),
  tier TEXT NOT NULL DEFAULT 'Bronze' CHECK (tier IN ('Gold', 'Silver', 'Bronze')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT customers_store_id_unique UNIQUE (store_id, id)
);

-- Cashier shifts and register totals.
CREATE TABLE IF NOT EXISTS shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  cashier_id UUID NOT NULL,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ,
  starting_float NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (starting_float >= 0),
  total_sales NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (total_sales >= 0),
  order_count INTEGER NOT NULL DEFAULT 0 CHECK (order_count >= 0),
  is_open BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT shifts_store_id_unique UNIQUE (store_id, id),
  CONSTRAINT shifts_cashier_fk FOREIGN KEY (store_id, cashier_id)
    REFERENCES users (store_id, id)
    ON DELETE RESTRICT,
  CONSTRAINT shifts_closed_requires_time CHECK (
    is_open = TRUE OR closed_at IS NOT NULL
  )
);

-- Catalog tables.
-- Every child table carries store_id and uses composite foreign keys so a
-- product cannot reference a category or variant from another store.

CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  parent_category_id UUID,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#4F46E5',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT categories_store_name_unique UNIQUE (store_id, name),
  CONSTRAINT categories_store_id_unique UNIQUE (store_id, id),
  CONSTRAINT categories_parent_fk FOREIGN KEY (store_id, parent_category_id)
    REFERENCES categories (store_id, id)
    ON DELETE SET NULL (parent_category_id),
  CONSTRAINT categories_no_self_parent CHECK (
    parent_category_id IS NULL OR parent_category_id <> id
  )
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  category_id UUID,
  client_product_id UUID NOT NULL DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  barcode TEXT,
  sku TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  track_inventory BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT products_store_client_unique UNIQUE (store_id, client_product_id),
  CONSTRAINT products_store_id_unique UNIQUE (store_id, id),
  CONSTRAINT products_category_fk FOREIGN KEY (store_id, category_id)
    REFERENCES categories (store_id, id)
    ON DELETE SET NULL (category_id)
);

-- The sellable unit is the variant. Products without variants are not
-- sellable; the application must create at least one variant per product.
CREATE TABLE IF NOT EXISTS product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  product_id UUID NOT NULL,
  client_variant_id UUID NOT NULL DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT 'Default',
  sku TEXT,
  barcode TEXT,
  cost_price NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT product_variants_product_client_unique UNIQUE (product_id, client_variant_id),
  CONSTRAINT product_variants_store_id_unique UNIQUE (store_id, id),
  CONSTRAINT product_variants_product_id_unique UNIQUE (product_id, id),
  CONSTRAINT product_variants_product_fk FOREIGN KEY (store_id, product_id)
    REFERENCES products (store_id, id)
    ON DELETE CASCADE
);

-- Price history keeps the current price easy to query while preserving audits.
CREATE TABLE IF NOT EXISTS product_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  price NUMERIC(14,4) NOT NULL CHECK (price >= 0),
  valid_from TIMESTAMPTZ NOT NULL DEFAULT now(),
  valid_to TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT product_prices_valid_range CHECK (
    valid_to IS NULL OR valid_to > valid_from
  ),
  CONSTRAINT product_prices_no_overlap EXCLUDE USING gist (
    product_variant_id WITH =,
    tstzrange(valid_from, COALESCE(valid_to, 'infinity'), '[)')
    WITH &&
  )
);

CREATE TABLE IF NOT EXISTS tax_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  rate_percent NUMERIC(7,4) NOT NULL CHECK (
    rate_percent >= 0 AND rate_percent <= 100
  ),
  is_inclusive BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT tax_rates_store_name_unique UNIQUE (store_id, name),
  CONSTRAINT tax_rates_store_id_unique UNIQUE (store_id, id)
);

CREATE TABLE IF NOT EXISTS product_tax_rates (
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  product_variant_id UUID NOT NULL,
  tax_rate_id UUID NOT NULL,

  PRIMARY KEY (store_id, product_variant_id, tax_rate_id),
  CONSTRAINT product_tax_rates_variant_fk FOREIGN KEY (store_id, product_variant_id)
    REFERENCES product_variants (store_id, id)
    ON DELETE CASCADE,
  CONSTRAINT product_tax_rates_tax_fk FOREIGN KEY (store_id, tax_rate_id)
    REFERENCES tax_rates (store_id, id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS discounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  discount_type TEXT NOT NULL CHECK (
    discount_type IN ('percentage', 'fixed_amount')
  ),
  value NUMERIC(14,4) NOT NULL CHECK (value >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT discounts_store_name_unique UNIQUE (store_id, name),
  CONSTRAINT discounts_store_id_unique UNIQUE (store_id, id),
  CONSTRAINT discounts_percentage_limit_check CHECK (
    (discount_type = 'percentage' AND value <= 100)
    OR discount_type = 'fixed_amount'
  ),
  CONSTRAINT discounts_valid_range CHECK (
    ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at
  )
);

CREATE TABLE IF NOT EXISTS inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  product_variant_id UUID NOT NULL,
  -- Negative stock is allowed because offline devices may oversell before
  -- syncing. The movement ledger records the real discrepancy.
  quantity_on_hand NUMERIC(14,4) NOT NULL DEFAULT 0,
  reorder_point NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (reorder_point >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT inventory_items_store_variant_unique UNIQUE (store_id, product_variant_id),
  CONSTRAINT inventory_items_store_id_unique UNIQUE (store_id, id),
  CONSTRAINT inventory_items_variant_fk FOREIGN KEY (store_id, product_variant_id)
    REFERENCES product_variants (store_id, id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  product_variant_id UUID NOT NULL,
  sale_id UUID, -- Composite FK added in sales.sql after sales exists.
  created_by UUID,
  reason inventory_reason NOT NULL,
  quantity_delta NUMERIC(14,4) NOT NULL CHECK (quantity_delta <> 0),
  quantity_after NUMERIC(14,4) NOT NULL,
  unit_cost NUMERIC(14,4) CHECK (unit_cost IS NULL OR unit_cost >= 0),
  notes TEXT,
  client_movement_id UUID NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT inventory_movements_store_client_unique UNIQUE (store_id, client_movement_id),
  CONSTRAINT inventory_movements_store_id_unique UNIQUE (store_id, id),
  CONSTRAINT inventory_movements_variant_fk FOREIGN KEY (store_id, product_variant_id)
    REFERENCES product_variants (store_id, id)
    ON DELETE RESTRICT,
  CONSTRAINT inventory_movements_created_by_fk FOREIGN KEY (store_id, created_by)
    REFERENCES users (store_id, id)
    ON DELETE SET NULL (created_by)
);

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

-- Paused tickets kept on the local device until they are recalled or deleted.
CREATE TABLE IF NOT EXISTS held_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  device_id UUID NOT NULL,
  cashier_id UUID NOT NULL,
  order_number TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT held_orders_store_id_unique UNIQUE (store_id, id),
  CONSTRAINT held_orders_device_fk FOREIGN KEY (store_id, device_id)
    REFERENCES devices (store_id, id)
    ON DELETE CASCADE,
  CONSTRAINT held_orders_cashier_fk FOREIGN KEY (store_id, cashier_id)
    REFERENCES users (store_id, id)
    ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS sale_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL,
  sale_id UUID NOT NULL,
  client_payment_id UUID NOT NULL,
  payment_method payment_method NOT NULL,
  status payment_status NOT NULL DEFAULT 'captured',

  -- amount is the amount applied to the sale; tendered_amount is what the
  -- customer handed over (cash may exceed amount, card usually equals it).
  amount NUMERIC(14,4) NOT NULL CHECK (amount > 0),
  tendered_amount NUMERIC(14,4) NOT NULL CHECK (tendered_amount >= 0),
  currency_code CHAR(3) NOT NULL,
  external_reference TEXT,
  processed_at TIMESTAMPTZ,
  client_created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT sale_payments_store_client_unique UNIQUE (store_id, client_payment_id),
  CONSTRAINT sale_payments_sale_fk FOREIGN KEY (store_id, sale_id)
    REFERENCES sales (store_id, id)
    ON DELETE CASCADE,
  CONSTRAINT sale_payments_currency_fk FOREIGN KEY (sale_id, currency_code)
    REFERENCES sales (id, currency_code)
    ON DELETE CASCADE,
  CONSTRAINT sale_payments_tendered_check CHECK (tendered_amount >= amount),
  CONSTRAINT sale_payments_captured_requires_processed CHECK (
    status <> 'captured' OR processed_at IS NOT NULL
  )
);

CREATE TABLE IF NOT EXISTS sync_outbox (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  device_id UUID NOT NULL,
  client_event_id UUID NOT NULL,
  entity_type TEXT NOT NULL CHECK (
    entity_type IN (
      'sale',
      'sale_payment',
      'inventory_movement',
      'product',
      'product_variant',
      'category',
      'discount',
      'tax_rate',
      'user',
      'device'
    )
  ),
  entity_id UUID NOT NULL,
  operation TEXT NOT NULL CHECK (operation IN ('create', 'update', 'delete')),
  payload JSONB NOT NULL,
  payload_version INTEGER NOT NULL DEFAULT 1 CHECK (payload_version > 0),
  status sync_status NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  last_error TEXT,
  available_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  locked_until TIMESTAMPTZ,
  locked_by TEXT,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT sync_outbox_device_client_event_unique UNIQUE (device_id, client_event_id),
  CONSTRAINT sync_outbox_device_fk FOREIGN KEY (store_id, device_id)
    REFERENCES devices (store_id, id)
    ON DELETE CASCADE,
  CONSTRAINT sync_outbox_synced_requires_processed CHECK (
    status <> 'synced' OR processed_at IS NOT NULL
  )
);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  device_id UUID NOT NULL,
  endpoint TEXT NOT NULL,
  idempotency_key UUID NOT NULL,
  request_hash TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'processing' CHECK (
    state IN ('processing', 'completed', 'failed')
  ),
  response_status INTEGER CHECK (
    response_status IS NULL
    OR (response_status >= 100 AND response_status <= 599)
  ),
  response_body JSONB,
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT now() + INTERVAL '24 hours',

  CONSTRAINT idempotency_keys_unique UNIQUE (
    store_id,
    device_id,
    endpoint,
    idempotency_key
  ),
  CONSTRAINT idempotency_keys_device_fk FOREIGN KEY (store_id, device_id)
    REFERENCES devices (store_id, id)
    ON DELETE CASCADE
);

-- Catalog lookup
CREATE INDEX IF NOT EXISTS idx_products_store_active_name
  ON products (store_id, name)
  WHERE is_active = TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS uq_products_store_barcode
  ON products (store_id, barcode)
  WHERE barcode IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_products_store_sku
  ON products (store_id, sku)
  WHERE sku IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_categories_store_parent
  ON categories (store_id, parent_category_id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_product_variants_store_barcode
  ON product_variants (store_id, barcode)
  WHERE barcode IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_product_variants_store_sku
  ON product_variants (store_id, sku)
  WHERE sku IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_product_variants_default
  ON product_variants (product_id)
  WHERE is_default = TRUE;

CREATE INDEX IF NOT EXISTS idx_product_prices_variant_active
  ON product_prices (product_variant_id, valid_from DESC)
  WHERE valid_to IS NULL;

-- Sales lookup and reporting
CREATE INDEX IF NOT EXISTS idx_sales_store_completed_at
  ON sales (store_id, completed_at DESC)
  WHERE status = 'completed';

CREATE INDEX IF NOT EXISTS idx_sales_store_status_created
  ON sales (store_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sales_device_client_created
  ON sales (store_id, device_id, client_created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sales_synced_at
  ON sales (synced_at)
  WHERE synced_at IS NULL;

-- Sale item reporting
CREATE INDEX IF NOT EXISTS idx_sale_items_variant_reporting
  ON sale_items (store_id, product_variant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sale_items_product_reporting
  ON sale_items (store_id, product_id, created_at DESC);

-- Payments and discounts
CREATE INDEX IF NOT EXISTS idx_sale_payments_sale
  ON sale_payments (store_id, sale_id);

CREATE INDEX IF NOT EXISTS idx_sale_payments_status
  ON sale_payments (status)
  WHERE status IN ('pending', 'failed');

CREATE INDEX IF NOT EXISTS idx_sale_discounts_sale
  ON sale_discounts (store_id, sale_id);

CREATE INDEX IF NOT EXISTS idx_sale_item_taxes_item
  ON sale_item_taxes (sale_item_id);

-- Inventory
CREATE INDEX IF NOT EXISTS idx_inventory_movements_variant_time
  ON inventory_movements (store_id, product_variant_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_store_time
  ON inventory_movements (store_id, occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_sale
  ON inventory_movements (store_id, sale_id)
  WHERE sale_id IS NOT NULL;

-- Sync worker
CREATE INDEX IF NOT EXISTS idx_sync_outbox_worker
  ON sync_outbox (status, available_at, attempts)
  WHERE status IN ('pending', 'failed');

CREATE INDEX IF NOT EXISTS idx_sync_outbox_stale_processing
  ON sync_outbox (locked_until)
  WHERE status = 'processing';

CREATE INDEX IF NOT EXISTS idx_sync_outbox_store_status
  ON sync_outbox (store_id, status);

CREATE INDEX IF NOT EXISTS idx_sync_outbox_entity
  ON sync_outbox (entity_type, entity_id);

-- Idempotency cleanup
CREATE INDEX IF NOT EXISTS idx_idempotency_keys_expires
  ON idempotency_keys (expires_at);

-- Automation: complete a sale transactionally.
-- The caller must run this function inside a transaction.
CREATE OR REPLACE FUNCTION complete_offline_sale(
  p_sale_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  v_store_id UUID;
  v_device_id UUID;
  v_cashier_id UUID;
  v_status sale_status;
  v_subtotal NUMERIC(14,4);
  v_discount_total NUMERIC(14,4);
  v_tax_total NUMERIC(14,4);
  v_total NUMERIC(14,4);
  v_currency_code CHAR(3);
  v_client_sale_id UUID;
  v_client_created_at TIMESTAMPTZ;
  v_sale_number BIGINT;
  v_applied NUMERIC(14,4);
  v_tendered NUMERIC(14,4);
  v_items_subtotal NUMERIC(14,4);
  v_items_discount NUMERIC(14,4);
  v_sale_discount NUMERIC(14,4);
  v_items_tax NUMERIC(14,4);
  v_exclusive_tax NUMERIC(14,4);
  v_item RECORD;
  v_payment RECORD;
  v_quantity_after NUMERIC(14,4);
  v_movement_id UUID;
  v_movement_client_id UUID;
  v_event_id UUID;
BEGIN
  SELECT
    store_id,
    device_id,
    cashier_id,
    status,
    subtotal,
    discount_total,
    tax_total,
    total,
    currency_code,
    client_sale_id,
    client_created_at
  INTO
    v_store_id,
    v_device_id,
    v_cashier_id,
    v_status,
    v_subtotal,
    v_discount_total,
    v_tax_total,
    v_total,
    v_currency_code,
    v_client_sale_id,
    v_client_created_at
  FROM sales
  WHERE id = p_sale_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sale % not found', p_sale_id;
  END IF;

  -- Idempotent completion: a retried request returns the same sale.
  IF v_status = 'completed' THEN
    RETURN p_sale_id;
  END IF;

  IF v_status <> 'draft' THEN
    RAISE EXCEPTION 'Sale % cannot be completed from status %', p_sale_id, v_status;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM sale_items
    WHERE sale_id = p_sale_id
  ) THEN
    RAISE EXCEPTION 'Sale % has no items', p_sale_id;
  END IF;

  -- Validate the header against the immutable line snapshots. Inclusive
  -- taxes are already inside subtotal; only exclusive taxes are added.
  SELECT
    COALESCE(SUM(si.quantity * si.unit_price_snapshot), 0),
    COALESCE(SUM(si.discount_amount), 0)
  INTO v_items_subtotal, v_items_discount
  FROM sale_items si
  WHERE si.sale_id = p_sale_id;

  SELECT
    COALESCE(SUM(sit.tax_amount), 0),
    COALESCE(SUM(sit.tax_amount) FILTER (WHERE NOT sit.is_inclusive_snapshot), 0)
  INTO v_items_tax, v_exclusive_tax
  FROM sale_item_taxes sit
  JOIN sale_items si ON si.id = sit.sale_item_id
  WHERE si.sale_id = p_sale_id;

  SELECT COALESCE(SUM(sd.amount), 0)
  INTO v_sale_discount
  FROM sale_discounts sd
  WHERE sd.sale_id = p_sale_id;

  IF ABS(v_subtotal - v_items_subtotal) > 0.0001 THEN
    RAISE EXCEPTION
      'Sale % subtotal % does not match items subtotal %',
      p_sale_id, v_subtotal, v_items_subtotal;
  END IF;

  IF ABS(v_discount_total - (v_items_discount + v_sale_discount)) > 0.0001 THEN
    RAISE EXCEPTION
      'Sale % discount_total % does not match discounts %',
      p_sale_id, v_discount_total, (v_items_discount + v_sale_discount);
  END IF;

  IF ABS(v_tax_total - v_items_tax) > 0.0001 THEN
    RAISE EXCEPTION
      'Sale % tax_total % does not match item taxes %',
      p_sale_id, v_tax_total, v_items_tax;
  END IF;

  IF ABS(v_total - (v_subtotal - v_discount_total + v_exclusive_tax)) > 0.0001 THEN
    RAISE EXCEPTION
      'Sale % total % is inconsistent with subtotal, discounts and taxes',
      p_sale_id, v_total;
  END IF;

  SELECT
    COALESCE(SUM(amount), 0),
    COALESCE(SUM(tendered_amount), 0)
  INTO v_applied, v_tendered
  FROM sale_payments
  WHERE sale_id = p_sale_id
    AND status IN ('authorized', 'captured');

  IF v_applied <= 0 THEN
    RAISE EXCEPTION 'Sale % has no captured payments', p_sale_id;
  END IF;

  IF v_applied < v_total THEN
    RAISE EXCEPTION
      'Sale % is underpaid: total %, applied %',
      p_sale_id, v_total, v_applied;
  END IF;

  IF v_tendered < v_total THEN
    RAISE EXCEPTION
      'Sale % has insufficient tendered amount: total %, tendered %',
      p_sale_id, v_total, v_tendered;
  END IF;

  -- Allocate a per-store sale number. The ON CONFLICT update locks the
  -- counter row, so concurrent completions cannot reuse a number.
  INSERT INTO store_sale_counters (store_id, last_sale_number)
  VALUES (v_store_id, 0)
  ON CONFLICT (store_id)
  DO UPDATE SET last_sale_number = store_sale_counters.last_sale_number + 1
  RETURNING last_sale_number + 1 INTO v_sale_number;

  UPDATE sales
  SET status = 'completed',
      completed_at = now(),
      sale_number = v_sale_number,
      amount_paid = v_tendered,
      change_due = GREATEST(v_tendered - v_total, 0)
  WHERE id = p_sale_id;

  -- Aggregate by variant so a variant split across multiple lines produces
  -- one movement and one correct running balance.
  FOR v_item IN
    SELECT
      si.store_id,
      si.product_variant_id,
      SUM(si.quantity) AS quantity,
      p.track_inventory,
      CASE
        WHEN SUM(si.quantity) = 0 THEN 0
        ELSE SUM(si.cost_price_snapshot * si.quantity) / SUM(si.quantity)
      END AS unit_cost
    FROM sale_items si
    JOIN products p ON p.id = si.product_id
    WHERE si.sale_id = p_sale_id
    GROUP BY si.store_id, si.product_variant_id, p.track_inventory
  LOOP
    CONTINUE WHEN NOT v_item.track_inventory;

    INSERT INTO inventory_items (store_id, product_variant_id, quantity_on_hand)
    VALUES (v_item.store_id, v_item.product_variant_id, 0)
    ON CONFLICT (store_id, product_variant_id) DO NOTHING;

    UPDATE inventory_items
    SET quantity_on_hand = quantity_on_hand - v_item.quantity
    WHERE store_id = v_item.store_id
      AND product_variant_id = v_item.product_variant_id
    RETURNING quantity_on_hand INTO v_quantity_after;

    IF NOT FOUND THEN
      RAISE EXCEPTION
        'Inventory row missing for store % variant %',
        v_item.store_id, v_item.product_variant_id;
    END IF;

    v_movement_client_id := uuid_generate_v5(
      uuid_ns_url(),
      p_sale_id::text || ':movement:' || v_item.product_variant_id::text
    );

    INSERT INTO inventory_movements (
      store_id,
      product_variant_id,
      sale_id,
      created_by,
      reason,
      quantity_delta,
      quantity_after,
      unit_cost,
      client_movement_id,
      occurred_at
    )
    VALUES (
      v_item.store_id,
      v_item.product_variant_id,
      p_sale_id,
      v_cashier_id,
      'sale',
      -v_item.quantity,
      v_quantity_after,
      v_item.unit_cost,
      v_movement_client_id,
      v_client_created_at
    )
    RETURNING id INTO v_movement_id;

    v_event_id := uuid_generate_v5(
      uuid_ns_url(),
      p_sale_id::text || ':inventory_movement:' || v_item.product_variant_id::text
    );

    INSERT INTO sync_outbox (
      store_id,
      device_id,
      client_event_id,
      entity_type,
      entity_id,
      operation,
      payload,
      payload_version
    )
    VALUES (
      v_store_id,
      v_device_id,
      v_event_id,
      'inventory_movement',
      v_movement_id,
      'create',
      jsonb_build_object(
        'movement_id', v_movement_id,
        'sale_id', p_sale_id,
        'store_id', v_store_id,
        'product_variant_id', v_item.product_variant_id,
        'quantity_delta', -v_item.quantity,
        'quantity_after', v_quantity_after,
        'occurred_at', v_client_created_at
      ),
      1
    );
  END LOOP;

  -- Emit one payment event per payment so downstream systems can reconcile
  -- applied and tendered amounts independently.
  FOR v_payment IN
    SELECT
      id,
      client_payment_id,
      payment_method,
      status,
      amount,
      tendered_amount,
      currency_code
    FROM sale_payments
    WHERE sale_id = p_sale_id
  LOOP
    v_event_id := uuid_generate_v5(
      uuid_ns_url(),
      p_sale_id::text || ':payment:' || v_payment.id::text
    );

    INSERT INTO sync_outbox (
      store_id,
      device_id,
      client_event_id,
      entity_type,
      entity_id,
      operation,
      payload,
      payload_version
    )
    VALUES (
      v_store_id,
      v_device_id,
      v_event_id,
      'sale_payment',
      v_payment.id,
      'create',
      jsonb_build_object(
        'payment_id', v_payment.id,
        'sale_id', p_sale_id,
        'client_payment_id', v_payment.client_payment_id,
        'payment_method', v_payment.payment_method,
        'status', v_payment.status,
        'amount', v_payment.amount,
        'tendered_amount', v_payment.tendered_amount,
        'currency_code', v_payment.currency_code
      ),
      1
    );
  END LOOP;

  v_event_id := uuid_generate_v5(
    uuid_ns_url(),
    p_sale_id::text || ':sale'
  );

  INSERT INTO sync_outbox (
    store_id,
    device_id,
    client_event_id,
    entity_type,
    entity_id,
    operation,
    payload,
    payload_version
  )
  VALUES (
    v_store_id,
    v_device_id,
    v_event_id,
    'sale',
    p_sale_id,
    'create',
    jsonb_build_object(
      'sale_id', p_sale_id,
      'client_sale_id', v_client_sale_id,
      'sale_number', v_sale_number,
      'store_id', v_store_id,
      'device_id', v_device_id,
      'total', v_total,
      'amount_paid', v_tendered,
      'change_due', GREATEST(v_tendered - v_total, 0),
      'currency_code', v_currency_code,
      'completed_at', now()
    ),
    1
  );

  RETURN p_sale_id;
END;
$$;

-- Automation: idempotent sale ingestion.
-- The caller must run this function inside a transaction. p_payload must
-- contain arrays named items, taxes (inside each item), discounts and payments.
-- p_amount_paid is the expected sum of tendered_amount values.
CREATE OR REPLACE FUNCTION ingest_offline_sale(
  p_store_id UUID,
  p_device_id UUID,
  p_client_sale_id UUID,
  p_cashier_id UUID,
  p_currency_code CHAR(3),
  p_client_created_at TIMESTAMPTZ,
  p_subtotal NUMERIC,
  p_discount_total NUMERIC,
  p_tax_total NUMERIC,
  p_total NUMERIC,
  p_amount_paid NUMERIC,
  p_payload JSONB
)
RETURNS TABLE (sale_id UUID, was_created BOOLEAN)
LANGUAGE plpgsql
AS $$
DECLARE
  v_sale_id UUID;
  v_existing UUID;
  v_item_count INTEGER;
  v_payment_count INTEGER;
  v_tendered NUMERIC(14,4);
  v_store_currency CHAR(3);
BEGIN
  SELECT id INTO v_existing
  FROM sales
  WHERE store_id = p_store_id
    AND client_sale_id = p_client_sale_id;

  IF v_existing IS NOT NULL THEN
    RETURN QUERY SELECT v_existing, FALSE;
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM devices
    WHERE store_id = p_store_id
      AND id = p_device_id
      AND is_active = TRUE
  ) THEN
    RAISE EXCEPTION
      'Device % is not active in store %',
      p_device_id, p_store_id;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM users
    WHERE store_id = p_store_id
      AND id = p_cashier_id
      AND is_active = TRUE
  ) THEN
    RAISE EXCEPTION
      'Cashier % is not active in store %',
      p_cashier_id, p_store_id;
  END IF;

  SELECT currency_code
  INTO v_store_currency
  FROM stores
  WHERE id = p_store_id;

  IF v_store_currency IS NULL THEN
    RAISE EXCEPTION 'Store % not found', p_store_id;
  END IF;

  IF trim(p_currency_code) <> trim(v_store_currency) THEN
    RAISE EXCEPTION
      'Sale currency % does not match store currency %',
      p_currency_code, v_store_currency;
  END IF;

  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE EXCEPTION 'Sale payload must be a JSON object';
  END IF;

  INSERT INTO sales (
    store_id,
    device_id,
    cashier_id,
    client_sale_id,
    status,
    subtotal,
    discount_total,
    tax_total,
    total,
    amount_paid,
    currency_code,
    client_created_at,
    client_updated_at,
    synced_at
  )
  VALUES (
    p_store_id,
    p_device_id,
    p_cashier_id,
    p_client_sale_id,
    'draft',
    p_subtotal,
    p_discount_total,
    p_tax_total,
    p_total,
    0,
    p_currency_code,
    p_client_created_at,
    p_client_created_at,
    now()
  )
  ON CONFLICT (store_id, client_sale_id) DO NOTHING
  RETURNING id INTO v_sale_id;

  IF v_sale_id IS NULL THEN
    -- Another concurrent request inserted the same client sale first.
    SELECT id INTO v_sale_id
    FROM sales
    WHERE store_id = p_store_id
      AND client_sale_id = p_client_sale_id;

    RETURN QUERY SELECT v_sale_id, FALSE;
    RETURN;
  END IF;

  INSERT INTO sale_items (
    store_id,
    sale_id,
    product_id,
    product_variant_id,
    client_sale_item_id,
    item_name_snapshot,
    variant_name_snapshot,
    quantity,
    unit_price_snapshot,
    cost_price_snapshot,
    discount_amount,
    tax_amount,
    line_total
  )
  SELECT
    p_store_id,
    v_sale_id,
    x.product_id,
    x.product_variant_id,
    x.client_sale_item_id,
    x.item_name_snapshot,
    x.variant_name_snapshot,
    x.quantity,
    x.unit_price_snapshot,
    COALESCE(x.cost_price_snapshot, 0),
    COALESCE(x.discount_amount, 0),
    COALESCE(x.tax_amount, 0),
    x.line_total
  FROM jsonb_to_recordset(COALESCE(p_payload->'items', '[]'::jsonb)) AS x(
    product_id UUID,
    product_variant_id UUID,
    client_sale_item_id UUID,
    item_name_snapshot TEXT,
    variant_name_snapshot TEXT,
    quantity NUMERIC,
    unit_price_snapshot NUMERIC,
    cost_price_snapshot NUMERIC,
    discount_amount NUMERIC,
    tax_amount NUMERIC,
    line_total NUMERIC
  );

  GET DIAGNOSTICS v_item_count = ROW_COUNT;

  IF v_item_count = 0 THEN
    RAISE EXCEPTION
      'Sale % payload has no items',
      p_client_sale_id;
  END IF;

  INSERT INTO sale_item_taxes (
    store_id,
    sale_item_id,
    tax_rate_id,
    tax_name_snapshot,
    rate_percent_snapshot,
    is_inclusive_snapshot,
    tax_amount
  )
  SELECT
    p_store_id,
    si.id,
    t.tax_rate_id,
    t.tax_name_snapshot,
    t.rate_percent_snapshot,
    COALESCE(t.is_inclusive_snapshot, FALSE),
    t.tax_amount
  FROM jsonb_to_recordset(COALESCE(p_payload->'items', '[]'::jsonb)) AS x(
    client_sale_item_id UUID,
    taxes JSONB
  )
  CROSS JOIN LATERAL jsonb_to_recordset(
    COALESCE(x.taxes, '[]'::jsonb)
  ) AS t(
    tax_rate_id UUID,
    tax_name_snapshot TEXT,
    rate_percent_snapshot NUMERIC,
    is_inclusive_snapshot BOOLEAN,
    tax_amount NUMERIC
  )
  JOIN sale_items si
    ON si.sale_id = v_sale_id
   AND si.client_sale_item_id = x.client_sale_item_id;

  INSERT INTO sale_discounts (
    store_id,
    sale_id,
    discount_id,
    client_discount_id,
    name_snapshot,
    discount_type_snapshot,
    value_snapshot,
    amount
  )
  SELECT
    p_store_id,
    v_sale_id,
    d.discount_id,
    d.client_discount_id,
    d.name_snapshot,
    d.discount_type_snapshot,
    d.value_snapshot,
    d.amount
  FROM jsonb_to_recordset(
    COALESCE(p_payload->'discounts', '[]'::jsonb)
  ) AS d(
    discount_id UUID,
    client_discount_id UUID,
    name_snapshot TEXT,
    discount_type_snapshot TEXT,
    value_snapshot NUMERIC,
    amount NUMERIC
  );

  INSERT INTO sale_payments (
    store_id,
    sale_id,
    client_payment_id,
    payment_method,
    status,
    amount,
    tendered_amount,
    currency_code,
    external_reference,
    processed_at,
    client_created_at
  )
  SELECT
    p_store_id,
    v_sale_id,
    x.client_payment_id,
    x.payment_method::payment_method,
    COALESCE(x.status, 'captured')::payment_status,
    x.amount,
    COALESCE(x.tendered_amount, x.amount),
    COALESCE(NULLIF(trim(x.currency_code), ''), p_currency_code)::CHAR(3),
    x.external_reference,
    COALESCE(x.processed_at, p_client_created_at),
    COALESCE(x.client_created_at, p_client_created_at)
  FROM jsonb_to_recordset(
    COALESCE(p_payload->'payments', '[]'::jsonb)
  ) AS x(
    client_payment_id UUID,
    payment_method TEXT,
    status TEXT,
    amount NUMERIC,
    tendered_amount NUMERIC,
    currency_code TEXT,
    external_reference TEXT,
    processed_at TIMESTAMPTZ,
    client_created_at TIMESTAMPTZ
  );

  GET DIAGNOSTICS v_payment_count = ROW_COUNT;

  IF v_payment_count = 0 THEN
    RAISE EXCEPTION
      'Sale % payload has no payments',
      p_client_sale_id;
  END IF;

  SELECT COALESCE(SUM(tendered_amount), 0)
  INTO v_tendered
  FROM sale_payments
  WHERE sale_payments.sale_id = v_sale_id
    AND status IN ('authorized', 'captured');

  IF ABS(p_amount_paid - v_tendered) > 0.0001 THEN
    RAISE EXCEPTION
      'Sale % amount_paid % does not match tendered %',
      p_client_sale_id, p_amount_paid, v_tendered;
  END IF;

  PERFORM complete_offline_sale(v_sale_id);

  RETURN QUERY SELECT v_sale_id, TRUE;
END;
$$;

-- Automation: claim a batch of outbox events with a worker lease.
CREATE OR REPLACE FUNCTION claim_sync_events(
  p_batch_size INTEGER DEFAULT 25,
  p_worker_id TEXT DEFAULT 'worker',
  p_lease_seconds INTEGER DEFAULT 60
)
RETURNS TABLE (
  outbox_id UUID,
  entity_type TEXT,
  entity_id UUID,
  payload JSONB
)
LANGUAGE plpgsql
AS $$
BEGIN
  IF p_batch_size <= 0 THEN
    RAISE EXCEPTION 'p_batch_size must be positive';
  END IF;

  IF p_lease_seconds <= 0 THEN
    RAISE EXCEPTION 'p_lease_seconds must be positive';
  END IF;

  -- Reclaim events whose worker lease expired. Exhausted events go to
  -- dead_letter so they stop blocking the queue.
  UPDATE sync_outbox
  SET status = CASE
        WHEN attempts >= 10 THEN 'dead_letter'::sync_status
        ELSE 'failed'::sync_status
      END,
      locked_until = NULL,
      locked_by = NULL,
      available_at = now(),
      updated_at = now()
  WHERE status = 'processing'
    AND locked_until IS NOT NULL
    AND locked_until < now();

  RETURN QUERY
  WITH claimed AS (
    UPDATE sync_outbox
    SET status = 'processing',
        attempts = attempts + 1,
        locked_until = now() + make_interval(secs => p_lease_seconds),
        locked_by = p_worker_id,
        updated_at = now()
    WHERE id IN (
      SELECT id
      FROM sync_outbox
      WHERE status IN ('pending', 'failed')
        AND available_at <= now()
        AND attempts < 10
      ORDER BY available_at
      LIMIT p_batch_size
      FOR UPDATE SKIP LOCKED
    )
    RETURNING *
  )
  SELECT
    claimed.id,
    claimed.entity_type,
    claimed.entity_id,
    claimed.payload
  FROM claimed
  ORDER BY claimed.available_at;
END;
$$;

CREATE OR REPLACE FUNCTION complete_sync_event(
  p_outbox_id UUID,
  p_worker_id TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  v_updated INTEGER;
BEGIN
  IF EXISTS (
    SELECT 1
    FROM sync_outbox
    WHERE id = p_outbox_id
      AND status = 'synced'
  ) THEN
    RETURN;
  END IF;

  UPDATE sync_outbox
  SET status = 'synced',
      processed_at = now(),
      last_error = NULL,
      locked_until = NULL,
      locked_by = NULL,
      updated_at = now()
  WHERE id = p_outbox_id
    AND status = 'processing'
    AND (p_worker_id IS NULL OR locked_by = p_worker_id);

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  IF v_updated = 0 THEN
    RAISE EXCEPTION
      'Sync event % is not owned by worker %',
      p_outbox_id, p_worker_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION fail_sync_event(
  p_outbox_id UUID,
  p_error TEXT,
  p_worker_id TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  v_attempts INTEGER;
  v_status sync_status;
  v_locked_by TEXT;
BEGIN
  SELECT attempts, status, locked_by
  INTO v_attempts, v_status, v_locked_by
  FROM sync_outbox
  WHERE id = p_outbox_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sync event % not found', p_outbox_id;
  END IF;

  IF v_status = 'synced' THEN
    RETURN;
  END IF;

  IF v_status = 'processing'
     AND p_worker_id IS NOT NULL
     AND v_locked_by IS DISTINCT FROM p_worker_id THEN
    RAISE EXCEPTION
      'Sync event % is not owned by worker %',
      p_outbox_id, p_worker_id;
  END IF;

  UPDATE sync_outbox
  SET status = CASE
        WHEN v_attempts >= 10 THEN 'dead_letter'::sync_status
        ELSE 'failed'::sync_status
      END,
      last_error = LEFT(p_error, 4000),
      available_at = now() + (
        CASE
          WHEN v_attempts >= 10 THEN INTERVAL '0 seconds'
          ELSE make_interval(secs => LEAST(300, POWER(2, v_attempts)::int))
        END
      ),
      locked_until = NULL,
      locked_by = NULL,
      updated_at = now()
  WHERE id = p_outbox_id;
END;
$$;

-- Automation: updated_at triggers.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_stores_updated_at ON stores;
CREATE TRIGGER trg_stores_updated_at
BEFORE UPDATE ON stores
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_devices_updated_at ON devices;
CREATE TRIGGER trg_devices_updated_at
BEFORE UPDATE ON devices
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_categories_updated_at ON categories;
CREATE TRIGGER trg_categories_updated_at
BEFORE UPDATE ON categories
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON products;
CREATE TRIGGER trg_products_updated_at
BEFORE UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_product_variants_updated_at ON product_variants;
CREATE TRIGGER trg_product_variants_updated_at
BEFORE UPDATE ON product_variants
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_tax_rates_updated_at ON tax_rates;
CREATE TRIGGER trg_tax_rates_updated_at
BEFORE UPDATE ON tax_rates
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_discounts_updated_at ON discounts;
CREATE TRIGGER trg_discounts_updated_at
BEFORE UPDATE ON discounts
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_sales_updated_at ON sales;
CREATE TRIGGER trg_sales_updated_at
BEFORE UPDATE ON sales
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_sale_payments_updated_at ON sale_payments;
CREATE TRIGGER trg_sale_payments_updated_at
BEFORE UPDATE ON sale_payments
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_inventory_items_updated_at ON inventory_items;
CREATE TRIGGER trg_inventory_items_updated_at
BEFORE UPDATE ON inventory_items
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_sync_outbox_updated_at ON sync_outbox;
CREATE TRIGGER trg_sync_outbox_updated_at
BEFORE UPDATE ON sync_outbox
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS trg_idempotency_keys_updated_at ON idempotency_keys;
CREATE TRIGGER trg_idempotency_keys_updated_at
BEFORE UPDATE ON idempotency_keys
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
