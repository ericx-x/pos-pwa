import { getDb } from "../client";
import { CreateSaleInput, SaleRow, SaleItemRow, SyncQueueRow } from "../types";

export interface SaleWithItems {
  sale: SaleRow;
  items: SaleItemRow[];
}

/**
 * Data Access Layer (DAL) for Sales, Line Items, and Sync Queue using PGlite transactions.
 */
export const salesRepository = {
  /**
   * Creates a new sale record inside an ATOMIC SQL TRANSACTION.
   * Steps:
   *  a. BEGIN
   *  b. Insert record into `sales`.
   *  c. Insert line items into `sale_items`.
   *  d. Deduct product stock (`UPDATE products SET stock = stock - quantity WHERE id = product_id`).
   *  e. Insert complete sale payload into `sync_queue` outbox with status = 'pending'.
   *  f. COMMIT (ROLLBACK on any failure).
   */
  async createSale(saleData: CreateSaleInput): Promise<SaleWithItems> {
    const db = await getDb();

    // Execute within an atomic PGlite transaction
    return await db.transaction(async (tx) => {
      try {
        // b. Insert record into `sales`
        const saleResult = await tx.query<SaleRow>(
          `
          INSERT INTO sales (
            subtotal,
            discount,
            total,
            payment_method,
            amount_paid,
            change_given,
            status
          ) VALUES ($1, $2, $3, $4, $5, $6, 'completed')
          RETURNING 
            id,
            subtotal::float as subtotal,
            discount::float as discount,
            total::float as total,
            payment_method,
            amount_paid::float as amount_paid,
            change_given::float as change_given,
            status,
            created_at;
        `,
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
          throw new Error("Failed to insert sale header into database.");
        }

        const insertedItems: SaleItemRow[] = [];

        // c. Insert items into `sale_items` & d. Deduct stock in `products`
        for (const item of saleData.items) {
          // c. Insert item
          const itemResult = await tx.query<SaleItemRow>(
            `
            INSERT INTO sale_items (
              sale_id,
              product_id,
              product_name,
              quantity,
              unit_price,
              subtotal
            ) VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING 
              id,
              sale_id,
              product_id,
              product_name,
              quantity::float as quantity,
              unit_price::float as unit_price,
              subtotal::float as subtotal;
          `,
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

          // d. Deduct stock in `products`
          const updateStockRes = await tx.query(
            `
            UPDATE products 
            SET stock = stock - $1, 
                updated_at = CURRENT_TIMESTAMP 
            WHERE id = $2
            RETURNING stock;
          `,
            [item.quantity, item.productId]
          );

          if (updateStockRes.rows.length === 0) {
            throw new Error(`Product ID "${item.productId}" not found in database for stock deduction.`);
          }
        }

        // e. Insert complete sale payload into `sync_queue` outbox with status = 'pending'
        const syncPayload = {
          sale,
          items: insertedItems,
          createdAt: new Date().toISOString(),
        };

        await tx.query(
          `
          INSERT INTO sync_queue (
            entity_type,
            entity_id,
            payload,
            status,
            attempts
          ) VALUES ($1, $2, $3, 'pending', 0);
        `,
          ['sale', sale.id, JSON.stringify(syncPayload)]
        );

        // f. Transaction commits automatically on return
        return {
          sale,
          items: insertedItems,
        };
      } catch (error) {
        // PGlite transaction automatically issues ROLLBACK when callback throws
        console.error("Sale Transaction Error - Rollback Executed:", error);
        throw error;
      }
    });
  },

  /**
   * Fetches sales history with item count.
   */
  async getSalesHistory(): Promise<SaleRow[]> {
    const db = await getDb();
    const res = await db.query<SaleRow>(`
      SELECT 
        id,
        subtotal::float as subtotal,
        discount::float as discount,
        total::float as total,
        payment_method,
        amount_paid::float as amount_paid,
        change_given::float as change_given,
        status,
        created_at
      FROM sales
      ORDER BY created_at DESC;
    `);
    return res.rows;
  },
};
