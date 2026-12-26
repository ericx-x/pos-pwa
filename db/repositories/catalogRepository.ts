import type { Transaction } from "@electric-sql/pglite";
import { getDb } from "../client";
import { STORE_ID } from "../constants";
import type {
  CategoryInput,
  CategoryRow,
  CreateProductInput,
  ProductInput,
  ProductRow,
  TaxRateRow,
} from "../types";
import { enqueueOutboxEvent } from "./outbox";

export interface CatalogSnapshot {
  products: ProductRow[];
  categories: CategoryRow[];
  taxRates: TaxRateRow[];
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
    c.color AS category_color,
    tr.id AS tax_rate_id,
    tr.name AS tax_rate_name,
    tr.rate_percent::float AS tax_rate_percent,
    tr.is_inclusive AS tax_is_inclusive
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
  LEFT JOIN LATERAL (
    SELECT tr_inner.id, tr_inner.name, tr_inner.rate_percent, tr_inner.is_inclusive
    FROM product_tax_rates ptr
    INNER JOIN tax_rates tr_inner
      ON tr_inner.id = ptr.tax_rate_id
     AND tr_inner.store_id = ptr.store_id
    WHERE ptr.store_id = p.store_id
      AND ptr.product_variant_id = v.id
      AND tr_inner.is_active = TRUE
    ORDER BY tr_inner.rate_percent DESC, tr_inner.name ASC
    LIMIT 1
  ) tr ON TRUE
`;

/**
 * Normalizes optional text fields to trimmed values or null.
 */
function normalizeOptional(value: string | null | undefined): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

/**
 * Validates a non-negative monetary or quantity value.
 */
function assertNonNegative(value: number, field: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${field} must be a non-negative number.`);
  }
}

/**
 * Ensures an SKU and barcode are not already used by another product or
 * variant in the store, using case-insensitive comparison for a clear message.
 */
async function assertUniqueProductIdentity(
  tx: Transaction,
  sku: string | null,
  barcode: string | null,
  excludeProductId?: string
): Promise<void> {
  if (sku) {
    const params: unknown[] = [STORE_ID, sku];
    let exclusion = "";

    if (excludeProductId) {
      params.push(excludeProductId);
      exclusion = ` AND id <> $3`;
    }

    const productConflict = await tx.query<{ id: string }>(
      `SELECT id FROM products
       WHERE store_id = $1 AND LOWER(sku) = LOWER($2)${exclusion}
       LIMIT 1;`,
      params
    );
    if (productConflict.rows[0]) {
      throw new Error(`SKU "${sku}" is already used by another product.`);
    }

    const variantParams: unknown[] = [STORE_ID, sku];
    let variantExclusion = "";
    if (excludeProductId) {
      variantParams.push(excludeProductId);
      variantExclusion = ` AND product_id <> $3`;
    }

    const variantConflict = await tx.query<{ id: string }>(
      `SELECT id FROM product_variants
       WHERE store_id = $1 AND LOWER(sku) = LOWER($2)${variantExclusion}
       LIMIT 1;`,
      variantParams
    );
    if (variantConflict.rows[0]) {
      throw new Error(`SKU "${sku}" is already used by another variant.`);
    }
  }

  if (barcode) {
    const params: unknown[] = [STORE_ID, barcode];
    let exclusion = "";

    if (excludeProductId) {
      params.push(excludeProductId);
      exclusion = ` AND id <> $3`;
    }

    const productConflict = await tx.query<{ id: string }>(
      `SELECT id FROM products
       WHERE store_id = $1 AND LOWER(barcode) = LOWER($2)${exclusion}
       LIMIT 1;`,
      params
    );
    if (productConflict.rows[0]) {
      throw new Error(`Barcode "${barcode}" is already used by another product.`);
    }

    const variantParams: unknown[] = [STORE_ID, barcode];
    let variantExclusion = "";
    if (excludeProductId) {
      variantParams.push(excludeProductId);
      variantExclusion = ` AND product_id <> $3`;
    }

    const variantConflict = await tx.query<{ id: string }>(
      `SELECT id FROM product_variants
       WHERE store_id = $1 AND LOWER(barcode) = LOWER($2)${variantExclusion}
       LIMIT 1;`,
      variantParams
    );
    if (variantConflict.rows[0]) {
      throw new Error(`Barcode "${barcode}" is already used by another variant.`);
    }
  }
}

