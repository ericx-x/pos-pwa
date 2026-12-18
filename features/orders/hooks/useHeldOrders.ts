"use client";

import { createContext, useContext } from "react";
import type { CartItem, HeldOrder } from "@/types/pos";

export interface HoldOrderDraft {
  orderNumber: string;
  customerName: string;
  items: CartItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
}

export interface HeldOrdersContextValue {
  heldOrders: HeldOrder[];
  error: string | null;
  holdOrder: (draft: HoldOrderDraft) => Promise<HeldOrder>;
  deleteHeldOrder: (orderId: string) => Promise<void>;
}

export const HeldOrdersContext = createContext<HeldOrdersContextValue | undefined>(undefined);

/**
 * Entity hook for paused/held tickets.
 */
export function useHeldOrders(): HeldOrdersContextValue {
  const context = useContext(HeldOrdersContext);
  if (!context) {
    throw new Error("useHeldOrders must be used within a HeldOrdersProvider.");
  }
  return context;
}
