"use client";

import React from "react";
import { Product } from "@/types/pos";
import { usePOS } from "@/context/pos-context";
import { formatCurrency, cn } from "@/lib/utils";
import { Plus, AlertTriangle, Sparkles, Tag } from "lucide-react";

interface ProductCardProps {
  product: Product;
}

/**
 * Product Card for POS Catalog Grid.
 * Displays product data loaded from PGLite database with visual indicators for stock, category, and color tag.
 */
export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, cart } = usePOS();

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
        "group relative flex flex-col justify-between rounded-[32px] p-4 transition-all duration-200 ease-in select-none border-none cursor-pointer active:scale-95 shadow-sm hover:shadow-md",
        isOutOfStock
          ? "opacity-50 pointer-events-none bg-slate-50"
          : currentInCart > 0
          ? "bg-blue-50/70 dark:bg-blue-950/30 shadow-blue-500/10"
          : "bg-white hover:bg-slate-50"
      )}
    >
      {/* Top Header: Category Badge, Color dot & Popular Flag */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground border border-border/50">
            {product.color && (
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: product.color }}
              />
            )}
            {product.categoryName}
          </span>
          {product.isPopular && (
            <span className="flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
              <Sparkles className="h-3 w-3" />
              HOT
            </span>
          )}
        </div>

        {/* 50% Circular Cart Counter Badge if item is in cart */}
        {currentInCart > 0 && (
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[50%] bg-blue-600 font-bold text-white text-xs shadow-sm animate-in zoom-in-75">
            {currentInCart}
          </span>
        )}
      </div>

      {/* Product Image / Info */}
      <div className="my-3 flex flex-col">
        {product.imageUrl && (
          <div className="mb-2 h-24 w-full overflow-hidden rounded-2xl bg-muted/30">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-200 ease-in"
            />
          </div>
        )}

        <h4 className="text-sm sm:text-base font-bold text-foreground line-clamp-2 leading-tight group-hover:text-primary transition-colors duration-150 ease-in">
          {product.name}
        </h4>

        <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-mono text-[11px] opacity-75">
            {product.sku}
          </span>
          {isLowStock && (
            <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400 text-[11px]">
              <AlertTriangle className="h-3 w-3" />
              {product.stock} left
            </span>
          )}
          {!isLowStock && !isOutOfStock && (
            <span className="text-[11px] font-medium">
              {product.stock} in stock
            </span>
          )}
        </div>
      </div>

      {/* Bottom Footer: Price & 50% Circular Add Button */}
      <div className="mt-1 flex items-center justify-between pt-2 border-t-0">
        <span className="text-base sm:text-lg font-extrabold text-foreground">
          {formatCurrency(product.price)}
        </span>

        {/* 50% Circular Add Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (!isOutOfStock) addToCart(product, 1);
          }}
          aria-label={`Add ${product.name} to cart`}
          disabled={isOutOfStock}
          className="flex h-9 w-9 items-center justify-center rounded-[50%] bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 transition-all duration-200 ease-in active:scale-90 cursor-pointer disabled:opacity-40"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
}
