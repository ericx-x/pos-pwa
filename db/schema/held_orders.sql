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
