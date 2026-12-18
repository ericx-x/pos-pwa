"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { initDatabase } from "@/db/init";
import { resetDbConnection } from "@/db/client";

type DatabaseStatus = "initializing" | "ready" | "error";

interface DatabaseContextValue {
  status: DatabaseStatus;
  error: string | null;
  retry: () => void;
}

const DatabaseContext = createContext<DatabaseContextValue | undefined>(undefined);

/**
 * Owns the PGlite initialization lifecycle and exposes an explicit retry path.
 */
export function DatabaseProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<DatabaseStatus>("initializing");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    initDatabase()
      .then(() => {
        if (active) setStatus("ready");
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error("Local database initialization failed:", err);
        setError(err instanceof Error ? err.message : "Unable to open local storage.");
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    resetDbConnection();
    setStatus("initializing");
    setError(null);
    setAttempt((value) => value + 1);
  }, []);

  return (
    <DatabaseContext.Provider value={{ status, error, retry }}>
      {children}
    </DatabaseContext.Provider>
  );
}

/**
 * Consumes the database lifecycle state.
 */
export function useDatabase(): DatabaseContextValue {
  const context = useContext(DatabaseContext);
  if (!context) {
    throw new Error("useDatabase must be used within a DatabaseProvider.");
  }
  return context;
}
