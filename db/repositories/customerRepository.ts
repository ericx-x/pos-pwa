import { getDb } from "../client";
import { STORE_ID } from "../constants";
import type { CreateCustomerInput, CustomerRow } from "../types";

/**
 * Repository for the customer directory.
 */
export const customerRepository = {
  /**
   * Lists active customers ordered by name.
   */
  async getAll(): Promise<CustomerRow[]> {
    const db = await getDb();
    const result = await db.query<CustomerRow>(
      `SELECT
         id, name, phone, email,
         loyalty_points, total_spent::float AS total_spent,
         tier, is_active, created_at, updated_at
       FROM customers
       WHERE store_id = $1 AND is_active = TRUE
       ORDER BY name ASC;`,
      [STORE_ID]
    );
    return result.rows;
  },

  /**
   * Creates a new customer record.
   */
  async create(input: CreateCustomerInput): Promise<CustomerRow> {
    const db = await getDb();
    const result = await db.query<CustomerRow>(
      `INSERT INTO customers (store_id, name, phone, email)
       VALUES ($1, $2, $3, $4)
       RETURNING
         id, name, phone, email,
         loyalty_points, total_spent::float AS total_spent,
         tier, is_active, created_at, updated_at;`,
      [STORE_ID, input.name, input.phone || null, input.email || null]
    );
    await db.syncToFs();

    const row = result.rows[0];
    if (!row) {
      throw new Error("Failed to create the customer.");
    }
    return row;
  },
};
