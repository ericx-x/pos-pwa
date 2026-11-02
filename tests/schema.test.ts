import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { citext } from "@electric-sql/pglite/contrib/citext";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp";

import { applySchema } from "@/db/schema/loader";

const EXTENSIONS = { citext, btree_gist, pgcrypto, uuid_ossp };

interface Seed {
  storeId: string;
  otherStoreId: string;
  otherCategoryId: string;
  cashierId: string;
  deviceId: string;
  productId: string;
  variantId: string;
  taxRateId: string;
}

let db: PGlite;
let seed: Seed;

/**
 * Creates an in-memory PGlite database with the full schema applied.
 */
async function createDatabase(): Promise<PGlite> {
  const instance = new PGlite({ extensions: EXTENSIONS });
  await instance.waitReady;
  await applySchema(instance);
  return instance;
}

/**
 * Seeds two stores with the minimum catalog needed to exercise sales and
 * tenant isolation.
 */
async function seedDatabase(target: PGlite): Promise<Seed> {
  const store = await target.query<{ id: string }>(
    `INSERT INTO stores (name, timezone, currency_code)
     VALUES ('Main', 'UTC', 'USD') RETURNING id`
  );
  const otherStore = await target.query<{ id: string }>(
    `INSERT INTO stores (name, timezone, currency_code)
     VALUES ('Other', 'UTC', 'USD') RETURNING id`
  );

  const category = await target.query<{ id: string }>(
    `INSERT INTO categories (store_id, name)
     VALUES ($1, 'General') RETURNING id`,
    [store.rows[0].id]
  );
  const otherCategory = await target.query<{ id: string }>(
    `INSERT INTO categories (store_id, name)
     VALUES ($1, 'General') RETURNING id`,
    [otherStore.rows[0].id]
  );

  const cashier = await target.query<{ id: string }>(
    `INSERT INTO users (store_id, full_name, role)
     VALUES ($1, 'Cashier', 'cashier') RETURNING id`,
    [store.rows[0].id]
  );
  const device = await target.query<{ id: string }>(
    `INSERT INTO devices (store_id, device_name, device_secret_hash)
     VALUES ($1, 'POS-1', 'secret') RETURNING id`,
    [store.rows[0].id]
  );

  const product = await target.query<{ id: string }>(
    `INSERT INTO products (store_id, category_id, name, barcode, sku)
     VALUES ($1, $2, 'Coffee', '123456', 'SKU-1') RETURNING id`,
    [store.rows[0].id, category.rows[0].id]
  );
  const variant = await target.query<{ id: string }>(
    `INSERT INTO product_variants
       (store_id, product_id, name, sku, barcode, cost_price, is_default)
     VALUES ($1, $2, 'Default', 'SKU-1-D', '123456-D', 5, TRUE)
     RETURNING id`,
    [store.rows[0].id, product.rows[0].id]
  );
  const taxRate = await target.query<{ id: string }>(
    `INSERT INTO tax_rates (store_id, name, rate_percent, is_inclusive)
     VALUES ($1, 'VAT', 10, FALSE) RETURNING id`,
    [store.rows[0].id]
  );

  await target.query(
    `INSERT INTO inventory_items (store_id, product_variant_id, quantity_on_hand)
     VALUES ($1, $2, 10)`,
    [store.rows[0].id, variant.rows[0].id]
  );

  return {
    storeId: store.rows[0].id,
    otherStoreId: otherStore.rows[0].id,
    otherCategoryId: otherCategory.rows[0].id,
    cashierId: cashier.rows[0].id,
    deviceId: device.rows[0].id,
    productId: product.rows[0].id,
    variantId: variant.rows[0].id,
    taxRateId: taxRate.rows[0].id,
  };
}

/**
 * Builds an offline sale payload matching the expected ingest shape.
 *
 * One line: 2 units at 10.00, no line discount, 10% exclusive VAT.
 * Subtotal 20.00, tax 2.00, total 22.00, cash tendered 30.00.
 */
