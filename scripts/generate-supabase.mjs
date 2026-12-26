import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";
import { SCHEMA_FILES } from "./lib/schema-files.mjs";

const scriptPath = fileURLToPath(import.meta.url);
const root = join(dirname(scriptPath), "..");
const schemaDir = join(root, "db", "schema");
const supabaseDir = join(root, "supabase");

export const MIGRATION_FILE = join(
  supabaseDir,
  "migrations",
  "20261225000000_initial_schema.sql"
);
export const SEED_FILE = join(supabaseDir, "seed.sql");

/**
 * Escapes a value as a SQL string literal.
 *
 * @param {string | null | undefined} value - Value to escape.
 * @returns {string} SQL literal.
 */
function sqlString(value) {
  if (value === null || value === undefined) {
    return "NULL";
  }

  return `'${String(value).replace(/'/g, "''")}'`;
}

/**
 * Formats a numeric value for SQL.
 *
 * @param {number} value - Numeric value.
 * @returns {string} SQL numeric literal.
 */
function sqlNumber(value) {
  if (!Number.isFinite(value)) {
    throw new Error(`Invalid SQL number: ${value}`);
  }

  return String(value);
}

/**
 * Loads the TypeScript seed constants so the Supabase seed stays in sync with
 * the PGlite seed. TypeScript is transpiled into a temporary directory because
 * the source imports omit file extensions for bundler compatibility.
 *
 * @returns {Promise<Record<string, unknown>>} Transpiled seed module exports.
 */
async function loadSeedModule() {
  const tempDir = mkdtempSync(join(tmpdir(), "nocte-seed-"));

  try {
    for (const fileName of ["constants", "seed"]) {
      const source = readFileSync(join(root, "db", `${fileName}.ts`), "utf8");
      const transpiled = ts.transpileModule(source, {
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
        },
        fileName: `${fileName}.ts`,
      });

      const output = transpiled.outputText.replaceAll(
        'from "./constants"',
        'from "./constants.mjs"'
      );

      writeFileSync(join(tempDir, `${fileName}.mjs`), output, "utf8");
    }

    const constantsModule = await import(
      pathToFileURL(join(tempDir, "constants.mjs")).href
    );
    const seedModule = await import(
      pathToFileURL(join(tempDir, "seed.mjs")).href
    );

    return { ...constantsModule, ...seedModule };
  } finally {
    rmSync(tempDir, { force: true, recursive: true });
  }
}

/**
 * Builds the initial migration SQL from the canonical schema files.
 *
 * @returns {string} Migration SQL.
 */
function buildMigrationSql() {
  const schemaSql = SCHEMA_FILES.map((file) =>
    readFileSync(join(schemaDir, file), "utf8").trim()
  ).join("\n\n");

  return `-- Generated from db/schema/*.sql by scripts/generate-supabase.mjs.
-- Do not edit manually; run npm run db:generate-supabase after schema changes.

${schemaSql}
`;
}

/**
 * Builds the Supabase seed SQL from db/seed.ts.
 *
 * @returns {Promise<string>} Seed SQL.
 */
