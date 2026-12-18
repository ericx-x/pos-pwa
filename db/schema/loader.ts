import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import type { PGlite } from "@electric-sql/pglite";

/**
 * Ordered list of schema files. Dependencies must be applied before their
 * dependents; `automation.sql` must always be last.
 */
export const SCHEMA_FILES = [
  "extensions.sql",
  "enums/enums.sql",
  "stores.sql",
  "users.sql",
  "devices.sql",
  "customers.sql",
  "shifts.sql",
  "catalog.sql",
  "discounts.sql",
  "inventory.sql",
  "sales.sql",
  "held_orders.sql",
  "payments.sql",
  "sync.sql",
  "indexes/core.sql",
  "procedures/core.sql",
  "automation.sql",
] as const;

const schemaDir = dirname(fileURLToPath(import.meta.url));

/**
 * Loads the complete schema DDL in dependency order.
 *
 * @returns The concatenated SQL for every schema file.
 */
export function loadSchemaSql(): string {
  return SCHEMA_FILES.map((file) =>
    readFileSync(join(schemaDir, file), "utf8")
  ).join("\n\n");
}

/**
 * Applies the complete schema to an already initialized PGlite instance.
 *
 * @param db - Target PGlite database.
 */
export async function applySchema(db: PGlite): Promise<void> {
  await db.exec(loadSchemaSql());
}
