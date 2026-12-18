"use client";

import React from "react";
import { Plus, AlertTriangle, Sparkles } from "lucide-react";
import { cx, formatCurrency } from "@/lib/utils";
import { useCart } from "@/features/cart/hooks/useCart";
import { useLocale } from "@/features/locale/LocaleProvider";
import type { Product } from "@/types/pos";
import styles from "./product-card.module.css";

interface ProductCardProps {
  product: Product;
}

/**
 * Catalog product card with stock state, category tag, and quick add action.
 */
export function ProductCard({ product }: ProductCardProps) {
  const { addItem, items } = useCart();
  const { t } = useLocale();

  const cartItem = items.find((item) => item.product.id === product.id);
  const currentInCart = cartItem?.quantity ?? 0;
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= product.lowStockThreshold;

  const handleAdd = () => {
    if (!isOutOfStock) addItem(product, 1);
  };

  return (
    <div
      onClick={handleAdd}
      className={cx(
        styles["card"],
        isOutOfStock && styles["card-disabled"],
        currentInCart > 0 && styles["card-in-cart"]
      )}
    >
      <div className={styles["top"]}>
        <div className={styles["tags"]}>
          <span className={styles["category-pill"]}>
            <span
              className={styles["color-dot"]}
              style={{ backgroundColor: product.categoryColor }}
            />
            {product.categoryName}
          </span>
          {product.stock > 20 && (
            <span className={styles["popular"]}>
              <Sparkles size={12} />
              {t.product.hot}
            </span>
          )}
        </div>

        {currentInCart > 0 && (
          <span className={styles["cart-counter"]}>{currentInCart}</span>
        )}
      </div>

      <div className={styles["info"]}>
        <h4 className={styles["name"]}>{product.name}</h4>
        <div className={styles["meta"]}>
          <span className={styles["sku"]}>{product.sku}</span>
          {isLowStock ? (
            <span className={styles["low"]}>
              <AlertTriangle size={12} />
              {product.stock} {t.product.left}
            </span>
          ) : !isOutOfStock ? (
            <span className={styles["stock"]}>
              {product.stock} {t.product.in_stock}
            </span>
          ) : null}
        </div>
      </div>

      <div className={styles["footer"]}>
        <span className={styles["price"]}>{formatCurrency(product.price)}</span>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            handleAdd();
          }}
          aria-label={`Add ${product.name} to cart`}
          disabled={isOutOfStock}
          className={styles["add-button"]}
        >
          <Plus size={16} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}
