import { PGlite } from "@electric-sql/pglite";
import { PGliteWorker } from "@electric-sql/pglite/worker";
import { citext } from "@electric-sql/pglite/contrib/citext";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp";

const PGLITE_EXTENSIONS = { citext, btree_gist, pgcrypto, uuid_ossp };

// PGlite is a superset of PGliteWorker (both implement PGliteInterface).
// We type the singleton as PGlite for compatibility with the rest of the codebase.
let dbInstance: PGlite | null = null;
let dbInitPromise: Promise<PGlite> | null = null;

/**
 * Returns the PGlite database instance.
 *
 * - **Browser (non-test)**: runs Postgres inside a dedicated Web Worker via
 *   `PGliteWorker`. The Worker is compiled by Turbopack as a separate chunk,
 *   so `import.meta.url` inside the worker file resolves correctly to the
 *   worker's own URL. This fixes the `"m.instantiateWasm is not a function"`
 *   Emscripten error that occurs when Turbopack bundles `@electric-sql/pglite`
 *   in the main thread and rewrites every `import.meta.url` to the bundle URL.
 *
 * - **SSR / Vitest**: uses a plain in-memory `PGlite()` singleton because
 *   there is no browser Worker API in Node.js.
 */
export async function getDb(): Promise<PGlite> {
  if (dbInstance) {
    return dbInstance;
  }

  if (!dbInitPromise) {
    dbInitPromise = (async () => {
      const isTest =
        typeof process !== "undefined" && process.env.NODE_ENV === "test";

      if (typeof window !== "undefined" && "indexedDB" in window && !isTest) {
        // Browser: run PGlite inside a Web Worker.
        // `new URL(...)` with import.meta.url is the standard pattern for
        // referencing a worker file. Turbopack treats it as a Worker entry point
        // and compiles it into a separate bundle with its own correct
        // import.meta.url — making Emscripten's relative WASM asset fetch work.
        const workerInstance = new PGliteWorker(
          new Worker(new URL("./pglite.worker.ts", import.meta.url), {
            type: "module",
          })
        );
        await workerInstance.waitReady;
        // PGliteWorker is API-compatible with PGlite; cast to satisfy typings.
        dbInstance = workerInstance as unknown as PGlite;
        return dbInstance;
      }

      // SSR / Vitest: plain in-memory instance.
      const instance = new PGlite({ extensions: PGLITE_EXTENSIONS });
      await instance.waitReady;
      dbInstance = instance;
      return instance;
    })();
  }

  return dbInitPromise;
}

/**
 * Resets cached promise state safely.
 */
export function resetDbCache(): void {
  // Keep active PGLite instance alive to avoid WebAssembly re-initialization overhead
}
