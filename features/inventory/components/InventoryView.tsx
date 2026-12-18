"use client";

import React, { useMemo, useState } from "react";
import { Package, Plus, Minus, AlertTriangle, CheckCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cx, formatCurrency, getErrorMessage } from "@/lib/utils";
import { useCatalog } from "@/features/catalog/hooks/useCatalog";
import { useLocale } from "@/features/locale/LocaleProvider";
import { ViewShell } from "@/features/shared/components/ViewShell";
import styles from "./inventory-view.module.css";

/**
 * Inventory screen bound to the local catalog with search filtering and
 * optimistic stock adjustments persisted through the catalog repository.
 */
export function InventoryView() {
  const { products, status, updateStock } = useCatalog();
  const { t } = useLocale();
  const [searchTerm, setSearchTerm] = useState("");
  const [adjustError, setAdjustError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return products;

    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        product.barcode.toLowerCase().includes(query)
    );
  }, [products, searchTerm]);

  const handleAdjustStock = async (
    productId: string,
    currentStock: number,
    delta: number
  ) => {
    setAdjustError(null);
    try {
      await updateStock(productId, Math.max(0, currentStock + delta));
    } catch (err) {
      setAdjustError(getErrorMessage(err, "Unable to update stock."));
    }
  };

  return (
    <ViewShell
      icon={<Package size={20} />}
      title={t.inventory.title}
      subtitle={t.inventory.subtitle}
      actions={
        <Input
          placeholder={t.inventory.filter_placeholder}
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          shape="pill"
          className={styles["filter"]}
        />
      }
    >
      {adjustError && (
        <p className={cx(styles["state"], styles["error"])} role="alert">
          {adjustError}
        </p>
      )}

      <div className={styles["card"]}>
        <div className={styles["table-wrap"]}>
          <table className={styles["table"]}>
            <thead>
              <tr>
                <th>{t.inventory.col_product}</th>
                <th>{t.inventory.col_category}</th>
                <th>{t.inventory.col_sku}</th>
                <th>{t.inventory.col_price}</th>
                <th>{t.inventory.col_stock}</th>
                <th>{t.inventory.col_adjust}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className={styles["state"]}>
                    {status === "loading"
                      ? "Loading catalog…"
                      : t.pos.no_items_found}
                  </td>
                </tr>
              ) : (
                filtered.map((product) => {
                  const isLow = product.stock <= product.lowStockThreshold;

                  return (
                    <tr key={product.id}>
                      <td>
                        <div className={styles["product"]}>
                          <span
                            className={styles["dot"]}
                            style={{ backgroundColor: product.categoryColor }}
                          />
                          <span>{product.name}</span>
                        </div>
                      </td>
                      <td>
                        <span className={styles["category-chip"]}>
                          {product.categoryName}
                        </span>
                      </td>
                      <td className={styles["sku"]}>
                        <div>{product.sku}</div>
                        <div className={styles["sku-code"]}>
                          {product.barcode}
                        </div>
                      </td>
                      <td className={styles["price"]}>
                        {formatCurrency(product.price)}
                      </td>
                      <td>
                        <span
                          className={cx(
                            styles["stock"],
                            isLow ? styles["stock-low"] : styles["stock-ok"]
                          )}
                        >
                          {isLow ? (
                            <AlertTriangle size={12} />
                          ) : (
                            <CheckCircle size={12} />
                          )}
                          {product.stock} {t.inventory.units}
                        </span>
                      </td>
                      <td>
                        <div className={styles["adjust"]}>
                          <button
                            type="button"
                            onClick={() =>
                              void handleAdjustStock(product.id, product.stock, -1)
                            }
                            aria-label={`Decrease stock for ${product.name}`}
                            className={styles["adjust-button"]}
                          >
                            <Minus size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleAdjustStock(product.id, product.stock, 1)
                            }
                            aria-label={`Increase stock for ${product.name}`}
                            className={cx(
                              styles["adjust-button"],
                              styles["adjust-plus"]
                            )}
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </ViewShell>
  );
}
