"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Receipt,
  PlayCircle,
  Trash2,
  CheckCircle2,
  Clock,
  User,
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { cx, formatCurrency, getErrorMessage } from "@/lib/utils";
import { useSales } from "@/features/sales/hooks/useSales";
import { useHeldOrders } from "@/features/orders/hooks/useHeldOrders";
import { useCart } from "@/features/cart/hooks/useCart";
import { useLocale } from "@/features/locale/LocaleProvider";
import { ViewShell } from "@/features/shared/components/ViewShell";
import styles from "./orders-view.module.css";

/**
 * Orders route: completed sales history and paused tickets with recall/delete.
 */
export function OrdersView() {
  const router = useRouter();
  const { sales } = useSales();
  const { heldOrders, deleteHeldOrder } = useHeldOrders();
  const { restore } = useCart();
  const { t } = useLocale();
  const [actionError, setActionError] = useState<string | null>(null);

  const handleRecall = (orderId: string) => {
    const order = heldOrders.find((held) => held.id === orderId);
    if (!order) return;

    restore(order.items);
    void deleteHeldOrder(orderId).catch(() => {
      // The restored ticket is already in the cart; a stale held copy is harmless.
    });
    router.push("/");
  };

  const handleDelete = async (orderId: string) => {
    setActionError(null);
    try {
      await deleteHeldOrder(orderId);
    } catch (err) {
      setActionError(getErrorMessage(err, "Unable to delete held ticket."));
    }
  };

  return (
    <ViewShell
      icon={<Receipt size={20} />}
      title={t.orders.title}
      subtitle={t.orders.subtitle}
    >
      <Tabs defaultValue="completed">
        <TabsList>
          <TabsTrigger value="completed">
            {t.orders.completed_tab} ({sales.length})
          </TabsTrigger>
          <TabsTrigger value="held">
            {t.orders.held_tab} ({heldOrders.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="completed" className={styles["tabs-content"]}>
          {sales.length === 0 ? (
            <div className={styles["empty"]}>
              <div className={styles["empty-icon"]}>
                <Receipt size={24} strokeWidth={1.5} />
              </div>
              <h4 className={styles["empty-title"]}>
                {t.orders.no_completed}
              </h4>
              <p className={styles["empty-text"]}>
                {t.orders.no_completed_desc}
              </p>
            </div>
          ) : (
            <div className={styles["grid"]}>
              {sales.map((order) => (
                <div key={order.id} className={styles["card"]}>
                  <div className={styles["card-top"]}>
                    <div>
                      <span className={styles["order-ref"]}>
                        #{order.orderNumber}
                      </span>
                      <h4 className={styles["customer"]}>
                        <User size={14} />
                        {order.customerName || t.orders.walk_in}
                      </h4>
                    </div>
                    <span className={styles["badge"]}>
                      <CheckCircle2 size={12} />
                      {order.paymentMethod.replace("_", " ").toUpperCase()}
                    </span>
                  </div>

                  <div className={styles["items"]}>
                    {order.items.map((item) => (
                      <div key={item.id} className={styles["item"]}>
                        <span className={styles["item-name"]}>
                          {item.quantity}x {item.product.name}
                        </span>
                        <span className={styles["item-price"]}>
                          {formatCurrency(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className={styles["footer"]}>
                    <span className={styles["time"]}>
                      <Clock size={12} />
                      {order.createdAt}
                    </span>
                    <span className={styles["total"]}>
                      {formatCurrency(order.total)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="held" className={styles["tabs-content"]}>
          {actionError && (
            <p className={styles["error"]} role="alert">
              {actionError}
            </p>
          )}

          {heldOrders.length === 0 ? (
            <div className={styles["empty"]}>
              <div className={styles["empty-icon"]}>
                <Clock size={24} strokeWidth={1.5} />
              </div>
              <h4 className={styles["empty-title"]}>{t.orders.no_held}</h4>
              <p className={styles["empty-text"]}>{t.orders.no_held_desc}</p>
            </div>
          ) : (
            <div className={styles["grid"]}>
              {heldOrders.map((order) => (
                <div
                  key={order.id}
                  className={cx(styles["card"], styles["card-held"])}
                >
                  <div className={styles["card-top"]}>
                    <div>
                      <span
                        className={cx(
                          styles["order-ref"],
                          styles["order-ref-held"]
                        )}
                      >
                        #{order.orderNumber}
                      </span>
                      <h4 className={styles["customer"]}>
                        {order.customerName}
                      </h4>
                    </div>
                    <span
                      className={cx(styles["badge"], styles["badge-held"])}
                    >
                      {t.orders.held_label} ({order.items.length}{" "}
                      {t.cart.items})
                    </span>
                  </div>

                  <div className={styles["items"]}>
                    {order.items.slice(0, 4).map((item) => (
                      <div key={item.id} className={styles["item"]}>
                        <span className={styles["item-name"]}>
                          {item.quantity}x {item.product.name}
                        </span>
                        <span className={styles["item-price"]}>
                          {formatCurrency(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className={styles["footer"]}>
                    <span className={styles["time"]}>
                      <Clock size={12} />
                      {t.orders.held_at} {order.createdAt}
                    </span>
                    <span className={styles["total"]}>
                      {formatCurrency(order.total)}
                    </span>
                  </div>

                  <div className={styles["actions"]}>
                    <Button
                      type="button"
                      shape="pill"
                      onClick={() => handleRecall(order.id)}
                      className={styles["recall-button"]}
                    >
                      <PlayCircle size={16} />
                      {t.orders.recall}
                    </Button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(order.id)}
                      aria-label={`Delete held ticket ${order.orderNumber}`}
                      className={styles["delete-button"]}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </ViewShell>
  );
}
