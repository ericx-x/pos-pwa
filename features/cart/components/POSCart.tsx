"use client";

import React, { useState } from "react";
import { ShoppingBag } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cx, formatCurrency, getErrorMessage } from "@/lib/utils";
import { useCart } from "@/features/cart/hooks/useCart";
import { useHeldOrders } from "@/features/orders/hooks/useHeldOrders";
import { useLocale } from "@/features/locale/LocaleProvider";
import { CheckoutModal } from "@/features/sales/components/CheckoutModal";
import { TicketBody } from "./TicketBody";
import styles from "./pos-cart.module.css";

/**
 * Active ticket container. Renders as a persistent sidebar on desktop and a
 * sticky dropdown on tablet/mobile.
 */
export function POSCart() {
  const { items, clear, itemCount, subtotal, discountAmount, taxAmount, total } = useCart();
  const { holdOrder } = useHeldOrders();
  const { t } = useLocale();

  const [customerName] = useState("Walk-in Customer");
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const [holdError, setHoldError] = useState<string | null>(null);

  const handleHold = async () => {
    if (items.length === 0 || isHolding) return;

    setIsHolding(true);
    setHoldError(null);
    try {
      await holdOrder({
        orderNumber: `HLD-${Math.floor(1000 + Math.random() * 9000)}`,
        customerName,
        items,
        subtotal,
        discountAmount,
        taxAmount,
        total,
      });
      clear();
    } catch (err) {
      setHoldError(getErrorMessage(err, "Unable to hold the ticket."));
    } finally {
      setIsHolding(false);
    }
  };

  return (
    <>
      <aside className={styles["desktop"]} aria-label="Current Sale Ticket">
        <TicketBody
          customerName={customerName}
          onHold={() => void handleHold()}
          onClear={clear}
          onCheckout={() => setIsCheckoutOpen(true)}
          isHolding={isHolding}
        />
      </aside>

      <div className={styles["mobile-wrap"]}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Open current ticket"
              className={cx(
                styles["mobile-trigger"],
                itemCount > 0 && styles["mobile-trigger-active"]
              )}
            >
              <span className={styles["mobile-icon-wrap"]}>
                <ShoppingBag size={14} />
                {itemCount > 0 && (
                  <span className={styles["mobile-count"]}>{itemCount}</span>
                )}
              </span>
              <span className={styles["mobile-label"]}>
                {itemCount > 0 ? formatCurrency(total) : t.cart.current_ticket}
              </span>
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            sideOffset={8}
            className={styles["dropdown-content"]}
          >
            <div className={styles["dropdown-body"]}>
              <TicketBody
                customerName={customerName}
                onHold={() => void handleHold()}
                onClear={clear}
                onCheckout={() => setIsCheckoutOpen(true)}
                isDropdown
                isHolding={isHolding}
              />
              {holdError && <p className={styles["hold-error"]}>{holdError}</p>}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {isCheckoutOpen && (
        <CheckoutModal
          isOpen
          onClose={() => setIsCheckoutOpen(false)}
          customerName={customerName}
        />
      )}
    </>
  );
}
