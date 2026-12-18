/**
 * Nocte POS service worker.
 *
 * Keeps the application shell and the PGlite runtime (worker chunks,
 * WebAssembly and data files) available while the device is offline so the POS
 * can cold-start and complete sales without network access.
 *
 * Next.js emits content-hashed asset names, which cannot be listed here at
 * build time. The install step therefore discovers them by parsing the fetched
 * HTML and JavaScript chunks, keeping this worker dependency-free.
 */

const CACHE_VERSION = "2";
const CACHE_PREFIX = "nocte-pos-";
const SHELL_CACHE = `${CACHE_PREFIX}shell-${CACHE_VERSION}`;
const ASSET_CACHE = `${CACHE_PREFIX}assets-${CACHE_VERSION}`;

const APP_SHELL_URL = "/";
const APP_ROUTES = [
  APP_SHELL_URL,
  "/inventory",
  "/orders",
  "/customers",
  "/analytics",
  "/settings",
];
const CORE_ASSETS = [...APP_ROUTES, "/manifest.json", "/pos-icon.svg"];
const STATIC_PATH_PREFIX = "/_next/static/";

const CACHEABLE_EXTENSIONS = new Set([
  ".avif",
  ".css",
  ".data",
  ".ico",
  ".jpeg",
  ".jpg",
  ".js",
  ".json",
  ".mjs",
  ".otf",
  ".png",
  ".svg",
  ".ts",
  ".ttf",
  ".wasm",
  ".webp",
  ".woff",
  ".woff2",
]);

const TEXT_EXTENSIONS = new Set([".css", ".html", ".js", ".json", ".mjs", ".ts"]);

