CREATE TABLE inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  product_variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
  quantity_on_hand NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (quantity_on_hand >= 0),
  reorder_point NUMERIC(14,4) NOT NULL DEFAULT 0 CHECK (reorder_point >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT inventory_items_store_variant_unique UNIQUE (store_id, product_variant_id)
);

CREATE TABLE inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  product_variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
  sale_id UUID, -- FK added after sales table
  reason inventory_reason NOT NULL,
  quantity_delta NUMERIC(14,4) NOT NULL, -- negative for sale
  quantity_after NUMERIC(14,4) NOT NULL,
  client_movement_id UUID NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT inventory_movements_store_client_unique UNIQUE (store_id, client_movement_id)
);
