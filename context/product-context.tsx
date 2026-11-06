"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import { Product, ProductCategory } from "@/types/pos";
import { MOCK_PRODUCTS, MOCK_CATEGORIES } from "@/lib/mock-data";
import { initDatabase } from "@/db/init";
import { productsRepository } from "@/db/repositories/productsRepository";
import { mapRowToProduct, mapRowToCategory, buildCategoryList } from "@/db/mappers";
import { PGlite } from "@electric-sql/pglite";

// Re-export mappers so existing consumers that import from this module continue
// to work without modification.
export { mapRowToProduct, mapRowToCategory };

interface ProductContextType {
  products: Product[];
  categories: ProductCategory[];
  selectedCategory: string;
  setSelectedCategory: (categoryId: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filteredProducts: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  updateStock: (productId: string, newStock: number) => Promise<void>;
  refreshProducts: () => Promise<void>;
  isDbReady: boolean;
  db: PGlite | null;
}

const ProductContext = createContext<ProductContextType | undefined>(undefined);

/**
 * Product Context Provider powered by PGlite IndexedDB repository.
 * Provides instant client-side rendering with background database sync.
 */
export function ProductProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<PGlite | null>(null);
  const [isDbReady, setIsDbReady] = useState<boolean>(false);
  const [products, setProducts] = useState<Product[]>(MOCK_PRODUCTS);
  const [categories, setCategories] = useState<ProductCategory[]>(MOCK_CATEGORIES);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const refreshProducts = useCallback(async () => {
    try {
      const rows = await productsRepository.getAllProducts();
      if (rows.length > 0) {
        setProducts(rows.map(mapRowToProduct));
      }
    } catch (err) {
      console.error("Error refreshing products from PGlite repository:", err);
    }
  }, []);

  // Initialize PGlite database and fetch products from DAL repository
  useEffect(() => {
    let isMounted = true;

    async function init() {
      try {
        const instance = await initDatabase();
        if (!isMounted) return;
        setDb(instance);

        const { products: productRows, categories: categoryRows } =
          await productsRepository.loadCatalog();

        if (isMounted) {
          if (productRows.length > 0) {
            setProducts(productRows.map(mapRowToProduct));
          }

          if (categoryRows.length > 0) {
            setCategories(buildCategoryList(categoryRows, productRows.length));
          }

          setIsDbReady(true);
        }
      } catch (err) {
        console.error("Failed to initialize PGlite DB repository:", err);
        if (isMounted) setIsDbReady(true);
      }
    }

    init();

    return () => {
      isMounted = false;
    };
  }, []);

  // Update product stock level in PGlite DB
  const updateStock = useCallback(
    async (productId: string, newStock: number) => {
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, stock: newStock } : p))
      );

      try {
        await productsRepository.updateStock(productId, newStock);
      } catch (err) {
        console.error("Failed to update product stock in PGlite repository:", err);
      }
    },
    []
  );

  // Filter products by selected category and search query
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCategory =
        selectedCategory === "all" || p.categoryId === selectedCategory;
      const matchesSearch =
        searchQuery === "" ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.barcode.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const value = {
    products,
    categories,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    filteredProducts,
    setProducts,
    updateStock,
    refreshProducts,
    isDbReady,
    db,
  };

  return (
    <ProductContext.Provider value={value}>{children}</ProductContext.Provider>
  );
}

/**
 * Hook to consume Product context.
 */
export function useProducts() {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error("useProducts must be used within a ProductProvider");
  }
  return context;
}
