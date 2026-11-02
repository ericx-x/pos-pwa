-- Automation: complete a sale transactionally.
-- The caller must run this function inside a transaction.
CREATE OR REPLACE FUNCTION complete_offline_sale(
  p_sale_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  v_store_id UUID;
  v_device_id UUID;
  v_cashier_id UUID;
  v_status sale_status;
  v_subtotal NUMERIC(14,4);
  v_discount_total NUMERIC(14,4);
  v_tax_total NUMERIC(14,4);
  v_total NUMERIC(14,4);
  v_currency_code CHAR(3);
  v_client_sale_id UUID;
  v_client_created_at TIMESTAMPTZ;
  v_sale_number BIGINT;
  v_applied NUMERIC(14,4);
  v_tendered NUMERIC(14,4);
  v_items_subtotal NUMERIC(14,4);
  v_items_discount NUMERIC(14,4);
  v_sale_discount NUMERIC(14,4);
  v_items_tax NUMERIC(14,4);
  v_exclusive_tax NUMERIC(14,4);
  v_item RECORD;
  v_payment RECORD;
  v_quantity_after NUMERIC(14,4);
  v_movement_id UUID;
  v_movement_client_id UUID;
  v_event_id UUID;
BEGIN
  SELECT
    store_id,
    device_id,
    cashier_id,
    status,
    subtotal,
    discount_total,
    tax_total,
    total,
    currency_code,
    client_sale_id,
    client_created_at
  INTO
    v_store_id,
    v_device_id,
    v_cashier_id,
    v_status,
    v_subtotal,
    v_discount_total,
    v_tax_total,
    v_total,
    v_currency_code,
    v_client_sale_id,
    v_client_created_at
  FROM sales
  WHERE id = p_sale_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sale % not found', p_sale_id;
  END IF;

  -- Idempotent completion: a retried request returns the same sale.
  IF v_status = 'completed' THEN
    RETURN p_sale_id;
  END IF;

  IF v_status <> 'draft' THEN
    RAISE EXCEPTION 'Sale % cannot be completed from status %', p_sale_id, v_status;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM sale_items
    WHERE sale_id = p_sale_id
  ) THEN
    RAISE EXCEPTION 'Sale % has no items', p_sale_id;
  END IF;

  -- Validate the header against the immutable line snapshots. Inclusive
  -- taxes are already inside subtotal; only exclusive taxes are added.
  SELECT
    COALESCE(SUM(si.quantity * si.unit_price_snapshot), 0),
    COALESCE(SUM(si.discount_amount), 0)
  INTO v_items_subtotal, v_items_discount
  FROM sale_items si
  WHERE si.sale_id = p_sale_id;

  SELECT
    COALESCE(SUM(sit.tax_amount), 0),
    COALESCE(SUM(sit.tax_amount) FILTER (WHERE NOT sit.is_inclusive_snapshot), 0)
  INTO v_items_tax, v_exclusive_tax
  FROM sale_item_taxes sit
  JOIN sale_items si ON si.id = sit.sale_item_id
  WHERE si.sale_id = p_sale_id;

  SELECT COALESCE(SUM(sd.amount), 0)
  INTO v_sale_discount
  FROM sale_discounts sd
  WHERE sd.sale_id = p_sale_id;

  IF ABS(v_subtotal - v_items_subtotal) > 0.0001 THEN
    RAISE EXCEPTION
      'Sale % subtotal % does not match items subtotal %',
      p_sale_id, v_subtotal, v_items_subtotal;
  END IF;

  IF ABS(v_discount_total - (v_items_discount + v_sale_discount)) > 0.0001 THEN
    RAISE EXCEPTION
      'Sale % discount_total % does not match discounts %',
      p_sale_id, v_discount_total, (v_items_discount + v_sale_discount);
  END IF;

  IF ABS(v_tax_total - v_items_tax) > 0.0001 THEN
    RAISE EXCEPTION
      'Sale % tax_total % does not match item taxes %',
      p_sale_id, v_tax_total, v_items_tax;
  END IF;

  IF ABS(v_total - (v_subtotal - v_discount_total + v_exclusive_tax)) > 0.0001 THEN
    RAISE EXCEPTION
      'Sale % total % is inconsistent with subtotal, discounts and taxes',
      p_sale_id, v_total;
  END IF;

  SELECT
    COALESCE(SUM(amount), 0),
    COALESCE(SUM(tendered_amount), 0)
  INTO v_applied, v_tendered
  FROM sale_payments
  WHERE sale_id = p_sale_id
    AND status IN ('authorized', 'captured');

  IF v_applied <= 0 THEN
    RAISE EXCEPTION 'Sale % has no captured payments', p_sale_id;
  END IF;

  IF v_applied < v_total THEN
    RAISE EXCEPTION
      'Sale % is underpaid: total %, applied %',
      p_sale_id, v_total, v_applied;
  END IF;

  IF v_tendered < v_total THEN
    RAISE EXCEPTION
      'Sale % has insufficient tendered amount: total %, tendered %',
      p_sale_id, v_total, v_tendered;
  END IF;

  -- Allocate a per-store sale number. The ON CONFLICT update locks the
  -- counter row, so concurrent completions cannot reuse a number.
  INSERT INTO store_sale_counters (store_id, last_sale_number)
  VALUES (v_store_id, 0)
  ON CONFLICT (store_id)
  DO UPDATE SET last_sale_number = store_sale_counters.last_sale_number + 1
  RETURNING last_sale_number + 1 INTO v_sale_number;

  UPDATE sales
  SET status = 'completed',
      completed_at = now(),
      sale_number = v_sale_number,
      amount_paid = v_tendered,
      change_due = GREATEST(v_tendered - v_total, 0)
  WHERE id = p_sale_id;

  -- Aggregate by variant so a variant split across multiple lines produces
  -- one movement and one correct running balance.
  FOR v_item IN
    SELECT
      si.store_id,
      si.product_variant_id,
      SUM(si.quantity) AS quantity,
      p.track_inventory,
      CASE
        WHEN SUM(si.quantity) = 0 THEN 0
        ELSE SUM(si.cost_price_snapshot * si.quantity) / SUM(si.quantity)
      END AS unit_cost
    FROM sale_items si
    JOIN products p ON p.id = si.product_id
    WHERE si.sale_id = p_sale_id
    GROUP BY si.store_id, si.product_variant_id, p.track_inventory
  LOOP
    CONTINUE WHEN NOT v_item.track_inventory;

    INSERT INTO inventory_items (store_id, product_variant_id, quantity_on_hand)
    VALUES (v_item.store_id, v_item.product_variant_id, 0)
    ON CONFLICT (store_id, product_variant_id) DO NOTHING;

    UPDATE inventory_items
    SET quantity_on_hand = quantity_on_hand - v_item.quantity
    WHERE store_id = v_item.store_id
      AND product_variant_id = v_item.product_variant_id
    RETURNING quantity_on_hand INTO v_quantity_after;

    IF NOT FOUND THEN
      RAISE EXCEPTION
        'Inventory row missing for store % variant %',
        v_item.store_id, v_item.product_variant_id;
    END IF;

    v_movement_client_id := uuid_generate_v5(
      uuid_ns_url(),
      p_sale_id::text || ':movement:' || v_item.product_variant_id::text
    );

    INSERT INTO inventory_movements (
      store_id,
      product_variant_id,
      sale_id,
      created_by,
      reason,
      quantity_delta,
      quantity_after,
      unit_cost,
      client_movement_id,
      occurred_at
    )
    VALUES (
      v_item.store_id,
      v_item.product_variant_id,
      p_sale_id,
      v_cashier_id,
      'sale',
      -v_item.quantity,
      v_quantity_after,
      v_item.unit_cost,
      v_movement_client_id,
      v_client_created_at
    )
    RETURNING id INTO v_movement_id;

    v_event_id := uuid_generate_v5(
      uuid_ns_url(),
      p_sale_id::text || ':inventory_movement:' || v_item.product_variant_id::text
    );

    INSERT INTO sync_outbox (
      store_id,
      device_id,
      client_event_id,
      entity_type,
      entity_id,
      operation,
      payload,
      payload_version
    )
    VALUES (
      v_store_id,
      v_device_id,
      v_event_id,
      'inventory_movement',
      v_movement_id,
      'create',
      jsonb_build_object(
        'movement_id', v_movement_id,
        'sale_id', p_sale_id,
        'store_id', v_store_id,
        'product_variant_id', v_item.product_variant_id,
        'quantity_delta', -v_item.quantity,
        'quantity_after', v_quantity_after,
        'occurred_at', v_client_created_at
      ),
      1
    );
  END LOOP;

  -- Emit one payment event per payment so downstream systems can reconcile
  -- applied and tendered amounts independently.
  FOR v_payment IN
    SELECT
      id,
      client_payment_id,
      payment_method,
      status,
      amount,
      tendered_amount,
      currency_code
    FROM sale_payments
    WHERE sale_id = p_sale_id
  LOOP
    v_event_id := uuid_generate_v5(
      uuid_ns_url(),
      p_sale_id::text || ':payment:' || v_payment.id::text
    );

    INSERT INTO sync_outbox (
      store_id,
      device_id,
      client_event_id,
      entity_type,
      entity_id,
      operation,
      payload,
      payload_version
    )
    VALUES (
      v_store_id,
      v_device_id,
      v_event_id,
      'sale_payment',
      v_payment.id,
      'create',
      jsonb_build_object(
        'payment_id', v_payment.id,
        'sale_id', p_sale_id,
        'client_payment_id', v_payment.client_payment_id,
        'payment_method', v_payment.payment_method,
        'status', v_payment.status,
        'amount', v_payment.amount,
        'tendered_amount', v_payment.tendered_amount,
        'currency_code', v_payment.currency_code
      ),
      1
    );
  END LOOP;

  v_event_id := uuid_generate_v5(
    uuid_ns_url(),
    p_sale_id::text || ':sale'
  );

  INSERT INTO sync_outbox (
    store_id,
    device_id,
    client_event_id,
    entity_type,
    entity_id,
    operation,
    payload,
    payload_version
  )
  VALUES (
    v_store_id,
    v_device_id,
    v_event_id,
    'sale',
    p_sale_id,
    'create',
    jsonb_build_object(
      'sale_id', p_sale_id,
      'client_sale_id', v_client_sale_id,
      'sale_number', v_sale_number,
      'store_id', v_store_id,
      'device_id', v_device_id,
      'total', v_total,
      'amount_paid', v_tendered,
      'change_due', GREATEST(v_tendered - v_total, 0),
      'currency_code', v_currency_code,
      'completed_at', now()
    ),
    1
  );

  RETURN p_sale_id;
