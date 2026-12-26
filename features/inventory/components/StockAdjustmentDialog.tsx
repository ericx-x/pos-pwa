"use client";

import React, { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cx, getErrorMessage } from "@/lib/utils";
import { useCatalog } from "@/features/catalog/hooks/useCatalog";
import { useLocale } from "@/features/locale/LocaleProvider";
import type { InventoryReason } from "@/db/types";
import type { Product } from "@/types/pos";
import styles from "./inventory-dialogs.module.css";

interface StockAdjustmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product;
}

const ADJUSTABLE_REASONS: InventoryReason[] = [
  "purchase_receive",
  "manual_adjustment",
  "stock_count",
  "sale_return",
  "shrinkage",
  "damage",
  "return_to_supplier",
  "transfer",
];

/**
 * Dialog that records an audited signed stock movement for a product's
 * default variant, including optional purchase cost updates.
 */
export function StockAdjustmentDialog({
  open,
  onOpenChange,
  product,
}: StockAdjustmentDialogProps) {
  const { adjustStock } = useCatalog();
  const { t } = useLocale();

  const [reason, setReason] = useState<InventoryReason>("manual_adjustment");
  const [deltaInput, setDeltaInput] = useState("");
  const [unitCostInput, setUnitCostInput] = useState(String(product.cost));
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const parsedDelta = Number(deltaInput);
  const hasDelta = deltaInput.trim() !== "" && Number.isFinite(parsedDelta);
  const predictedStock = hasDelta ? product.stock + parsedDelta : product.stock;
  const isPurchase = reason === "purchase_receive";

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!hasDelta || parsedDelta === 0) {
      setFormError(t.inventory.error_delta_required);
      return;
    }

    if (isPurchase && parsedDelta <= 0) {
      setFormError(t.inventory.error_purchase_positive);
      return;
    }

    if (predictedStock < 0) {
      setFormError(t.inventory.error_negative_stock);
      return;
    }

    let unitCost: number | undefined;
    if (isPurchase) {
      unitCost = Number(unitCostInput || 0);
      if (!Number.isFinite(unitCost) || unitCost < 0) {
        setFormError(t.inventory.error_unit_cost);
        return;
      }
    }

    setIsSaving(true);
    setFormError(null);
    try {
      await adjustStock({
        productId: product.id,
        delta: parsedDelta,
        reason,
        notes: notes.trim() || undefined,
        unitCost,
      });
      onOpenChange(false);
    } catch (err) {
      setFormError(getErrorMessage(err, t.inventory.error_adjust));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={styles["dialog-content"]}>
        <DialogHeader>
          <DialogTitle className={styles["dialog-title"]}>
            <SlidersHorizontal size={18} />
            {t.inventory.adjust_title}
          </DialogTitle>
          <DialogDescription>
            {t.inventory.adjust_desc} <span className={styles["product-name"]}>{product.name}</span>.
          </DialogDescription>
        </DialogHeader>

        <div className={styles["summary"]}>
          <div className={styles["summary-card"]}>
            <span className={styles["summary-label"]}>
              {t.inventory.current_stock}
            </span>
            <span className={styles["summary-value"]}>
              {product.stock} {t.inventory.units}
            </span>
          </div>
          <div className={styles["summary-card"]}>
            <span className={styles["summary-label"]}>{t.inventory.new_stock}</span>
            <span
              className={cx(
                styles["summary-value"],
                predictedStock < 0 && styles["summary-value-negative"]
              )}
            >
              {predictedStock} {t.inventory.units}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className={styles["form"]}>
          <div className={styles["field"]}>
            <label className={styles["label"]} htmlFor="adjust-reason">
              {t.inventory.reason}
            </label>
            <select
              id="adjust-reason"
              value={reason}
              onChange={(event) =>
                setReason(event.target.value as InventoryReason)
              }
              className={styles["select"]}
            >
              {ADJUSTABLE_REASONS.map((option) => (
                <option key={option} value={option}>
                  {t.inventory.reasons[option]}
                </option>
              ))}
            </select>
          </div>

          <div className={styles["field"]}>
            <label className={styles["label"]} htmlFor="adjust-delta">
              {t.inventory.quantity_delta}
            </label>
            <Input
              id="adjust-delta"
              type="number"
              step="any"
              value={deltaInput}
              onChange={(event) => setDeltaInput(event.target.value)}
              shape="pill"
              autoFocus
            />
            <span className={styles["hint"]}>
              {t.inventory.quantity_delta_hint}
            </span>
          </div>

          {isPurchase && (
            <div className={styles["field"]}>
              <label className={styles["label"]} htmlFor="adjust-unit-cost">
                {t.inventory.unit_cost}
              </label>
              <Input
                id="adjust-unit-cost"
                type="number"
                min="0"
                step="0.01"
                value={unitCostInput}
                onChange={(event) => setUnitCostInput(event.target.value)}
                shape="pill"
              />
              <span className={styles["hint"]}>
                {t.inventory.unit_cost_hint}
              </span>
            </div>
          )}

          <div className={styles["field"]}>
            <label className={styles["label"]} htmlFor="adjust-notes">
              {t.inventory.notes}
            </label>
            <textarea
              id="adjust-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder={t.inventory.notes_placeholder}
              className={styles["textarea"]}
              rows={2}
            />
          </div>

          {formError && (
            <p className={styles["error"]} role="alert">
              {formError}
            </p>
          )}

          <div className={styles["dialog-actions"]}>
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
              {isSaving ? t.inventory.adjusting : t.inventory.apply_adjustment}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
