/**
 * Domain types consumed by the UI and feature hooks.
 * Database row types live in db/types.ts and are mapped by db/mappers.ts.
 */

export type PaymentMethod = "cash" | "card" | "qr_digital";

export type OrderStatus = "completed" | "held" | "refunded" | "cancelled";

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  iconName: string;
  color: string;
  itemCount: number;
}

export interface Product {
  id: string;
  variantId: string;
  name: string;
  sku: string;
  barcode: string;
  description: string;
  price: number;
  cost: number;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  stock: number;
  lowStockThreshold: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  taxRateId: string | null;
  taxRateName: string;
  taxRatePercent: number;
  taxIsInclusive: boolean;
}

export interface TaxRateOption {
  id: string;
  name: string;
  ratePercent: number;
  isInclusive: boolean;
}

export interface InventoryMovement {
  id: string;
  variantId: string;
  reason: string;
  quantityDelta: number;
  quantityAfter: number;
  unitCost: number | null;
  notes: string;
  occurredAt: string;
  saleId: string | null;
  createdByName: string;
}

export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  items: CartItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  cashierName: string;
  createdAt: string;
  customerName?: string;
}

export interface HeldOrder {
  id: string;
  orderNumber: string;
  items: CartItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  customerName: string;
  createdAt: string;
}

export interface CashierShift {
  id: string;
  cashierId: string;
  cashierName: string;
  cashierRole: string;
  openedAt: string;
  startingCash: number;
  totalSales: number;
  orderCount: number;
  isOpen: boolean;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  points: number;
  totalSpent: number;
  tier: "Gold" | "Silver" | "Bronze";
}

export type NavIcon =
  | "ShoppingCart"
  | "Package"
  | "Receipt"
  | "Users"
  | "BarChart3"
  | "Settings";
