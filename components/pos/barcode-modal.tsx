"use client";

import React, { useState } from "react";
import { usePOS } from "@/context/pos-context";
import { useLocale } from "@/context/locale-context";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScanBarcode, Plus, CheckCircle2, AlertCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface BarcodeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Barcode Scanner Modal for Quick Item Lookup and Barcode Gun Input.
 * Aligned with UI/UX Design Guidelines:
 * - Minimal, monochromatic surfaces with subtle highlights
 * - Pill-based badges and circular 50% controls
 * - Refined spacing and clear visual hierarchy
 */
export function BarcodeModal({ isOpen, onClose }: BarcodeModalProps) {
  const { barcodeScanProduct, products } = usePOS();
  const { t } = useLocale();

  const [barcodeInput, setBarcodeInput] = useState<string>("");
  const [lastScannedMessage, setLastScannedMessage] = useState<string | null>(null);
  const [hasError, setHasError] = useState<boolean>(false);

  const handleScanSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!barcodeInput.trim()) return;

    const matched = barcodeScanProduct(barcodeInput.trim());
    if (matched) {
      setLastScannedMessage(`${t.barcode.added}: ${matched.name} (${formatCurrency(matched.price)})`);
      setHasError(false);
      setBarcodeInput("");
    } else {
      setLastScannedMessage(t.barcode.not_found.replace("{code}", barcodeInput));
      setHasError(true);
    }
  };

  const handleQuickBarcode = (barcode: string) => {
    const matched = barcodeScanProduct(barcode);
    if (matched) {
      setLastScannedMessage(`${t.barcode.added}: ${matched.name} (${formatCurrency(matched.price)})`);
      setHasError(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-6 rounded-[32px] border border-slate-100/80 dark:border-border/40 bg-white dark:bg-card shadow-2xl">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-lg font-bold flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs">
              <ScanBarcode className="h-4 w-4" />
            </span>
            {t.barcode.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t.barcode.description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Barcode input form */}
          <form onSubmit={handleScanSubmit} className="flex gap-2">
            <Input
              type="text"
              placeholder={t.barcode.placeholder}
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              shape="pill"
              autoFocus
              className="text-xs sm:text-sm font-mono bg-white dark:bg-card border border-slate-200/60 dark:border-border/50"
            />
            <Button
              type="submit"
              shape="pill"
              className="px-5 text-xs font-bold shrink-0 bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 shadow-xs"
            >
              {t.barcode.scan}
            </Button>
          </form>

          {/* Feedback banner */}
          {lastScannedMessage && (
            <div
              className={`flex items-center gap-2 p-3.5 rounded-[20px] text-xs font-semibold animate-in fade-in-50 duration-200 ease-in ${
                hasError
                  ? "bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                  : "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              }`}
            >
              {hasError ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              )}
              <span className="truncate">{lastScannedMessage}</span>
            </div>
          )}

          {/* Quick Barcode Testing Shortcuts */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-border/40">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              {t.barcode.quick_barcodes}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {products.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleQuickBarcode(p.barcode)}
                  className="flex items-center justify-between p-2.5 rounded-[20px] bg-slate-50/70 dark:bg-slate-900/30 hover:bg-slate-100/60 dark:hover:bg-slate-800/40 border border-slate-100/60 dark:border-border/30 text-left text-xs transition-all duration-150 ease-in cursor-pointer select-none active:scale-95"
                >
                  <div className="flex flex-col truncate pr-1">
                    <span className="font-semibold text-foreground truncate">
                      {p.name}
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {p.barcode}
                    </span>
                  </div>
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-2xs">
                    <Plus className="h-3 w-3" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <Button
            type="button"
            variant="outline"
            shape="pill"
            onClick={onClose}
            className="text-xs"
          >
            {t.barcode.done}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
