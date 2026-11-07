import { getDb } from "../client";
import { CreateSaleInput, SaleRow, SaleItemRow } from "../types";

/**
 * A completed sale header with its line items, as returned by
 * {@link salesRepository.createSale}.
 */
export interface SaleWithItems {
  sale: SaleRow;
  items: SaleItemRow[];
}

/**
 * Repository for the **Sales** aggregate: `sales` and `sale_items`.
 *
 * The sales aggregate is the central transactional boundary of the POS.
 * Every checkout atomically writes the sale header, its line items, deducts
 * product stock, and appends an event to the `sync_queue` outbox — all
 * inside a single PGlite transaction, matching the behaviour of the
 * `ingest_offline_sale` / `complete_offline_sale` stored procedures in the
 * full schema (`db/schema/procedures/core.sql`).
 *
 * Sync-queue writes are performed within the same transaction object so they
 * share the same commit/rollback boundary without routing through
 * `syncQueueRepository` (which opens its own connection). This keeps the
 * atomicity guarantee intact.
 *
 * After the transaction commits, the repository explicitly flushes PGlite's
 * virtual filesystem to its backing store (IndexedDB in the browser). This
 * makes local durability an explicit postcondition of {@link createSale}
 * rather than an implicit side effect of the transaction protocol.
 */
export const salesRepository = {
  /**
   * Creates a new sale inside an atomic SQL transaction.
   *
   * Steps executed within a single `BEGIN … COMMIT` block:
   *  1. Insert the sale header into `sales`.
   *  2. Insert each line into `sale_items`.
   *  3. Deduct the sold quantity from `products.stock`.
   *  4. Append the full sale payload to `sync_queue` with `status = 'pending'`.
   *
   * Any failure rolls back the entire transaction, leaving the database in
   * the state it was in before the call.
   *
   * Once the transaction has committed, the call does not resolve until the
   * database has been flushed to its backing store. A resolved promise
   * therefore guarantees the sale is durable across a page reload or crash.
   *
   * @param saleData - Validated sale header and line-item data.
   * @returns The locally persisted sale header and all inserted line items.
   * @throws If a referenced product is not found, any DB constraint is
   * violated, or the local filesystem flush fails.
   */
  async createSale(saleData: CreateSaleInput): Promise<SaleWithItems> {
    const db = await getDb();

    const saleWithItems = await db.transaction(async (tx) => {
      // 1. Insert sale header
      const saleResult = await tx.query<SaleRow>(
        `INSERT INTO sales (
           subtotal, discount, total,
           payment_method, amount_paid, change_given, status
         ) VALUES ($1, $2, $3, $4, $5, $6, 'completed')
         RETURNING
           id,
           subtotal::float      AS subtotal,
           discount::float      AS discount,
           total::float         AS total,
           payment_method,
           amount_paid::float   AS amount_paid,
           change_given::float  AS change_given,
           status,
           created_at;`,
        [
          saleData.subtotal,
          saleData.discount,
          saleData.total,
          saleData.paymentMethod,
          saleData.amountPaid,
          saleData.changeGiven,
        ]
      );

      const sale = saleResult.rows[0];
      if (!sale) {
        throw new Error("Failed to insert sale header into the database.");
      }

      const insertedItems: SaleItemRow[] = [];

      for (const item of saleData.items) {
        // 2. Insert line item
        const itemResult = await tx.query<SaleItemRow>(
          `INSERT INTO sale_items (
             sale_id, product_id, product_name,
             quantity, unit_price, subtotal
           ) VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING
             id,
             sale_id,
             product_id,
             product_name,
             quantity::float    AS quantity,
             unit_price::float  AS unit_price,
             subtotal::float    AS subtotal;`,
          [
            sale.id,
            item.productId,
            item.productName,
            item.quantity,
            item.unitPrice,
            item.subtotal,
          ]
        );
        insertedItems.push(itemResult.rows[0]);

        // 3. Deduct stock — fails if product_id does not exist
        const stockResult = await tx.query(
          `UPDATE products
           SET stock = stock - $1, updated_at = CURRENT_TIMESTAMP
           WHERE id = $2
           RETURNING stock;`,
          [item.quantity, item.productId]
        );

        if (stockResult.rows.length === 0) {
          throw new Error(
            `Product "${item.productId}" not found; stock deduction aborted.`
          );
        }
      }

      // 4. Append to sync_queue outbox (same tx — atomicity preserved)
      const syncPayload = {
        sale,
        items: insertedItems,
        createdAt: new Date().toISOString(),
      };

      await tx.query(
        `INSERT INTO sync_queue (entity_type, entity_id, payload, status, attempts)
         VALUES ($1, $2, $3, 'pending', 0);`,
        ["sale", sale.id, JSON.stringify(syncPayload)]
      );

      return { sale, items: insertedItems };
    });

    // The transaction has committed; flush the virtual filesystem so the sale
    // survives a reload or crash before the caller reports success.
    await db.syncToFs();

    return saleWithItems;
  },

  /**
   * Returns all sales ordered by creation date descending.
   */
  async getSalesHistory(): Promise<SaleRow[]> {
    const db = await getDb();
    const res = await db.query<SaleRow>(`
      SELECT
        id,
        subtotal::float     AS subtotal,
        discount::float     AS discount,
        total::float        AS total,
        payment_method,
        amount_paid::float  AS amount_paid,
        change_given::float AS change_given,
        status,
        created_at
      FROM sales
      ORDER BY created_at DESC;
    `);
    return res.rows;
  },
};
