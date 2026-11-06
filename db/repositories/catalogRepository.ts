import { getDb } from "../client";
import { ProductRow, CategoryRow } from "../types";

/**
 * Snapshot returned by {@link catalogRepository.loadCatalog}.
 * Callers that need both datasets should prefer this over two separate calls.
 */
export interface CatalogSnapshot {
  products: ProductRow[];
  categories: CategoryRow[];
}

/**
 * Repository for the **Catalog** aggregate: `categories` and `products`.
 *
 * Products belong to a store catalog and are always queried in the context of
 * their category. All write operations enforce the constraints declared in the
 * operative DDL (`db/init.ts`) and aligned with `db/schema/catalog.sql`.
 */
export const catalogRepository = {
  /**
   * Fetches all active products joined with their category information.
   */
  async getAllProducts(): Promise<ProductRow[]> {
    const db = await getDb();
    const res = await db.query<ProductRow>(`
      SELECT
        p.id,
        p.category_id,
        p.sku,
        p.name,
        p.description,
        p.price::float AS price,
        p.cost::float  AS cost,
        p.stock::float AS stock,
        p.is_active,
        p.created_at,
        p.updated_at,
        c.name  AS category_name,
        c.color AS category_color
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_active = TRUE
      ORDER BY p.name ASC;
    `);
    return res.rows;
  },

  /**
   * Searches active products by name or SKU, optionally filtered by category.
   *
   * @param searchQuery - Case-insensitive substring matched against name and SKU.
   * @param categoryId  - UUID of the category to restrict results to.
   *                      Pass `"all"` or omit to search across all categories.
   */
  async searchProducts(
    searchQuery?: string,
    categoryId?: string
  ): Promise<ProductRow[]> {
    const db = await getDb();
    let sql = `
      SELECT
        p.id,
        p.category_id,
        p.sku,
        p.name,
        p.description,
        p.price::float AS price,
        p.cost::float  AS cost,
        p.stock::float AS stock,
        p.is_active,
        p.created_at,
        p.updated_at,
        c.name  AS category_name,
        c.color AS category_color
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_active = TRUE
    `;
    const params: unknown[] = [];

    if (categoryId && categoryId !== "all") {
      params.push(categoryId);
      sql += ` AND p.category_id = $${params.length}`;
    }

    if (searchQuery && searchQuery.trim() !== "") {
      params.push(`%${searchQuery.trim().toLowerCase()}%`);
      sql += ` AND (LOWER(p.name) LIKE $${params.length} OR LOWER(p.sku) LIKE $${params.length})`;
    }

    sql += ` ORDER BY p.name ASC;`;

    const res = await db.query<ProductRow>(sql, params);
    return res.rows;
  },

  /**
   * Finds a single active product by its exact SKU or UUID.
   *
   * @returns The matching product row, or `null` if not found.
   */
  async findProductBySku(skuOrId: string): Promise<ProductRow | null> {
    const db = await getDb();
    const cleanQuery = skuOrId.trim();
    const res = await db.query<ProductRow>(
      `
      SELECT
        p.id,
        p.category_id,
        p.sku,
        p.name,
        p.description,
        p.price::float AS price,
        p.cost::float  AS cost,
        p.stock::float AS stock,
        p.is_active,
        p.created_at,
        p.updated_at,
        c.name  AS category_name,
        c.color AS category_color
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_active = TRUE
        AND (p.sku = $1 OR LOWER(p.sku) = LOWER($1) OR p.id::text = $1)
      LIMIT 1;
      `,
      [cleanQuery]
    );
    return res.rows[0] ?? null;
  },

  /**
   * Fetches all active categories ordered alphabetically.
   */
  async getAllCategories(): Promise<CategoryRow[]> {
    const db = await getDb();
    const res = await db.query<CategoryRow>(`
      SELECT id, name, color, is_active, created_at, updated_at
      FROM categories
      WHERE is_active = TRUE
      ORDER BY name ASC;
    `);
    return res.rows;
  },

  /**
   * Updates the stock level for a single product.
   *
   * Also updates `updated_at` to reflect the change timestamp, consistent
   * with the `trg_products_updated_at` trigger defined in `automation.sql`.
   *
   * @param productId - UUID of the product to update.
   * @param newStock  - New absolute stock value (must be ≥ 0 per schema CHECK).
   */
  async updateStock(productId: string, newStock: number): Promise<void> {
    const db = await getDb();
    await db.query(
      `UPDATE products
       SET stock = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2;`,
      [newStock, productId]
    );
  },

  /**
   * Fetches products and categories in a single parallel round-trip.
   *
   * Prefer this over calling {@link getAllProducts} and
   * {@link getAllCategories} separately when both datasets are needed.
   */
  async loadCatalog(): Promise<CatalogSnapshot> {
    const [products, categories] = await Promise.all([
      catalogRepository.getAllProducts(),
      catalogRepository.getAllCategories(),
    ]);
    return { products, categories };
  },
};
