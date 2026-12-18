import type { PGlite } from "@electric-sql/pglite";
import { getDb } from "./client";
import { SCHEMA_SQL } from "./generated/schema";
import { seedDatabase } from "./seed";

/**
 * Applies the canonical SQL schema and seeds baseline data when the catalog
 * is empty. The result is a ready local PGlite instance.
 */
export async function initDatabase(): Promise<PGlite> {
  const db = await getDb();

  await db.exec(SCHEMA_SQL);

  const countResult = await db.query<{ count: string | number }>(
    "SELECT COUNT(*) AS count FROM products;"
  );
  const productCount = Number(countResult.rows[0]?.count ?? 0);

  if (productCount === 0) {
    await seedDatabase(db);
    await db.syncToFs();
  }

  return db;
}
