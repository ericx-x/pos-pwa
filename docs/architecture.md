# Architecture

Nocte POS is a single-device, offline-first point of sale built with Next.js (App Router), React, and PGlite. The browser is the operational runtime; Supabase is a local/server backend used for development and future sync, backup, and reporting.

## System Boundaries

```text
┌──────────────────────────────────────────────────────────────┐
│ Browser PWA                                                  │
│                                                              │
│  app/ routes ──▶ features/ (domain state + UI)               │
│                        │                                     │
│                        ▼                                     │
│                  db/repositories/                            │
│                        │                                     │
│                        ▼                                     │
│                  db/client.ts ──▶ PGlite Web Worker          │
│                                      │                       │
│                                      ▼                       │
│                              IndexedDB (idb://nocte-pos-v2)   │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│ Local Supabase stack (Docker)                                │
│  Postgres + migrations + seed + Studio + API                 │
│  Same canonical schema; not required by the POS runtime      │
└──────────────────────────────────────────────────────────────┘
```

## Layers

| Layer | Location | Responsibility |
| --- | --- | --- |
| Routes | `app/` | App Router pages, global styles, provider composition. |
| Feature state/hooks | `features/*/hooks`, `features/*/*Provider.tsx` | Feature-scoped context, loading/error state, use cases. |
| Feature UI/model | `features/*/components`, `features/*/model` | Screens, dialogs, pure calculations. |
| Shared UI | `components/ui`, `features/shared` | Primitive controls and shared page shells. |
| Repositories | `db/repositories/` | Transactional persistence, validation, outbox writes. |
| Database runtime | `db/client.ts`, `db/init.ts`, `db/pglite.worker.ts` | PGlite lifecycle, schema initialization, IndexedDB persistence. |
| Domain mapping/types | `db/mappers.ts`, `db/types.ts`, `types/pos.ts` | Row-to-domain mapping and shared UI contracts. |
| Utilities | `lib/` | Formatting, error helpers, i18n dictionaries. |

Feature modules must not call PGlite directly. Database access belongs in repositories; UI components consume hooks/providers.

## Provider Composition

Providers are ordered from infrastructure to derived state in `app/providers.tsx`:

1. `DatabaseProvider`
2. `LocaleProvider`, `ThemeProvider`, `ShellProvider`
3. `CatalogProvider`
4. `CartProvider`
5. `SalesProvider`, `ShiftProvider`, `HeldOrdersProvider`, `CustomersProvider`

## Key Data Flows

### Catalog and inventory

- `CatalogProvider` loads products, categories, and tax rates through `catalogRepository.loadCatalog()`.
- Product/category mutations run inside a PGlite transaction, validate references and uniqueness, write the domain rows, and append `sync_outbox` events through `db/repositories/outbox.ts`.
- Stock changes go through `inventoryRepository.adjustStock()`: the repository rejects invalid deltas/reasons, updates `inventory_items`, appends an `inventory_movements` ledger row, optionally updates variant cost, and enqueues outbox events in the same transaction.
- Every repository mutation flushes PGlite to IndexedDB via `db.syncToFs()` after commit.

### Sales

- Cart totals are computed from per-product tax metadata (`taxRatePercent`, `taxIsInclusive`) in `features/cart/model/cart-calculations.ts`.
- Checkout calls `salesRepository.createSale()`, which delegates to the canonical SQL function `ingest_offline_sale`. That function atomically inserts the sale, items, tax snapshots, payment, deducts stock, creates inventory movements, and enqueues outbox events.

## Offline and PWA Invariants

- PGlite/IndexedDB is the runtime source of truth. The app must remain usable without Supabase.
- Mutations that change business state must be transactional and must enqueue their outbox event in the same transaction.
- Sales and inventory history are append-oriented: prices use validity ranges, inventory uses a signed movement ledger, and product/category removal is logical (`is_active = false`).
- Next.js must keep the cross-origin isolation headers configured in `next.config.ts` (`Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: require-corp`) so PGlite can allocate shared WebAssembly memory.
- PGlite runs in a dedicated worker (`db/pglite.worker.ts`) to avoid Turbopack/Emscripten asset URL issues.
