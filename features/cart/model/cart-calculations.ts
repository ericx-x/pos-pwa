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
 * Computes item and cart totals from the single source of truth: cart items.
 * Subtotal is gross before line discounts; total = subtotal - discounts + tax.
 */
export function calculateCartSummary(items: CartItem[]): CartSummary {
  let itemCount = 0;
  let subtotal = 0;
  let discountAmount = 0;

  for (const item of items) {
    const base = item.unitPrice * item.quantity;
    const discount = base * ((item.discountPercent || 0) / 100);
    itemCount += item.quantity;
    subtotal += base;
    discountAmount += discount;
  }

  const taxable = subtotal - discountAmount;
  const taxAmount = taxable * (TAX_RATE_PERCENT / 100);

  return {
    itemCount,
    subtotal,
    discountAmount,
    taxAmount,
    total: taxable + taxAmount,
  };
}

/**
 * Returns a single line's net, discount, tax, and final total.
 */
export function calculateLineTotals(item: CartItem) {
  const base = item.unitPrice * item.quantity;
  const discountAmount = base * ((item.discountPercent || 0) / 100);
  const net = base - discountAmount;
  const taxAmount = net * (TAX_RATE_PERCENT / 100);

  return {
    base,
    discountAmount,
    net,
    taxAmount,
    lineTotal: net + taxAmount,
  };
}
