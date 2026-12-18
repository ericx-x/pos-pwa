import { getDb } from "../client";
import { STORE_ID } from "../constants";
import type { ShiftRow } from "../types";

/**
 * Repository for cashier shifts and register totals.
 */
export const shiftRepository = {
  /**
   * Returns the currently open shift for the local store.
   */
  async getActiveShift(): Promise<ShiftRow | null> {
    const db = await getDb();
    const result = await db.query<ShiftRow>(
      `SELECT
         s.id,
         s.store_id,
         s.cashier_id,
         u.full_name AS cashier_name,
         u.role AS cashier_role,
         s.opened_at,
         s.closed_at,
         s.starting_float::float AS starting_float,
         s.total_sales::float AS total_sales,
         s.order_count,
         s.is_open
       FROM shifts s
       INNER JOIN users u ON u.id = s.cashier_id
       WHERE s.store_id = $1 AND s.is_open = TRUE
       ORDER BY s.opened_at DESC
       LIMIT 1;`,
      [STORE_ID]
    );
    return result.rows[0] ?? null;
  },

  /**
   * Increments shift totals after a completed sale.
   */
  async addSale(shiftId: string, total: number): Promise<void> {
    const db = await getDb();
    await db.query(
      `UPDATE shifts
       SET total_sales = total_sales + $1,
           order_count = order_count + 1,
           updated_at = now()
       WHERE id = $2 AND store_id = $3 AND is_open = TRUE;`,
      [total, shiftId, STORE_ID]
    );
    await db.syncToFs();
  },
};
