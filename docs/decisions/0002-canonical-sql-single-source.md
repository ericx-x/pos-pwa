# ADR 0002: Canonical SQL Schema with Generated Runtime and Supabase Artifacts

- Status: Accepted
- Date: 2026-12-26

## Context

The same data model is used by the browser PGlite database and the Supabase Postgres database. Maintaining separate DDL and seed definitions would drift and cause local/server mismatches.

## Decision

- `db/schema/*.sql` is the canonical schema, applied in the dependency order listed in `scripts/lib/schema-files.mjs`.
- `db/seed.ts` is the canonical seed source.
- `scripts/generate-schema.mjs` generates `db/generated/schema.ts` for PGlite.
- `scripts/generate-supabase.mjs` generates the initial Supabase migration and `supabase/seed.sql`.
- `scripts/check-generated.mjs` fails verification when any generated artifact is stale.

## Consequences

- Local PGlite and Supabase stay aligned from one source.
- Generated files must never be edited manually; changes go through schema/seed files and regeneration.
- `scripts/lib/schema-files.mjs` and `db/schema/loader.ts` must stay in sync for schema ordering.
- Before hosted Supabase deployment, the generated initial migration must be frozen and incremental migrations introduced for later changes.
