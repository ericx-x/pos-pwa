import { getDb } from "../client";
import { ProductRow, CategoryRow } from "../types";

export interface CatalogSnapshot {
  products: ProductRow[];
  categories: CategoryRow[];
}

/**
 * Data Access Layer (DAL) for Products and Categories using PGlite.
 */
export const productsRepository = {
  /**
   * Fetches all active products joined with category information.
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
        p.price::float as price,
        p.cost::float as cost,
        p.stock::float as stock,
        p.is_active,
        p.created_at,
        p.updated_at,
        c.name as category_name,
        c.color as category_color
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_active = TRUE
      ORDER BY p.name ASC;
    `);
    return res.rows;
  },

  /**
   * Searches active products by SKU/barcode or name, optionally filtered by category.
   */
  async searchProducts(searchQuery?: string, categoryId?: string): Promise<ProductRow[]> {
    const db = await getDb();
    let sql = `
      SELECT 
        p.id,
        p.category_id,
        p.sku,
        p.name,
        p.description,
        p.price::float as price,
        p.cost::float as cost,
        p.stock::float as stock,
        p.is_active,
        p.created_at,
        p.updated_at,
        c.name as category_name,
        c.color as category_color
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_active = TRUE
    `;
    const params: any[] = [];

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
   * Finds a single active product by SKU or ID.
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
        p.price::float as price,
        p.cost::float as cost,
        p.stock::float as stock,
        p.is_active,
        p.created_at,
        p.updated_at,
        c.name as category_name,
        c.color as category_color
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.is_active = TRUE
        AND (p.sku = $1 OR LOWER(p.sku) = LOWER($1) OR p.id::text = $1)
      LIMIT 1;
    `,
      [cleanQuery]
    );

    return res.rows[0] || null;
  },

  /**
   * Fetches all active categories.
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
   * Updates product stock level in PGlite database.
   */
  async updateStock(productId: string, newStock: number): Promise<void> {
    const db = await getDb();
    await db.query(
      `UPDATE products SET stock = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2;`,
      [newStock, productId]
    );
  },

  /**
   * Fetches products and categories in a single parallel round-trip.
   *
   * Consumers that need both datasets (e.g. the initial catalog load in
   * {@link ProductProvider}) should prefer this helper over calling
   * {@link getAllProducts} and {@link getAllCategories} separately to avoid
   * issuing redundant sequential queries.
   */
  async loadCatalog(): Promise<CatalogSnapshot> {
    const [products, categories] = await Promise.all([
      productsRepository.getAllProducts(),
      productsRepository.getAllCategories(),
    ]);
    return { products, categories };
  },
};