async function buildSeedSql() {
  const constants = await loadSeedModule();
  const {
    STORE_ID,
    DEVICE_ID,
    CASHIER_ID,
    SHIFT_ID,
    TAX_RATE_ID,
    STORE_CURRENCY,
    TAX_RATE_PERCENT,
    SEED_CATEGORIES,
    SEED_PRODUCTS,
    SEED_CUSTOMERS,
    variantIdForProduct,
  } = constants;

  const statements = [];

  statements.push(
    `INSERT INTO stores (id, name, timezone, currency_code, is_active)
VALUES (${sqlString(STORE_ID)}, 'Nocte Demo Store', 'UTC', ${sqlString(STORE_CURRENCY)}, TRUE)
ON CONFLICT (id) DO NOTHING;`
  );

  statements.push(
    `INSERT INTO users (id, store_id, email, full_name, role, is_active)
VALUES (${sqlString(CASHIER_ID)}, ${sqlString(STORE_ID)}, 'cashier@nocte.local', 'Alex Morgan', 'cashier', TRUE)
ON CONFLICT (id) DO NOTHING;`
  );

  statements.push(
    `INSERT INTO devices (id, store_id, device_name, device_secret_hash, is_active)
VALUES (${sqlString(DEVICE_ID)}, ${sqlString(STORE_ID)}, 'POS Register #01', 'local-device-secret', TRUE)
ON CONFLICT (id) DO NOTHING;`
  );

  for (const category of SEED_CATEGORIES) {
    statements.push(
      `INSERT INTO categories (id, store_id, name, color, is_active)
VALUES (${sqlString(category.id)}, ${sqlString(STORE_ID)}, ${sqlString(category.name)}, ${sqlString(category.color)}, TRUE)
ON CONFLICT (id) DO NOTHING;`
    );
  }

  statements.push(
    `INSERT INTO tax_rates (id, store_id, name, rate_percent, is_inclusive, is_active)
VALUES (${sqlString(TAX_RATE_ID)}, ${sqlString(STORE_ID)}, 'Sales Tax', ${sqlNumber(TAX_RATE_PERCENT)}, FALSE, TRUE)
ON CONFLICT (id) DO NOTHING;`
  );

  for (const product of SEED_PRODUCTS) {
    const variantId = variantIdForProduct(product.id);

    statements.push(
      `INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  ${sqlString(product.id)}, ${sqlString(STORE_ID)}, ${sqlString(product.categoryId)}, ${sqlString(product.id)},
  ${sqlString(product.name)}, ${sqlString(product.description)}, ${sqlString(product.sku)}, ${sqlString(product.sku)}, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;`
    );

    statements.push(
      `INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  ${sqlString(variantId)}, ${sqlString(STORE_ID)}, ${sqlString(product.id)}, ${sqlString(variantId)},
  'Default', ${sqlString(product.sku)}, ${sqlString(product.sku)}, ${sqlNumber(product.cost)}, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;`
    );

    statements.push(
      `INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT ${sqlString(variantId)}, ${sqlNumber(product.price)}, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = ${sqlString(variantId)} AND valid_to IS NULL
);`
    );

    statements.push(
      `INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  ${sqlString(STORE_ID)}, ${sqlString(variantId)}, ${sqlNumber(product.stock)}, ${sqlNumber(product.reorderPoint)}
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;`
    );

    statements.push(
      `INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES (${sqlString(STORE_ID)}, ${sqlString(variantId)}, ${sqlString(TAX_RATE_ID)})
ON CONFLICT DO NOTHING;`
    );
  }

  for (const customer of SEED_CUSTOMERS) {
    statements.push(
      `INSERT INTO customers (
  id, store_id, name, phone, email, loyalty_points, total_spent, tier, is_active
) VALUES (
  ${sqlString(customer.id)}, ${sqlString(STORE_ID)}, ${sqlString(customer.name)}, ${sqlString(customer.phone)},
  ${sqlString(customer.email)}, ${sqlNumber(customer.points)}, ${sqlNumber(customer.totalSpent)}, ${sqlString(customer.tier)}, TRUE
) ON CONFLICT (id) DO NOTHING;`
    );
  }

  statements.push(
    `INSERT INTO shifts (
  id, store_id, cashier_id, opened_at, starting_float,
  total_sales, order_count, is_open
) VALUES (
  ${sqlString(SHIFT_ID)}, ${sqlString(STORE_ID)}, ${sqlString(CASHIER_ID)}, now(), 150, 0, 0, TRUE
) ON CONFLICT (id) DO NOTHING;`
  );

  return `-- Generated from db/seed.ts by scripts/generate-supabase.mjs.
-- Do not edit manually; run npm run db:generate-supabase after seed changes.

BEGIN;

${statements.join("\n\n")}

COMMIT;
`;
}

/**
 * Builds every generated Supabase artifact without touching disk.
 *
 * @returns {Promise<{ migrationSql: string, seedSql: string }>} Generated SQL.
 */
export async function buildSupabaseArtifacts() {
  const migrationSql = buildMigrationSql();
  const seedSql = await buildSeedSql();
  return { migrationSql, seedSql };
}

/**
 * Writes the generated migration and seed SQL files.
 */
async function main() {
  const { migrationSql, seedSql } = await buildSupabaseArtifacts();

  mkdirSync(dirname(MIGRATION_FILE), { recursive: true });
  writeFileSync(MIGRATION_FILE, migrationSql, "utf8");
  writeFileSync(SEED_FILE, seedSql, "utf8");

  console.log(`Generated ${MIGRATION_FILE}`);
  console.log(`Generated ${SEED_FILE}`);
}

if (resolve(process.argv[1] ?? "") === scriptPath) {
  await main();
}