function buildSalePayload(clientSaleId: string) {
  const clientItemId = crypto.randomUUID();
  const clientPaymentId = crypto.randomUUID();

  return {
    clientSaleId,
    clientItemId,
    clientPaymentId,
    args: [
      seed.storeId,
      seed.deviceId,
      clientSaleId,
      seed.cashierId,
      "USD",
      "2026-01-15T10:00:00Z",
      20,
      0,
      2,
      22,
      30,
    ],
    payload: {
      items: [
        {
          product_id: seed.productId,
          product_variant_id: seed.variantId,
          client_sale_item_id: clientItemId,
          item_name_snapshot: "Coffee",
          variant_name_snapshot: "Default",
          quantity: 2,
          unit_price_snapshot: 10,
          cost_price_snapshot: 5,
          discount_amount: 0,
          tax_amount: 2,
          line_total: 22,
          taxes: [
            {
              tax_rate_id: seed.taxRateId,
              tax_name_snapshot: "VAT",
              rate_percent_snapshot: 10,
              is_inclusive_snapshot: false,
              tax_amount: 2,
            },
          ],
        },
      ],
      discounts: [],
      payments: [
        {
          client_payment_id: clientPaymentId,
          payment_method: "cash",
          status: "captured",
          amount: 22,
          tendered_amount: 30,
          currency_code: "USD",
        },
      ],
    },
  };
}

/**
 * Invokes ingest_offline_sale inside a transaction.
 */
async function ingestSale(sale: ReturnType<typeof buildSalePayload>) {
  return db.transaction(async (tx) =>
    tx.query<{ sale_id: string; was_created: boolean }>(
      `SELECT * FROM ingest_offline_sale(
         $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12
       )`,
      [...sale.args, sale.payload]
    )
  );
}

beforeEach(async () => {
  db = await createDatabase();
  seed = await seedDatabase(db);
}, 30000);

afterEach(async () => {
  await db.close();
});

