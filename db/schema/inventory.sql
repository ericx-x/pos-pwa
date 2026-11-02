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
