"use client";

import { useCallback, useEffect, useState } from "react";
import { syncRepository } from "@/db/repositories/syncRepository";
import type { SyncOutboxSummary } from "@/db/types";
import { useDatabase } from "@/features/database/DatabaseProvider";

/**
 * Reads the local transactional outbox summary for the settings screen.
 */
export function useSyncStatus() {
  const { status: dbStatus } = useDatabase();
  const [summary, setSummary] = useState<SyncOutboxSummary | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const next = await syncRepository.getOutboxSummary();
      setSummary(next);
      setStatus("ready");
    } catch (err) {
      console.error("Outbox status loading failed:", err);
      setError(err instanceof Error ? err.message : "Unable to read sync status.");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    if (dbStatus !== "ready") return;
    let active = true;

    syncRepository
      .getOutboxSummary()
      .then((next) => {
        if (!active) return;
        setSummary(next);
        setError(null);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error("Outbox status loading failed:", err);
        setError(err instanceof Error ? err.message : "Unable to read sync status.");
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [dbStatus]);

  return { summary, status, error, refresh };
}
