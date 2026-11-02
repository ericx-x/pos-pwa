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
