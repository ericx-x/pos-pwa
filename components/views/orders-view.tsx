"use client";

import React, { useState } from "react";
import { usePOS } from "@/context/pos-context";
import { formatCurrency, cn } from "@/lib/utils";
import {
  Receipt,
  PlayCircle,
  Trash2,
  CheckCircle2,
  Clock,
  User,
  ArrowRight,
  Printer,
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

/**
 * Orders & Sales History View for POS PWA.
 * Displays completed sales receipts and paused/held tickets ready for recall.
 */
export function OrdersView() {
  const {
    heldOrders,
    completedOrders,
    recallOrder,
    deleteHeldOrder,
    setCurrentView,
  } = usePOS();

  const [activeTab, setActiveTab] = useState<string>("completed");

  return (
    <div className="flex flex-1 flex-col p-4 sm:p-6 overflow-y-auto h-[calc(100vh-4rem)] space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-[50%] bg-primary/10 text-primary">
              <Receipt className="h-5 w-5" />
            </span>
            Orders & Transactions
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Recall held tickets and review completed register transactions.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-4">
        <TabsList className="rounded-full bg-muted/80 p-1 border border-border/60">
          <TabsTrigger value="completed" className="rounded-full text-xs font-semibold px-5">
            Completed Sales ({completedOrders.length})
          </TabsTrigger>
          <TabsTrigger value="held" className="rounded-full text-xs font-semibold px-5">
            Held Tickets ({heldOrders.length})
          </TabsTrigger>
        </TabsList>

        {/* Completed Orders Tab */}
        <TabsContent value="completed" className="space-y-3">
          {completedOrders.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center p-6 bg-card rounded-3xl border border-border">
              <div className="flex h-14 w-14 items-center justify-center rounded-[50%] bg-muted text-muted-foreground mb-2">
                <Receipt className="h-7 w-7" />
              </div>
              <h4 className="text-sm font-bold text-foreground">
                No transactions yet this session
              </h4>
              <p className="text-xs text-muted-foreground mt-1">
                Completed sales will appear here with printable receipts.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {completedOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-3xl bg-white border-none shadow-sm p-5 space-y-3  hover:shadow-md transition-all duration-200 ease-in"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-primary">
                        #{order.orderNumber}
                      </span>
                      <h4 className="text-sm font-bold text-foreground flex items-center gap-1.5 mt-0.5">
                        <User className="h-3.5 w-3.5 text-muted-foreground" />
                        {order.customerName || "Walk-in Customer"}
                      </h4>
                    </div>
                    <span className="flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      <CheckCircle2 className="h-3 w-3" />
                      {order.paymentMethod.toUpperCase()}
                    </span>
                  </div>

                  {/* Items summary */}
                  <div className="rounded-2xl bg-muted/40 p-3 space-y-1 text-xs">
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
                  <div className="flex items-center justify-between pt-1 border-t border-border/60">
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
            <div className="flex h-64 flex-col items-center justify-center text-center p-6 bg-card rounded-3xl border border-border">
              <div className="flex h-14 w-14 items-center justify-center rounded-[50%] bg-muted text-muted-foreground mb-2">
                <Clock className="h-7 w-7" />
              </div>
              <h4 className="text-sm font-bold text-foreground">
                No tickets currently held
              </h4>
              <p className="text-xs text-muted-foreground mt-1">
                You can hold an active ticket on the POS screen anytime to serve another customer.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {heldOrders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-3xl border border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20 p-5 space-y-3 shadow-xs transition-all duration-200 ease-in"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-400">
                        #{order.orderNumber}
                      </span>
                      <h4 className="text-sm font-bold text-foreground mt-0.5">
                        {order.customerName}
                      </h4>
                    </div>
                    <span className="rounded-full bg-amber-200 dark:bg-amber-900/80 px-2.5 py-0.5 text-[10px] font-bold text-amber-900 dark:text-amber-200">
                      HELD ({order.items.length} items)
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-muted-foreground font-mono">
                      Held at {order.createdAt}
                    </span>
                    <span className="font-mono font-black text-base text-foreground">
                      {formatCurrency(order.total)}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-2 border-t border-amber-200 dark:border-amber-800/60">
                    <Button
                      type="button"
                      shape="pill"
                      onClick={() => {
                        recallOrder(order.id);
                        setCurrentView("pos");
                      }}
                      className="flex-1 text-xs font-bold bg-primary text-primary-foreground gap-1.5"
                    >
                      <PlayCircle className="h-4 w-4" />
                      Recall Ticket
                    </Button>
                    <button
                      type="button"
                      onClick={() => deleteHeldOrder(order.id)}
                      aria-label="Delete held ticket"
                      className="flex h-9 w-9 items-center justify-center rounded-[50%] bg-muted text-muted-foreground hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-300 transition-all duration-150 ease-in cursor-pointer"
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
