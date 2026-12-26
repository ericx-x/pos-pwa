import { getDb } from "../client";
import {
  CASHIER_ID,
  DEVICE_ID,
  STORE_CURRENCY,
  STORE_ID,
} from "../constants";
import { toDatabasePaymentMethod } from "../mappers";
import type {
  CreateSaleInput,
  SaleItemRow,
  SaleRow,
  SaleWithItems,
} from "../types";

interface IngestResultRow {
  sale_id: string;
  was_created: boolean;
}

/**
 * Repository for the sales aggregate. Sales are written through the canonical
 * `ingest_offline_sale` database function, which inserts the sale, items,
 * taxes, payment, deducts inventory, allocates a receipt number, and enqueues
 * outbox events atomically.
 */
export const salesRepository = {
  /**
   * Persists a completed sale inside a single transaction and flushes PGlite
   * to IndexedDB before resolving.
   */
  async createSale(saleData: CreateSaleInput): Promise<SaleWithItems> {
    const db = await getDb();
    const now = new Date().toISOString();
    const clientSaleId = crypto.randomUUID();

    const payload = {
      items: saleData.items.map((item) => ({
        product_id: item.productId,
        product_variant_id: item.variantId,
        client_sale_item_id: crypto.randomUUID(),
        item_name_snapshot: item.productName,
        variant_name_snapshot: "Default",
        quantity: item.quantity,
        unit_price_snapshot: item.unitPrice,
        cost_price_snapshot: item.costPrice,
        discount_amount: item.discountAmount,
        tax_amount: item.taxAmount,
        line_total: item.lineTotal,
        taxes: item.taxRateId
          ? [
              {
                tax_rate_id: item.taxRateId,
                tax_name_snapshot: item.taxRateName || "Sales Tax",
                rate_percent_snapshot: item.taxRatePercent,
                is_inclusive_snapshot: item.taxIsInclusive,
                tax_amount: item.taxAmount,
              },
            ]
          : [],
      })),
      discounts: [],
      payments: [
        {
          client_payment_id: crypto.randomUUID(),
          payment_method: toDatabasePaymentMethod(saleData.paymentMethod),
          status: "captured",
          amount: saleData.total,
          tendered_amount: saleData.amountPaid,
          currency_code: STORE_CURRENCY,
          processed_at: now,
          client_created_at: now,
        },
      ],
    };

    const saleId = await db.transaction(async (tx) => {
      const result = await tx.query<IngestResultRow>(
        `SELECT * FROM ingest_offline_sale(
           $1, $2, $3, $4, $5, $6,
           $7, $8, $9, $10, $11, $12::jsonb
         );`,
        [
          STORE_ID,
          DEVICE_ID,
          clientSaleId,
          CASHIER_ID,
          STORE_CURRENCY,
          now,
          saleData.subtotal,
          saleData.discount,
          saleData.tax,
          saleData.total,
          saleData.amountPaid,
          JSON.stringify(payload),
        ]
      );

      const row = result.rows[0];
      if (!row) {
        throw new Error("The sale transaction did not return a sale identifier.");
      }
      return row.sale_id;
    });

    await db.syncToFs();

    const created = await salesRepository.getSaleWithItems(saleId);
    if (!created) {
      throw new Error("The completed sale could not be reloaded from local storage.");
    }
    return created;
  },

  /**
   * Loads one sale with its line items and primary payment method.
   */
  async getSaleWithItems(saleId: string): Promise<SaleWithItems | null> {
    const db = await getDb();
    const saleResult = await db.query<SaleRow>(
      `SELECT
         s.id,
         s.sale_number,
         s.status,
         s.subtotal::float AS subtotal,
         s.discount_total::float AS discount_total,
         s.tax_total::float AS tax_total,
         s.total::float AS total,
         s.amount_paid::float AS amount_paid,
         s.change_due::float AS change_due,
         s.currency_code,
         s.customer_name,
         u.full_name AS cashier_name,
         s.completed_at,
         s.created_at
       FROM sales s
       INNER JOIN users u ON u.id = s.cashier_id
       WHERE s.id = $1 AND s.store_id = $2
       LIMIT 1;`,
      [saleId, STORE_ID]
    );

    const sale = saleResult.rows[0];
    if (!sale) return null;

    const [items, payment] = await Promise.all([
      db.query<SaleItemRow>(
        `SELECT
           si.id,
           si.sale_id,
           si.product_id,
           si.product_variant_id,
           si.item_name_snapshot,
           si.quantity::float AS quantity,
           si.unit_price_snapshot::float AS unit_price_snapshot,
           si.discount_amount::float AS discount_amount,
           si.tax_amount::float AS tax_amount,
           si.line_total::float AS line_total
         FROM sale_items si
         WHERE si.sale_id = $1 AND si.store_id = $2
         ORDER BY si.created_at ASC;`,
        [sale.id, STORE_ID]
      ),
      db.query<{ payment_method: string }>(
        `SELECT payment_method
         FROM sale_payments
         WHERE sale_id = $1 AND store_id = $2
         ORDER BY created_at ASC
         LIMIT 1;`,
        [sale.id, STORE_ID]
      ),
    ]);

    return {
      sale,
      items: items.rows,
      paymentMethod: payment.rows[0]?.payment_method || "cash",
    };
  },

  /**
   * Returns completed sales with their line items, newest first.
   */
  async getSalesWithItems(): Promise<SaleWithItems[]> {
    const db = await getDb();
    const salesResult = await db.query<SaleRow>(
      `SELECT
         s.id,
         s.sale_number,
         s.status,
         s.subtotal::float AS subtotal,
         s.discount_total::float AS discount_total,
         s.tax_total::float AS tax_total,
         s.total::float AS total,
         s.amount_paid::float AS amount_paid,
         s.change_due::float AS change_due,
         s.currency_code,
         s.customer_name,
         u.full_name AS cashier_name,
         s.completed_at,
         s.created_at
       FROM sales s
       INNER JOIN users u ON u.id = s.cashier_id
       WHERE s.store_id = $1 AND s.status = 'completed'
       ORDER BY s.completed_at DESC NULLS LAST, s.created_at DESC;`,
      [STORE_ID]
    );

    const sales = salesResult.rows;
    if (sales.length === 0) return [];

    const [itemsResult, paymentsResult] = await Promise.all([
      db.query<SaleItemRow>(
        `SELECT
           si.id,
           si.sale_id,
           si.product_id,
           si.product_variant_id,
           si.item_name_snapshot,
           si.quantity::float AS quantity,
           si.unit_price_snapshot::float AS unit_price_snapshot,
           si.discount_amount::float AS discount_amount,
           si.tax_amount::float AS tax_amount,
           si.line_total::float AS line_total
         FROM sale_items si
         WHERE si.store_id = $1
         ORDER BY si.created_at ASC;`,
        [STORE_ID]
      ),
      db.query<{ sale_id: string; payment_method: string }>(
        `SELECT sale_id, payment_method
         FROM sale_payments
         WHERE store_id = $1
         ORDER BY created_at ASC;`,
        [STORE_ID]
      ),
    ]);

    const itemsBySale = new Map<string, SaleItemRow[]>();
    for (const item of itemsResult.rows) {
      const list = itemsBySale.get(item.sale_id) || [];
      list.push(item);
      itemsBySale.set(item.sale_id, list);
    }

    const paymentBySale = new Map<string, string>();
    for (const payment of paymentsResult.rows) {
      if (!paymentBySale.has(payment.sale_id)) {
        paymentBySale.set(payment.sale_id, payment.payment_method);
      }
    }

    return sales.map((sale) => ({
      sale,
      items: itemsBySale.get(sale.id) || [],
      paymentMethod: paymentBySale.get(sale.id) || "cash",
    }));
  },

  /**
   * Returns aggregate collected amounts by payment method for completed sales.
   */
  async getPaymentTotals(): Promise<Record<string, number>> {
    const db = await getDb();
    const result = await db.query<{ payment_method: string; total: number }>(
      `SELECT sp.payment_method, COALESCE(SUM(sp.amount), 0)::float AS total
       FROM sale_payments sp
       INNER JOIN sales s ON s.id = sp.sale_id
       WHERE sp.store_id = $1 AND s.status = 'completed'
       GROUP BY sp.payment_method;`,
      [STORE_ID]
    );

    return result.rows.reduce<Record<string, number>>((totals, row) => {
      totals[row.payment_method] = Number(row.total);
      return totals;
    }, {});
  },
};
