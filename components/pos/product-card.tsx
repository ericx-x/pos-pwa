"use client";

import React from "react";
import { Product } from "@/types/pos";
import { usePOS } from "@/context/pos-context";
import { useLocale } from "@/context/locale-context";
import { formatCurrency, cn } from "@/lib/utils";
import { Plus, AlertTriangle, Sparkles } from "lucide-react";

interface ProductCardProps {
  product: Product;
}

/**
 * Product Card for POS Catalog Grid.
 * Conforms to UI/UX guidelines:
 * - Minimal, soft surfaces with subtle ambient elevation and highlights
 * - Pill badges and circular 50% controls
 * - Refined monochromatic typography with soft pastel accents
 */
export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, cart } = usePOS();
  const { t } = useLocale();

  const cartItem = cart.find((item) => item.product.id === product.id);
  const currentInCart = cartItem ? cartItem.quantity : 0;
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= product.lowStockThreshold;

  const handleCardClick = () => {
    if (!isOutOfStock) {
      addToCart(product, 1);
    }
  };

  return (
    <div
      onClick={handleCardClick}
      className={cn(
        "group relative flex flex-col justify-between rounded-[28px] p-4 sm:p-4.5 transition-all duration-200 ease-in-out select-none border border-slate-100/80 dark:border-border/40 cursor-pointer active:scale-[0.98] shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)]",
        isOutOfStock
          ? "opacity-45 pointer-events-none bg-slate-50/80 dark:bg-slate-900/40"
          : currentInCart > 0
          ? "bg-slate-50/90 dark:bg-slate-800/40 ring-1 ring-slate-900/10 dark:ring-white/20"
          : "bg-white dark:bg-card hover:bg-slate-50/50 dark:hover:bg-slate-800/20"
      )}
    >
      {/* Top Header: Category Pill, Color Tag & Hot Badge */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100/80 dark:bg-muted/60 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
            {product.color && (
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: product.color }}
              />
            )}
            {product.categoryName}
          </span>
          {product.isPopular && (
            <span className="flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
              <Sparkles className="h-3 w-3" />
              {t.product.hot}
            </span>
          )}
        </div>

        {/* Circular Cart Counter Badge if item is in cart */}
        {currentInCart > 0 && (
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 dark:bg-white font-bold text-white dark:text-slate-900 text-xs shadow-xs animate-in zoom-in-75">
            {currentInCart}
          </span>
        )}
      </div>

      {/* Product Image / Info */}
      <div className="my-3 flex flex-col">
        {product.imageUrl && (
          <div className="mb-2.5 h-24 w-full overflow-hidden rounded-[20px] bg-slate-50 dark:bg-muted/30">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200 ease-in-out"
            />
          </div>
        )}

        <h4 className="text-sm sm:text-base font-bold text-foreground line-clamp-2 leading-snug group-hover:text-primary transition-colors duration-150">
          {product.name}
        </h4>

        <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-mono text-[11px] opacity-75">
            {product.sku}
          </span>
          {isLowStock && (
            <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400 text-[11px]">
              <AlertTriangle className="h-3 w-3" />
              {product.stock} {t.product.left}
            </span>
          )}
          {!isLowStock && !isOutOfStock && (
            <span className="text-[11px] font-medium">
              {product.stock} {t.product.in_stock}
            </span>
          )}
        </div>
      </div>

      {/* Bottom Footer: Price & Circular Add Button */}
      <div className="mt-1 flex items-center justify-between pt-2 border-t border-slate-100/60 dark:border-border/30">
        <span className="text-base sm:text-lg font-extrabold font-mono text-foreground">
          {formatCurrency(product.price)}
        </span>

        {/* Circular Add Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (!isOutOfStock) addToCart(product, 1);
          }}
          aria-label={`Add ${product.name} to cart`}
          disabled={isOutOfStock}
          className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 shadow-xs transition-all duration-200 ease-in-out active:scale-90 cursor-pointer disabled:opacity-40"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
}
