import { initDatabase } from "@/db/init";
import { productsRepository } from "@/db/repositories/productsRepository";
import { mapRowToProduct } from "@/context/product-context";
import { Product } from "@/types/pos";

/**
 * Gets or initializes the PGLite database singleton.
 */
export async function getDbInstance() {
  return await initDatabase();
}

/**
 * Fetches all products from PGlite database `products` table.
 */
export async function fetchProductosFromDb(): Promise<Product[]> {
  const rows = await productsRepository.getAllProducts();
  return rows.map(mapRowToProduct);
}

/**
 * Updates product stock level in PGlite database.
 */
export async function updateProductStockInDb(
  _db: any,
  productId: string,
  newStock: number
): Promise<void> {
  await productsRepository.updateStock(productId, newStock);
}
