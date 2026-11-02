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
