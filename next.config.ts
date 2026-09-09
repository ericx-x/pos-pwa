import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite/WASM requires cross-origin isolation for SharedArrayBuffer.
  // These headers enable `crossOriginIsolated` in the browser so that
  // WebAssembly.Memory with a shared buffer can be allocated.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin",
          },
          {
            key: "Cross-Origin-Embedder-Policy",
            value: "require-corp",
          },
        ],
      },
    ];
  },

  // Allow Turbopack (used by `next dev`) to process .wasm assets shipped
  // by @electric-sql/pglite instead of treating them as unknown binary files.
  turbopack: {
    rules: {
      "*.wasm": {
        loaders: [],
        as: "*.wasm",
      },
    },
  },
};

export default nextConfig;
