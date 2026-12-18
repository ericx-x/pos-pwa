/**
 * Row and input types aligned with the canonical schema under db/schema/.
 */

export interface ProductRow {
  id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  barcode: string | null;
  sku: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  variant_id: string;
  variant_name: string;
  variant_barcode: string | null;
  variant_sku: string | null;
  cost_price: number;
  price: number | null;
  stock: number;
  reorder_point: number;
  category_name: string | null;
  category_color: string | null;
}

export interface CategoryRow {
  id: string;
  name: string;
  color: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CustomerRow {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  loyalty_points: number;
  total_spent: number;
  tier: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ShiftRow {
  id: string;
  store_id: string;
  cashier_id: string;
  cashier_name: string;
  cashier_role: string;
  opened_at: string;
  closed_at: string | null;
  starting_float: number;
  total_sales: number;
  order_count: number;
  is_open: boolean;
}

export interface SaleRow {
  id: string;
  sale_number: number | null;
  status: string;
  subtotal: number;
  discount_total: number;
  tax_total: number;
  total: number;
  amount_paid: number;
  change_due: number;
  currency_code: string;
  customer_name: string | null;
  cashier_name: string;
  completed_at: string | null;
  created_at: string;
}

export interface SaleItemRow {
  id: string;
  sale_id: string;
  product_id: string;
  product_variant_id: string;
  item_name_snapshot: string;
  quantity: number;
  unit_price_snapshot: number;
  discount_amount: number;
  tax_amount: number;
  line_total: number;
  payment_method: string | null;
}

export interface SaleWithItems {
  sale: SaleRow;
  items: SaleItemRow[];
  paymentMethod: string;
}

export interface HeldOrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  payload: unknown;
  created_at: string;
}

export interface SyncOutboxSummary {
  pending: number;
  failed: number;
  synced: number;
  total: number;
}

export interface CreateSaleItemInput {
  productId: string;
  variantId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  discountAmount: number;
  taxAmount: number;
  lineTotal: number;
}

export interface CreateSaleInput {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paymentMethod: string;
  amountPaid: number;
  changeGiven: number;
  customerName?: string;
  items: CreateSaleItemInput[];
}

export interface CreateHeldOrderInput {
  orderNumber: string;
  customerName: string;
  payload: unknown;
}

export interface CreateCustomerInput {
  name: string;
  phone?: string;
  email?: string;
}
