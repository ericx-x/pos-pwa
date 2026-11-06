import { getDb } from "../client";
import { SyncQueueRow, EnqueueSyncInput } from "../types";

/**
 * Repository for the **Sync Queue** outbox table.
 *
 * The `sync_queue` table is an outbox: records are written inside the same
 * transaction as the business operation they describe, then processed by a
 * background worker to relay events to the remote server. This matches the
 * transactional outbox pattern described in `db/schema/sync.sql`.
 *
 * All methods operate against the operative DDL (`db/init.ts`). The full
 * schema defines richer enum-based status values (`sync_status`) and locking
 * fields; these will align automatically once the full schema is applied.
 */
export const syncQueueRepository = {
  /**
   * Enqueues a new outbox event with `status = 'pending'`.
   *
   * Must be called inside the same PGlite transaction as the business
   * operation it represents to guarantee atomicity.
   *
   * @param input - Entity type, entity ID, and serialisable payload.
   */
  async enqueue(input: EnqueueSyncInput): Promise<void> {
    const db = await getDb();
    await db.query(
      `INSERT INTO sync_queue (entity_type, entity_id, payload, status, attempts)
       VALUES ($1, $2, $3, 'pending', 0);`,
      [input.entityType, input.entityId, JSON.stringify(input.payload)]
    );
  },

  /**
   * Returns up to `limit` pending outbox entries ordered by creation time.
   *
   * @param limit - Maximum number of rows to return (default: 25).
   */
  async getPending(limit = 25): Promise<SyncQueueRow[]> {
    const db = await getDb();
    const res = await db.query<SyncQueueRow>(
      `SELECT id, entity_type, entity_id, payload, status, attempts,
              last_error, created_at, updated_at
       FROM sync_queue
       WHERE status = 'pending'
       ORDER BY created_at ASC
       LIMIT $1;`,
      [limit]
    );
    return res.rows;
  },

  /**
   * Marks an outbox entry as successfully synced.
   *
   * @param id - UUID of the `sync_queue` row.
   */
  async markProcessed(id: string): Promise<void> {
    const db = await getDb();
    await db.query(
      `UPDATE sync_queue
       SET status = 'synced', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1;`,
      [id]
    );
  },

  /**
   * Records a processing failure and increments the attempt counter.
   *
   * @param id    - UUID of the `sync_queue` row.
   * @param error - Human-readable error message stored in `last_error`.
   */
  async markFailed(id: string, error: string): Promise<void> {
    const db = await getDb();
    await db.query(
      `UPDATE sync_queue
       SET status      = 'failed',
           attempts    = attempts + 1,
           last_error  = $1,
           updated_at  = CURRENT_TIMESTAMP
       WHERE id = $2;`,
      [error, id]
    );
  },
};
