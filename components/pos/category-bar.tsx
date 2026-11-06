"use client";

import React from "react";
import { usePOS } from "@/context/pos-context";
import { cn } from "@/lib/utils";
import { Coffee, Croissant, Utensils, Cookie, LayoutGrid } from "lucide-react";

/**
 * Maps category icon name to Lucide component
 */
function getCategoryIcon(name: string, className = "h-4 w-4") {
  switch (name) {
    case "Coffee":
      return <Coffee className={className} />;
    case "Croissant":
      return <Croissant className={className} />;
    case "Utensils":
      return <Utensils className={className} />;
    case "Cookie":
      return <Cookie className={className} />;
    default:
      return <LayoutGrid className={className} />;
  }
}

/**
 * Fast Category Selector Bar for POS Catalog.
 * Styled with soft pill geometry, tactile feedback, and monochromatic visual hierarchy.
 */
export function CategoryBar() {
  const { categories, selectedCategory, setSelectedCategory, products } = usePOS();

  const getCategoryCount = (catId: string) => {
    if (catId === "all") return products.length;
    return products.filter((p) => p.categoryId === catId).length;
  };

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-2 pt-0.5 no-scrollbar select-none">
      {categories.map((category) => {
        const isSelected = selectedCategory === category.id;
        const count = getCategoryCount(category.id);

        return (
          <button
            key={category.id}
            type="button"
            onClick={() => setSelectedCategory(category.id)}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-all duration-200 ease-in-out cursor-pointer active:scale-95 shadow-xs",
              isSelected
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                : "bg-white/80 dark:bg-card/70 text-muted-foreground border border-slate-100/80 dark:border-border/40 hover:bg-white dark:hover:bg-card hover:text-foreground"
            )}
          >
            {/* Circular Icon Container */}
            <div
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors duration-150",
                isSelected
                  ? "bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-900"
                  : "bg-slate-100 dark:bg-muted text-foreground"
              )}
            >
              {getCategoryIcon(category.iconName, "h-3.5 w-3.5")}
            </div>
            <span>{category.name}</span>
            {/* Pill Count Badge */}
            <span
              className={cn(
                "flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold transition-colors duration-150",
                isSelected
                  ? "bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-900"
                  : "bg-slate-100 dark:bg-muted text-muted-foreground"
              )}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
