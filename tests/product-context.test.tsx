import { describe, it, expect } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import React from "react";
import { ProductProvider, useProducts } from "@/context/product-context";
import { fetchProductosFromDb } from "@/lib/db";

describe("ProductContext and PGLite Database Integration", () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <ProductProvider>{children}</ProductProvider>
  );

  it(
    "should initialize PGLite database and load seeded products",
    async () => {
      const { result } = renderHook(() => useProducts(), { wrapper });

      await waitFor(
        () => {
          expect(result.current.isDbReady).toBe(true);
        },
        { timeout: 10000 }
      );

      expect(result.current.products.length).toBeGreaterThan(0);
      const firstProduct = result.current.products[0];
      expect(firstProduct).toHaveProperty("id");
      expect(firstProduct).toHaveProperty("name");
      expect(firstProduct).toHaveProperty("price");
      expect(firstProduct).toHaveProperty("stock");
    },
    15000
  );

  it(
    "should filter products by category and search query",
    async () => {
      const { result } = renderHook(() => useProducts(), { wrapper });

      await waitFor(
        () => {
          expect(result.current.isDbReady).toBe(true);
        },
        { timeout: 10000 }
      );

      act(() => {
        result.current.setSelectedCategory("beverages");
      });

      expect(result.current.filteredProducts.every((p) => p.categoryId === "beverages")).toBe(true);

      act(() => {
        result.current.setSelectedCategory("all");
        result.current.setSearchQuery("Espresso");
      });

      expect(result.current.filteredProducts.some((p) => p.name.includes("Espresso"))).toBe(true);
    },
    15000
  );

  it(
    "should update stock in React state and PGLite database",
    async () => {
      const { result } = renderHook(() => useProducts(), { wrapper });

      await waitFor(
        () => {
          expect(result.current.isDbReady).toBe(true);
        },
        { timeout: 10000 }
      );

      const targetProduct = result.current.products[0];
      const newStock = 999;

      await act(async () => {
        await result.current.updateStock(targetProduct.id, newStock);
      });

      const updatedProduct = result.current.products.find((p) => p.id === targetProduct.id);
      expect(updatedProduct?.stock).toBe(newStock);

      if (result.current.db) {
        const dbProducts = await fetchProductosFromDb();
        const dbTarget = dbProducts.find((p) => p.id === targetProduct.id);
        expect(dbTarget?.stock).toBe(newStock);
      }
    },
    15000
  );
});
