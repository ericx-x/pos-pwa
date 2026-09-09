/**
 * Type definitions for the POS (Point of Sale) PWA MVP.
 * All interfaces and types are strictly typed for clean maintainability.
 */

export type POSView =
  | "pos"
  | "inventory"
  | "orders"
  | "customers"
  | "analytics"
  | "settings";

export type PaymentMethod = "cash" | "card" | "qr_digital" | "split";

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
  name: string;
  sku: string;
  barcode: string;
  descriptions?: string;
  price: number;
  cost?: number;
  categoryId: string;
  categoryName: string;
  stock: number;
  lowStockThreshold: number;
  imageUrl?: string;
  color?: string;
  isPopular?: boolean;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  syncedAt?: string | null;
}

export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
  unitPrice: number;
  discountPercent?: number;
  notes?: string;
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

export interface NavItem {
  id: POSView;
  label: string;
  icon: string;
  badge?: string | number;
  badgeVariant?: "default" | "destructive" | "warning" | "success";
  description?: string;
}
