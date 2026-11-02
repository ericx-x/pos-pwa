CREATE TABLE IF NOT EXISTS sync_outbox (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  device_id UUID NOT NULL,
  client_event_id UUID NOT NULL,
  entity_type TEXT NOT NULL CHECK (
    entity_type IN (
      'sale',
      'sale_payment',
      'inventory_movement',
      'product',
      'product_variant',
      'category',
      'discount',
      'tax_rate',
      'user',
      'device'
    )
  ),
  entity_id UUID NOT NULL,
  operation TEXT NOT NULL CHECK (operation IN ('create', 'update', 'delete')),
  payload JSONB NOT NULL,
  payload_version INTEGER NOT NULL DEFAULT 1 CHECK (payload_version > 0),
  status sync_status NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  last_error TEXT,
  available_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  locked_until TIMESTAMPTZ,
  locked_by TEXT,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT sync_outbox_device_client_event_unique UNIQUE (device_id, client_event_id),
  CONSTRAINT sync_outbox_device_fk FOREIGN KEY (store_id, device_id)
    REFERENCES devices (store_id, id)
    ON DELETE CASCADE,
  CONSTRAINT sync_outbox_synced_requires_processed CHECK (
    status <> 'synced' OR processed_at IS NOT NULL
  )
);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  device_id UUID NOT NULL,
  endpoint TEXT NOT NULL,
  idempotency_key UUID NOT NULL,
  request_hash TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'processing' CHECK (
    state IN ('processing', 'completed', 'failed')
  ),
  response_status INTEGER CHECK (
    response_status IS NULL
    OR (response_status >= 100 AND response_status <= 599)
  ),
  response_body JSONB,
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT now() + INTERVAL '24 hours',

  CONSTRAINT idempotency_keys_unique UNIQUE (
    store_id,
    device_id,
    endpoint,
    idempotency_key
  ),
  CONSTRAINT idempotency_keys_device_fk FOREIGN KEY (store_id, device_id)
    REFERENCES devices (store_id, id)
    ON DELETE CASCADE
);
