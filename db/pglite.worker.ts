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

worker({
  async init(options) {
    const dataDir =
      typeof indexedDB !== "undefined" ? "idb://pos-pwa-db" : undefined;
    const instance = new PGlite(dataDir, options);
    await instance.waitReady;
    return instance;
  },
});
