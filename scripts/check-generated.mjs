import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import {
  OUTPUT_FILE as SCHEMA_FILE,
  buildSchemaSource,
} from "./generate-schema.mjs";
import {
  MIGRATION_FILE,
  SEED_FILE,
  buildSupabaseArtifacts,
} from "./generate-supabase.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Formats a path relative to the repository root for concise diagnostics.
 */
function displayPath(target) {
  return relative(root, target) || target;
}

/**
 * Collects a mismatch between an on-disk artifact and its generated content.
 */
function checkArtifact(label, filePath, expected, mismatches) {
  if (!existsSync(filePath)) {
    mismatches.push(`${displayPath(filePath)} is missing`);
    return;
  }

  const actual = readFileSync(filePath, "utf8");
  if (actual !== expected) {
    mismatches.push(`${displayPath(filePath)} is out of date (${label})`);
  }
}

const mismatches = [];
const schemaSource = buildSchemaSource();
checkArtifact("PGlite schema", SCHEMA_FILE, schemaSource, mismatches);

const { migrationSql, seedSql } = await buildSupabaseArtifacts();
checkArtifact("Supabase migration", MIGRATION_FILE, migrationSql, mismatches);
checkArtifact("Supabase seed", SEED_FILE, seedSql, mismatches);

if (mismatches.length > 0) {
  console.error("Generated artifacts are not in sync:");
  for (const mismatch of mismatches) {
    console.error(`  - ${mismatch}`);
  }
  console.error(
    "\nRun `npm run db:generate-schema` and `npm run db:generate-supabase`, then commit the result."
  );
  process.exit(1);
}

console.log("Generated PGlite schema and Supabase artifacts are in sync.");
