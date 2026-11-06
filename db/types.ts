/**
 * Database type definitions derived from the operative DDL schema
 * (`db/init.ts`) and aligned with the domain model defined in the full
 * SQL schema files under `db/schema/`.
 *
 * Row types mirror the exact column names and types returned by PGlite
 * queries. Input types express the data required to create new records.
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

/** Input required to enqueue an event in the `sync_queue` outbox. */
export interface EnqueueSyncInput {
  entityType: string;
  entityId: string;
  payload: unknown;
}
