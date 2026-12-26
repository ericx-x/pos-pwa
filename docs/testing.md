# Testing and Verification

## Current Policy

The repository does not ship a formal unit/integration test suite at this stage. Correctness is currently protected by automated static gates, generated-artifact checks, the production build, and targeted manual/runtime verification. Do not add test suites unless explicitly requested; describe verification performed in the change summary.

## Automated Gates

`npm run verify` runs:

1. `npm run check:generated` — verifies PGlite schema, Supabase migration, and Supabase seed match canonical sources.
2. `npm run typecheck` — TypeScript strict check.
3. `npm run lint` — ESLint with Next.js rules.

`npm run verify:full` additionally runs the production build. CI (`.github/workflows/ci.yml`) runs `npm run verify:full` on pull requests and pushes to `main`.

`npm run predeploy` requires a clean git tree and runs `verify:full` before any provider-specific deployment step.

## Manual/Runtime Verification Checklist

Use this checklist for changes that touch data flows or UI:

### Catalog and inventory

- Create a product with category, tax, SKU/barcode, price, cost, reorder point, and initial stock; confirm it appears in POS and inventory.
- Edit product price/cost/tax/reorder point; confirm price history gains a row when price changes and stock is unchanged.
- Reject duplicate SKU/barcode and invalid/missing category or tax references.
- Archive a product; confirm it disappears from active catalog while movement history remains queryable.
- Create/edit/recolor categories; reject archiving a category with active products; archive after reassigning/removing products.
- Adjust stock with positive and negative deltas, verify negative resulting stock is rejected, verify purchase receipt requires positive delta and updates cost.
- Open movement history and verify reason, delta, resulting quantity, cost, notes, and user.

### Sales and tax

- Add products with different tax rates and exclusive/inclusive tax; verify cart totals, checkout payload, and persisted tax snapshots.
- Complete a sale; verify stock decreases and an inventory movement with reason `sale` is recorded.
- Verify outbox rows exist for catalog, inventory, and sale mutations.

### Offline/runtime

- Reload after mutations and confirm IndexedDB persistence.
- Test in English and Spanish locales for changed screens.
- Check desktop and narrow viewport layouts for dialogs, tables, and action buttons.

## Future Test Automation

When automated tests are introduced, keep them wired into `scripts/verify.mjs` and CI so `npm run verify` remains the single local gate. Recommended layers:

1. Unit tests for pure model/calculations and mappers.
2. Repository integration tests against an in-memory PGlite database using the canonical schema and seed.
3. Browser smoke tests for critical flows (checkout, catalog edit, stock adjustment) with persistence reload.
