# Nocte POS Documentation

This directory is the operational reference for the project. Keep it aligned with the code: when behavior, schema, commands, or deployment assumptions change, update the relevant document in the same change set.

## Index

| Document | Purpose |
| --- | --- |
| [Architecture](./architecture.md) | Runtime boundaries, module layers, data flows, and offline invariants. |
| [Data Model](./data-model.md) | Canonical schema, generated artifacts, inventory ledger, taxes, and outbox. |
| [Development](./development.md) | Local setup, scripts, workflow conventions, and troubleshooting. |
| [Testing](./testing.md) | Current verification gates, manual QA checklist, and future test automation. |
| [Deployment](./deployment.md) | Build/runtime requirements, pre-deployment gates, and pipeline roadmap. |
| [Roadmap](./roadmap.md) | Completed production-readiness blocks and open work. |
| [ADRs](./decisions/0001-local-first-pglite.md) | Architecture decision records. |

## Fast Commands

```bash
npm run dev             # Local PWA development
npm run verify          # Generated artifacts, typecheck, lint
npm run verify:full     # Above + production build
npm run predeploy       # Clean-tree check + verify:full
npm run supabase:reset  # Rebuild local Supabase schema and seed
```

## Documentation Rules

- Describe the current implementation, not an aspirational one. Put planned work in `roadmap.md` or an ADR.
- Record architectural decisions that constrain future work as ADRs under `docs/decisions/`.
- Never commit secrets or local environment values. Reference environment variable names only.
- Link to source files instead of duplicating large code or SQL snippets.
