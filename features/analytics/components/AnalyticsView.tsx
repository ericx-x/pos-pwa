"use client";

import React from "react";
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  ShoppingBag,
  CreditCard,
  Banknote,
  QrCode,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useAnalytics } from "@/features/analytics/hooks/useAnalytics";
import { useShift } from "@/features/shift/hooks/useShift";
import { useLocale } from "@/features/locale/LocaleProvider";
import { ViewShell } from "@/features/shared/components/ViewShell";
import styles from "./analytics-view.module.css";

/**
 * Analytics route driven by completed sales and the active shift record.
 */
export function AnalyticsView() {
  const {
    totalRevenue,
    totalOrders,
    averageOrderValue,
    startingFloat,
    byPaymentMethod,
  } = useAnalytics();
  const { shift } = useShift();
  const { t } = useLocale();

  return (
    <ViewShell
      icon={<BarChart3 size={20} />}
      title={t.analytics.title}
      subtitle={t.analytics.subtitle}
    >
      <div className={styles["kpis"]}>
        <div className={styles["kpi"]}>
          <div className={styles["kpi-top"]}>
            <span className={styles["kpi-label"]}>
              {t.analytics.gross_sales}
            </span>
            <span className={styles["kpi-icon"]}>
              <DollarSign size={16} />
            </span>
          </div>
          <div className={styles["kpi-value"]}>
            {formatCurrency(totalRevenue)}
          </div>
          <span className={styles["kpi-meta"]}>
            {t.analytics.register_shift}
          </span>
        </div>

        <div className={styles["kpi"]}>
          <div className={styles["kpi-top"]}>
            <span className={styles["kpi-label"]}>
              {t.analytics.total_orders}
            </span>
            <span className={styles["kpi-icon"]}>
              <ShoppingBag size={16} />
            </span>
          </div>
          <div className={styles["kpi-value"]}>{totalOrders}</div>
          <span className={styles["kpi-meta"]}>
            {t.analytics.register_shift}
          </span>
        </div>

        <div className={styles["kpi"]}>
          <div className={styles["kpi-top"]}>
            <span className={styles["kpi-label"]}>
              {t.analytics.avg_basket}
            </span>
            <span className={styles["kpi-icon"]}>
              <TrendingUp size={16} />
            </span>
          </div>
          <div className={styles["kpi-value"]}>
            {formatCurrency(averageOrderValue)}
          </div>
          <span className={styles["kpi-meta"]}>
            {t.analytics.across_categories}
          </span>
        </div>

        <div className={styles["kpi"]}>
          <div className={styles["kpi-top"]}>
            <span className={styles["kpi-label"]}>
              {t.analytics.starting_float}
            </span>
            <span className={styles["kpi-icon"]}>
              <Banknote size={16} />
            </span>
          </div>
          <div className={styles["kpi-value"]}>
            {formatCurrency(startingFloat)}
          </div>
          <span className={styles["kpi-meta"]}>
            {t.analytics.opened_at} {shift?.openedAt ?? "—"}
          </span>
        </div>
      </div>

      <div className={styles["breakdown"]}>
        <h3 className={styles["breakdown-title"]}>
          {t.analytics.tender_breakdown}
        </h3>
        <div className={styles["breakdown-grid"]}>
          <div className={styles["tender"]}>
            <span className={styles["tender-icon"]}>
              <Banknote size={18} />
            </span>
            <div>
              <div className={styles["tender-label"]}>
                {t.analytics.cash_collected}
              </div>
              <div className={styles["tender-value"]}>
                {formatCurrency(byPaymentMethod.cash)}
              </div>
            </div>
          </div>

          <div className={styles["tender"]}>
            <span className={styles["tender-icon"]}>
              <CreditCard size={18} />
            </span>
            <div>
              <div className={styles["tender-label"]}>{t.analytics.card}</div>
              <div className={styles["tender-value"]}>
                {formatCurrency(byPaymentMethod.card)}
              </div>
            </div>
          </div>

          <div className={styles["tender"]}>
            <span className={styles["tender-icon"]}>
              <QrCode size={18} />
            </span>
            <div>
              <div className={styles["tender-label"]}>{t.analytics.qr}</div>
              <div className={styles["tender-value"]}>
                {formatCurrency(byPaymentMethod.qr_digital)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ViewShell>
  );
}
