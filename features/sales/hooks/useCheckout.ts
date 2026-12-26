"use client";

import { useCallback, useState } from "react";
import type { Order, PaymentMethod } from "@/types/pos";
import { useCart } from "@/features/cart/hooks/useCart";
import { calculateLineTotals } from "@/features/cart/model/cart-calculations";
import { useCatalog } from "@/features/catalog/hooks/useCatalog";
import { useSales } from "./useSales";
import { useShift } from "@/features/shift/hooks/useShift";

/**
 * Coordinates the checkout use case across cart, sales, catalog, and shift.
 * The sale transaction is the only commit point; post-commit refreshes are
 * best-effort so a notification failure cannot hide a completed sale.
 */
export function useCheckout() {
  const cart = useCart();
  const catalog = useCatalog();
  const sales = useSales();
  const shift = useShift();
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processCheckout = useCallback(
    async (
      paymentMethod: PaymentMethod,
      customerName = "Walk-in Customer",
      tenderAmount?: number
    ): Promise<Order> => {
      if (cart.items.length === 0) {
        throw new Error("The ticket is empty.");
      }

      const amountPaid = tenderAmount !== undefined ? tenderAmount : cart.total;
      if (amountPaid < cart.total) {
        throw new Error("Tendered amount is less than the total due.");
      }

      let exclusiveTax = 0;
      const items = cart.items.map((item) => {
        const line = calculateLineTotals(item);
        exclusiveTax += line.exclusiveTaxAmount;
        return {
          productId: item.product.id,
          variantId: item.product.variantId,
          productName: item.product.name,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          costPrice: item.product.cost,
          discountAmount: line.discountAmount,
          taxAmount: line.taxAmount,
          lineTotal: line.lineTotal,
          taxRateId: item.product.taxRateId,
          taxRateName: item.product.taxRateName,
          taxRatePercent: item.product.taxRatePercent,
          taxIsInclusive: item.product.taxIsInclusive,
        };
      });

      const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      const discount = items.reduce((sum, item) => sum + item.discountAmount, 0);
      const tax = items.reduce((sum, item) => sum + item.taxAmount, 0);
      const total = subtotal - discount + exclusiveTax;

      setIsProcessing(true);
      setError(null);

      try {
        const order = await sales.createSale({
          subtotal,
          discount,
          tax,
          total,
          paymentMethod,
          amountPaid,
          changeGiven: Math.max(0, amountPaid - total),
          customerName,
          items,
        });

        cart.clear();
        await Promise.allSettled([catalog.refresh(), shift.addSaleToShift(total)]);
        return order;
      } catch (err) {
        const message = err instanceof Error ? err.message : "The sale transaction failed.";
        setError(message);
        throw err;
      } finally {
        setIsProcessing(false);
      }
    },
    [cart, catalog, sales, shift]
  );

  return { processCheckout, isProcessing, error };
}
