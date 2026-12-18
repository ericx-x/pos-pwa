import { getDb } from "../client";
import { STORE_ID } from "../constants";
import type { SyncOutboxSummary } from "../types";

/**
 * Repository for reading the local transactional outbox state.
 */
export const syncRepository = {
  /**
   * Returns event counts grouped by outbox status.
   */
  async getOutboxSummary(): Promise<SyncOutboxSummary> {
    const db = await getDb();
    const result = await db.query<{ status: string; count: string | number }>(
      `SELECT status, COUNT(*) AS count
       FROM sync_outbox
       WHERE store_id = $1
       GROUP BY status;`,
      [STORE_ID]
    );

    const summary: SyncOutboxSummary = {
      pending: 0,
      failed: 0,
      synced: 0,
      total: 0,
    };

    for (const row of result.rows) {
      const count = Number(row.count);
      summary.total += count;
      if (row.status === "pending" || row.status === "processing") {
        summary.pending += count;
      } else if (row.status === "failed" || row.status === "dead_letter") {
        summary.failed += count;
      } else if (row.status === "synced") {
        summary.synced += count;
      }
    }

    return summary;
  },
};
