CREATE TABLE IF NOT EXISTS sale_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id UUID NOT NULL,
  sale_id UUID NOT NULL,
  client_payment_id UUID NOT NULL,
  payment_method payment_method NOT NULL,
  status payment_status NOT NULL DEFAULT 'captured',

  -- amount is the amount applied to the sale; tendered_amount is what the
  -- customer handed over (cash may exceed amount, card usually equals it).
  amount NUMERIC(14,4) NOT NULL CHECK (amount > 0),
  tendered_amount NUMERIC(14,4) NOT NULL CHECK (tendered_amount >= 0),
  currency_code CHAR(3) NOT NULL,
  external_reference TEXT,
  processed_at TIMESTAMPTZ,
  client_created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT sale_payments_store_client_unique UNIQUE (store_id, client_payment_id),
  CONSTRAINT sale_payments_sale_fk FOREIGN KEY (store_id, sale_id)
    REFERENCES sales (store_id, id)
    ON DELETE CASCADE,
  CONSTRAINT sale_payments_currency_fk FOREIGN KEY (sale_id, currency_code)
    REFERENCES sales (id, currency_code)
    ON DELETE CASCADE,
  CONSTRAINT sale_payments_tendered_check CHECK (tendered_amount >= amount),
  CONSTRAINT sale_payments_captured_requires_processed CHECK (
    status <> 'captured' OR processed_at IS NOT NULL
  )
);
