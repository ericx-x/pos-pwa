"use client";

import React, { useState } from "react";
import { usePOS } from "@/context/pos-context";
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
 */
export function BarcodeModal({ isOpen, onClose }: BarcodeModalProps) {
  const { barcodeScanProduct, products } = usePOS();
  const [barcodeInput, setBarcodeInput] = useState<string>("");
  const [lastScannedMessage, setLastScannedMessage] = useState<string | null>(null);
  const [hasError, setHasError] = useState<boolean>(false);

  const handleScanSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!barcodeInput.trim()) return;

    const matched = barcodeScanProduct(barcodeInput.trim());
    if (matched) {
      setLastScannedMessage(`Added: ${matched.name} (${formatCurrency(matched.price)})`);
      setHasError(false);
      setBarcodeInput("");
    } else {
      setLastScannedMessage(`No item found matching barcode/SKU "${barcodeInput}"`);
      setHasError(true);
    }
  };

  const handleQuickBarcode = (barcode: string) => {
    const matched = barcodeScanProduct(barcode);
    if (matched) {
      setLastScannedMessage(`Added: ${matched.name} (${formatCurrency(matched.price)})`);
      setHasError(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-6 rounded-3xl border border-border bg-card">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-[50%] bg-primary/10 text-primary">
              <ScanBarcode className="h-4 w-4" />
            </span>
            Barcode / SKU Scanner
          </DialogTitle>
          <DialogDescription className="text-xs">
            Scan with a USB/Bluetooth barcode reader or simulate below.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Barcode input form */}
          <form onSubmit={handleScanSubmit} className="flex gap-2">
            <Input
              type="text"
              placeholder="Scan or type barcode (e.g. 75010001)..."
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              shape="pill"
              autoFocus
              className="text-xs sm:text-sm font-mono"
            />
            <Button
              type="submit"
              shape="pill"
              className="px-5 text-xs font-bold shrink-0 bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              SCAN
            </Button>
          </form>

          {/* Feedback banner */}
          {lastScannedMessage && (
            <div
              className={`flex items-center gap-2 p-3 rounded-2xl text-xs font-medium border animate-in fade-in-50 duration-200 ease-in ${
                hasError
                  ? "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
                  : "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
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
          <div className="space-y-2 pt-2 border-t border-border">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Quick Test Barcodes
            </span>
            <div className="grid grid-cols-2 gap-2">
              {products.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleQuickBarcode(p.barcode)}
                  className="flex items-center justify-between p-2 rounded-2xl bg-muted/50 hover:bg-muted border border-border/80 text-left text-xs transition-all duration-150 ease-in cursor-pointer select-none active:scale-95"
                >
                  <div className="flex flex-col truncate pr-1">
                    <span className="font-semibold text-foreground truncate">
                      {p.name}
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {p.barcode}
                    </span>
                  </div>
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[50%] bg-primary/15 text-primary">
                    <Plus className="h-3.5 w-3.5" />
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
            Done Scanning
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
