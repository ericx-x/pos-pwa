import type { Transaction } from "@electric-sql/pglite";
import { DEVICE_ID, STORE_ID } from "../constants";

export type OutboxEntityType =
  | "sale"
  | "sale_payment"
  | "inventory_movement"
  | "product"
  | "product_variant"
  | "category"
  | "discount"
  | "tax_rate"
  | "user"
  | "device";

export type OutboxOperation = "create" | "update" | "delete";

export interface OutboxEventInput {
  entityType: OutboxEntityType;
  entityId: string;
  operation: OutboxOperation;
  payload: Record<string, unknown>;
}

/**
 * Appends a transactional outbox event inside the caller's transaction so
 * local mutations and their server-sync intent commit atomically.
 */
export async function enqueueOutboxEvent(
  tx: Transaction,
  event: OutboxEventInput
): Promise<void> {
  await tx.query(
    `INSERT INTO sync_outbox (
       store_id,
       device_id,
       client_event_id,
       entity_type,
       entity_id,
       operation,
       payload,
       payload_version
     ) VALUES ($1, $2, gen_random_uuid(), $3, $4, $5, $6::jsonb, 1);`,
    [
      STORE_ID,
      DEVICE_ID,
      event.entityType,
      event.entityId,
      event.operation,
      JSON.stringify(event.payload),
    ]
  );
}
