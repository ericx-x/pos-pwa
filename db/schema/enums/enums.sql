CREATE TYPE sale_status AS ENUM (
  'draft',
  'completed',
  'voided',
  'refunded'
);

CREATE TYPE payment_status AS ENUM (
  'pending',
  'authorized',
  'captured',
  'failed',
  'refunded',
  'voided'
);

CREATE TYPE payment_method AS ENUM (
  'cash',
  'card',
  'mobile_wallet',
  'store_credit',
  'other'
);

CREATE TYPE sync_status AS ENUM (
  'pending',
  'processing',
  'synced',
  'failed',
  'dead_letter'
);

CREATE TYPE inventory_reason AS ENUM (
  'sale',
  'sale_return',
  'purchase_receive',
  'manual_adjustment',
  'shrinkage',
  'stock_count'
);

CREATE TYPE user_role AS ENUM (
  'owner',
  'manager',
  'cashier'
);
