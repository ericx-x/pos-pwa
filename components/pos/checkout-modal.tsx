"use client";

import React, { useState } from "react";
import { usePOS } from "@/context/pos-context";
import { useLocale } from "@/context/locale-context";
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
 * Aligned with UI/UX Design Guidelines:
 * - Minimal, monochromatic surfaces with subtle highlights
 * - Pill-based badges and circular 50% controls
 * - Refined spacing and clear visual hierarchy
 */
export function CheckoutModal({
  isOpen,
  onClose,
  customerName,
}: CheckoutModalProps) {
  const { cartTotal, subtotal, taxAmount, discountAmount, processCheckoutAsync, shift, cart } =
    usePOS();
  const { t } = useLocale();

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
      <DialogContent className="max-w-md sm:max-w-lg p-6 rounded-[32px] border border-slate-100/80 dark:border-border/40 bg-white dark:bg-card shadow-2xl">
        {!completedOrder ? (
          <>
            <DialogHeader className="space-y-1">
              <DialogTitle className="text-xl font-bold flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs">
                  <CreditCard className="h-4 w-4" />
                </span>
                {t.checkout.title}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {t.checkout.description}{" "}
                <span className="font-bold font-mono text-foreground">
                  {formatCurrency(cartTotal)}
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              {/* Payment Error Feedback Alert */}
              {errorMessage && (
                <div className="flex items-center gap-2 p-3.5 rounded-[20px] bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200 text-xs font-semibold animate-in fade-in-50 duration-200">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Payment Method Selector Pills */}
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cash")}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1.5 p-3 rounded-[20px] transition-all duration-200 ease-in-out cursor-pointer select-none",
                    paymentMethod === "cash"
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-bold shadow-sm"
                      : "bg-slate-50 dark:bg-slate-900/40 text-muted-foreground hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-foreground"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full transition-colors",
                      paymentMethod === "cash"
                        ? "bg-white/20 text-white dark:bg-slate-900/20 dark:text-slate-900"
                        : "bg-white dark:bg-card shadow-xs"
                    )}
                  >
                    <Banknote className="h-4 w-4" />
                  </div>
                  <span className="text-xs">{t.checkout.cash}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("card")}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1.5 p-3 rounded-[20px] transition-all duration-200 ease-in-out cursor-pointer select-none",
                    paymentMethod === "card"
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-bold shadow-sm"
                      : "bg-slate-50 dark:bg-slate-900/40 text-muted-foreground hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-foreground"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full transition-colors",
                      paymentMethod === "card"
                        ? "bg-white/20 text-white dark:bg-slate-900/20 dark:text-slate-900"
                        : "bg-white dark:bg-card shadow-xs"
                    )}
                  >
                    <CreditCard className="h-4 w-4" />
                  </div>
                  <span className="text-xs">{t.checkout.card}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("qr_digital")}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1.5 p-3 rounded-[20px] transition-all duration-200 ease-in-out cursor-pointer select-none",
                    paymentMethod === "qr_digital"
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-bold shadow-sm"
                      : "bg-slate-50 dark:bg-slate-900/40 text-muted-foreground hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-foreground"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full transition-colors",
                      paymentMethod === "qr_digital"
                        ? "bg-white/20 text-white dark:bg-slate-900/20 dark:text-slate-900"
                        : "bg-white dark:bg-card shadow-xs"
                    )}
                  >
                    <QrCode className="h-4 w-4" />
                  </div>
                  <span className="text-xs">{t.checkout.qr}</span>
                </button>
              </div>

              {/* Cash Tender Calculation (if Cash is selected) */}
              {paymentMethod === "cash" && (
                <div className="space-y-3 rounded-[20px] bg-slate-50/70 dark:bg-slate-900/40 p-4 border border-slate-100/60 dark:border-border/30">
                  <label className="text-xs font-semibold text-muted-foreground">
                    {t.checkout.quick_cash}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setTenderAmount(cartTotal)}
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-bold transition-all duration-150 cursor-pointer",
                        tenderAmount === cartTotal
                          ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                          : "bg-white dark:bg-card text-foreground shadow-xs hover:bg-slate-100"
                      )}
                    >
                      {t.checkout.exact} ({formatCurrency(cartTotal)})
                    </button>
                    {cashSuggestions.map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => setTenderAmount(amount)}
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-bold transition-all duration-150 cursor-pointer",
                          tenderAmount === amount
                            ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                            : "bg-white dark:bg-card text-foreground shadow-xs hover:bg-slate-100"
                        )}
                      >
                        {formatCurrency(amount)}
                      </button>
                    ))}
                  </div>

                  <div className="pt-2 flex items-center gap-3">
                    <div className="flex-1">
                      <label className="text-[11px] font-semibold text-muted-foreground">
                        {t.checkout.tendered_cash}
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        value={tenderAmount || ""}
                        onChange={(e) => setTenderAmount(parseFloat(e.target.value) || 0)}
                        shape="pill"
                        className="mt-1 font-mono font-bold text-sm bg-white dark:bg-card border border-slate-200/60 dark:border-border/50"
                      />
                    </div>
                    <div className="flex-1 flex flex-col items-end justify-center pt-3">
                      <span className="text-[11px] font-semibold text-muted-foreground">
                        {t.checkout.change_due}
                      </span>
                      <span className="font-mono text-lg font-black text-emerald-700 dark:text-emerald-400">
                        {formatCurrency(changeDue)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Order breakdown summary */}
              <div className="rounded-[20px] bg-slate-50/70 dark:bg-slate-900/40 p-3.5 space-y-1.5 text-xs font-mono border border-slate-100/60 dark:border-border/30">
                <div className="flex justify-between text-muted-foreground font-sans">
                  <span>{t.checkout.customer}</span>
                  <span className="font-semibold text-foreground font-sans">{customerName}</span>
                </div>
                <div className="flex justify-between text-muted-foreground font-sans">
                  <span>{t.checkout.cashier}</span>
                  <span className="text-foreground font-sans">{shift.cashierName}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>{t.cart.subtotal}</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-sans">
                    <span>{t.cart.discount_applied}</span>
                    <span className="font-mono">-{formatCurrency(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-muted-foreground">
                  <span>{t.cart.sales_tax}</span>
                  <span>{formatCurrency(taxAmount)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-foreground pt-1.5 border-t border-slate-200/60 dark:border-border/40 font-sans">
                  <span>{t.cart.total_due}</span>
                  <span className="font-mono text-base font-black text-foreground">
                    {formatCurrency(cartTotal)}
                  </span>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                shape="pill"
                onClick={handleFinish}
                disabled={isProcessing}
                className="text-xs"
              >
                {t.checkout.cancel}
              </Button>
              <Button
                type="button"
                shape="pill"
                onClick={handlePay}
                disabled={
                  isProcessing ||
                  (paymentMethod === "cash" && tenderAmount < cartTotal)
                }
                className="text-xs font-bold gap-2 px-6 bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 shadow-md"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{t.checkout.processing}</span>
                  </>
                ) : (
                  <>
                    <span>
                      {t.checkout.confirm_pay} {formatCurrency(cartTotal)}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </>
        ) : (
          /* Success Receipt Card */
          <div className="py-4 space-y-5 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 shadow-sm animate-in zoom-in-75">
              <CheckCircle2 className="h-9 w-9 stroke-[2]" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-extrabold text-foreground tracking-tight">
                {t.checkout.payment_successful}
              </h3>
              <p className="text-xs text-muted-foreground font-mono">
                {t.checkout.order_ref} #{completedOrder.orderNumber}
              </p>
            </div>

            <div className="rounded-[20px] bg-slate-50/70 dark:bg-slate-900/40 p-4 text-xs space-y-2 max-w-sm mx-auto text-left border border-slate-100/60 dark:border-border/30">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t.checkout.payment_method}</span>
                <span className="font-bold uppercase text-foreground">
                  {completedOrder.paymentMethod}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t.checkout.amount_paid}</span>
                <span className="font-mono font-bold text-foreground">
                  {formatCurrency(paymentMethod === "cash" ? tenderAmount : cartTotal)}
                </span>
              </div>
              {paymentMethod === "cash" && changeDue > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-bold">
                  <span>{t.checkout.change_given}</span>
                  <span className="font-mono">{formatCurrency(changeDue)}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-3 pt-3">
              <Button
                type="button"
                variant="outline"
                shape="pill"
                onClick={() => window.print()}
                className="text-xs font-semibold gap-1.5"
              >
                <Printer className="h-4 w-4" />
                {t.checkout.print_receipt}
              </Button>
              <Button
                type="button"
                shape="pill"
                onClick={handleFinish}
                className="text-xs font-bold gap-1.5 px-6 bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 shadow-md"
              >
                <Sparkles className="h-4 w-4" />
                {t.checkout.new_sale}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
