"use client";

import React from "react";
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  PauseCircle,
  Percent,
  CreditCard,
  UserCheck,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cx, formatCurrency } from "@/lib/utils";
import { useCart } from "@/features/cart/hooks/useCart";
import { calculateLineTotals } from "@/features/cart/model/cart-calculations";
import { useLocale } from "@/features/locale/LocaleProvider";
import styles from "./ticket-body.module.css";

interface TicketBodyProps {
  customerName: string;
  onHold: () => void;
  onClear: () => void;
  onCheckout: () => void;
  isDropdown?: boolean;
  isHolding?: boolean;
}

/**
 * Ticket presentation shared between desktop sidebar and mobile dropdown.
 */
export function TicketBody({
  customerName,
  onHold,
  onClear,
  onCheckout,
  isDropdown = false,
  isHolding = false,
}: TicketBodyProps) {
  const {
    items,
    removeItem,
    updateQuantity,
    updateDiscount,
    itemCount,
    subtotal,
    taxAmount,
    discountAmount,
    total,
  } = useCart();
  const { t } = useLocale();

  return (
    <TooltipProvider delayDuration={150}>
      <div className={styles["root"]}>
        <div className={styles["header"]}>
          <div className={styles["header-row"]}>
            <div className={styles["identity"]}>
              <div className={styles["icon-circle"]}>
                <ShoppingBag size={20} />
              </div>
              <div>
                <div className={styles["ticket-title"]}>
                  <h3>{t.cart.current_ticket}</h3>
                  <span className={styles["count-badge"]}>
                    {itemCount} {t.cart.items}
                  </span>
                </div>
                <span className={styles["customer"]}>
                  <UserCheck size={12} />
                  {customerName}
                </span>
              </div>
            </div>

            <div className={styles["actions"]}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onHold();
                    }}
                    onPointerDown={(event) => event.stopPropagation()}
                    disabled={items.length === 0 || isHolding}
                    aria-label="Hold current order"
                    className={styles["action-button"]}
                  >
                    <PauseCircle size={16} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">{t.cart.hold_order}</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onClear();
                    }}
                    onPointerDown={(event) => event.stopPropagation()}
                    disabled={items.length === 0}
                    aria-label="Clear cart"
                    className={styles["action-button"]}
                  >
                    <RotateCcw size={16} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">{t.cart.clear_ticket}</TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>

        <ScrollArea
          className={cx(styles["scroll"], isDropdown && styles["scroll-dropdown"])}
        >
          {items.length === 0 ? (
            <div className={styles["empty"]}>
              <div className={styles["empty-icon"]}>
                <ShoppingBag size={24} strokeWidth={1.5} />
              </div>
              <p className={styles["empty-title"]}>{t.cart.no_items}</p>
              <p className={styles["empty-text"]}>{t.cart.no_items_desc}</p>
            </div>
          ) : (
            <div className={styles["items"]}>
              {items.map((item) => {
                const line = calculateLineTotals(item);

                return (
                  <div key={item.id} className={styles["item"]}>
                    <div className={styles["item-top"]}>
                      <div className={styles["item-info"]}>
                        <span className={styles["item-name"]}>
                          {item.product.name}
                        </span>
                        <span className={styles["item-unit"]}>
                          {formatCurrency(item.unitPrice)} {t.cart.each}
                        </span>
                      </div>

                      <div className={styles["item-right"]}>
                        <span className={styles["item-total"]}>
                          {formatCurrency(line.net)}
                        </span>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            removeItem(item.product.id);
                          }}
                          onPointerDown={(event) => event.stopPropagation()}
                          aria-label="Remove item"
                          className={styles["remove-button"]}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <div className={styles["item-controls"]}>
                      <div className={styles["qty-controls"]}>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            updateQuantity(item.product.id, item.quantity - 1);
                          }}
                          onPointerDown={(event) => event.stopPropagation()}
                          aria-label="Decrease quantity"
                          className={styles["qty-button"]}
                        >
                          <Minus size={12} />
                        </button>
                        <span className={styles["qty-value"]}>{item.quantity}</span>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            updateQuantity(item.product.id, item.quantity + 1);
                          }}
                          onPointerDown={(event) => event.stopPropagation()}
                          aria-label="Increase quantity"
                          className={cx(styles["qty-button"], styles["qty-plus"])}
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      <div className={styles["discounts"]}>
                        {[0, 10, 20].map((discount) => (
                          <button
                            key={discount}
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              updateDiscount(item.product.id, discount);
                            }}
                            onPointerDown={(event) => event.stopPropagation()}
                            className={cx(
                              styles["discount-button"],
                              item.discountPercent === discount &&
                                discount > 0 &&
                                styles["discount-button-active"]
                            )}
                          >
                            {discount === 0 ? t.cart.reg : `-${discount}%`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>

        <div className={styles["summary"]}>
          <div className={styles["lines"]}>
            <div className={styles["line"]}>
              <span>{t.cart.subtotal}</span>
              <span className={styles["line-value"]}>{formatCurrency(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className={styles["line-discount"]}>
                <span>
                  <Percent size={12} className={styles["discount-icon"]} />
                  {t.cart.discount_applied}
                </span>
                <span>-{formatCurrency(discountAmount)}</span>
              </div>
            )}
            <div className={styles["line"]}>
              <span>{t.cart.sales_tax}</span>
              <span className={styles["line-value"]}>{formatCurrency(taxAmount)}</span>
            </div>
            <div className={styles["line-total"]}>
              <span>{t.cart.total_due}</span>
              <span className={styles["total-value"]}>{formatCurrency(total)}</span>
            </div>
          </div>

          <div className={styles["charge-wrap"]}>
            <Button
              onClick={(event) => {
                event.stopPropagation();
                onCheckout();
              }}
              disabled={items.length === 0}
              shape="pill"
              className={styles["charge-button"]}
            >
              <span className={styles["charge-left"]}>
                <CreditCard size={20} />
                <span>{t.cart.charge_pay}</span>
              </span>
              <span className={styles["charge-value"]}>{formatCurrency(total)}</span>
            </Button>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
