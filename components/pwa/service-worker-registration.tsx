"use client";

import { useEffect } from "react";

const SERVICE_WORKER_URL = "/sw.js";

/**
 * Registers the offline service worker for production builds.
 *
 * Development builds skip registration so cached production assets cannot
 * interfere with the hot-reload pipeline. Any worker left behind by a previous
 * production session is unregistered on the same origin.
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return;
    }

    if (process.env.NODE_ENV !== "production") {
      void navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          Promise.all(
            registrations.map((registration) => registration.unregister())
          )
        )
        .catch(() => {
          // Development cleanup is best effort.
        });

      return;
    }

    const register = () => {
      void navigator.serviceWorker
        .register(SERVICE_WORKER_URL, {
          scope: "/",
          updateViaCache: "none",
        })
        .catch((error) => {
          console.error("Failed to register the service worker.", error);
        });
    };

    if (document.readyState === "complete") {
      register();
      return;
    }

    window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}