END;
$$;

-- Automation: idempotent sale ingestion.
-- The caller must run this function inside a transaction. p_payload must
-- contain arrays named items, taxes (inside each item), discounts and payments.
-- p_amount_paid is the expected sum of tendered_amount values.
CREATE OR REPLACE FUNCTION ingest_offline_sale(
  p_store_id UUID,
  p_device_id UUID,
  p_client_sale_id UUID,
  p_cashier_id UUID,
  p_currency_code CHAR(3),
  p_client_created_at TIMESTAMPTZ,
  p_subtotal NUMERIC,
  p_discount_total NUMERIC,
  p_tax_total NUMERIC,
  p_total NUMERIC,
  p_amount_paid NUMERIC,
  p_payload JSONB
)
RETURNS TABLE (sale_id UUID, was_created BOOLEAN)
LANGUAGE plpgsql
AS $$
DECLARE
  v_sale_id UUID;
  v_existing UUID;
  v_item_count INTEGER;
  v_payment_count INTEGER;
  v_tendered NUMERIC(14,4);
  v_store_currency CHAR(3);
BEGIN
  SELECT id INTO v_existing
  FROM sales
  WHERE store_id = p_store_id
    AND client_sale_id = p_client_sale_id;

  IF v_existing IS NOT NULL THEN
    RETURN QUERY SELECT v_existing, FALSE;
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM devices
    WHERE store_id = p_store_id
      AND id = p_device_id
      AND is_active = TRUE
  ) THEN
    RAISE EXCEPTION
      'Device % is not active in store %',
      p_device_id, p_store_id;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM users
    WHERE store_id = p_store_id
      AND id = p_cashier_id
      AND is_active = TRUE
  ) THEN
    RAISE EXCEPTION
      'Cashier % is not active in store %',
      p_cashier_id, p_store_id;
  END IF;

  SELECT currency_code
  INTO v_store_currency
  FROM stores
  WHERE id = p_store_id;

  IF v_store_currency IS NULL THEN
    RAISE EXCEPTION 'Store % not found', p_store_id;
  END IF;

  IF trim(p_currency_code) <> trim(v_store_currency) THEN
    RAISE EXCEPTION
      'Sale currency % does not match store currency %',
      p_currency_code, v_store_currency;
  END IF;

  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE EXCEPTION 'Sale payload must be a JSON object';
  END IF;

  INSERT INTO sales (
    store_id,
    device_id,
    cashier_id,
    client_sale_id,
    status,
    subtotal,
    discount_total,
    tax_total,
    total,
    amount_paid,
    currency_code,
    client_created_at,
    client_updated_at,
    synced_at
  )
  VALUES (
    p_store_id,
    p_device_id,
    p_cashier_id,
    p_client_sale_id,
    'draft',
    p_subtotal,
    p_discount_total,
    p_tax_total,
    p_total,
    0,
    p_currency_code,
    p_client_created_at,
    p_client_created_at,
    now()
  )
  ON CONFLICT (store_id, client_sale_id) DO NOTHING
  RETURNING id INTO v_sale_id;

  IF v_sale_id IS NULL THEN
    -- Another concurrent request inserted the same client sale first.
    SELECT id INTO v_sale_id
    FROM sales
    WHERE store_id = p_store_id
      AND client_sale_id = p_client_sale_id;

    RETURN QUERY SELECT v_sale_id, FALSE;
    RETURN;
  END IF;

  INSERT INTO sale_items (
    store_id,
    sale_id,
    product_id,
    product_variant_id,
    client_sale_item_id,
    item_name_snapshot,
    variant_name_snapshot,
    quantity,
    unit_price_snapshot,
    cost_price_snapshot,
    discount_amount,
    tax_amount,
    line_total
  )
  SELECT
    p_store_id,
    v_sale_id,
    x.product_id,
    x.product_variant_id,
    x.client_sale_item_id,
    x.item_name_snapshot,
    x.variant_name_snapshot,
    x.quantity,
    x.unit_price_snapshot,
    COALESCE(x.cost_price_snapshot, 0),
    COALESCE(x.discount_amount, 0),
    COALESCE(x.tax_amount, 0),
    x.line_total
  FROM jsonb_to_recordset(COALESCE(p_payload->'items', '[]'::jsonb)) AS x(
    product_id UUID,
    product_variant_id UUID,
    client_sale_item_id UUID,
    item_name_snapshot TEXT,
    variant_name_snapshot TEXT,
    quantity NUMERIC,
    unit_price_snapshot NUMERIC,
    cost_price_snapshot NUMERIC,
    discount_amount NUMERIC,
    tax_amount NUMERIC,
    line_total NUMERIC
  );

  GET DIAGNOSTICS v_item_count = ROW_COUNT;

  IF v_item_count = 0 THEN
    RAISE EXCEPTION
      'Sale % payload has no items',
      p_client_sale_id;
  END IF;

  INSERT INTO sale_item_taxes (
    store_id,
    sale_item_id,
    tax_rate_id,
    tax_name_snapshot,
    rate_percent_snapshot,
    is_inclusive_snapshot,
    tax_amount
  )
  SELECT
    p_store_id,
    si.id,
    t.tax_rate_id,
    t.tax_name_snapshot,
    t.rate_percent_snapshot,
    COALESCE(t.is_inclusive_snapshot, FALSE),
    t.tax_amount
  FROM jsonb_to_recordset(COALESCE(p_payload->'items', '[]'::jsonb)) AS x(
    client_sale_item_id UUID,
    taxes JSONB
  )
  CROSS JOIN LATERAL jsonb_to_recordset(
    COALESCE(x.taxes, '[]'::jsonb)
  ) AS t(
    tax_rate_id UUID,
    tax_name_snapshot TEXT,
    rate_percent_snapshot NUMERIC,
    is_inclusive_snapshot BOOLEAN,
    tax_amount NUMERIC
  )
  JOIN sale_items si
    ON si.sale_id = v_sale_id
   AND si.client_sale_item_id = x.client_sale_item_id;

  INSERT INTO sale_discounts (
    store_id,
    sale_id,
    discount_id,
    client_discount_id,
    name_snapshot,
    discount_type_snapshot,
    value_snapshot,
    amount
  )
  SELECT
    p_store_id,
    v_sale_id,
    d.discount_id,
    d.client_discount_id,
    d.name_snapshot,
    d.discount_type_snapshot,
    d.value_snapshot,
    d.amount
  FROM jsonb_to_recordset(
    COALESCE(p_payload->'discounts', '[]'::jsonb)
  ) AS d(
    discount_id UUID,
    client_discount_id UUID,
    name_snapshot TEXT,
    discount_type_snapshot TEXT,
    value_snapshot NUMERIC,
    amount NUMERIC
  );

  INSERT INTO sale_payments (
    store_id,
    sale_id,
    client_payment_id,
    payment_method,
    status,
    amount,
    tendered_amount,
    currency_code,
    external_reference,
    processed_at,
    client_created_at
  )
  SELECT
    p_store_id,
    v_sale_id,
    x.client_payment_id,
    x.payment_method::payment_method,
    COALESCE(x.status, 'captured')::payment_status,
    x.amount,
    COALESCE(x.tendered_amount, x.amount),
    COALESCE(NULLIF(trim(x.currency_code), ''), p_currency_code)::CHAR(3),
    x.external_reference,
    COALESCE(x.processed_at, p_client_created_at),
    COALESCE(x.client_created_at, p_client_created_at)
  FROM jsonb_to_recordset(
    COALESCE(p_payload->'payments', '[]'::jsonb)
  ) AS x(
    client_payment_id UUID,
    payment_method TEXT,
    status TEXT,
    amount NUMERIC,
    tendered_amount NUMERIC,
    currency_code TEXT,
    external_reference TEXT,
    processed_at TIMESTAMPTZ,
    client_created_at TIMESTAMPTZ
  );

  GET DIAGNOSTICS v_payment_count = ROW_COUNT;

  IF v_payment_count = 0 THEN
    RAISE EXCEPTION
      'Sale % payload has no payments',
      p_client_sale_id;
  END IF;

  SELECT COALESCE(SUM(tendered_amount), 0)
  INTO v_tendered
  FROM sale_payments
  WHERE sale_payments.sale_id = v_sale_id
    AND status IN ('authorized', 'captured');

  IF ABS(p_amount_paid - v_tendered) > 0.0001 THEN
    RAISE EXCEPTION
      'Sale % amount_paid % does not match tendered %',
      p_client_sale_id, p_amount_paid, v_tendered;
  END IF;

  PERFORM complete_offline_sale(v_sale_id);

  RETURN QUERY SELECT v_sale_id, TRUE;