/**
 * Ensures a category belongs to the store and is active.
 */
async function assertCategory(
  tx: Transaction,
  categoryId: string | null
): Promise<void> {
  if (!categoryId) return;

  const result = await tx.query<{ id: string }>(
    `SELECT id FROM categories
     WHERE id = $1 AND store_id = $2 AND is_active = TRUE
     LIMIT 1;`,
    [categoryId, STORE_ID]
  );
  if (!result.rows[0]) {
    throw new Error("The selected category does not exist or is inactive.");
  }
}

/**
 * Ensures a tax rate belongs to the store and is active.
 */
async function assertTaxRate(
  tx: Transaction,
  taxRateId: string | null
): Promise<void> {
  if (!taxRateId) return;

  const result = await tx.query<{ id: string }>(
    `SELECT id FROM tax_rates
     WHERE id = $1 AND store_id = $2 AND is_active = TRUE
     LIMIT 1;`,
    [taxRateId, STORE_ID]
  );
  if (!result.rows[0]) {
    throw new Error("The selected tax rate does not exist or is inactive.");
  }
}

/**
 * Validates shared product input fields before opening a transaction.
 */
function validateProductInput(input: ProductInput): {
  name: string;
  description: string | null;
  sku: string | null;
  barcode: string | null;
} {
  const name = input.name.trim();
  if (!name) {
    throw new Error("Product name is required.");
  }

  assertNonNegative(input.price, "Price");
  assertNonNegative(input.costPrice, "Cost");
  assertNonNegative(input.reorderPoint, "Reorder point");

  return {
    name,
    description: normalizeOptional(input.description),
    sku: normalizeOptional(input.sku),
    barcode: normalizeOptional(input.barcode),
  };
}

/**
 * Repository for the catalog aggregate: products, variants, prices, inventory,
 * and categories. Implements the canonical schema under db/schema/.
 */
