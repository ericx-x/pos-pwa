"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  catalogRepository,
  type CatalogSnapshot,
} from "@/db/repositories/catalogRepository";
import { inventoryRepository } from "@/db/repositories/inventoryRepository";
import {
  buildCategoryList,
  mapRowToProduct,
  mapRowToTaxRate,
} from "@/db/mappers";
import { useDatabase } from "@/features/database/DatabaseProvider";
import type { Product, ProductCategory, TaxRateOption } from "@/types/pos";
import type {
  AdjustStockInput,
  CategoryInput,
  CreateProductInput,
  ProductInput,
} from "@/db/types";
import { CatalogContext, type ResourceStatus } from "./hooks/useCatalog";

/**
 * Loads the local catalog and owns catalog CRUD, category management, and
 * audited inventory adjustments.
 */
export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const { status: dbStatus } = useDatabase();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [taxRates, setTaxRates] = useState<TaxRateOption[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [status, setStatus] = useState<ResourceStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const applySnapshot = useCallback((snapshot: CatalogSnapshot) => {
    const mappedProducts = snapshot.products.map(mapRowToProduct);
    setProducts(mappedProducts);
    setCategories(buildCategoryList(snapshot.categories, mappedProducts));
    setTaxRates(snapshot.taxRates.map(mapRowToTaxRate));
  }, []);

  const reloadCatalog = useCallback(async () => {
    const snapshot = await catalogRepository.loadCatalog();
    applySnapshot(snapshot);
  }, [applySnapshot]);

  const refresh = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      await reloadCatalog();
      setStatus("ready");
    } catch (err) {
      console.error("Catalog loading failed:", err);
      setError(err instanceof Error ? err.message : "Unable to load the local catalog.");
      setStatus("error");
    }
  }, [reloadCatalog]);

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

  const createProduct = useCallback(
    async (input: CreateProductInput) => {
      try {
        await catalogRepository.createProduct(input);
        await reloadCatalog();
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to create product.";
        setError(message);
        throw err;
      }
    },
    [reloadCatalog]
  );

  const updateProduct = useCallback(
    async (productId: string, input: ProductInput) => {
      try {
        await catalogRepository.updateProduct(productId, input);
        await reloadCatalog();
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to update product.";
        setError(message);
        throw err;
      }
    },
    [reloadCatalog]
  );

  const archiveProduct = useCallback(
    async (productId: string) => {
      try {
        await catalogRepository.archiveProduct(productId);
        await reloadCatalog();
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to archive product.";
        setError(message);
        throw err;
      }
    },
    [reloadCatalog]
  );

  const adjustStock = useCallback(
    async (input: AdjustStockInput) => {
      try {
        const nextStock = await inventoryRepository.adjustStock(input);
        await reloadCatalog();
        setError(null);
        return nextStock;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Stock adjustment failed.";
        setError(message);
        throw err;
      }
    },
    [reloadCatalog]
  );

  const createCategory = useCallback(
    async (input: CategoryInput) => {
      try {
        await catalogRepository.createCategory(input);
        await reloadCatalog();
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to create category.";
        setError(message);
        throw err;
      }
    },
    [reloadCatalog]
  );

  const updateCategory = useCallback(
    async (categoryId: string, input: CategoryInput) => {
      try {
        await catalogRepository.updateCategory(categoryId, input);
        await reloadCatalog();
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to update category.";
        setError(message);
        throw err;
      }
    },
    [reloadCatalog]
  );

  const archiveCategory = useCallback(
    async (categoryId: string) => {
      try {
        await catalogRepository.archiveCategory(categoryId);
        await reloadCatalog();
        setError(null);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to archive category.";
        setError(message);
        throw err;
      }
    },
    [reloadCatalog]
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
        taxRates,
        filteredProducts,
        selectedCategory,
        setSelectedCategory,
        searchQuery,
        setSearchQuery,
        status,
        error,
        refresh,
        createProduct,
        updateProduct,
        archiveProduct,
        adjustStock,
        createCategory,
        updateCategory,
        archiveCategory,
        findProductByCode,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
}
