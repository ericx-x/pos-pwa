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