export const catalogRepository = {
  /**
   * Loads active products with their default variant, current price, stock,
   * tax rate, and category metadata.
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
   * Loads active tax rates available for product assignment.
   */
  async getTaxRates(): Promise<TaxRateRow[]> {
    const db = await getDb();
    const result = await db.query<TaxRateRow>(
      `SELECT id, name, rate_percent::float AS rate_percent, is_inclusive
       FROM tax_rates
       WHERE store_id = $1 AND is_active = TRUE
       ORDER BY rate_percent DESC, name ASC;`,
      [STORE_ID]
    );
    return result.rows;
  },

  /**
   * Loads products, categories, and tax rates in parallel.
   */
  async loadCatalog(): Promise<CatalogSnapshot> {
    const [products, categories, taxRates] = await Promise.all([
      catalogRepository.getAllProducts(),
      catalogRepository.getAllCategories(),
      catalogRepository.getTaxRates(),
    ]);
    return { products, categories, taxRates };
  },

  /**
   * Creates a product with its default variant, initial price, inventory row,
   * tax assignment, and transactional outbox events.
   */
  async createProduct(input: CreateProductInput): Promise<string> {
    const { name, description, sku, barcode } = validateProductInput(input);
    assertNonNegative(input.initialStock, "Initial stock");

    const db = await getDb();
    const productId = crypto.randomUUID();
    const variantId = crypto.randomUUID();
    const now = new Date().toISOString();

    await db.transaction(async (tx) => {
      await assertUniqueProductIdentity(tx, sku, barcode);
      await assertCategory(tx, input.categoryId);
      await assertTaxRate(tx, input.taxRateId);

      await tx.query(
        `INSERT INTO products (
           id, store_id, category_id, client_product_id,
           name, description, barcode, sku, is_active, track_inventory
         ) VALUES ($1, $2, $3, $1, $4, $5, $6, $7, TRUE, TRUE);`,
        [productId, STORE_ID, input.categoryId, name, description, barcode, sku]
      );

      await tx.query(
        `INSERT INTO product_variants (
           id, store_id, product_id, client_variant_id,
           name, sku, barcode, cost_price, is_default, is_active
         ) VALUES ($1, $2, $3, $1, 'Default', $4, $5, $6, TRUE, TRUE);`,
        [variantId, STORE_ID, productId, sku, barcode, input.costPrice]
      );

      await tx.query(
        `INSERT INTO product_prices (product_variant_id, price, valid_from)
         VALUES ($1, $2, now());`,
        [variantId, input.price]
      );

      await tx.query(
        `INSERT INTO inventory_items (
           store_id, product_variant_id, quantity_on_hand, reorder_point
         ) VALUES ($1, $2, $3, $4);`,
        [STORE_ID, variantId, input.initialStock, input.reorderPoint]
      );

      if (input.taxRateId) {
        await tx.query(
          `INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
           VALUES ($1, $2, $3);`,
          [STORE_ID, variantId, input.taxRateId]
        );
      }

      let movementId: string | null = null;
      if (input.initialStock > 0) {
        movementId = crypto.randomUUID();

        await tx.query(
          `INSERT INTO inventory_movements (
             id, store_id, product_variant_id, created_by, reason,
             quantity_delta, quantity_after, unit_cost, notes,
             client_movement_id, occurred_at
           ) VALUES (
             $1, $2, $3, (SELECT id FROM users WHERE store_id = $2 AND is_active = TRUE ORDER BY created_at LIMIT 1),
             'initial_stock', $4, $5, $6, 'Initial stock', $7, $8
           );`,
          [
            movementId,
            STORE_ID,
            variantId,
            input.initialStock,
            input.initialStock,
            input.costPrice,
            crypto.randomUUID(),
            now,
          ]
        );
      }

      await enqueueOutboxEvent(tx, {
        entityType: "product",
        entityId: productId,
        operation: "create",
        payload: {
          product_id: productId,
          store_id: STORE_ID,
          category_id: input.categoryId,
          name,
          description,
          sku,
          barcode,
          is_active: true,
          price: input.price,
          tax_rate_id: input.taxRateId,
        },
      });

      await enqueueOutboxEvent(tx, {
        entityType: "product_variant",
        entityId: variantId,
        operation: "create",
        payload: {
          variant_id: variantId,
          product_id: productId,
          store_id: STORE_ID,
          name: "Default",
          sku,
          barcode,
          cost_price: input.costPrice,
          is_default: true,
          is_active: true,
        },
      });

      if (movementId) {
        await enqueueOutboxEvent(tx, {
          entityType: "inventory_movement",
          entityId: movementId,
          operation: "create",
          payload: {
            movement_id: movementId,
            store_id: STORE_ID,
            product_variant_id: variantId,
            reason: "initial_stock",
            quantity_delta: input.initialStock,
            quantity_after: input.initialStock,
            unit_cost: input.costPrice,
            notes: "Initial stock",
            occurred_at: now,
          },
        });
      }
    });

    await db.syncToFs();
    return productId;
  },

  /**
   * Updates a product, its default variant, reorder point, tax assignment,
   * and appends a new price history row when the price changes.
   */
  async updateProduct(productId: string, input: ProductInput): Promise<void> {
    const { name, description, sku, barcode } = validateProductInput(input);

    const db = await getDb();
    const now = new Date().toISOString();

    await db.transaction(async (tx) => {
      const targetResult = await tx.query<{
        product_id: string;
        variant_id: string;
        current_price: number;
      }>(
        `SELECT
           p.id AS product_id,
           v.id AS variant_id,
           COALESCE((
             SELECT pp.price::float
             FROM product_prices pp
             WHERE pp.product_variant_id = v.id
               AND pp.valid_from <= now()
               AND (pp.valid_to IS NULL OR pp.valid_to > now())
             ORDER BY pp.valid_from DESC
             LIMIT 1
           ), 0)::float AS current_price
         FROM products p
         INNER JOIN product_variants v
           ON v.product_id = p.id
          AND v.store_id = p.store_id
          AND v.is_default = TRUE
         WHERE p.id = $1 AND p.store_id = $2 AND p.is_active = TRUE
         LIMIT 1;`,
        [productId, STORE_ID]
      );

      const target = targetResult.rows[0];
      if (!target) {
        throw new Error(`Product "${productId}" was not found or is inactive.`);
      }

      await assertUniqueProductIdentity(tx, sku, barcode, productId);
      await assertCategory(tx, input.categoryId);
      await assertTaxRate(tx, input.taxRateId);

      await tx.query(
        `UPDATE products
         SET category_id = $3,
             name = $4,
             description = $5,
             barcode = $6,
             sku = $7,
             updated_at = now()
         WHERE id = $1 AND store_id = $2;`,
        [productId, STORE_ID, input.categoryId, name, description, barcode, sku]
      );

      await tx.query(
        `UPDATE product_variants
         SET sku = $3,
             barcode = $4,
             cost_price = $5,
             updated_at = now()
         WHERE id = $1 AND store_id = $2;`,
        [target.variant_id, STORE_ID, sku, barcode, input.costPrice]
      );

      if (Math.abs(Number(target.current_price) - input.price) > 0.0001) {
        await tx.query(
          `UPDATE product_prices
           SET valid_to = now()
           WHERE product_variant_id = $1 AND valid_to IS NULL;`,
          [target.variant_id]
        );
        await tx.query(
          `INSERT INTO product_prices (product_variant_id, price, valid_from)
           VALUES ($1, $2, now());`,
          [target.variant_id, input.price]
        );
      }

      await tx.query(
        `INSERT INTO inventory_items (
           store_id, product_variant_id, quantity_on_hand, reorder_point
         ) VALUES ($1, $2, 0, $3)
         ON CONFLICT (store_id, product_variant_id)
         DO UPDATE SET reorder_point = $3;`,
        [STORE_ID, target.variant_id, input.reorderPoint]
      );

      await tx.query(
        `DELETE FROM product_tax_rates
         WHERE store_id = $1 AND product_variant_id = $2;`,
        [STORE_ID, target.variant_id]
      );
      if (input.taxRateId) {
        await tx.query(
          `INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
           VALUES ($1, $2, $3);`,
          [STORE_ID, target.variant_id, input.taxRateId]
        );
      }

      await enqueueOutboxEvent(tx, {
        entityType: "product",
        entityId: productId,
        operation: "update",
        payload: {
          product_id: productId,
          store_id: STORE_ID,
          category_id: input.categoryId,
          name,
          description,
          sku,
          barcode,
          is_active: true,
          price: input.price,
          tax_rate_id: input.taxRateId,
          updated_at: now,
        },
      });

      await enqueueOutboxEvent(tx, {
        entityType: "product_variant",
        entityId: target.variant_id,
        operation: "update",
        payload: {
          variant_id: target.variant_id,
          product_id: productId,
          store_id: STORE_ID,
          name: "Default",
          sku,
          barcode,
          cost_price: input.costPrice,
          is_default: true,
          is_active: true,
          updated_at: now,
        },
      });
    });

    await db.syncToFs();
  },

  /**
   * Soft-deletes a product and its variants while preserving sales history
   * and enqueueing delete events for downstream sync.
   */
  async archiveProduct(productId: string): Promise<void> {
    const db = await getDb();

    await db.transaction(async (tx) => {
      const variantsResult = await tx.query<{ id: string }>(
        `SELECT id FROM product_variants
         WHERE store_id = $1 AND product_id = $2;`,
        [STORE_ID, productId]
      );

      const updated = await tx.query<{ id: string }>(
        `UPDATE products
         SET is_active = FALSE, updated_at = now()
         WHERE id = $1 AND store_id = $2 AND is_active = TRUE
         RETURNING id;`,
        [productId, STORE_ID]
      );
      if (!updated.rows[0]) {
        throw new Error(`Product "${productId}" was not found or is already archived.`);
      }

      await tx.query(
        `UPDATE product_variants
         SET is_active = FALSE, updated_at = now()
         WHERE store_id = $1 AND product_id = $2;`,
        [STORE_ID, productId]
      );

      await enqueueOutboxEvent(tx, {
        entityType: "product",
        entityId: productId,
        operation: "delete",
        payload: {
          product_id: productId,
          store_id: STORE_ID,
          is_active: false,
        },
      });

      for (const variant of variantsResult.rows) {
        await enqueueOutboxEvent(tx, {
          entityType: "product_variant",
          entityId: variant.id,
          operation: "delete",
          payload: {
            variant_id: variant.id,
            product_id: productId,
            store_id: STORE_ID,
            is_active: false,
          },
        });
      }
    });

    await db.syncToFs();
  },

  /**
   * Creates an active category and enqueues its sync event.
   */
  async createCategory(input: CategoryInput): Promise<CategoryRow> {
    const name = input.name.trim();
    const color = input.color.trim() || "#4F46E5";
    if (!name) {
      throw new Error("Category name is required.");
    }

    const db = await getDb();
    let created: CategoryRow | null = null;

    await db.transaction(async (tx) => {
      const duplicate = await tx.query<{ id: string }>(
        `SELECT id FROM categories
         WHERE store_id = $1 AND LOWER(name) = LOWER($2)
         LIMIT 1;`,
        [STORE_ID, name]
      );
      if (duplicate.rows[0]) {
        throw new Error(`Category "${name}" already exists.`);
      }

      const result = await tx.query<CategoryRow>(
        `INSERT INTO categories (store_id, name, color, is_active)
         VALUES ($1, $2, $3, TRUE)
         RETURNING id, name, color, is_active, created_at, updated_at;`,
        [STORE_ID, name, color]
      );
      created = result.rows[0] ?? null;
      if (!created) {
        throw new Error("Failed to create the category.");
      }

      await enqueueOutboxEvent(tx, {
        entityType: "category",
        entityId: created.id,
        operation: "create",
        payload: {
          category_id: created.id,
          store_id: STORE_ID,
          name,
          color,
          is_active: true,
        },
      });
    });

    await db.syncToFs();
    if (!created) {
      throw new Error("Failed to create the category.");
    }
    return created;
  },

  /**
   * Updates a category name/color and enqueues its sync event.
   */
  async updateCategory(categoryId: string, input: CategoryInput): Promise<CategoryRow> {
    const name = input.name.trim();
    const color = input.color.trim() || "#4F46E5";
    if (!name) {
      throw new Error("Category name is required.");
    }

    const db = await getDb();
    let updated: CategoryRow | null = null;

    await db.transaction(async (tx) => {
      const duplicate = await tx.query<{ id: string }>(
        `SELECT id FROM categories
         WHERE store_id = $1 AND LOWER(name) = LOWER($2) AND id <> $3
         LIMIT 1;`,
        [STORE_ID, name, categoryId]
      );
      if (duplicate.rows[0]) {
        throw new Error(`Category "${name}" already exists.`);
      }

      const result = await tx.query<CategoryRow>(
        `UPDATE categories
         SET name = $3, color = $4, updated_at = now()
         WHERE id = $1 AND store_id = $2 AND is_active = TRUE
         RETURNING id, name, color, is_active, created_at, updated_at;`,
        [categoryId, STORE_ID, name, color]
      );
      updated = result.rows[0] ?? null;
      if (!updated) {
        throw new Error(`Category "${categoryId}" was not found or is inactive.`);
      }

      await enqueueOutboxEvent(tx, {
        entityType: "category",
        entityId: categoryId,
        operation: "update",
        payload: {
          category_id: categoryId,
          store_id: STORE_ID,
          name,
          color,
          is_active: true,
        },
      });
    });

    await db.syncToFs();
    if (!updated) {
      throw new Error("Failed to update the category.");
    }
    return updated;
  },

  /**
   * Archives a category only when it has no active products assigned.
   */
  async archiveCategory(categoryId: string): Promise<void> {
    const db = await getDb();

    await db.transaction(async (tx) => {
      const productCountResult = await tx.query<{ count: number }>(
        `SELECT COUNT(*)::int AS count
         FROM products
         WHERE store_id = $1 AND category_id = $2 AND is_active = TRUE;`,
        [STORE_ID, categoryId]
      );
      const productCount = Number(productCountResult.rows[0]?.count ?? 0);
      if (productCount > 0) {
        throw new Error(
          `This category still has ${productCount} active product${productCount === 1 ? "" : "s"}. Reassign them first.`
        );
      }

      const result = await tx.query<{ id: string }>(
        `UPDATE categories
         SET is_active = FALSE, updated_at = now()
         WHERE id = $1 AND store_id = $2 AND is_active = TRUE
         RETURNING id;`,
        [categoryId, STORE_ID]
      );
      if (!result.rows[0]) {
        throw new Error(`Category "${categoryId}" was not found or is already archived.`);
      }

      await enqueueOutboxEvent(tx, {
        entityType: "category",
        entityId: categoryId,
        operation: "delete",
        payload: {
          category_id: categoryId,
          store_id: STORE_ID,
          is_active: false,
        },
      });
    });

    await db.syncToFs();
  },
};
