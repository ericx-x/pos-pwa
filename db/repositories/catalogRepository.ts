import { getDb } from "../client";
import { CASHIER_ID, STORE_ID } from "../constants";
import type { CategoryRow, ProductRow } from "../types";

export interface CatalogSnapshot {
  products: ProductRow[];
  categories: CategoryRow[];
}

const PRODUCT_SELECT = `
  SELECT
    p.id,
    p.category_id,
    p.name,
    p.description,
    p.barcode,
    p.sku,
    p.is_active,
    p.created_at,
    p.updated_at,
    v.id AS variant_id,
    v.name AS variant_name,
    v.barcode AS variant_barcode,
    v.sku AS variant_sku,
    v.cost_price::float AS cost_price,
    pp.price::float AS price,
    COALESCE(ii.quantity_on_hand, 0)::float AS stock,
    COALESCE(ii.reorder_point, 10)::float AS reorder_point,
    c.name AS category_name,
    c.color AS category_color
  FROM products p
  INNER JOIN product_variants v
    ON v.product_id = p.id
   AND v.store_id = p.store_id
   AND v.is_default = TRUE
   AND v.is_active = TRUE
  LEFT JOIN LATERAL (
    SELECT price
    FROM product_prices
    WHERE product_variant_id = v.id
      AND valid_from <= now()
      AND (valid_to IS NULL OR valid_to > now())
    ORDER BY valid_from DESC
    LIMIT 1
  ) pp ON TRUE
  LEFT JOIN inventory_items ii
    ON ii.store_id = p.store_id
   AND ii.product_variant_id = v.id
  LEFT JOIN categories c ON c.id = p.category_id
`;

/**
 * Repository for the catalog aggregate: products, variants, prices, inventory,
 * and categories. Implements the canonical schema under db/schema/.
 */
export const catalogRepository = {
  /**
   * Loads active products with their default variant, current price, stock,
   * and category metadata.
   */
  async getAllProducts(): Promise<ProductRow[]> {
    const db = await getDb();
    const result = await db.query<ProductRow>(
      `${PRODUCT_SELECT}
       WHERE p.store_id = $1 AND p.is_active = TRUE
       ORDER BY p.name ASC;`,
      [STORE_ID]
    );
    return result.rows;
  },

  /**
   * Searches active products by name, SKU, or barcode.
   */
  async searchProducts(searchQuery?: string, categoryId?: string): Promise<ProductRow[]> {
    const db = await getDb();
    const params: unknown[] = [STORE_ID];
    let sql = `${PRODUCT_SELECT} WHERE p.store_id = $1 AND p.is_active = TRUE`;

    if (categoryId && categoryId !== "all") {
      params.push(categoryId);
      sql += ` AND p.category_id = $${params.length}`;
    }

    if (searchQuery && searchQuery.trim() !== "") {
      params.push(`%${searchQuery.trim().toLowerCase()}%`);
      const ref = `$${params.length}`;
      sql += ` AND (
        LOWER(p.name) LIKE ${ref}
        OR LOWER(COALESCE(v.sku, p.sku, '')) LIKE ${ref}
        OR LOWER(COALESCE(v.barcode, p.barcode, '')) LIKE ${ref}
      )`;
    }

    const result = await db.query<ProductRow>(`${sql} ORDER BY p.name ASC;`, params);
    return result.rows;
  },

  /**
   * Loads all active categories for the local store.
   */
  async getAllCategories(): Promise<CategoryRow[]> {
    const db = await getDb();
    const result = await db.query<CategoryRow>(
      `SELECT id, name, color, is_active, created_at, updated_at
       FROM categories
       WHERE store_id = $1 AND is_active = TRUE
       ORDER BY name ASC;`,
      [STORE_ID]
    );
    return result.rows;
  },

  /**
   * Loads products and categories in parallel.
   */
  async loadCatalog(): Promise<CatalogSnapshot> {
    const [products, categories] = await Promise.all([
      catalogRepository.getAllProducts(),
      catalogRepository.getAllCategories(),
    ]);
    return { products, categories };
  },

  /**
   * Sets absolute stock for a default variant and records an auditable
   * inventory movement in the same transaction.
   */
  async updateStock(productId: string, newStock: number): Promise<void> {
    const db = await getDb();

    await db.transaction(async (tx) => {
      const targetResult = await tx.query<{
        variant_id: string;
        current_stock: number;
      }>(
        `SELECT v.id AS variant_id,
                COALESCE(ii.quantity_on_hand, 0)::float AS current_stock
         FROM products p
         INNER JOIN product_variants v
           ON v.product_id = p.id
          AND v.store_id = p.store_id
          AND v.is_default = TRUE
         LEFT JOIN inventory_items ii
           ON ii.store_id = p.store_id
          AND ii.product_variant_id = v.id
         WHERE p.id = $1 AND p.store_id = $2
         LIMIT 1;`,
        [productId, STORE_ID]
      );

      const target = targetResult.rows[0];
      if (!target) {
        throw new Error(`Product "${productId}" was not found in the local catalog.`);
      }

      const currentStock = Number(target.current_stock);
      const nextStock = Math.max(0, newStock);
      const delta = nextStock - currentStock;

      await tx.query(
        `INSERT INTO inventory_items (
           store_id, product_variant_id, quantity_on_hand, reorder_point
         ) VALUES ($1, $2, $3, 10)
         ON CONFLICT (store_id, product_variant_id)
         DO UPDATE SET quantity_on_hand = $3;`,
        [STORE_ID, target.variant_id, nextStock]
      );

      if (delta !== 0) {
        await tx.query(
          `INSERT INTO inventory_movements (
             store_id, product_variant_id, created_by, reason,
             quantity_delta, quantity_after, client_movement_id, occurred_at
           ) VALUES ($1, $2, $3, 'manual_adjustment', $4, $5, gen_random_uuid(), now());`,
          [STORE_ID, target.variant_id, CASHIER_ID, delta, nextStock]
        );
      }
    });

    await db.syncToFs();
  },
};
