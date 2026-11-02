-- Required PostgreSQL extensions.
-- PGlite requires these modules to be registered in the client/worker
-- options; CREATE EXTENSION alone is not enough in the WASM runtime.
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
