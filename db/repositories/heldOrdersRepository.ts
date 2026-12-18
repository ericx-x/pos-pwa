import { getDb } from "../client";
import { CASHIER_ID, DEVICE_ID, STORE_ID } from "../constants";
import type { CreateHeldOrderInput, HeldOrderRow } from "../types";

/**
 * Repository for paused tickets persisted on the local device.
 */
export const heldOrdersRepository = {
  /**
   * Lists held orders, newest first.
   */
  async getAll(): Promise<HeldOrderRow[]> {
    const db = await getDb();
    const result = await db.query<HeldOrderRow>(
      `SELECT id, order_number, customer_name, payload, created_at
       FROM held_orders
       WHERE store_id = $1
       ORDER BY created_at DESC;`,
      [STORE_ID]
    );
    return result.rows;
  },

  /**
   * Persists a new held order and returns the stored row.
   */
  async create(input: CreateHeldOrderInput): Promise<HeldOrderRow> {
    const db = await getDb();
    const result = await db.query<HeldOrderRow>(
      `INSERT INTO held_orders (
         store_id, device_id, cashier_id, order_number, customer_name, payload
       ) VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       RETURNING id, order_number, customer_name, payload, created_at;`,
      [
        STORE_ID,
        DEVICE_ID,
        CASHIER_ID,
        input.orderNumber,
        input.customerName,
        JSON.stringify(input.payload),
      ]
    );
    await db.syncToFs();

    const row = result.rows[0];
    if (!row) {
      throw new Error("Failed to persist the held order.");
    }
    return row;
  },

  /**
   * Deletes a held order by ID.
   */
  async remove(id: string): Promise<void> {
    const db = await getDb();
    await db.query(
      `DELETE FROM held_orders WHERE id = $1 AND store_id = $2;`,
      [id, STORE_ID]
    );
    await db.syncToFs();
  },
};