describe("POS schema", () => {
  it("applies the full schema in dependency order", async () => {
    const result = await db.query<{ count: number }>(
      `SELECT COUNT(*)::int AS count
       FROM information_schema.tables
       WHERE table_schema = 'public'`
    );

    expect(result.rows[0].count).toBeGreaterThan(10);
  });

  it("completes an offline sale, decrements inventory and queues outbox events", async () => {
    const sale = buildSalePayload(crypto.randomUUID());
    const result = await ingestSale(sale);

    expect(result.rows[0].was_created).toBe(true);
    const saleId = result.rows[0].sale_id;

    const header = (
      await db.query<{
        status: string;
        sale_number: number;
        amount_paid: string;
        change_due: string;
      }>(
        `SELECT status, sale_number, amount_paid::text, change_due::text
         FROM sales WHERE id = $1`,
        [saleId]
      )
    ).rows[0];

    expect(header.status).toBe("completed");
    expect(header.sale_number).toBe(1);
    expect(Number(header.amount_paid)).toBe(30);
    expect(Number(header.change_due)).toBe(8);

    const inventory = (
      await db.query<{ quantity_on_hand: string }>(
        `SELECT quantity_on_hand::text
         FROM inventory_items
         WHERE store_id = $1 AND product_variant_id = $2`,
        [seed.storeId, seed.variantId]
      )
    ).rows[0];
    expect(Number(inventory.quantity_on_hand)).toBe(8);

    const movements = (
      await db.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count
         FROM inventory_movements WHERE sale_id = $1`,
        [saleId]
      )
    ).rows[0];
    expect(movements.count).toBe(1);

    const outbox = await db.query<{ entity_type: string; count: number }>(
      `SELECT entity_type, COUNT(*)::int AS count
       FROM sync_outbox
       GROUP BY entity_type
       ORDER BY entity_type`
    );
    expect(outbox.rows).toEqual([
      { entity_type: "inventory_movement", count: 1 },
      { entity_type: "sale", count: 1 },
      { entity_type: "sale_payment", count: 1 },
    ]);
  });

  it("is idempotent when the same client sale is ingested twice", async () => {
    const sale = buildSalePayload(crypto.randomUUID());

    const first = await ingestSale(sale);
    const second = await ingestSale(sale);

    expect(first.rows[0].was_created).toBe(true);
    expect(second.rows[0].was_created).toBe(false);
    expect(second.rows[0].sale_id).toBe(first.rows[0].sale_id);

    const sales = (
      await db.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM sales`
      )
    ).rows[0];
    expect(sales.count).toBe(1);

    const inventory = (
      await db.query<{ quantity_on_hand: string }>(
        `SELECT quantity_on_hand::text FROM inventory_items
         WHERE store_id = $1 AND product_variant_id = $2`,
        [seed.storeId, seed.variantId]
      )
    ).rows[0];
    expect(Number(inventory.quantity_on_hand)).toBe(8);
  });

  it("rejects a sale whose amount_paid does not match tendered payments", async () => {
    const sale = buildSalePayload(crypto.randomUUID());
    sale.args[10] = 22; // amount_paid differs from the 30 tendered.

    await expect(ingestSale(sale)).rejects.toThrow(/amount_paid/);

    const sales = (
      await db.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM sales`
      )
    ).rows[0];
    expect(sales.count).toBe(0);
  });

  it("enforces multi-tenant foreign keys", async () => {
    await expect(
      db.query(
        `INSERT INTO products (store_id, category_id, name)
         VALUES ($1, $2, 'Cross tenant')`,
        [seed.storeId, seed.otherCategoryId]
      )
    ).rejects.toThrow(/foreign key/i);
  });

  it("rejects duplicate barcodes within a store but allows them across stores", async () => {
    await expect(
      db.query(
        `INSERT INTO products (store_id, name, barcode)
         VALUES ($1, 'Duplicate', '123456')`,
        [seed.storeId]
      )
    ).rejects.toThrow(/duplicate key|unique/i);

    await expect(
      db.query(
        `INSERT INTO products (store_id, name, barcode)
         VALUES ($1, 'Same code other store', '123456')`,
        [seed.otherStoreId]
      )
    ).resolves.toBeDefined();
  });

  it("rejects overlapping price ranges for the same variant", async () => {
    await db.query(
      `INSERT INTO product_prices (product_variant_id, price, valid_from)
       VALUES ($1, 10, '2026-01-01T00:00:00Z')`,
      [seed.variantId]
    );

    await expect(
      db.query(
        `INSERT INTO product_prices (product_variant_id, price, valid_from)
         VALUES ($1, 12, '2026-01-15T00:00:00Z')`,
        [seed.variantId]
      )
    ).rejects.toThrow(/conflict|exclusion/i);
  });

  it("leases sync events to a worker and reclaims stale leases", async () => {
    const sale = buildSalePayload(crypto.randomUUID());
    const result = await ingestSale(sale);
    const saleId = result.rows[0].sale_id;

    const total = (
      await db.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM sync_outbox`
      )
    ).rows[0];
    expect(total.count).toBe(3);

    const claimed = await db.query<{ outbox_id: string }>(
      `SELECT outbox_id FROM claim_sync_events(25, 'worker-1', 60)`
    );
    expect(claimed.rows).toHaveLength(3);

    await expect(
      db.query(`SELECT complete_sync_event($1, 'worker-2')`, [
        claimed.rows[0].outbox_id,
      ])
    ).rejects.toThrow(/not owned by worker/);

    await db.query(
      `UPDATE sync_outbox SET locked_until = now() - INTERVAL '1 minute'`
    );

    const reclaimed = await db.query<{ outbox_id: string }>(
      `SELECT outbox_id FROM claim_sync_events(25, 'worker-2', 60)`
    );
    expect(reclaimed.rows).toHaveLength(3);

    for (const row of reclaimed.rows) {
      await db.query(`SELECT complete_sync_event($1, 'worker-2')`, [
        row.outbox_id,
      ]);
    }

    const synced = (
      await db.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM sync_outbox WHERE status = 'synced'`
      )
    ).rows[0];
    expect(synced.count).toBe(3);

    const saleEvent = (
      await db.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM sync_outbox
         WHERE entity_type = 'sale' AND entity_id = $1`,
        [saleId]
      )
    ).rows[0];
    expect(saleEvent.count).toBe(1);
  });
});
