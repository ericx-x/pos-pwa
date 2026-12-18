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