// Next.js runtime chunks reference sibling assets through relative paths such
// as "static/chunks/turbopack-worker-*.js". The default Turbopack base path is
// "/_next/", so relative references are normalised against that prefix.
const ABSOLUTE_STATIC_PATTERN = /\/_next\/static\/[A-Za-z0-9_./~-]+/g;
const RELATIVE_STATIC_PATTERN =
  /(?:^|["'(])(static\/(?:chunks|media|css)\/[A-Za-z0-9_./~-]+)/g;
const CSS_URL_PATTERN =
  /url\(\s*["']?([^"')]+\.(?:avif|ico|jpe?g|otf|png|svg|ttf|webp|woff2?))\s*["']?\s*\)/gi;

const MAX_PRECACHE_CONCURRENCY = 6;

/**
 * Returns the pathname for an absolute URL or an origin-relative asset path.
 *
 * @param {string} url Asset URL.
 * @returns {string} URL pathname.
 */
function toPathname(url) {
  return new URL(url, self.location.origin).pathname;
}

/**
 * Returns the lowercase file extension of a pathname, including the dot.
 *
 * @param {string} pathname URL pathname.
 * @returns {string} File extension, or an empty string when absent.
 */
function extensionOf(pathname) {
  const match = pathname.match(/\.([a-z0-9]+)$/i);
  return match ? `.${match[1].toLowerCase()}` : "";
}

/**
 * Returns whether an asset can be safely kept in the offline cache.
 *
 * @param {string} pathname URL pathname.
 * @returns {boolean} `true` when the extension is in the allowlist.
 */
function isCacheableAsset(pathname) {
  return CACHEABLE_EXTENSIONS.has(extensionOf(pathname));
}

/**
 * Returns whether an asset should be scanned for further asset references.
 *
 * @param {string} pathname URL pathname.
 * @returns {boolean} `true` for textual assets.
 */
function isTextAsset(pathname) {
  return TEXT_EXTENSIONS.has(extensionOf(pathname));
}

/**
 * Extracts cacheable Next.js static asset URLs from HTML, JavaScript or CSS.
 *
 * @param {string} source Fetched asset contents.
 * @param {string} sourceUrl URL the contents were fetched from, used to resolve
 *   relative CSS references such as `url(../media/font.woff2)`.
 * @returns {string[]} Unique absolute asset paths.
 */
function extractStaticAssets(source, sourceUrl) {
  const assets = new Set();

  ABSOLUTE_STATIC_PATTERN.lastIndex = 0;
  for (const match of source.matchAll(ABSOLUTE_STATIC_PATTERN)) {
    assets.add(match[0]);
  }

  RELATIVE_STATIC_PATTERN.lastIndex = 0;
  for (const match of source.matchAll(RELATIVE_STATIC_PATTERN)) {
    assets.add(`${STATIC_PATH_PREFIX}${match[1]}`);
  }

  const baseUrl = new URL(sourceUrl, self.location.origin);
  CSS_URL_PATTERN.lastIndex = 0;
  for (const match of source.matchAll(CSS_URL_PATTERN)) {
    try {
      const resolved = new URL(match[1], baseUrl);
      if (
        resolved.origin === self.location.origin &&
        resolved.pathname.startsWith(STATIC_PATH_PREFIX)
      ) {
        assets.add(resolved.pathname);
      }
    } catch {
      // Ignore malformed URL references.
    }
  }

  return [...assets].filter((asset) => isCacheableAsset(toPathname(asset)));
}

/**
 * Populates the shell and asset caches.
 *
 * Each asset is cached on a best-effort basis: a single failed request must
 * not prevent the worker from installing and serving what was cached.
 *
 * @returns {Promise<void>} Resolves once the discovery queue is drained.
 */
async function precache() {
  const [shellCache, assetCache] = await Promise.all([
    caches.open(SHELL_CACHE),
    caches.open(ASSET_CACHE),
  ]);

  const queue = [];
  const seen = new Set(CORE_ASSETS);

  const enqueue = (urls) => {
    for (const url of urls) {
      if (!seen.has(url)) {
        seen.add(url);
        queue.push(url);
      }
    }
  };

  await Promise.all(
    CORE_ASSETS.map(async (url) => {
      try {
        const response = await fetch(url, { cache: "reload" });
        if (response.status !== 200) {
          return;
        }

        await shellCache.put(url, response.clone());

        if (isTextAsset(toPathname(url))) {
          enqueue(extractStaticAssets(await response.text(), url));
        }
      } catch {
        // Best effort: installation proceeds with whatever was reachable.
      }
    })
  );

  let cursor = 0;

  const drain = async () => {
    while (cursor < queue.length) {
      const url = queue[cursor];
      cursor += 1;

      try {
        const response = await fetch(url, { cache: "reload" });
        if (response.status !== 200) {
          continue;
        }

        await assetCache.put(url, response.clone());

        if (isTextAsset(toPathname(url))) {
          enqueue(extractStaticAssets(await response.text(), url));
        }
      } catch {
        // Runtime caching retries assets that could not be fetched now.
      }
    }
  };

  await Promise.all(
    Array.from({ length: MAX_PRECACHE_CONCURRENCY }, () => drain())
  );
}

/**
 * Serves a request from the cache, falling back to the network.
 *
 * @param {Request} request Fetch request.
 * @returns {Promise<Response>} Cached or network response.
 */
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) {
    return cached;
  }

  const response = await fetch(request);
  if (response.status === 200) {
    try {
      const assetCache = await caches.open(ASSET_CACHE);
      await assetCache.put(request, response.clone());
    } catch {
      // A cache write failure must not break an otherwise valid response.
    }
  }

  return response;
}

/**
 * Serves navigations from the network and falls back to the cached app shell.
 *
 * @param {Request} request Navigation request.
 * @returns {Promise<Response>} Network or cached shell response.
 */
async function handleNavigation(request) {
  const shellCache = await caches.open(SHELL_CACHE);

  const pathname = toPathname(request.url);

  try {
    const response = await fetch(request);
    if (response.status === 200 && APP_ROUTES.includes(pathname)) {
      try {
        await shellCache.put(pathname, response.clone());
      } catch {
        // A cache write failure must not break the live navigation response.
      }
    }

    return response;
  } catch (error) {
    const cachedRoute = APP_ROUTES.includes(pathname)
      ? await shellCache.match(pathname)
      : undefined;
    if (cachedRoute) {
      return cachedRoute;
    }

    const cachedShell = await shellCache.match(APP_SHELL_URL);
    if (cachedShell) {
      return cachedShell;
    }

    throw error;
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter(
            (cacheName) =>
              cacheName.startsWith(CACHE_PREFIX) &&
              cacheName !== SHELL_CACHE &&
              cacheName !== ASSET_CACHE
          )
          .map((cacheName) => caches.delete(cacheName))
      );

      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(request));
    return;
  }

  if (
    url.pathname.startsWith(STATIC_PATH_PREFIX) ||
    url.pathname === "/manifest.json" ||
    url.pathname === "/pos-icon.svg"
  ) {
    event.respondWith(cacheFirst(request));
  }
});
