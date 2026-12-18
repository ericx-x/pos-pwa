"use client";

import React, { useState } from "react";
import { ScanBarcode, Plus, CheckCircle2, AlertCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cx, formatCurrency } from "@/lib/utils";
import { useCatalog } from "@/features/catalog/hooks/useCatalog";
import { useCart } from "@/features/cart/hooks/useCart";
import { useLocale } from "@/features/locale/LocaleProvider";
import styles from "./barcode-modal.module.css";

interface BarcodeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Barcode lookup modal supporting scanner input and quick test codes.
 */
export function BarcodeModal({ isOpen, onClose }: BarcodeModalProps) {
  const { findProductByCode, products } = useCatalog();
  const { addItem } = useCart();
  const { t } = useLocale();

  const [barcodeInput, setBarcodeInput] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);

  const addByCode = (code: string): boolean => {
    const product = findProductByCode(code);
    if (!product) {
      setMessage(t.barcode.not_found.replace("{code}", code));
      setHasError(true);
      return false;
    }

    addItem(product, 1);
    setMessage(
      `${t.barcode.added}: ${product.name} (${formatCurrency(product.price)})`
    );
    setHasError(false);
    return true;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!barcodeInput.trim()) return;
    if (addByCode(barcodeInput.trim())) setBarcodeInput("");
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={styles["content"]}>
        <DialogHeader>
          <DialogTitle className={styles["title"]}>
            <span className={styles["title-icon"]}>
              <ScanBarcode size={16} />
            </span>
            {t.barcode.title}
          </DialogTitle>
          <DialogDescription>{t.barcode.description}</DialogDescription>
        </DialogHeader>

        <div className={styles["body"]}>
          <form onSubmit={handleSubmit} className={styles["form"]}>
            <Input
              type="text"
              placeholder={t.barcode.placeholder}
              value={barcodeInput}
              onChange={(event) => setBarcodeInput(event.target.value)}
              shape="pill"
              autoFocus
              className={styles["input"]}
            />
            <Button
              type="submit"
              shape="pill"
              className={styles["scan-button"]}
            >
              {t.barcode.scan}
            </Button>
          </form>

          {message && (
            <div
              className={cx(
                styles["feedback"],
                hasError ? styles["feedback-error"] : styles["feedback-success"]
              )}
              role="status"
            >
              {hasError ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
              <span>{message}</span>
            </div>
          )}

          <div className={styles["quick"]}>
            <span className={styles["quick-label"]}>{t.barcode.quick_barcodes}</span>
            <div className={styles["quick-grid"]}>
              {products.slice(0, 4).map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => addByCode(product.barcode)}
                  className={styles["quick-item"]}
                >
                  <span className={styles["quick-text"]}>
                    <span className={styles["quick-name"]}>{product.name}</span>
                    <span className={styles["quick-code"]}>{product.barcode}</span>
                  </span>
                  <span className={styles["quick-plus"]}>
                    <Plus size={12} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={styles["footer"]}>
          <Button type="button" variant="outline" shape="pill" onClick={onClose} className={styles["done-button"]}>
            {t.barcode.done}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
