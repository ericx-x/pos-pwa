# Deployment

## Current State

Deployment has no provider-specific target configured yet. The repository provides a deterministic local gate (`npm run predeploy`) and CI verification pipeline so a provider-specific deploy step can be added without changing quality checks.

## Build and Runtime Requirements

- Node.js 20+ (CI uses 22).
- Build command: `npm run build` (runs `db:generate-schema` first).
- Start command: `npm run start`.
- The application requires these response headers on all routes:
  - `Cross-Origin-Opener-Policy: same-origin`
  - `Cross-Origin-Embedder-Policy: require-corp`
- Next.js sets the headers via `next.config.ts`. If a reverse proxy/CDN fronts the app, verify it preserves them.
- PGlite persists per browser origin in IndexedDB (`idb://nocte-pos-v2`). Changing origins (domain/port/scheme) means users get a separate local database; plan migrations/backups accordingly.
- No application secrets are required by the current offline runtime. Do not commit `.env*` files or keys.

## Pre-Deployment Gate

```bash
npm run predeploy
```

This checks that the git working tree is clean, then runs `verify:full` (generated artifacts in sync, typecheck, lint, production build) and prints the branch/commit being prepared. Use `-- --allow-dirty` only for local diagnostics, never for a real release.

## CI Pipeline

`.github/workflows/ci.yml` runs on pull requests and pushes to `main`:

1. Checkout and Node.js setup (Node 22, npm cache).
2. `npm ci`.
3. `npm run verify:full`.

Future test commands should be added to `scripts/verify.mjs` so local and CI gates stay aligned.

## Future Deployment Pipeline

When the hosting target is selected:

1. Add a provider-specific `deploy` npm script. npm automatically runs the existing `predeploy` script before `deploy`, so the quality gate stays mandatory.
2. Add a deployment workflow that runs on version tags or manual approval after CI passes.
3. Record required environment variable names in this document and provide values through the platform secret store.
4. Add a post-deploy smoke check (app loads, static assets serve, COOP/COEP headers present, PGlite initializes).
5. Document rollback procedure for the chosen platform.

## Hosted Supabase Preconditions

Before pointing the app or sync workers at a hosted Supabase project:

- Freeze the generated initial migration and move to incremental migrations (see `docs/data-model.md`).
- Add authentication, row-level security policies, and restricted grants; do not rely on local default table exposure.
- Store Supabase URLs/keys in environment variables or the platform secret store.
- Establish backup and restore procedures for server-side data.
