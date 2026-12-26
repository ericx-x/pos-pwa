# ADR 0001: Local-First Runtime with PGlite and Supabase as Server Backend

- Status: Accepted
- Date: 2026-12-26

## Context

Nocte POS must keep operating when connectivity is unavailable. The terminal owns the active catalog, cart, sales, shifts, and inventory state. A server backend is still needed for future synchronization, reporting, backup, and multi-device support.

## Decision

- PGlite running in a browser Web Worker with IndexedDB persistence is the runtime source of truth.
- Supabase (local stack now, hosted later) uses the same canonical schema for server-side development, reporting, backup, and future sync.
- Repository mutations commit domain changes and `sync_outbox` events atomically; sync will later drain the outbox.
- Supabase is not a runtime dependency of the POS.

## Consequences

- The POS remains usable offline and on a single device without server credentials.
- Local data is tied to the browser origin; changing origin or clearing site data loses local state unless backed up/synced.
- PGlite requires cross-origin isolation headers and a dedicated worker in the browser.
- Server-side sync, conflict resolution, authentication, and RLS must be designed before exposing hosted Supabase.
- Database schema changes must be propagated to both PGlite and Supabase generated artifacts.
