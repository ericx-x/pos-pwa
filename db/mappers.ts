/**
 * Data mappers: transforms raw database rows into UI domain types.
 *
 * These functions are the single source of truth for the row → model projection
 * and must be consumed by both React Contexts and any standalone helper that
 * needs the same mapping (e.g. lib/db.ts). Keeping them here, inside the `db`
 * package, maintains the strict data-access ↔ UI separation: the mapping logic
 * belongs to the layer that owns the row types, not to the layer that owns React
 * state.
 */

import { ProductRow, CategoryRow } from "./types";
import { Product, ProductCategory } from "@/types/pos";

/**
 * Maps a database {@link ProductRow} to the UI {@link Product} domain model.
 */
export function mapRowToProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    sku: row.sku,
    barcode: row.sku,
    descriptions: row.description || "",
    price: Number(row.price),
    cost: Number(row.cost),
    categoryId: row.category_id || "all",
    categoryName: row.category_name || "General",
    stock: Number(row.stock),
    lowStockThreshold: 10,
    color: row.category_color || "#4F46E5",
    isPopular: Number(row.stock) > 20,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    syncedAt: null,
  };
}

/**
 * Maps a database {@link CategoryRow} to the UI {@link ProductCategory} domain model.
 */
export function mapRowToCategory(row: CategoryRow): ProductCategory {
  return {
    id: row.id,
    name: row.name,
    slug: row.name.toLowerCase().replace(/\s+/g, "-"),
    iconName: "Package",
    color: row.color,
    itemCount: 0,
  };
}

/**
 * Builds a full category list including the synthetic "All Items" entry.
 *
 * @param categoryRows - Raw category rows from the database.
 * @param totalProductCount - Total number of active products, used as the item count for "All Items".
 */
export function buildCategoryList(
  categoryRows: CategoryRow[],
  totalProductCount: number
): ProductCategory[] {
  return [
    {
      id: "all",
      name: "All Items",
      slug: "all",
      iconName: "LayoutGrid",
      color: "#3b82f6",
      itemCount: totalProductCount,
    },
    ...categoryRows.map(mapRowToCategory),
  ];
}
