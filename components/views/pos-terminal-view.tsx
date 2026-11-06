"use client";

import React from "react";
import { usePOS } from "@/context/pos-context";
import { useLocale } from "@/context/locale-context";
import { CategoryBar } from "@/components/pos/category-bar";
import { ProductCard } from "@/components/pos/product-card";
import { POSCart } from "@/components/pos/pos-cart";
import { SearchX } from "lucide-react";

/**
 * Main POS Terminal & Cashier Register View.
 *
 * Responsive behavior:
 * - Desktop: Split-screen layout with product catalog on the left and active ticket on the right.
 * - Smartphones and Tablets: Product catalog takes 100% of the viewport width while the
 *   Ticket Sidebar smoothly transforms into a sticky top-right dropdown menu.
 *
 * Visual design follows UI_UX_GUIDELINES.md:
 * - Monochromatic elegance, soft tactile surfaces, intentional whitespace, pill geometries.
 */
export function POSTerminalView() {
  const { filteredProducts, searchQuery } = usePOS();
  const { t } = useLocale();

  return (
    <div className="flex flex-1 flex-col lg:flex-row gap-4 sm:gap-6 p-4 sm:p-6 h-[calc(100vh-5rem)] overflow-hidden">
      {/* ── Left Column: Category Filter Bar & Product Catalog Grid ── */}
      <div className="flex flex-1 flex-col overflow-hidden gap-3.5 min-w-0">
        {/* Category Filter Pills */}
        <CategoryBar />

        {/* Scrollable Products Grid */}
        <div className="flex-1 overflow-y-auto pr-1 pb-6 no-scrollbar">
          {filteredProducts.length === 0 ? (
            <div className="flex h-72 flex-col items-center justify-center text-center p-8 bg-white dark:bg-card rounded-[32px] shadow-[0_2px_16px_rgba(0,0,0,0.03)] border border-slate-100/80 dark:border-border/40">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100/80 dark:bg-slate-800 text-slate-400 mb-3.5 shadow-inner">
                <SearchX className="h-7 w-7 stroke-[1.5]" />
              </div>
              <h4 className="text-base font-bold text-foreground">
                {t.pos.no_items_found}
              </h4>
              <p className="text-xs text-muted-foreground mt-1.5 max-w-sm leading-relaxed">
                {t.pos.no_items_desc.replace("{query}", searchQuery)}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4.5">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Right Column: Live POS Ticket Sidebar / Mobile Dropdown ── */}
      <div className="w-full lg:w-[380px] xl:w-[420px] shrink-0 h-auto lg:h-full">
        <POSCart />
      </div>
    </div>
  );
}