END;
$$;

-- Automation: claim a batch of outbox events with a worker lease.
CREATE OR REPLACE FUNCTION claim_sync_events(
  p_batch_size INTEGER DEFAULT 25,
  p_worker_id TEXT DEFAULT 'worker',
  p_lease_seconds INTEGER DEFAULT 60
)
RETURNS TABLE (
  outbox_id UUID,
  entity_type TEXT,
  entity_id UUID,
  payload JSONB
)
LANGUAGE plpgsql
AS $$
BEGIN
  IF p_batch_size <= 0 THEN
    RAISE EXCEPTION 'p_batch_size must be positive';
  END IF;

  IF p_lease_seconds <= 0 THEN
    RAISE EXCEPTION 'p_lease_seconds must be positive';
  END IF;

  -- Reclaim events whose worker lease expired. Exhausted events go to
  -- dead_letter so they stop blocking the queue.
  UPDATE sync_outbox
  SET status = CASE
        WHEN attempts >= 10 THEN 'dead_letter'::sync_status
        ELSE 'failed'::sync_status
      END,
      locked_until = NULL,
      locked_by = NULL,
      available_at = now(),
      updated_at = now()
  WHERE status = 'processing'
    AND locked_until IS NOT NULL
    AND locked_until < now();

  RETURN QUERY
  WITH claimed AS (
    UPDATE sync_outbox
    SET status = 'processing',
        attempts = attempts + 1,
        locked_until = now() + make_interval(secs => p_lease_seconds),
        locked_by = p_worker_id,
        updated_at = now()
    WHERE id IN (
      SELECT id
      FROM sync_outbox
      WHERE status IN ('pending', 'failed')
        AND available_at <= now()
        AND attempts < 10
      ORDER BY available_at
      LIMIT p_batch_size
      FOR UPDATE SKIP LOCKED
    )
    RETURNING *
  )
  SELECT
    claimed.id,
    claimed.entity_type,
    claimed.entity_id,
    claimed.payload
  FROM claimed
  ORDER BY claimed.available_at;
