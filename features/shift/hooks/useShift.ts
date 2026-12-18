"use client";

import { createContext, useContext } from "react";
import type { CashierShift } from "@/types/pos";

export interface ShiftContextValue {
  shift: CashierShift | null;
  error: string | null;
  addSaleToShift: (total: number) => Promise<void>;
}

export const ShiftContext = createContext<ShiftContextValue | undefined>(undefined);

/**
 * Entity hook for the active cashier shift.
 */
export function useShift(): ShiftContextValue {
  const context = useContext(ShiftContext);
  if (!context) {
    throw new Error("useShift must be used within a ShiftProvider.");
  }
  return context;
}
