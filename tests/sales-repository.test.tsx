import { describe, it, expect, beforeEach } from "vitest";
import { getDb, resetDbCache } from "@/db/client";
import { initDatabase } from "@/db/init";
import { productsRepository } from "@/db/repositories/productsRepository";
import { salesRepository } from "@/db/repositories/salesRepository";

describe("PGlite IndexedDB Architecture and DAL Repositories", () => {
  beforeEach(async () => {
    resetDbCache();
    await initDatabase();
  }, 25000);

  it("should initialize schema and seed initial categories and products when database is empty", async () => {
    const products = await productsRepository.getAllProducts();
    const categories = await productsRepository.getAllCategories();

    expect(products.length).toBeGreaterThan(0);
    expect(categories.length).toBeGreaterThan(0);

    const firstProd = products[0];
    expect(firstProd).toHaveProperty("sku");
    expect(firstProd).toHaveProperty("price");
    expect(firstProd).toHaveProperty("stock");
    expect(firstProd).toHaveProperty("category_name");
  }, 20000);

  it("should search products by SKU and name via productsRepository", async () => {
    const all = await productsRepository.getAllProducts();
    const target = all[0];

    const foundBySku = await productsRepository.findProductBySku(target.sku);
    expect(foundBySku).not.toBeNull();
    expect(foundBySku?.id).toBe(target.id);

    const searchRes = await productsRepository.searchProducts(target.name.slice(0, 4));
    expect(searchRes.some((p) => p.id === target.id)).toBe(true);
  }, 20000);

  it("should execute an atomic sale transaction (sales, sale_items, stock update, sync_queue) via salesRepository.createSale", async () => {
    const products = await productsRepository.getAllProducts();
    const prod1 = products[0];
    const initialStock1 = prod1.stock;

    const salePayload = {
      subtotal: prod1.price * 2,
      discount: 0,
      total: prod1.price * 2,
      paymentMethod: "cash",
      amountPaid: prod1.price * 2 + 5,
      changeGiven: 5,
      items: [
        {
          productId: prod1.id,
          productName: prod1.name,
          quantity: 2,
          unitPrice: prod1.price,
          subtotal: prod1.price * 2,
        },
      ],
    };

    const result = await salesRepository.createSale(salePayload);

    // Verify sale header
    expect(result.sale).toHaveProperty("id");
    expect(result.sale.total).toBe(prod1.price * 2);
    expect(result.sale.payment_method).toBe("cash");
    expect(result.sale.status).toBe("completed");

    // Verify sale items
    expect(result.items.length).toBe(1);
    expect(result.items[0].product_id).toBe(prod1.id);
    expect(result.items[0].quantity).toBe(2);

    // Verify stock deduction in products table
    const updatedProd1 = await productsRepository.findProductBySku(prod1.sku);
    expect(updatedProd1?.stock).toBe(initialStock1 - 2);

    // Verify entry in sync_queue outbox table
    const db = await getDb();
    const syncRes = await db.query<{ id: string; entity_type: string; status: string }>(
      `SELECT * FROM sync_queue WHERE entity_id = $1;`,
      [result.sale.id]
    );

    expect(syncRes.rows.length).toBe(1);
    expect(syncRes.rows[0].entity_type).toBe("sale");
    expect(syncRes.rows[0].status).toBe("pending");
  }, 20000);
});
