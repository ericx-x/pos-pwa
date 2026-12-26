"use client";

import { createContext, useContext } from "react";
import type {
  AdjustStockInput,
  CategoryInput,
  CreateProductInput,
  ProductInput,
} from "@/db/types";
import type { Product, ProductCategory, TaxRateOption } from "@/types/pos";

export type ResourceStatus = "idle" | "loading" | "ready" | "error";

export interface CatalogContextValue {
  products: Product[];
  categories: ProductCategory[];
  taxRates: TaxRateOption[];
  filteredProducts: Product[];
  selectedCategory: string;
  setSelectedCategory: (categoryId: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  status: ResourceStatus;
  error: string | null;
  refresh: () => Promise<void>;
  createProduct: (input: CreateProductInput) => Promise<void>;
  updateProduct: (productId: string, input: ProductInput) => Promise<void>;
  archiveProduct: (productId: string) => Promise<void>;
  adjustStock: (input: AdjustStockInput) => Promise<number>;
  createCategory: (input: CategoryInput) => Promise<void>;
  updateCategory: (categoryId: string, input: CategoryInput) => Promise<void>;
  archiveCategory: (categoryId: string) => Promise<void>;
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
