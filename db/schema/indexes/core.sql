-- Store-scoped catalog lookup
CREATE INDEX idx_products_store_active_name
  ON products (store_id, name)
  WHERE is_active = TRUE;

CREATE INDEX idx_products_store_barcode
  ON products (store_id, barcode)
  WHERE barcode IS NOT NULL;

CREATE INDEX idx_products_store_sku
  ON products (store_id, sku)
  WHERE sku IS NOT NULL;

CREATE INDEX idx_product_variants_product
  ON product_variants (product_id);

CREATE INDEX idx_product_variants_barcode
  ON product_variants (barcode)
  WHERE barcode IS NOT NULL;

CREATE INDEX idx_product_prices_variant_active
  ON product_prices (product_variant_id, valid_from DESC);

-- Sales lookup and reporting
CREATE INDEX idx_sales_store_completed_at
  ON sales (store_id, completed_at DESC)
  WHERE status = 'completed';

CREATE INDEX idx_sales_store_status_created
  ON sales (store_id, status, created_at DESC);

CREATE INDEX idx_sales_device_client_created
  ON sales (device_id, client_created_at DESC);

CREATE INDEX idx_sales_sale_number
  ON sales (store_id, sale_number);

CREATE INDEX idx_sales_synced_at
  ON sales (synced_at)
  WHERE synced_at IS NULL;

-- Sale item reporting
CREATE INDEX idx_sale_items_sale
  ON sale_items (sale_id);

CREATE INDEX idx_sale_items_variant_reporting
  ON sale_items (product_variant_id, created_at DESC);

CREATE INDEX idx_sale_items_product_reporting
  ON sale_items (product_id, created_at DESC);

-- Payments
CREATE INDEX idx_sale_payments_sale
  ON sale_payments (sale_id);

CREATE INDEX idx_sale_payments_status
  ON sale_payments (status)
  WHERE status IN ('pending', 'failed');

-- Inventory
CREATE INDEX idx_inventory_items_store_variant
  ON inventory_items (store_id, product_variant_id);

CREATE INDEX idx_inventory_movements_variant_time
  ON inventory_movements (product_variant_id, occurred_at DESC);

CREATE INDEX idx_inventory_movements_sale
  ON inventory_movements (sale_id)
  WHERE sale_id IS NOT NULL;

-- Sync worker
CREATE INDEX idx_sync_outbox_worker
  ON sync_outbox (status, available_at, attempts)
  WHERE status IN ('pending', 'failed');

CREATE INDEX idx_sync_outbox_entity
  ON sync_outbox (entity_type, entity_id);

-- JSON search for payload debugging
CREATE INDEX idx_sync_outbox_payload_gin
  ON sync_outbox USING GIN (payload jsonb_path_ops);
