"use client";

import { createContext, useContext } from "react";
import type { Customer } from "@/types/pos";
import type { ResourceStatus } from "@/features/catalog/hooks/useCatalog";

export interface CustomersContextValue {
  customers: Customer[];
  status: ResourceStatus;
  error: string | null;
  refreshCustomers: () => Promise<void>;
  createCustomer: (input: { name: string; phone?: string; email?: string }) => Promise<Customer>;
}

export const CustomersContext = createContext<CustomersContextValue | undefined>(undefined);

/**
 * Entity hook for the customer directory.
 */
export function useCustomers(): CustomersContextValue {
  const context = useContext(CustomersContext);
  if (!context) {
    throw new Error("useCustomers must be used within a CustomersProvider.");
  }
  return context;
}
