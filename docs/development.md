# Development

## Requirements

- Node.js 20+ (CI uses Node.js 22)
- npm
- Docker with the Compose plugin (only for the local Supabase stack)

## First Run

```bash
npm install
npm run dev
```

`predev` regenerates the PGlite schema module before starting Next.js. The app opens at `http://localhost:3000`.

Production build locally:

```bash
npm run verify:full
npm run start
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server with PGlite worker support. |
| `npm run build` | Regenerate PGlite schema and create a production build. |
| `npm run start` | Serve the production build. |
| `npm run lint` | Run ESLint. |
| `npm run typecheck` | Run TypeScript with `--noEmit`. |
| `npm run check:generated` | Fail if generated schema/migration/seed files are stale. |
| `npm run verify` | Generated-artifact check + typecheck + lint. |
| `npm run verify:full` | `verify` + production build. |
| `npm run predeploy` | Require clean git tree, then run `verify:full`. |
| `npm run db:generate-schema` | Regenerate `db/generated/schema.ts` from `db/schema/*.sql`. |
| `npm run db:generate-supabase` | Regenerate Supabase migration and seed from canonical schema/seed. |
| `npm run supabase:start` / `stop` / `status` / `reset` | Manage the local Supabase stack. |

## Branch and Commit Conventions

- Create a dedicated branch for each feature, refactor with breaking changes, or automation change.
- Stage changes interactively (`git add -p`) and create short semantic commits.
- Keep unrelated work out of a branch. Do not commit local environment state, secrets, or ignored artifacts.
- Update `docs/` in the same branch when architecture, schema, commands, or deployment assumptions change.

## Local Supabase

```bash
npm run supabase:start
npm run supabase:status
npm run supabase:reset
npm run supabase:stop
```

Local endpoints:

- API: `http://127.0.0.1:54321`
- Database: `postgresql://postgres:postgres@127.0.0.1:54322/postgres`
- Studio: `http://127.0.0.1:54323`

Supabase is not required to run the POS. Use `supabase:reset` after schema/seed changes to validate migrations. The local stack exposes default development credentials only; hosted deployments require auth, RLS policies, and restricted grants.

## Project Map

```text
app/                  Next.js routes and provider composition
components/ui/        Shared primitive UI components
db/                   PGlite client, schema, seed, repositories, mappers
features/             Domain modules (catalog, cart, sales, inventory, ...)
lib/                  i18n dictionaries and shared utilities
public/               PWA manifest, service worker, icons
scripts/              Generation, verification, and deployment gates
docs/                 Architecture, data model, workflows, and decisions
supabase/             Local Supabase config, generated migration/seed
types/                UI-facing domain types
```

## Internationalization

Translations live in `lib/i18n.ts` with `en` and `es` dictionaries. Add new keys to both locales together; `TranslationKeys` is derived from the English dictionary. The active locale persists in `localStorage` under `nocte-locale`.

## Troubleshooting

- **PGlite fails to start in the browser**: confirm the app is served through Next.js so the COOP/COEP headers from `next.config.ts` are present. Shared WebAssembly memory requires cross-origin isolation.
- **Stale local data during development**: clear site data/IndexedDB for the origin; the PGlite database name is `idb://nocte-pos-v2`.
- **Worker/WASM errors after upgrading Next.js or PGlite**: keep the PGlite worker entry in `db/pglite.worker.ts` and avoid moving PGlite into the main browser thread.
- **Generated files look wrong**: edit only `db/schema/*.sql` or `db/seed.ts`, regenerate, and run `npm run check:generated`.
