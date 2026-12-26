# Data Model

## Canonical Source

The canonical schema lives in `db/schema/*.sql`, applied in dependency order:

```text
extensions, enums, stores, users, devices, customers, shifts,
catalog, discounts, inventory, sales, held_orders, payments, sync,
indexes, procedures, automation
```

The ordered list is defined in `scripts/lib/schema-files.mjs` and mirrored in `db/schema/loader.ts`.

Both runtimes derive from this source:

| Target | Generated artifact | Generator |
| --- | --- | --- |
| PGlite runtime | `db/generated/schema.ts` | `npm run db:generate-schema` |
| Supabase migration | `supabase/migrations/20261225000000_initial_schema.sql` | `npm run db:generate-supabase` |
| Supabase seed | `supabase/seed.sql` | `npm run db:generate-supabase` |

Do not edit generated files manually. `npm run check:generated` verifies they match the canonical SQL and seed without writing files.

## Domain Groups

| Domain | Tables | Notes |
| --- | --- | --- |
| Tenancy | `stores`, `users`, `devices` | Fixed local store/device/cashier IDs live in `db/constants.ts` and are seeded. |
| Catalog | `categories`, `products`, `product_variants`, `product_prices` | Products are sellable through default variants; prices are time-ranged history. |
| Tax | `tax_rates`, `product_tax_rates` | A product variant can reference an active tax rate; sales snapshot tax metadata per line. |
| Inventory | `inventory_items`, `inventory_movements` | Quantity on hand plus an append-only signed movement ledger. |
| Sales | `sales`, `sale_items`, `sale_item_taxes`, `sale_discounts` | Written through `complete_offline_sale` / `ingest_offline_sale`. |
| Payments | `sale_payments` | Payment rows attached to sales. |
| Held orders | `held_orders`, `held_order_items` | Local parked tickets. |
| Sync | `sync_outbox`, `idempotency_keys` | Durable outbox for future server synchronization. |

## Catalog Rules

- Product/archive operations are soft deletes (`is_active = false`) to preserve sale history.
- Product price changes close the current `product_prices` row (`valid_to`) and insert a new row.
- Category archiving is rejected while active products reference the category.
- SKU and barcode uniqueness is validated case-insensitively in the repository before insert/update.
- Every catalog mutation enqueues `product`, `product_variant`, or `category` outbox events.

## Inventory Ledger

Allowed inventory reasons:

```text
sale, sale_return, purchase_receive, manual_adjustment,
shrinkage, stock_count, transfer, initial_stock,
return_to_supplier, damage
```

Rules enforced by `db/repositories/inventoryRepository.ts`:

- Manual adjustments require a non-zero finite delta and an adjustable reason (`sale` and `initial_stock` are reserved for their dedicated flows).
- Resulting stock cannot be negative.
- `purchase_receive` requires a positive delta and may update the variant cost price.
- Each adjustment writes an `inventory_movements` row with delta, resulting quantity, reason, notes, optional unit cost, user, and occurrence time.
- Movement history queries return rows for the product's default variant, newest first, capped at 500 (default 100).

## Outbox

`db/repositories/outbox.ts` inserts `sync_outbox` rows inside the caller's transaction. Supported entity types match the schema constraint:

```text
sale, sale_payment, inventory_movement, product, product_variant,
category, discount, tax_rate, user, device
```

Operations are `create`, `update`, and `delete`; soft deletes emit `delete` events with `is_active: false` in the payload.

## Schema Change Workflow

1. Edit SQL under `db/schema/` and/or seed data in `db/seed.ts`.
2. Run `npm run db:generate-schema` and `npm run db:generate-supabase`.
3. Run `npm run check:generated` (also included in `npm run verify`).
4. Run `npm run supabase:reset` to validate migrations and seed against the local Supabase stack.
5. Commit canonical and generated files together.

## Migration Strategy

The current Supabase setup uses a single generated initial migration for local development. Before the first hosted Supabase deployment, freeze that initial migration and introduce incremental migration files for subsequent schema changes instead of rewriting the initial migration in place.
