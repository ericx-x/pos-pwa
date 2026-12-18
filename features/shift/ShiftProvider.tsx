"use client";

import React, { useCallback, useEffect, useState } from "react";
import { shiftRepository } from "@/db/repositories/shiftRepository";
import { mapRowToShift } from "@/db/mappers";
import { useDatabase } from "@/features/database/DatabaseProvider";
import type { CashierShift } from "@/types/pos";
import { ShiftContext } from "./hooks/useShift";

/**
 * Owns the active shift loaded from local persistence and updates its totals.
 */
export function ShiftProvider({ children }: { children: React.ReactNode }) {
  const { status: dbStatus } = useDatabase();
  const [shift, setShift] = useState<CashierShift | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (dbStatus !== "ready") return;
    let active = true;

    shiftRepository
      .getActiveShift()
      .then((row) => {
        if (active) setShift(row ? mapRowToShift(row) : null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error("Active shift loading failed:", err);
        setError(err instanceof Error ? err.message : "Unable to load active shift.");
      });

    return () => {
      active = false;
    };
  }, [dbStatus]);

  const addSaleToShift = useCallback(
    async (total: number) => {
      if (!shift) return;
      await shiftRepository.addSale(shift.id, total);
      setShift((previous) =>
        previous
          ? {
              ...previous,
              totalSales: previous.totalSales + total,
              orderCount: previous.orderCount + 1,
            }
          : previous
      );
    },
    [shift]
  );

  return (
    <ShiftContext.Provider value={{ shift, error, addSaleToShift }}>
      {children}
    </ShiftContext.Provider>
  );
}
