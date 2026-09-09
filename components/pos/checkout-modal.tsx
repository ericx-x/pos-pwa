"use client";

import React, { useState } from "react";
import { usePOS } from "@/context/pos-context";
import { PaymentMethod, Order } from "@/types/pos";
import { formatCurrency, cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Banknote,
  CreditCard,
  QrCode,
  CheckCircle2,
  Printer,
  Sparkles,
  ArrowRight,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerName: string;
}

/**
 * Checkout & Payment Modal for POS PWA.
 * Connects directly to `salesRepository.createSale` for atomic SQL transactions in PGlite (IndexedDB).
 */
export function CheckoutModal({
  isOpen,
  onClose,
  customerName,
}: CheckoutModalProps) {
  const { cartTotal, subtotal, taxAmount, discountAmount, processCheckoutAsync, shift, cart } =
    usePOS();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [tenderAmount, setTenderAmount] = useState<number>(cartTotal);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  // Async transaction processing state & error feedback
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Suggested Cash tender buttons
  const cashSuggestions = [
    Math.ceil(cartTotal),
    Math.ceil(cartTotal / 5) * 5 || 5,
    Math.ceil(cartTotal / 10) * 10 || 10,
    20,
    50,
    100,
  ]
    .filter((v, idx, self) => v >= cartTotal && self.indexOf(v) === idx)
    .slice(0, 5);

  const changeDue = Math.max(0, tenderAmount - cartTotal);

  /**
   * Triggers atomic SQL Transaction (`BEGIN` -> `sales` -> `sale_items` -> `stock update` -> `sync_queue` -> `COMMIT`).
   */
  const handlePay = async () => {
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const order = await processCheckoutAsync(
        paymentMethod,
        customerName,
        paymentMethod === "cash" ? tenderAmount : cartTotal
      );
      setCompletedOrder(order);
    } catch (err: any) {
      console.error("Sale Transaction Failed - Rollback Executed:", err);
      setErrorMessage(
        err?.message || "Transaction failed. Database changes rolled back cleanly."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFinish = () => {
    setCompletedOrder(null);
    setErrorMessage(null);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleFinish()}>
      <DialogContent className="max-w-md sm:max-w-lg p-6 rounded-3xl border border-border bg-card">
        {!completedOrder ? (
          <>
            <DialogHeader className="space-y-1">
              <DialogTitle className="text-xl font-bold flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-[50%] bg-primary/10 text-primary">
                  <CreditCard className="h-4 w-4" />
                </span>
                Payment Checkout
              </DialogTitle>
              <DialogDescription className="text-xs">
                Select tender method and confirm payment of{" "}
                <span className="font-bold text-foreground">
                  {formatCurrency(cartTotal)}
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              {/* Payment Error Feedback Alert */}
              {errorMessage && (
                <div className="flex items-center gap-2 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-200 text-xs font-semibold animate-in fade-in-50 duration-200">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Payment Method Selector Pills */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cash")}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border transition-all duration-200 ease-in cursor-pointer select-none",
                    paymentMethod === "cash"
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                      : "border-border bg-muted/40 text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-[50%] bg-card shadow-xs">
                    <Banknote className="h-4 w-4" />
                  </div>
                  <span className="text-xs">Cash</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("card")}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border transition-all duration-200 ease-in cursor-pointer select-none",
                    paymentMethod === "card"
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                      : "border-border bg-muted/40 text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-[50%] bg-card shadow-xs">
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <span className="text-xs">Card / POS</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("qr_digital")}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1.5 p-3 rounded-2xl border transition-all duration-200 ease-in cursor-pointer select-none",
                    paymentMethod === "qr_digital"
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                      : "border-border bg-muted/40 text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-[50%] bg-card shadow-xs">
                    <QrCode className="h-4 w-4" />
                  </div>
                  <span className="text-xs">QR / Contactless</span>
                </button>
              </div>

              {/* Cash Tender Calculation (if Cash is selected) */}
              {paymentMethod === "cash" && (
                <div className="space-y-3 rounded-2xl bg-muted/40 p-4 border border-border/70">
                  <label className="text-xs font-semibold text-muted-foreground">
                    Quick Cash Tender
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setTenderAmount(cartTotal)}
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-bold transition-all duration-150 ease-in border cursor-pointer",
                        tenderAmount === cartTotal
                          ? "bg-primary text-white border-primary shadow-xs"
                          : "bg-card text-foreground border-border hover:bg-accent"
                      )}
                    >
                      Exact ({formatCurrency(cartTotal)})
                    </button>
                    {cashSuggestions.map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => setTenderAmount(amount)}
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-bold transition-all duration-150 ease-in border cursor-pointer",
                          tenderAmount === amount
                            ? "bg-primary text-white border-primary shadow-xs"
                            : "bg-card text-foreground border-border hover:bg-accent"
                        )}
                      >
                        ${amount}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="flex flex-col">
                      <span className="text-[11px] text-muted-foreground font-medium">
                        Tendered Amount
                      </span>
                      <Input
                        type="number"
                        step="0.01"
                        shape="pill"
                        value={tenderAmount}
                        onChange={(e) =>
                          setTenderAmount(parseFloat(e.target.value) || 0)
                        }
                        className="font-mono text-sm font-bold mt-1"
                      />
                    </div>
                    <div className="flex flex-col justify-end">
                      <span className="text-[11px] text-muted-foreground font-medium">
                        Change Due
                      </span>
                      <div className="flex h-10 items-center px-4 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 font-mono font-bold text-base mt-1 border border-emerald-300 dark:border-emerald-800">
                        {formatCurrency(changeDue)}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Card / QR Info */}
              {paymentMethod === "card" && (
                <div className="rounded-2xl bg-blue-50 dark:bg-blue-950/40 p-4 border border-blue-200 dark:border-blue-800 text-center space-y-1">
                  <p className="text-xs font-semibold text-blue-900 dark:text-blue-200">
                    Ready for EMV Chip / Contactless Tap
                  </p>
                  <p className="text-[11px] text-blue-700 dark:text-blue-400">
                    Instruct customer to tap or insert card on connected terminal.
                  </p>
                </div>
              )}

              {paymentMethod === "qr_digital" && (
                <div className="rounded-2xl bg-purple-50 dark:bg-purple-950/40 p-4 border border-purple-200 dark:border-purple-800 text-center space-y-1">
                  <p className="text-xs font-semibold text-purple-900 dark:text-purple-200">
                    Customer Dynamic QR Ready
                  </p>
                  <p className="text-[11px] text-purple-700 dark:text-purple-400">
                    Accepting Apple Pay, Google Pay, and Pix/MercadoPago transfers.
                  </p>
                </div>
              )}
            </div>

            {/* Modal Bottom Actions */}
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                shape="pill"
                onClick={onClose}
                disabled={isProcessing}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Cancel
              </Button>

              <Button
                type="button"
                onClick={handlePay}
                shape="pill"
                disabled={
                  isProcessing ||
                  (paymentMethod === "cash" && tenderAmount < cartTotal)
                }
                className="h-11 px-6 font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/30 transition-all duration-200 ease-in cursor-pointer disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    <span>PROCESSING SQL...</span>
                  </>
                ) : (
                  <>
                    <span>COMPLETE SALE</span>
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </>
        ) : (
          /* Payment Success & Receipt View */
          <div className="flex flex-col items-center text-center space-y-4 py-2">
            <div className="flex h-16 w-16 items-center justify-center rounded-[50%] bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 animate-in zoom-in-50 duration-200 ease-in">
              <CheckCircle2 className="h-10 w-10 stroke-[2.5]" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-bold text-foreground">
                Payment Successful!
              </h3>
              <p className="text-xs text-muted-foreground font-mono">
                Order #{completedOrder.orderNumber} • {completedOrder.paymentMethod.toUpperCase()}
              </p>
            </div>

            {/* Receipt Summary Card */}
            <div className="w-full rounded-2xl bg-muted/40 p-4 border border-border/80 text-left space-y-2 font-mono text-xs">
              <div className="flex justify-between border-b border-border/60 pb-2 text-[11px] text-muted-foreground">
                <span>Items Sold ({completedOrder.items.length})</span>
                <span>{completedOrder.createdAt}</span>
              </div>
              <div className="space-y-1 max-h-32 overflow-y-auto py-1">
                {completedOrder.items.map((it) => (
                  <div key={it.id} className="flex justify-between">
                    <span className="truncate pr-2">
                      {it.quantity}x {it.product.name}
                    </span>
                    <span className="font-bold">
                      {formatCurrency(it.unitPrice * it.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-border/60 pt-2 space-y-1">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>{formatCurrency(completedOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Tax</span>
                  <span>{formatCurrency(completedOrder.taxAmount)}</span>
                </div>
                <div className="flex justify-between font-extrabold text-sm text-foreground pt-1">
                  <span>Total Paid</span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(completedOrder.total)}
                  </span>
                </div>
              </div>
            </div>

            {/* Success Actions */}
            <div className="flex w-full items-center gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                shape="pill"
                onClick={() => window.print()}
                className="flex-1 text-xs gap-2"
              >
                <Printer className="h-4 w-4" />
                Print Receipt
              </Button>

              <Button
                type="button"
                shape="pill"
                onClick={handleFinish}
                className="flex-1 text-xs font-bold bg-primary text-primary-foreground shadow-md transition-all duration-200 ease-in"
              >
                <Sparkles className="h-4 w-4 mr-1.5" />
                New Ticket
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
