"use client";

import React from "react";
import { usePOS } from "@/context/pos-context";
import { useLocale } from "@/context/locale-context";
import { formatCurrency } from "@/lib/utils";
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  ShoppingBag,
  CreditCard,
  Banknote,
  QrCode,
} from "lucide-react";

/**
 * Analytics & Daily Shift Z-Report View for POS PWA.
 * Refactored to align with UI/UX Design Guidelines:
 * - Minimal, monochromatic surfaces with subtle highlights
 * - Circular 50% controls and pill badges
 * - Refined spacing and clear visual hierarchy
 */
export function AnalyticsView() {
  const { shift } = usePOS();
  const { t } = useLocale();

  const totalRevenue = shift.totalSales;
  const avgOrderValue =
    shift.orderCount > 0 ? totalRevenue / shift.orderCount : 0;

  return (
    <div className="flex flex-1 flex-col p-4 sm:p-6 overflow-y-auto h-[calc(100vh-5rem)] space-y-6">
      {/* ── Header ── */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs">
            <BarChart3 className="h-5 w-5" />
          </span>
          {t.analytics.title}
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          {t.analytics.subtitle}
        </p>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-[28px] bg-white dark:bg-card border border-slate-100/80 dark:border-border/40 shadow-[0_2px_16px_rgba(0,0,0,0.03)] p-5 space-y-2.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold">{t.analytics.gross_sales}</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold font-mono text-foreground">
            {formatCurrency(totalRevenue)}
          </div>
          <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1">
            <TrendingUp className="h-3 w-3" /> {t.analytics.vs_yesterday}
          </span>
        </div>

        <div className="rounded-[28px] bg-white dark:bg-card border border-slate-100/80 dark:border-border/40 shadow-[0_2px_16px_rgba(0,0,0,0.03)] p-5 space-y-2.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold">{t.analytics.total_orders}</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              <ShoppingBag className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold font-mono text-foreground">
            {shift.orderCount}
          </div>
          <span className="text-[11px] text-muted-foreground">
            {t.analytics.register_shift}
          </span>
        </div>

        <div className="rounded-[28px] bg-white dark:bg-card border border-slate-100/80 dark:border-border/40 shadow-[0_2px_16px_rgba(0,0,0,0.03)] p-5 space-y-2.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold">{t.analytics.avg_basket}</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold font-mono text-foreground">
            {formatCurrency(avgOrderValue)}
          </div>
          <span className="text-[11px] text-muted-foreground">
            {t.analytics.across_categories}
          </span>
        </div>

        <div className="rounded-[28px] bg-white dark:bg-card border border-slate-100/80 dark:border-border/40 shadow-[0_2px_16px_rgba(0,0,0,0.03)] p-5 space-y-2.5">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold">{t.analytics.starting_float}</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              <Banknote className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold font-mono text-foreground">
            {formatCurrency(shift.startingCash)}
          </div>
          <span className="text-[11px] text-muted-foreground">
            {t.analytics.opened_at} {shift.openedAt}
          </span>
        </div>
      </div>

      {/* ── Shift Details Breakdown Card ── */}
      <div className="rounded-[28px] bg-white dark:bg-card border border-slate-100/80 dark:border-border/40 shadow-[0_2px_16px_rgba(0,0,0,0.03)] p-6 space-y-4">
        <h3 className="text-base font-bold text-foreground">
          {t.analytics.tender_breakdown}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center gap-3.5 p-4 rounded-[20px] bg-slate-50/70 dark:bg-slate-900/30 border border-slate-100/60 dark:border-border/30">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs">
              <Banknote className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground font-medium">{t.analytics.cash_collected}</div>
              <div className="text-base font-bold font-mono text-foreground">
                {formatCurrency(totalRevenue * 0.45)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3.5 p-4 rounded-[20px] bg-slate-50/70 dark:bg-slate-900/30 border border-slate-100/60 dark:border-border/30">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground font-medium">{t.analytics.card}</div>
              <div className="text-base font-bold font-mono text-foreground">
                {formatCurrency(totalRevenue * 0.4)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3.5 p-4 rounded-[20px] bg-slate-50/70 dark:bg-slate-900/30 border border-slate-100/60 dark:border-border/30">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground font-medium">{t.analytics.qr}</div>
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