END;
$$;

CREATE OR REPLACE FUNCTION complete_sync_event(
  p_outbox_id UUID,
  p_worker_id TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  v_updated INTEGER;
BEGIN
  IF EXISTS (
    SELECT 1
    FROM sync_outbox
    WHERE id = p_outbox_id
      AND status = 'synced'
  ) THEN
    RETURN;
  END IF;

  UPDATE sync_outbox
  SET status = 'synced',
      processed_at = now(),
      last_error = NULL,
      locked_until = NULL,
      locked_by = NULL,
      updated_at = now()
  WHERE id = p_outbox_id
    AND status = 'processing'
    AND (p_worker_id IS NULL OR locked_by = p_worker_id);

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  IF v_updated = 0 THEN
    RAISE EXCEPTION
      'Sync event % is not owned by worker %',
      p_outbox_id, p_worker_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION fail_sync_event(
  p_outbox_id UUID,
  p_error TEXT,
  p_worker_id TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  v_attempts INTEGER;
  v_status sync_status;
  v_locked_by TEXT;
BEGIN
  SELECT attempts, status, locked_by
  INTO v_attempts, v_status, v_locked_by
  FROM sync_outbox
  WHERE id = p_outbox_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sync event % not found', p_outbox_id;
  END IF;

  IF v_status = 'synced' THEN
    RETURN;
  END IF;

  IF v_status = 'processing'
     AND p_worker_id IS NOT NULL
     AND v_locked_by IS DISTINCT FROM p_worker_id THEN
    RAISE EXCEPTION
      'Sync event % is not owned by worker %',
      p_outbox_id, p_worker_id;
  END IF;

  UPDATE sync_outbox
  SET status = CASE
        WHEN v_attempts >= 10 THEN 'dead_letter'::sync_status
        ELSE 'failed'::sync_status
      END,
      last_error = LEFT(p_error, 4000),
      available_at = now() + (
        CASE
          WHEN v_attempts >= 10 THEN INTERVAL '0 seconds'
          ELSE make_interval(secs => LEAST(300, POWER(2, v_attempts)::int))
        END
      ),
      locked_until = NULL,
      locked_by = NULL,
      updated_at = now()
  WHERE id = p_outbox_id;
END;
$$;
