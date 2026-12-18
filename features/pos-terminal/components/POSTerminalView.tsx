"use client";

import React from "react";
import { SearchX } from "lucide-react";
import { useCatalog } from "@/features/catalog/hooks/useCatalog";
import { useLocale } from "@/features/locale/LocaleProvider";
import { CategoryBar } from "@/features/catalog/components/CategoryBar";
import { ProductCard } from "@/features/catalog/components/ProductCard";
import { POSCart } from "@/features/cart/components/POSCart";
import styles from "./pos-terminal-view.module.css";

/**
 * POS terminal route: catalog grid, category filter, and live ticket.
 */
export function POSTerminalView() {
  const { filteredProducts, searchQuery, status, error } = useCatalog();
  const { t } = useLocale();

  return (
    <div className={styles["container"]}>
      <div className={styles["catalog"]}>
        <CategoryBar />

        {status === "error" ? (
          <p className={`${styles["state-text"]} ${styles["state-error"]}`}>
            {error ?? "Unable to load products."}
          </p>
        ) : status === "loading" && filteredProducts.length === 0 ? (
          <p className={styles["state-text"]}>Loading catalog…</p>
        ) : filteredProducts.length === 0 ? (
          <div className={styles["empty"]}>
            <div className={styles["empty-icon"]}>
              <SearchX size={28} strokeWidth={1.5} />
            </div>
            <h4 className={styles["empty-title"]}>{t.pos.no_items_found}</h4>
            <p className={styles["empty-text"]}>
              {t.pos.no_items_desc.replace("{query}", searchQuery)}
            </p>
          </div>
        ) : (
          <div className={styles["grid"]}>
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>

      <div className={styles["cart-column"]}>
        <POSCart />
      </div>
    </div>
  );
}
