import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SCHEMA_FILES } from "./lib/schema-files.mjs";

const scriptPath = fileURLToPath(import.meta.url);
const root = join(dirname(scriptPath), "..");
const schemaDir = join(root, "db", "schema");
export const OUTPUT_DIR = join(root, "db", "generated");
export const OUTPUT_FILE = join(OUTPUT_DIR, "schema.ts");

/**
 * Builds the generated TypeScript module containing the full schema SQL.
 *
 * @returns {string} Generated module source.
 */
export function buildSchemaSource() {
  const sql = SCHEMA_FILES.map((file) =>
    readFileSync(join(schemaDir, file), "utf8")
  ).join("\n\n");

  return `/**
 * Generated from db/schema/*.sql by scripts/generate-schema.mjs.
 * Do not edit manually; run npm run db:generate-schema after schema changes.
 */
export const SCHEMA_SQL = ${JSON.stringify(sql)};
`;
}

/**
 * Writes the generated PGlite schema module.
 */
function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  writeFileSync(OUTPUT_FILE, buildSchemaSource(), "utf8");
  console.log(`Generated ${OUTPUT_FILE}`);
}

if (resolve(process.argv[1] ?? "") === scriptPath) {
  main();
}
