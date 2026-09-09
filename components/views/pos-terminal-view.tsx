"use client";

import React from "react";
import { usePOS } from "@/context/pos-context";
import { CategoryBar } from "@/components/pos/category-bar";
import { ProductCard } from "@/components/pos/product-card";
import { POSCart } from "@/components/pos/pos-cart";
import { Sparkles, Layers, SearchX } from "lucide-react";

/**
 * Main POS Terminal & Cashier Register View.
 * Provides split-screen layout for product catalog and live active ticket.
 */
export function POSTerminalView() {
  const { filteredProducts, searchQuery, selectedCategory } = usePOS();

  return (
    <div className="flex flex-1 flex-col lg:flex-row gap-4 p-3 sm:p-5 h-[calc(100vh-4rem)] overflow-hidden">
      {/* Left Column: Category Bar & Product Grid */}
      <div className="flex flex-1 flex-col overflow-hidden gap-3">
        {/* Category Filter Pills */}
        <CategoryBar />

        {/* Products Grid */}
        <div className="flex-1 overflow-y-auto pr-1 pb-4">
          {filteredProducts.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center p-6 bg-white rounded-[32px] border-none shadow-sm">
              <div className="flex h-16 w-16 items-center justify-center rounded-[50%] bg-slate-50 text-slate-400 mb-3">
                <SearchX className="h-8 w-8" />
              </div>
              <h4 className="text-base font-bold text-foreground">
                No items found
              </h4>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                No products match &ldquo;{searchQuery}&rdquo; in the selected category. Try searching for a different keyword or SKU.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Live POS Ticket / Cart */}
      <div className="w-full lg:w-[380px] xl:w-[420px] shrink-0 h-auto lg:h-full">
        <POSCart />
      </div>
    </div>
  );
}
