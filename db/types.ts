/**
 * Database type definitions derived strictly from `./db/schema.sql`.
 */

export interface CategoryRow {
  id: string;
  name: string;
  color: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductRow {
  id: string;
  category_id: string | null;
  sku: string;
  name: string;
  description: string | null;
  price: number;
  cost: number;
  stock: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  // Joined fields
  category_name?: string;
  category_color?: string;
}

export interface SaleRow {
  id: string;
  subtotal: number;
  discount: number;
  total: number;
  payment_method: string;
  amount_paid: number;
  change_given: number;
  status: string;
  created_at: string;
}

export interface SaleItemRow {
  id: string;
  sale_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface SyncQueueRow {
  id: string;
  entity_type: string;
  entity_id: string;
  payload: any;
  status: string;
  attempts: number;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateSaleItemInput {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface CreateSaleInput {
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: string;
  amountPaid: number;
  changeGiven: number;
  items: CreateSaleItemInput[];
}
