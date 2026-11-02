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
