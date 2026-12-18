"use client";

import { useMemo } from "react";
import { useSales } from "@/features/sales/hooks/useSales";
import { useShift } from "@/features/shift/hooks/useShift";
import type { PaymentMethod } from "@/types/pos";

export interface AnalyticsSummary {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  startingFloat: number;
  byPaymentMethod: Record<PaymentMethod, number>;
}

/**
 * Derives shift analytics from completed sales and the active shift record.
 */
export function useAnalytics(): AnalyticsSummary {
  const { sales } = useSales();
  const { shift } = useShift();

  return useMemo(() => {
    const byPaymentMethod: Record<PaymentMethod, number> = {
      cash: 0,
      card: 0,
      qr_digital: 0,
    };

    let totalRevenue = 0;
    for (const order of sales) {
      totalRevenue += order.total;
      byPaymentMethod[order.paymentMethod] += order.total;
    }

    const totalOrders = sales.length;

    return {
      totalRevenue,
      totalOrders,
      averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
      startingFloat: shift?.startingCash ?? 0,
      byPaymentMethod,
    };
  }, [sales, shift]);
}
