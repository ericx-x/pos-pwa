import { TAX_RATE_PERCENT } from "@/db/constants";
import type { CartItem } from "@/types/pos";

export interface CartSummary {
  itemCount: number;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
}

/**
 * Resolves the applicable tax rate for a cart item, falling back to the
 * baseline rate for legacy restored tickets without tax metadata.
 */
function getTaxProfile(item: CartItem): { ratePercent: number; isInclusive: boolean } {
  const rate = item.product.taxRatePercent;
  return {
    ratePercent: Number.isFinite(rate) ? Number(rate) : TAX_RATE_PERCENT,
    isInclusive: Boolean(item.product.taxIsInclusive),
  };
}

/**
 * Computes item and cart totals from the single source of truth: cart items.
 * Subtotal is gross before line discounts; inclusive taxes are contained in
 * the line total while exclusive taxes are added on top.
 */
export function calculateCartSummary(items: CartItem[]): CartSummary {
  let itemCount = 0;
  let subtotal = 0;
  let discountAmount = 0;
  let taxAmount = 0;
  let exclusiveTaxAmount = 0;

  for (const item of items) {
    const line = calculateLineTotals(item);
    itemCount += item.quantity;
    subtotal += line.base;
    discountAmount += line.discountAmount;
    taxAmount += line.taxAmount;
    exclusiveTaxAmount += line.exclusiveTaxAmount;
  }

  return {
    itemCount,
    subtotal,
    discountAmount,
    taxAmount,
    total: subtotal - discountAmount + exclusiveTaxAmount,
  };
}

/**
 * Returns a single line's net, discount, tax, and final total.
 */
export function calculateLineTotals(item: CartItem) {
  const base = item.unitPrice * item.quantity;
  const discountAmount = base * ((item.discountPercent || 0) / 100);
  const net = base - discountAmount;
  const { ratePercent, isInclusive } = getTaxProfile(item);
  const taxAmount = isInclusive
    ? net - net / (1 + ratePercent / 100)
    : net * (ratePercent / 100);
  const exclusiveTaxAmount = isInclusive ? 0 : taxAmount;

  return {
    base,
    discountAmount,
    net,
    taxAmount,
    exclusiveTaxAmount,
    lineTotal: net + exclusiveTaxAmount,
  };
}
