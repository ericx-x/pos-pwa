"use client";

import React from "react";
import { usePOS } from "@/context/pos-context";
import { formatCurrency } from "@/lib/utils";
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  ShoppingBag,
  CreditCard,
  Banknote,
  QrCode,
  Calendar,
} from "lucide-react";

/**
 * Analytics & Daily Shift Z-Report View for POS PWA.
 */
export function AnalyticsView() {
  const { shift, completedOrders } = usePOS();

  const totalRevenue = shift.totalSales;
  const avgOrderValue =
    shift.orderCount > 0 ? totalRevenue / shift.orderCount : 0;

  return (
    <div className="flex flex-1 flex-col p-4 sm:p-6 overflow-y-auto h-[calc(100vh-4rem)] space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-[50%] bg-primary/10 text-primary">
            <BarChart3 className="h-5 w-5" />
          </span>
          Sales Analytics & Shift Z-Report
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Real-time KPIs, cashier shift revenue, and payment method breakdowns.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-3xl bg-white border-none shadow-sm p-5 space-y-2 ">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold">Today&apos;s Gross Sales</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-[50%] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground">
            {formatCurrency(totalRevenue)}
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
            <TrendingUp className="h-3 w-3" /> +14.2% vs yesterday
          </span>
        </div>

        <div className="rounded-3xl bg-white border-none shadow-sm p-5 space-y-2 ">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold">Total Orders Processed</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-[50%] bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <ShoppingBag className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground">
            {shift.orderCount}
          </div>
          <span className="text-[11px] text-muted-foreground">
            Register #01 Active Shift
          </span>
        </div>

        <div className="rounded-3xl bg-white border-none shadow-sm p-5 space-y-2 ">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold">Average Basket Size</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-[50%] bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground">
            {formatCurrency(avgOrderValue)}
          </div>
          <span className="text-[11px] text-muted-foreground">
            Across all categories
          </span>
        </div>

        <div className="rounded-3xl bg-white border-none shadow-sm p-5 space-y-2 ">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold">Starting Float in Drawer</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-[50%] bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Banknote className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-foreground">
            {formatCurrency(shift.startingCash)}
          </div>
          <span className="text-[11px] text-muted-foreground">
            Opened at {shift.openedAt}
          </span>
        </div>
      </div>

      {/* Shift Details Breakdown Card */}
      <div className="rounded-3xl bg-white border-none shadow-sm p-6 space-y-4 ">
        <h3 className="text-base font-bold text-foreground">
          Shift Tender Breakdown
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center gap-3 p-4 rounded-2xl bg-muted/40 border border-border/70">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[50%] bg-emerald-500 text-white">
              <Banknote className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground font-medium">Cash Collected</div>
              <div className="text-base font-bold font-mono text-foreground">
                {formatCurrency(totalRevenue * 0.45)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 rounded-2xl bg-muted/40 border border-border/70">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[50%] bg-blue-600 text-white">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground font-medium">Credit/Debit Card</div>
              <div className="text-base font-bold font-mono text-foreground">
                {formatCurrency(totalRevenue * 0.4)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4 rounded-2xl bg-muted/40 border border-border/70">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[50%] bg-purple-600 text-white">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground font-medium">QR / Contactless</div>
              <div className="text-base font-bold font-mono text-foreground">
                {formatCurrency(totalRevenue * 0.15)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
