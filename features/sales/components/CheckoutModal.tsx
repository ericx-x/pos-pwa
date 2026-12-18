"use client";

import React, { useState } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cx, formatCurrency, getErrorMessage } from "@/lib/utils";
import { useCart } from "@/features/cart/hooks/useCart";
import { useCheckout } from "@/features/sales/hooks/useCheckout";
import { useShift } from "@/features/shift/hooks/useShift";
import { useLocale } from "@/features/locale/LocaleProvider";
import type { Order, PaymentMethod } from "@/types/pos";
import styles from "./checkout-modal.module.css";

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerName: string;
}

interface ReceiptSnapshot {
  order: Order;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  changeDue: number;
}

const PAYMENT_METHODS: Array<{
  value: PaymentMethod;
  labelKey: "cash" | "card" | "qr";
  icon: React.ReactNode;
}> = [
  { value: "cash", labelKey: "cash", icon: <Banknote size={16} /> },
  { value: "card", labelKey: "card", icon: <CreditCard size={16} /> },
  { value: "qr_digital", labelKey: "qr", icon: <QrCode size={16} /> },
];

/**
 * Checkout dialog that maps tender selection to the transactional checkout
 * use case and displays a receipt summary after the sale commits.
 */
export function CheckoutModal({
  isOpen,
  onClose,
  customerName,
}: CheckoutModalProps) {
  const { total, subtotal, taxAmount, discountAmount } = useCart();
  const { processCheckout, isProcessing } = useCheckout();
  const { shift } = useShift();
  const { t } = useLocale();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [tenderAmount, setTenderAmount] = useState<number>(total);
  const [receipt, setReceipt] = useState<ReceiptSnapshot | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const cashSuggestions = [
    Math.ceil(total),
    Math.ceil(total / 5) * 5 || 5,
    Math.ceil(total / 10) * 10 || 10,
    20,
    50,
    100,
  ]
    .filter((value, index, self) => value >= total && self.indexOf(value) === index)
    .slice(0, 5);

  const changeDue = Math.max(0, tenderAmount - total);

  const handlePay = async () => {
    setErrorMessage(null);

    const amountPaid = paymentMethod === "cash" ? tenderAmount : total;

    try {
      const order = await processCheckout(
        paymentMethod,
        customerName,
        paymentMethod === "cash" ? tenderAmount : total
      );

      setReceipt({
        order,
        paymentMethod,
        amountPaid,
        changeDue: Math.max(0, amountPaid - order.total),
      });
    } catch (err) {
      setErrorMessage(
        getErrorMessage(
          err,
          "Transaction failed. Database changes rolled back cleanly."
        )
      );
    }
  };

  const handleFinish = () => {
    setReceipt(null);
    setErrorMessage(null);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleFinish()}>
      <DialogContent className={styles["content"]}>
        {!receipt ? (
          <>
            <DialogHeader>
              <DialogTitle className={styles["title"]}>
                <span className={styles["title-icon"]}>
                  <CreditCard size={16} />
                </span>
                {t.checkout.title}
              </DialogTitle>
              <DialogDescription className={styles["description"]}>
                {t.checkout.description}{" "}
                <span className={styles["description-amount"]}>
                  {formatCurrency(total)}
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className={styles["body"]}>
              {errorMessage && (
                <div className={styles["alert"]} role="alert">
                  <AlertCircle size={16} />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className={styles["methods"]}>
                {PAYMENT_METHODS.map((method) => {
                  const isActive = paymentMethod === method.value;

                  return (
                    <button
                      key={method.value}
                      type="button"
                      onClick={() => setPaymentMethod(method.value)}
                      aria-pressed={isActive}
                      className={cx(
                        styles["method"],
                        isActive && styles["method-active"]
                      )}
                    >
                      <span className={styles["method-icon"]}>
                        {method.icon}
                      </span>
                      <span>{t.checkout[method.labelKey]}</span>
                    </button>
                  );
                })}
              </div>

              {paymentMethod === "cash" && (
                <div className={styles["panel"]}>
                  <label className={styles["panel-label"]}>
                    {t.checkout.quick_cash}
                  </label>
                  <div className={styles["cash-suggestions"]}>
                    <button
                      type="button"
                      onClick={() => setTenderAmount(total)}
                      className={cx(
                        styles["cash-chip"],
                        tenderAmount === total && styles["cash-chip-active"]
                      )}
                    >
                      {t.checkout.exact} ({formatCurrency(total)})
                    </button>
                    {cashSuggestions.map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => setTenderAmount(amount)}
                        className={cx(
                          styles["cash-chip"],
                          tenderAmount === amount && styles["cash-chip-active"]
                        )}
                      >
                        {formatCurrency(amount)}
                      </button>
                    ))}
                  </div>

                  <div className={styles["cash-fields"]}>
                    <div className={styles["cash-field"]}>
                      <label className={styles["field-label"]}>
                        {t.checkout.tendered}
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={tenderAmount || ""}
                        onChange={(event) =>
                          setTenderAmount(parseFloat(event.target.value) || 0)
                        }
                        shape="pill"
                        className={styles["cash-input"]}
                      />
                    </div>
                    <div className={styles["change"]}>
                      <span className={styles["field-label"]}>
                        {t.checkout.change_due}
                      </span>
                      <span className={styles["change-value"]}>
                        {formatCurrency(changeDue)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className={styles["summary"]}>
                <div className={styles["summary-row"]}>
                  <span>{t.settings.cashier}</span>
                  <strong>{shift?.cashierName ?? "Cashier"}</strong>
                </div>
                <div className={styles["summary-row"]}>
                  <span>{t.cart.subtotal}</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className={styles["summary-discount"]}>
                    <span>{t.cart.discount_applied}</span>
                    <span>-{formatCurrency(discountAmount)}</span>
                  </div>
                )}
                <div className={styles["summary-row"]}>
                  <span>{t.cart.sales_tax}</span>
                  <span>{formatCurrency(taxAmount)}</span>
                </div>
                <div className={styles["summary-total"]}>
                  <span>{t.cart.total_due}</span>
                  <span className={styles["summary-total-value"]}>
                    {formatCurrency(total)}
                  </span>
                </div>
              </div>
            </div>

            <div className={styles["actions"]}>
              <Button
                type="button"
                variant="outline"
                shape="pill"
                onClick={handleFinish}
                disabled={isProcessing}
                className={styles["action-button"]}
              >
                {t.checkout.cancel}
              </Button>
              <Button
                type="button"
                shape="pill"
                onClick={() => void handlePay()}
                disabled={
                  isProcessing || (paymentMethod === "cash" && tenderAmount < total)
                }
                className={styles["pay-button"]}
              >
                {isProcessing ? (
                  <>
                    <Loader2 size={16} className={styles["spin"]} />
                    <span>{t.checkout.processing}</span>
                  </>
                ) : (
                  <>
                    <span>
                      {t.checkout.complete_sale} {formatCurrency(total)}
                    </span>
                    <ArrowRight size={16} />
                  </>
                )}
              </Button>
            </div>
          </>
        ) : (
          <div className={styles["receipt"]}>
            <div className={styles["success-icon"]}>
              <CheckCircle2 size={32} />
            </div>

            <div>
              <h3 className={styles["receipt-title"]}>
                {t.checkout.success_title}
              </h3>
              <p className={styles["receipt-ref"]}>
                #{receipt.order.orderNumber}
              </p>
            </div>

            <div className={styles["receipt-card"]}>
              <div className={styles["receipt-row"]}>
                <span>{t.orders.title}</span>
                <strong>{receipt.paymentMethod.replace("_", " ")}</strong>
              </div>
              <div className={styles["receipt-row"]}>
                <span>{t.checkout.total_paid}</span>
                <span className={styles["mono"]}>
                  {formatCurrency(receipt.amountPaid)}
                </span>
              </div>
              <div className={styles["receipt-row"]}>
                <span>{t.checkout.tax}</span>
                <span className={styles["mono"]}>
                  {formatCurrency(receipt.order.taxAmount)}
                </span>
              </div>
              {receipt.paymentMethod === "cash" && receipt.changeDue > 0 && (
                <div className={styles["receipt-change"]}>
                  <span>{t.checkout.change_due}</span>
                  <span>{formatCurrency(receipt.changeDue)}</span>
                </div>
              )}
            </div>

            <div className={styles["receipt-actions"]}>
              <Button
                type="button"
                variant="outline"
                shape="pill"
                onClick={() => window.print()}
                className={styles["receipt-button"]}
              >
                <Printer size={16} />
                {t.checkout.print_receipt}
              </Button>
              <Button
                type="button"
                shape="pill"
                onClick={handleFinish}
                className={cx(styles["pay-button"], styles["receipt-button"])}
              >
                <Sparkles size={16} />
                {t.checkout.new_ticket}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
