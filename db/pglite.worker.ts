/**
 * PGlite Web Worker entry point.
 *
 * Running PGlite inside a dedicated Worker avoids the Turbopack bundling issue
 * where `import.meta.url` gets rewritten in the main-thread bundle, causing
 * Emscripten's `Module.instantiateWasm` to receive a non-function value and
 * throwing "m.instantiateWasm is not a function".
 *
 * Turbopack compiles Worker entry points in a separate chunk where
 * `import.meta.url` correctly resolves to this file's URL, letting PGlite's
 * Emscripten loader fetch `pglite.wasm` and `pglite.data` relative to it.
 */
import { worker } from "@electric-sql/pglite/worker";
import { PGlite } from "@electric-sql/pglite";
import { citext } from "@electric-sql/pglite/contrib/citext";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp";

worker({
  async init(options) {
    const dataDir =
      typeof indexedDB !== "undefined" ? "idb://nocte-pos-v2" : undefined;
    const instance = new PGlite(dataDir, {
      ...options,
      // Extension objects cannot be cloned across the worker boundary, so
      // they must be imported and registered inside the worker itself.
      extensions: { citext, btree_gist, pgcrypto, uuid_ossp },
    });
    await instance.waitReady;
    return instance;
  },
});
