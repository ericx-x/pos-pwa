-- Automation: complete sale transactionally
CREATE OR REPLACE FUNCTION complete_offline_sale(
  p_sale_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  v_store_id UUID;
  v_total NUMERIC(14,4);
  v_paid NUMERIC(14,4);
  v_item RECORD;
  v_movement_id UUID;
BEGIN
  SELECT store_id, total, amount_paid
  INTO v_store_id, v_total, v_paid
  FROM sales
  WHERE id = p_sale_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sale % not found', p_sale_id;
  END IF;

  IF v_paid < v_total THEN
    RAISE EXCEPTION 'Sale % is underpaid: total %, paid %', p_sale_id, v_total, v_paid;
  END IF;

  UPDATE sales
  SET status = 'completed',
      completed_at = now(),
      change_due = GREATEST(v_paid - v_total, 0)
  WHERE id = p_sale_id;

  -- Create inventory movements for tracked items.
  FOR v_item IN
    SELECT
      si.id AS sale_item_id,
      p.store_id,
      si.product_variant_id,
      si.quantity,
      p.track_inventory
    FROM sale_items si
    JOIN products p ON p.id = si.product_id
    WHERE si.sale_id = p_sale_id
  LOOP
    CONTINUE WHEN NOT v_item.track_inventory;

    INSERT INTO inventory_movements (
      store_id,
      product_variant_id,
      sale_id,
      reason,
      quantity_delta,
      quantity_after,
      client_movement_id,
      occurred_at
    )
    VALUES (
      v_item.store_id,
      v_item.product_variant_id,
      p_sale_id,
      'sale',
      -v_item.quantity,
      GREATEST(
        COALESCE((
          SELECT quantity_on_hand
          FROM inventory_items
          WHERE store_id = v_item.store_id
            AND product_variant_id = v_item.product_variant_id
        ), 0) - v_item.quantity,
        0
      ),
      gen_random_uuid(),
      now()
    )
    RETURNING id INTO v_movement_id;

    INSERT INTO sync_outbox (
      store_id,
      device_id,
      client_event_id,
      entity_type,
      entity_id,
      operation,
      payload
    )
    SELECT
      v_item.store_id,
      s.device_id,
      gen_random_uuid(),
      'inventory_movement',
      v_movement_id,
      'create',
      jsonb_build_object(
        'movement_id', v_movement_id,
        'sale_id', p_sale_id,
        'product_variant_id', v_item.product_variant_id,
        'quantity_delta', -v_item.quantity
      )
    FROM sales s
    WHERE s.id = p_sale_id;
  END LOOP;

  INSERT INTO sync_outbox (
    store_id,
    device_id,
    client_event_id,
    entity_type,
    entity_id,
    operation,
    payload
  )
  SELECT
    s.store_id,
    s.device_id,
    gen_random_uuid(),
    'sale',
    s.id,
    'create',
    jsonb_build_object('sale_id', s.id, 'client_sale_id', s.client_sale_id)
  FROM sales s
  WHERE s.id = p_sale_id;

  RETURN p_sale_id;
END;
$$;

-- Automation: idempotent sale ingestion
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
BEGIN
  SELECT id INTO v_existing
  FROM sales
  WHERE client_sale_id = p_client_sale_id;

  IF v_existing IS NOT NULL THEN
    RETURN QUERY SELECT v_existing, FALSE;
    RETURN;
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
    completed_at,
    synced_at
  )
  VALUES (
    p_store_id,
    p_device_id,
    p_cashier_id,
    p_client_sale_id,
    'completed',
    p_subtotal,
    p_discount_total,
    p_tax_total,
    p_total,
    p_amount_paid,
    p_currency_code,
    p_client_created_at,
    p_client_created_at,
    p_client_created_at,
    now()
  )
  ON CONFLICT (client_sale_id) DO NOTHING
  RETURNING id INTO v_sale_id;

  IF v_sale_id IS NULL THEN
    -- Another concurrent request inserted it first.
    SELECT id INTO v_sale_id
    FROM sales
    WHERE client_sale_id = p_client_sale_id;

    RETURN QUERY SELECT v_sale_id, FALSE;
    RETURN;
  END IF;

  INSERT INTO sync_outbox (
    store_id,
    device_id,
    client_event_id,
    entity_type,
    entity_id,
    operation,
    payload
  )
  VALUES (
    p_store_id,
    p_device_id,
    gen_random_uuid(),
    'sale',
    v_sale_id,
    'create',
    p_payload
  );

  RETURN QUERY SELECT v_sale_id, TRUE;
END;
$$;

-- Automation: retry failed sync events
CREATE OR REPLACE FUNCTION claim_sync_events(
  p_batch_size INTEGER DEFAULT 25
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
  RETURN QUERY
  WITH claimed AS (
    UPDATE sync_outbox
    SET status = 'processing',
        attempts = attempts + 1,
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
  p_outbox_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE sync_outbox
  SET status = 'synced',
      processed_at = now(),
      last_error = NULL,
      updated_at = now()
  WHERE id = p_outbox_id;
END;
$$;

CREATE OR REPLACE FUNCTION fail_sync_event(
  p_outbox_id UUID,
  p_error TEXT
)
RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  v_attempts INTEGER;
BEGIN
  SELECT attempts INTO v_attempts
  FROM sync_outbox
  WHERE id = p_outbox_id;

  UPDATE sync_outbox
  SET status = CASE WHEN v_attempts >= 10 THEN 'dead_letter' ELSE 'failed' END,
      last_error = LEFT(p_error, 4000),
      available_at = now() + (
        CASE
          WHEN v_attempts >= 10 THEN INTERVAL '0 seconds'
          ELSE make_interval(secs => LEAST(300, POWER(2, v_attempts)::int))
        END
      ),
      updated_at = now()
  WHERE id = p_outbox_id;
END;
$$;
