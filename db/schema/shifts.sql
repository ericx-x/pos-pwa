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
