# Nocte POS

Single-device, offline-first point-of-sale application built with Next.js and PGlite.

PGlite in IndexedDB remains the runtime source of truth. The local Supabase stack is provided for server-side development, reporting, backup, and future sync work; it is not a runtime dependency of the POS.

## Requirements

- Node.js 20+
- Docker with the Compose plugin

## Application

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run start
```

## Local Supabase

Supabase CLI is installed as a dev dependency. Start and manage the local stack with:

```bash
npm run supabase:start
npm run supabase:status
npm run supabase:stop
```

Reset the local database, apply migrations, and run the seed:

```bash
npm run supabase:reset
```

Local endpoints:

- API: `http://127.0.0.1:54321`
- Database: `postgresql://postgres:postgres@127.0.0.1:54322/postgres`
- Studio: `http://127.0.0.1:54323`

Run `npm run supabase:status` to print local keys and connection values. When app-side Supabase integration is added, expose the local API URL and publishable key through environment variables; do not commit secrets.

`supabase/config.jsonc` contains the local stack configuration. Local CLI state under `supabase/.temp` is ignored.

## Schema and Seed

The canonical schema lives in `db/schema/*.sql` and is shared by PGlite and Supabase. Both the generated PGlite schema and the Supabase migration/seed are derived from it:

```bash
npm run db:generate-schema
npm run db:generate-supabase
```

`npm run db:generate-supabase` writes:

- `supabase/migrations/20261225000000_initial_schema.sql` from the ordered `db/schema/*.sql` files
- `supabase/seed.sql` from the seed data in `db/seed.ts`

Do not edit those generated files manually. After changing `db/schema/*.sql` or `db/seed.ts`, regenerate them and run `npm run supabase:reset`.

The local database schema includes the `complete_offline_sale`, `ingest_offline_sale`, and sync outbox SQL functions. Before exposing any hosted Supabase project remotely, add authentication, RLS policies, and restricted grants rather than relying on the local default table exposure.
