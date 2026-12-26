"use client";

import React from "react";
import { History } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cx, formatCurrency } from "@/lib/utils";
import { useLocale } from "@/features/locale/LocaleProvider";
import type { Product } from "@/types/pos";
import { useInventoryMovements } from "../hooks/useInventoryMovements";
import styles from "./inventory-dialogs.module.css";

interface MovementHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product;
}

/**
 * Dialog listing recent audited inventory movements for a product's default
 * variant, including signed deltas, resulting stock, cost, and notes.
 */
export function MovementHistoryDialog({
  open,
  onOpenChange,
  product,
}: MovementHistoryDialogProps) {
  const { locale, t } = useLocale();
  const { movements, status, error, refresh } = useInventoryMovements(product.id);

  const dateFormatter = new Intl.DateTimeFormat(
    locale === "es" ? "es-ES" : "en-US",
    { dateStyle: "short", timeStyle: "short" }
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={styles["dialog-content-wide"]}>
        <DialogHeader>
          <DialogTitle className={styles["dialog-title"]}>
            <History size={18} />
            {t.inventory.history_title}
          </DialogTitle>
          <DialogDescription>
            {t.inventory.history_desc}{" "}
            <span className={styles["product-name"]}>{product.name}</span>.
          </DialogDescription>
        </DialogHeader>

        {status === "loading" && (
          <div className={styles["state"]}>
            {t.inventory.history_loading}
          </div>
        )}

        {status === "error" && (
          <div className={cx(styles["state"], styles["state-error"])} role="alert">
            <span>{error || t.inventory.error_history_load}</span>
            <Button type="button" size="sm" shape="pill" variant="outline" onClick={refresh}>
              {t.inventory.retry}
            </Button>
          </div>
        )}

        {status === "ready" && movements.length === 0 && (
          <div className={styles["state"]}>{t.inventory.history_empty}</div>
        )}

        {status === "ready" && movements.length > 0 && (
          <div className={styles["table-wrap"]}>
            <table className={styles["table"]}>
              <thead>
                <tr>
                  <th>{t.inventory.col_date}</th>
                  <th>{t.inventory.col_reason}</th>
                  <th>{t.inventory.col_delta}</th>
                  <th>{t.inventory.col_after}</th>
                  <th>{t.inventory.col_cost}</th>
                  <th>{t.inventory.col_notes}</th>
                  <th>{t.inventory.col_user}</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((movement) => {
                  const isPositive = movement.quantityDelta > 0;
                  const reasonKey =
                    movement.reason as keyof typeof t.inventory.reasons;
                  const reasonLabel =
                    t.inventory.reasons[reasonKey] ?? movement.reason;

                  return (
                    <tr key={movement.id}>
                      <td>{dateFormatter.format(new Date(movement.occurredAt))}</td>
                      <td>{reasonLabel}</td>
                      <td
                        className={cx(
                          styles["num"],
                          isPositive
                            ? styles["delta-positive"]
                            : styles["delta-negative"]
                        )}
                      >
                        {isPositive ? "+" : ""}
                        {movement.quantityDelta}
                      </td>
                      <td className={styles["num"]}>{movement.quantityAfter}</td>
                      <td className={styles["num"]}>
                        {movement.unitCost === null
                          ? "—"
                          : formatCurrency(movement.unitCost)}
                      </td>
                      <td>{movement.notes || "—"}</td>
                      <td>{movement.createdByName || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className={styles["dialog-actions"]}>
          <Button
            type="button"
            variant="outline"
            shape="pill"
            onClick={() => onOpenChange(false)}
          >
            {t.inventory.close}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
