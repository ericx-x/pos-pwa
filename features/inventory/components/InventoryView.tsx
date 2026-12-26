"use client";

import React, { useMemo, useState } from "react";
import {
  Package,
  PackagePlus,
  Folder,
  Pencil,
  SlidersHorizontal,
  History,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cx, formatCurrency } from "@/lib/utils";
import { useCatalog } from "@/features/catalog/hooks/useCatalog";
import { ProductFormDialog } from "@/features/catalog/components/ProductFormDialog";
import { CategoryManagerDialog } from "@/features/catalog/components/CategoryManagerDialog";
import { useLocale } from "@/features/locale/LocaleProvider";
import { ViewShell } from "@/features/shared/components/ViewShell";
import type { Product } from "@/types/pos";
import { StockAdjustmentDialog } from "./StockAdjustmentDialog";
import { MovementHistoryDialog } from "./MovementHistoryDialog";
import styles from "./inventory-view.module.css";

/**
 * Inventory workspace for product and category management, audited stock
 * adjustments, and movement history backed by the local PGlite catalog.
 */
export function InventoryView() {
  const { products, searchQuery, setSearchQuery, status, error, refresh } =
    useCatalog();
  const { t } = useLocale();

  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [adjustProduct, setAdjustProduct] = useState<Product | null>(null);
  const [historyProduct, setHistoryProduct] = useState<Product | null>(null);

  const isCatalogReady = status === "ready";

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return products;

    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        product.barcode.toLowerCase().includes(query)
    );
  }, [products, searchQuery]);

  const openNewProduct = () => {
    setEditingProduct(null);
    setProductDialogOpen(true);
  };

  const openEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProductDialogOpen(true);
  };

  const closeProductDialog = (open: boolean) => {
    setProductDialogOpen(open);
    if (!open) setEditingProduct(null);
  };

  return (
    <ViewShell
      icon={<Package size={20} />}
      title={t.inventory.title}
      subtitle={t.inventory.subtitle}
      actions={
        <>
          <Input
            placeholder={t.inventory.filter_placeholder}
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            shape="pill"
            className={styles["filter"]}
          />
          <Button
            type="button"
            variant="outline"
            shape="pill"
            disabled={!isCatalogReady}
            onClick={() => setCategoriesOpen(true)}
            className={styles["toolbar-button"]}
          >
            <Folder size={16} />
            {t.inventory.manage_categories}
          </Button>
          <Button
            type="button"
            shape="pill"
            disabled={!isCatalogReady}
            onClick={openNewProduct}
            className={cx(styles["toolbar-button"], styles["new-button"])}
          >
            <PackagePlus size={16} />
            {t.inventory.new_product}
          </Button>
        </>
      }
    >
      {status === "error" && error && (
        <div className={cx(styles["state"], styles["error-banner"])} role="alert">
          <span>{error}</span>
          <Button
            type="button"
            size="sm"
            shape="pill"
            variant="outline"
            onClick={() => void refresh()}
          >
            {t.inventory.retry}
          </Button>
        </div>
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
                <th>{t.inventory.col_actions}</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} className={styles["state"]}>
                    {status === "loading"
                      ? t.inventory.loading
                      : t.inventory.empty}
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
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
                        <div>{product.sku || "—"}</div>
                        <div className={styles["sku-code"]}>
                          {product.barcode || "—"}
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
                        <div className={styles["row-actions"]}>
                          <Button
                            type="button"
                            size="sm"
                            shape="pill"
                            variant="outline"
                            onClick={() => openEditProduct(product)}
                          >
                            <Pencil size={12} />
                            {t.inventory.edit}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            shape="pill"
                            variant="secondary"
                            onClick={() => setAdjustProduct(product)}
                          >
                            <SlidersHorizontal size={12} />
                            {t.inventory.adjust}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            shape="pill"
                            variant="ghost"
                            onClick={() => setHistoryProduct(product)}
                          >
                            <History size={12} />
                            {t.inventory.history}
                          </Button>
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

      {productDialogOpen && (
        <ProductFormDialog
          key={editingProduct?.id ?? "new"}
          open={productDialogOpen}
          onOpenChange={closeProductDialog}
          product={editingProduct}
        />
      )}

      {categoriesOpen && (
        <CategoryManagerDialog
          open={categoriesOpen}
          onOpenChange={setCategoriesOpen}
        />
      )}

      {adjustProduct && (
        <StockAdjustmentDialog
          key={adjustProduct.id}
          open
          onOpenChange={(open) => {
            if (!open) setAdjustProduct(null);
          }}
          product={adjustProduct}
        />
      )}

      {historyProduct && (
        <MovementHistoryDialog
          key={historyProduct.id}
          open
          onOpenChange={(open) => {
            if (!open) setHistoryProduct(null);
          }}
          product={historyProduct}
        />
      )}
    </ViewShell>
  );
}
