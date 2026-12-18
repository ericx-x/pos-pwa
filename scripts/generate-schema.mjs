import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const schemaDir = join(root, "db", "schema");
const outputDir = join(root, "db", "generated");
const outputFile = join(outputDir, "schema.ts");

const schemaFiles = [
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
];

const sql = schemaFiles
  .map((file) => readFileSync(join(schemaDir, file), "utf8"))
  .join("\n\n");

const output = `/**
 * Generated from db/schema/*.sql by scripts/generate-schema.mjs.
 * Do not edit manually; run npm run db:generate-schema after schema changes.
 */
export const SCHEMA_SQL = ${JSON.stringify(sql)};
`;

mkdirSync(outputDir, { recursive: true });
writeFileSync(outputFile, output, "utf8");
console.log(`Generated ${outputFile}`);
