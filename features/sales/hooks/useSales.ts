"use client";

import { createContext, useContext } from "react";
import type { Order } from "@/types/pos";
import type { CreateSaleInput } from "@/db/types";
import type { ResourceStatus } from "@/features/catalog/hooks/useCatalog";

export interface SalesContextValue {
  sales: Order[];
  status: ResourceStatus;
  error: string | null;
  refreshSales: () => Promise<void>;
  createSale: (input: CreateSaleInput) => Promise<Order>;
}

export const SalesContext = createContext<SalesContextValue | undefined>(undefined);

/**
 * Entity hook for completed sales history and sale creation.
 */
export function useSales(): SalesContextValue {
  const context = useContext(SalesContext);
  if (!context) {
    throw new Error("useSales must be used within a SalesProvider.");
  }
  return context;
}
