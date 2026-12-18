"use client";

import React, { useCallback, useMemo, useReducer } from "react";
import type { CartItem, Product } from "@/types/pos";
import { calculateCartSummary } from "./model/cart-calculations";
import { CartContext } from "./hooks/useCart";

type CartAction =
  | { type: "add"; product: Product; quantity: number }
  | { type: "remove"; productId: string }
  | { type: "quantity"; productId: string; quantity: number }
  | { type: "discount"; productId: string; discountPercent: number }
  | { type: "clear" }
  | { type: "restore"; items: CartItem[] };

/**
 * Pure cart reducer; all mutations produce a new items array.
 */
function cartReducer(state: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case "add": {
      const existing = state.find((item) => item.product.id === action.product.id);
      if (existing) {
        return state.map((item) =>
          item.product.id === action.product.id
            ? {
                ...item,
                quantity: Math.max(1, item.quantity + action.quantity),
                unitPrice: action.product.price,
                product: action.product,
              }
            : item
        );
      }

      return [
        ...state,
        {
          id: `item-${action.product.id}`,
          product: action.product,
          quantity: Math.max(1, action.quantity),
          unitPrice: action.product.price,
          discountPercent: 0,
        },
      ];
    }
    case "remove":
      return state.filter((item) => item.product.id !== action.productId);
    case "quantity":
      if (action.quantity <= 0) {
        return state.filter((item) => item.product.id !== action.productId);
      }
      return state.map((item) =>
        item.product.id === action.productId
          ? { ...item, quantity: action.quantity }
          : item
      );
    case "discount":
      return state.map((item) =>
        item.product.id === action.productId
          ? {
              ...item,
              discountPercent: Math.max(0, Math.min(100, action.discountPercent)),
            }
          : item
      );
    case "clear":
      return [];
    case "restore":
      return action.items;
  }
}

/**
 * Owns the active sale ticket. Contains no persistence or database access.
 */
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, dispatch] = useReducer(cartReducer, []);

  const addItem = useCallback((product: Product, quantity = 1) => {
    dispatch({ type: "add", product, quantity });
  }, []);
  const removeItem = useCallback((productId: string) => {
    dispatch({ type: "remove", productId });
  }, []);
  const updateQuantity = useCallback((productId: string, quantity: number) => {
    dispatch({ type: "quantity", productId, quantity });
  }, []);
  const updateDiscount = useCallback((productId: string, discountPercent: number) => {
    dispatch({ type: "discount", productId, discountPercent });
  }, []);
  const clear = useCallback(() => dispatch({ type: "clear" }), []);
  const restore = useCallback((nextItems: CartItem[]) => {
    dispatch({ type: "restore", items: nextItems });
  }, []);

  const summary = useMemo(() => calculateCartSummary(items), [items]);

  const value = useMemo(
    () => ({
      items,
      ...summary,
      addItem,
      removeItem,
      updateQuantity,
      updateDiscount,
      clear,
      restore,
    }),
    [items, summary, addItem, removeItem, updateQuantity, updateDiscount, clear, restore]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
