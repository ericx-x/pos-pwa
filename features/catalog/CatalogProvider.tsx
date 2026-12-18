"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  catalogRepository,
  type CatalogSnapshot,
} from "@/db/repositories/catalogRepository";
import { buildCategoryList, mapRowToProduct } from "@/db/mappers";
import { useDatabase } from "@/features/database/DatabaseProvider";
import type { Product, ProductCategory } from "@/types/pos";
import { CatalogContext, type ResourceStatus } from "./hooks/useCatalog";

/**
 * Loads the local catalog and owns search/category filters plus stock updates.
 */
export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const { status: dbStatus } = useDatabase();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [status, setStatus] = useState<ResourceStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const applySnapshot = useCallback((snapshot: CatalogSnapshot) => {
    const mappedProducts = snapshot.products.map(mapRowToProduct);
    setProducts(mappedProducts);
    setCategories(buildCategoryList(snapshot.categories, mappedProducts));
  }, []);

  const refresh = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      applySnapshot(await catalogRepository.loadCatalog());
      setStatus("ready");
    } catch (err) {
      console.error("Catalog loading failed:", err);
      setError(err instanceof Error ? err.message : "Unable to load the local catalog.");
      setStatus("error");
    }
  }, [applySnapshot]);

  useEffect(() => {
    if (dbStatus !== "ready") return;
    let active = true;

    catalogRepository
      .loadCatalog()
      .then((snapshot) => {
        if (!active) return;
        applySnapshot(snapshot);
        setError(null);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error("Catalog loading failed:", err);
        setError(err instanceof Error ? err.message : "Unable to load the local catalog.");
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [dbStatus, applySnapshot]);

  const updateStock = useCallback(
    async (productId: string, newStock: number) => {
      const nextStock = Math.max(0, newStock);
      const previousProducts = products;

      setProducts((items) =>
        items.map((product) =>
          product.id === productId ? { ...product, stock: nextStock } : product
        )
      );

      try {
        await catalogRepository.updateStock(productId, nextStock);
      } catch (err) {
        setProducts(previousProducts);
        const message = err instanceof Error ? err.message : "Stock update failed.";
        setError(message);
        throw err;
      }
    },
    [products]
  );

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === "all" || product.categoryId === selectedCategory;
      const matchesSearch =
        query === "" ||
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        product.barcode.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const findProductByCode = useCallback(
    (code: string): Product | null => {
      const normalized = code.trim().toLowerCase();
      if (!normalized) return null;

      return (
        products.find(
          (product) =>
            product.barcode.toLowerCase() === normalized ||
            product.sku.toLowerCase() === normalized ||
            product.id.toLowerCase() === normalized
        ) ?? null
      );
    },
    [products]
  );

  return (
    <CatalogContext.Provider
      value={{
        products,
        categories,
        filteredProducts,
        selectedCategory,
        setSelectedCategory,
        searchQuery,
        setSearchQuery,
        status,
        error,
        refresh,
        updateStock,
        findProductByCode,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
}
