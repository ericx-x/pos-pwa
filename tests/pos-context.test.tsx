import { describe, it, expect } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import React from "react";
import { POSProvider, usePOS } from "@/context/pos-context";
import { MOCK_PRODUCTS } from "@/lib/mock-data";

describe("POS Context State Management", () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <POSProvider>{children}</POSProvider>
  );

  it("should initialize with default empty cart and valid product catalog", async () => {
    const { result } = renderHook(() => usePOS(), { wrapper });

    expect(result.current.cart).toEqual([]);
    expect(result.current.cartItemCount).toBe(0);
    expect(result.current.currentView).toBe("pos");

    await waitFor(() => {
      expect(result.current.isDbReady).toBe(true);
      expect(result.current.products.length).toBeGreaterThan(0);
    }, { timeout: 15000 });
  }, 20000);

  it("should add products to cart and calculate correct subtotal and tax", () => {
    const { result } = renderHook(() => usePOS(), { wrapper });
    const product = MOCK_PRODUCTS[0];

    act(() => {
      result.current.addToCart(product, 2);
    });

    expect(result.current.cart.length).toBe(1);
    expect(result.current.cartItemCount).toBe(2);
    expect(result.current.subtotal).toBe(7.0);
    expect(result.current.taxAmount).toBeCloseTo(7.0 * 0.08, 2);
    expect(result.current.cartTotal).toBeCloseTo(7.0 * 1.08, 2);
  });

  it("should update quantity and remove item when quantity hits 0", () => {
    const { result } = renderHook(() => usePOS(), { wrapper });
    const product = MOCK_PRODUCTS[0];

    act(() => {
      result.current.addToCart(product, 1);
    });

    expect(result.current.cartItemCount).toBe(1);

    act(() => {
      result.current.updateQuantity(product.id, 3);
    });
    expect(result.current.cartItemCount).toBe(3);

    act(() => {
      result.current.updateQuantity(product.id, 0);
    });
    expect(result.current.cart.length).toBe(0);
  });

  it("should apply item discounts accurately", () => {
    const { result } = renderHook(() => usePOS(), { wrapper });
    const product = MOCK_PRODUCTS[0];

    act(() => {
      result.current.addToCart(product, 2);
    });

    act(() => {
      result.current.updateDiscount(product.id, 10);
    });

    expect(result.current.discountAmount).toBeCloseTo(0.7, 2);
    expect(result.current.subtotal).toBeCloseTo(6.3, 2);
  });

  it("should hold and recall orders", () => {
    const { result } = renderHook(() => usePOS(), { wrapper });
    const product = MOCK_PRODUCTS[0];

    act(() => {
      result.current.addToCart(product, 1);
    });

    act(() => {
      result.current.holdCurrentOrder("Table #5");
    });

    expect(result.current.cart.length).toBe(0);
    expect(result.current.heldOrders.length).toBe(1);
    expect(result.current.heldOrders[0].customerName).toBe("Table #5");

    const heldId = result.current.heldOrders[0].id;

    act(() => {
      result.current.recallOrder(heldId);
    });

    expect(result.current.cart.length).toBe(1);
    expect(result.current.heldOrders.length).toBe(0);
  });

  it("should process checkout and reduce stock after DB initialization", async () => {
    const { result } = renderHook(() => usePOS(), { wrapper });

    await waitFor(() => {
      expect(result.current.isDbReady).toBe(true);
    }, { timeout: 15000 });

    const product = result.current.products[0];
    const initialStock = product.stock;

    act(() => {
      result.current.addToCart(product, 2);
    });

    await act(async () => {
      await result.current.processCheckoutAsync("cash", "Jane Doe");
    });

    expect(result.current.cart.length).toBe(0);
    expect(result.current.completedOrders.length).toBe(1);
    expect(result.current.completedOrders[0].customerName).toBe("Jane Doe");

    const updatedProduct = result.current.products.find((p) => p.id === product.id);
    expect(updatedProduct?.stock).toBe(initialStock - 2);
  }, 20000);
});
