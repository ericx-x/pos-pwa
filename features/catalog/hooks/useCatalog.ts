"use client";

import { createContext, useContext } from "react";
import type { Product, ProductCategory } from "@/types/pos";

export type ResourceStatus = "idle" | "loading" | "ready" | "error";

export interface CatalogContextValue {
  products: Product[];
  categories: ProductCategory[];
  filteredProducts: Product[];
  selectedCategory: string;
  setSelectedCategory: (categoryId: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  status: ResourceStatus;
  error: string | null;
  refresh: () => Promise<void>;
  updateStock: (productId: string, newStock: number) => Promise<void>;
  findProductByCode: (code: string) => Product | null;
}

export const CatalogContext = createContext<CatalogContextValue | undefined>(undefined);

/**
 * Entity hook for the product catalog and inventory levels.
 */
export function useCatalog(): CatalogContextValue {
  const context = useContext(CatalogContext);
  if (!context) {
    throw new Error("useCatalog must be used within a CatalogProvider.");
  }
  return context;
}
