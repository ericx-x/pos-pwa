"use client";

import { createContext, useContext } from "react";
import type { CartItem, Product } from "@/types/pos";
import type { CartSummary } from "../model/cart-calculations";

export interface CartContextValue extends CartSummary {
  items: CartItem[];
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  updateDiscount: (productId: string, discountPercent: number) => void;
  clear: () => void;
  restore: (items: CartItem[]) => void;
}

export const CartContext = createContext<CartContextValue | undefined>(undefined);

/**
 * Entity hook for the active ticket/cart and its derived totals.
 */
export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return context;
}
