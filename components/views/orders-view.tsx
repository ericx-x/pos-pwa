"use client";

import React, { useState } from "react";
import { usePOS } from "@/context/pos-context";
import { useLocale } from "@/context/locale-context";
import { formatCurrency, cn } from "@/lib/utils";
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

/**
 * Orders & Sales History View for POS PWA.
 * Displays completed sales receipts and paused/held tickets ready for recall.
 * Follows UI/UX guidelines with soft monochromatic cards, refined tabs, and pill controls.
 */
export function OrdersView() {
  const {
    heldOrders,
    completedOrders,
    recallOrder,
    deleteHeldOrder,
    setCurrentView,
  } = usePOS();

  const { t } = useLocale();
  const [activeTab, setActiveTab] = useState<string>("completed");

  return (
    <div className="flex flex-1 flex-col p-4 sm:p-6 overflow-y-auto h-[calc(100vh-5rem)] space-y-5">
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs">
              <Receipt className="h-5 w-5" />
            </span>
            {t.orders.title}
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            {t.orders.subtitle}
          </p>
        </div>
      </div>

      {/* ── Filter Tabs ── */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-4">
        <TabsList className="rounded-full bg-slate-100/80 dark:bg-slate-900/60 p-1 border border-slate-200/50 dark:border-border/40">
          <TabsTrigger
            value="completed"
            className="rounded-full text-xs font-semibold px-5 py-1.5 transition-all duration-200"
          >
            {t.orders.completed_tab} ({completedOrders.length})
          </TabsTrigger>
          <TabsTrigger
            value="held"
            className="rounded-full text-xs font-semibold px-5 py-1.5 transition-all duration-200"
          >
            {t.orders.held_tab} ({heldOrders.length})
          </TabsTrigger>
        </TabsList>

        {/* Completed Orders Tab */}
        <TabsContent value="completed" className="space-y-3">
          {completedOrders.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center p-6 bg-white dark:bg-card rounded-[28px] border border-slate-100/80 dark:border-border/40 shadow-xs">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-muted-foreground mb-2.5 shadow-inner">
                <Receipt className="h-6 w-6 stroke-[1.5]" />
              </div>
              <h4 className="text-sm font-bold text-foreground">
                {t.orders.no_completed}
              </h4>
              <p className="text-xs text-muted-foreground mt-1">
                {t.orders.no_completed_desc}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {completedOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-[28px] bg-white dark:bg-card border border-slate-100/80 dark:border-border/40 shadow-[0_2px_16px_rgba(0,0,0,0.03)] p-5 space-y-3.5 hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] transition-all duration-200 ease-in-out"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                        #{order.orderNumber}
                      </span>
                      <h4 className="text-sm font-bold text-foreground flex items-center gap-1.5 mt-0.5">
                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                        {order.customerName || t.orders.walk_in}
                      </h4>
                    </div>
                    <span className="flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 px-2.5 py-0.5 text-[10px] font-bold">
                      <CheckCircle2 className="h-3 w-3" />
                      {order.paymentMethod.toUpperCase()}
                    </span>
                  </div>

                  {/* Items summary */}
                  <div className="rounded-[20px] bg-slate-50/70 dark:bg-slate-900/40 p-3.5 space-y-1.5 text-xs">
                    {order.items.map((it) => (
                      <div key={it.id} className="flex justify-between text-muted-foreground">
                        <span className="truncate pr-2">
                          {it.quantity}x {it.product.name}
                        </span>
                        <span className="font-mono font-medium text-foreground">
                          {formatCurrency(it.unitPrice * it.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 dark:border-border/40">
                    <span className="text-[11px] text-muted-foreground font-mono flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {order.createdAt}
                    </span>
                    <span className="font-mono font-black text-base text-foreground">
                      {formatCurrency(order.total)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Held Orders Tab */}
        <TabsContent value="held" className="space-y-3">
          {heldOrders.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center p-6 bg-white dark:bg-card rounded-[28px] border border-slate-100/80 dark:border-border/40 shadow-xs">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-muted-foreground mb-2.5 shadow-inner">
                <Clock className="h-6 w-6 stroke-[1.5]" />
              </div>
              <h4 className="text-sm font-bold text-foreground">
                {t.orders.no_held}
              </h4>
              <p className="text-xs text-muted-foreground mt-1">
                {t.orders.no_held_desc}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {heldOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-[28px] border border-amber-200/60 dark:border-amber-900/40 bg-amber-50/40 dark:bg-amber-950/20 p-5 space-y-3.5 shadow-xs transition-all duration-200 ease-in-out"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-amber-800 dark:text-amber-300">
                        #{order.orderNumber}
                      </span>
                      <h4 className="text-sm font-bold text-foreground mt-0.5">
                        {order.customerName}
                      </h4>
                    </div>
                    <span className="rounded-full bg-amber-100/80 dark:bg-amber-900/60 px-2.5 py-0.5 text-[10px] font-bold text-amber-900 dark:text-amber-200">
                      {t.orders.held_label} ({order.items.length} {t.cart.items})
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-muted-foreground font-mono">
                      {t.orders.held_at} {order.createdAt}
                    </span>
                    <span className="font-mono font-black text-base text-foreground">
                      {formatCurrency(order.total)}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-2 border-t border-amber-200/60 dark:border-amber-900/40">
                    <Button
                      type="button"
                      shape="pill"
                      onClick={() => {
                        recallOrder(order.id);
                        setCurrentView("pos");
                      }}
                      className="flex-1 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 gap-1.5 shadow-xs"
                    >
                      <PlayCircle className="h-4 w-4" />
                      {t.orders.recall}
                    </Button>
                    <button
                      type="button"
                      onClick={() => deleteHeldOrder(order.id)}
                      aria-label="Delete held ticket"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white dark:bg-slate-800 text-muted-foreground hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 shadow-xs transition-all duration-150 active:scale-90 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
