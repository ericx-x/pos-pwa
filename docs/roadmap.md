# Roadmap

## Completed Foundation

- Modular feature architecture under `features/` with app-router routes and provider composition.
- PGlite/IndexedDB runtime schema, seed, and repository layer.
- Local Supabase CLI stack with generated migration and seed from canonical SQL.
- Production-readiness block 1:
  - Product create/edit/archive with default variant, SKU/barcode, price history, cost, reorder point, category, and per-product tax.
  - Category create/edit/recolor/archive with active-product guard.
  - Audited delta-based inventory adjustments, purchase receiving with unit cost, movement history, and transactional outbox events.
  - Per-product tax calculation and sale tax snapshots.
  - English/Spanish inventory management UI.

## Pending Blocks / Open Decisions

- Sync engine between local outbox and Supabase, including conflict/idempotency strategy.
- Hosted Supabase security model (auth, RLS, grants) and incremental migration workflow.
- Returns/refunds and shift closing flows.
- Reporting/analytics backed by local or synced data.
- Provider-specific deployment target, release workflow, and post-deploy smoke checks.
- Decide when and how automated test suites will be introduced; wire them into `npm run verify` and CI.
