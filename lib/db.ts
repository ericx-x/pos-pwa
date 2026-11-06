import { initDatabase } from "@/db/init";
import { productsRepository } from "@/db/repositories/productsRepository";
import { mapRowToProduct } from "@/db/mappers";
import { Product } from "@/types/pos";

/**
 * Gets or initializes the PGLite database singleton.
 */
export async function getDbInstance() {
  return await initDatabase();
}

/**
 * Fetches all active products from the PGlite `products` table, mapped to the
 * UI domain model.
 */
export async function fetchProductosFromDb(): Promise<Product[]> {
  const rows = await productsRepository.getAllProducts();
  return rows.map(mapRowToProduct);
}

/**
 * Updates product stock level in the PGlite `products` table.
 */
export async function updateProductStockInDb(
  _db: any,
  productId: string,
  newStock: number
): Promise<void> {
  await productsRepository.updateStock(productId, newStock);
}
