"use client";

import React, { useState } from "react";
import { PackagePlus, Pencil, Archive } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/utils";
import { useCatalog } from "@/features/catalog/hooks/useCatalog";
import { useLocale } from "@/features/locale/LocaleProvider";
import type { Product } from "@/types/pos";
import styles from "./catalog-dialogs.module.css";

interface ProductFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
}

/**
 * Dialog for creating, editing, and archiving a product together with its
 * default variant, price, tax assignment, and inventory settings.
 */
export function ProductFormDialog({
  open,
  onOpenChange,
  product,
}: ProductFormDialogProps) {
  const {
    categories,
    taxRates,
    createProduct,
    updateProduct,
    archiveProduct,
  } = useCatalog();
  const { t } = useLocale();

  const [name, setName] = useState(product?.name ?? "");
  const [categoryId, setCategoryId] = useState(
    product?.categoryId && product.categoryId !== "all" ? product.categoryId : ""
  );
  const [description, setDescription] = useState(product?.description ?? "");
  const [sku, setSku] = useState(product?.sku ?? "");
  const [barcode, setBarcode] = useState(product?.barcode ?? "");
  const [price, setPrice] = useState(
    product ? String(product.price) : ""
  );
  const [costPrice, setCostPrice] = useState(
    product ? String(product.cost) : "0"
  );
  const [taxRateId, setTaxRateId] = useState(
    product ? (product.taxRateId ?? "") : (taxRates[0]?.id ?? "")
  );
  const [reorderPoint, setReorderPoint] = useState(
    product ? String(product.lowStockThreshold) : "10"
  );
  const [initialStock, setInitialStock] = useState("0");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);

  const activeCategories = categories.filter((category) => category.id !== "all");
  const isEditing = Boolean(product);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!name.trim()) {
      setFormError(t.inventory.error_name_required);
      return;
    }

    const input = {
      categoryId: categoryId || null,
      name,
      description,
      sku,
      barcode,
      price: Number(price || 0),
      costPrice: Number(costPrice || 0),
      taxRateId: taxRateId || null,
      reorderPoint: Number(reorderPoint || 0),
    };

    setIsSaving(true);
    setFormError(null);

    try {
      if (product) {
        await updateProduct(product.id, input);
      } else {
        await createProduct({
          ...input,
          initialStock: Number(initialStock || 0),
        });
      }
      onOpenChange(false);
    } catch (err) {
      setFormError(getErrorMessage(err, t.inventory.error_save));
    } finally {
      setIsSaving(false);
    }
  };

  const handleArchive = async () => {
    if (!product) return;

    if (!confirmArchive) {
      setConfirmArchive(true);
      return;
    }

    setIsSaving(true);
    setFormError(null);
    try {
      await archiveProduct(product.id);
      onOpenChange(false);
    } catch (err) {
      setFormError(getErrorMessage(err, t.inventory.error_archive));
      setConfirmArchive(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={styles["dialog-content"]}>
        <DialogHeader>
          <DialogTitle className={styles["dialog-title"]}>
            {isEditing ? <Pencil size={18} /> : <PackagePlus size={18} />}
            {isEditing ? t.inventory.product_edit_title : t.inventory.product_new_title}
          </DialogTitle>
          <DialogDescription>{t.inventory.product_desc}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className={styles["form"]}>
          <div className={styles["field-full"]}>
            <label className={styles["label"]} htmlFor="product-name">
              {t.inventory.field_name}
            </label>
            <Input
              id="product-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              shape="pill"
              autoFocus
            />
          </div>

          <div className={styles["form-grid"]}>
            <div className={styles["field"]}>
              <label className={styles["label"]} htmlFor="product-category">
                {t.inventory.field_category}
              </label>
              <select
                id="product-category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className={styles["select"]}
              >
                <option value="">{t.inventory.category_none}</option>
                {activeCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles["field"]}>
              <label className={styles["label"]} htmlFor="product-tax">
                {t.inventory.field_tax}
              </label>
              <select
                id="product-tax"
                value={taxRateId}
                onChange={(event) => setTaxRateId(event.target.value)}
                className={styles["select"]}
              >
                <option value="">{t.inventory.tax_none}</option>
                {taxRates.map((rate) => (
                  <option key={rate.id} value={rate.id}>
                    {rate.name} ({rate.ratePercent}%
                    {rate.isInclusive ? ` ${t.inventory.tax_inclusive}` : ""})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles["field-full"]}>
            <label className={styles["label"]} htmlFor="product-description">
              {t.inventory.field_description}
            </label>
            <textarea
              id="product-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className={styles["textarea"]}
              rows={2}
            />
          </div>

          <div className={styles["form-grid"]}>
            <div className={styles["field"]}>
              <label className={styles["label"]} htmlFor="product-sku">
                {t.inventory.field_sku}
              </label>
              <Input
                id="product-sku"
                value={sku}
                onChange={(event) => setSku(event.target.value)}
                shape="pill"
              />
            </div>

            <div className={styles["field"]}>
              <label className={styles["label"]} htmlFor="product-barcode">
                {t.inventory.field_barcode}
              </label>
              <Input
                id="product-barcode"
                value={barcode}
                onChange={(event) => setBarcode(event.target.value)}
                shape="pill"
              />
            </div>
          </div>

          <div className={styles["form-grid"]}>
            <div className={styles["field"]}>
              <label className={styles["label"]} htmlFor="product-price">
                {t.inventory.field_price}
              </label>
              <Input
                id="product-price"
                type="number"
                min="0"
                step="0.01"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                shape="pill"
              />
            </div>

            <div className={styles["field"]}>
              <label className={styles["label"]} htmlFor="product-cost">
                {t.inventory.field_cost}
              </label>
              <Input
                id="product-cost"
                type="number"
                min="0"
                step="0.01"
                value={costPrice}
                onChange={(event) => setCostPrice(event.target.value)}
                shape="pill"
              />
            </div>
          </div>

          <div className={styles["form-grid"]}>
            <div className={styles["field"]}>
              <label className={styles["label"]} htmlFor="product-reorder">
                {t.inventory.field_reorder}
              </label>
              <Input
                id="product-reorder"
                type="number"
                min="0"
                step="1"
                value={reorderPoint}
                onChange={(event) => setReorderPoint(event.target.value)}
                shape="pill"
              />
            </div>

            {!isEditing && (
              <div className={styles["field"]}>
                <label className={styles["label"]} htmlFor="product-initial-stock">
                  {t.inventory.field_initial_stock}
                </label>
                <Input
                  id="product-initial-stock"
                  type="number"
                  min="0"
                  step="1"
                  value={initialStock}
                  onChange={(event) => setInitialStock(event.target.value)}
                  shape="pill"
                />
              </div>
            )}
          </div>

          {formError && (
            <p className={styles["error"]} role="alert">
              {formError}
            </p>
          )}

          <div className={styles["dialog-actions"]}>
            {isEditing && (
              <Button
                type="button"
                variant="destructive"
                shape="pill"
                onClick={() => void handleArchive()}
                disabled={isSaving}
                className={styles["archive-button"]}
              >
                <Archive size={14} />
                {confirmArchive ? t.inventory.confirm_archive : t.inventory.archive}
              </Button>
            )}

            <div className={styles["action-group"]}>
              <Button
                type="button"
                variant="outline"
                shape="pill"
                onClick={() => onOpenChange(false)}
                disabled={isSaving}
              >
                {t.checkout.cancel}
              </Button>
              <Button type="submit" shape="pill" disabled={isSaving}>
                {isSaving
                  ? t.inventory.saving
                  : isEditing
                    ? t.inventory.save_changes
                    : t.inventory.create_product}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
