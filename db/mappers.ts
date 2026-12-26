import type {
  CategoryRow,
  CustomerRow,
  InventoryMovementRow,
  ProductRow,
  SaleItemRow,
  SaleRow,
  SaleWithItems,
  ShiftRow,
  TaxRateRow,
} from "./types";
import type {
  CartItem,
  CashierShift,
  Customer,
  InventoryMovement,
  Order,
  PaymentMethod,
  Product,
  ProductCategory,
  TaxRateOption,
} from "@/types/pos";

const CATEGORY_ICONS: Record<string, string> = {
  beverages: "Coffee",
  bakery: "Croissant",
  meals: "Utensils",
  snacks: "Cookie",
};

/**
 * Maps a catalog join row from `catalogRepository` to the UI product model.
 */
export function mapRowToProduct(row: ProductRow): Product {
  const sku = row.variant_sku || row.sku || "";

  return {
    id: row.id,
    variantId: row.variant_id,
    name: row.name,
    sku,
    barcode: row.variant_barcode || row.barcode || sku,
    description: row.description || "",
    price: Number(row.price ?? 0),
    cost: Number(row.cost_price ?? 0),
    categoryId: row.category_id || "all",
    categoryName: row.category_name || "General",
    categoryColor: row.category_color || "#4F46E5",
    stock: Number(row.stock),
    lowStockThreshold: Number(row.reorder_point),
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    taxRateId: row.tax_rate_id,
    taxRateName: row.tax_rate_name || "No tax",
    taxRatePercent: Number(row.tax_rate_percent ?? 0),
    taxIsInclusive: Boolean(row.tax_is_inclusive),
  };
}

/**
 * Maps a tax rate row to the UI tax option model.
 */
export function mapRowToTaxRate(row: TaxRateRow): TaxRateOption {
  return {
    id: row.id,
    name: row.name,
    ratePercent: Number(row.rate_percent),
    isInclusive: Boolean(row.is_inclusive),
  };
}

/**
 * Maps an inventory ledger row to the UI movement model.
 */
export function mapRowToInventoryMovement(
  row: InventoryMovementRow
): InventoryMovement {
  return {
    id: row.id,
    variantId: row.product_variant_id,
    reason: row.reason,
    quantityDelta: Number(row.quantity_delta),
    quantityAfter: Number(row.quantity_after),
    unitCost: row.unit_cost === null ? null : Number(row.unit_cost),
    notes: row.notes || "",
    occurredAt: row.occurred_at,
    saleId: row.sale_id,
    createdByName: row.created_by_name || "",
  };
}

/**
 * Maps a category row to the UI category model.
 */
export function mapRowToCategory(row: CategoryRow): ProductCategory {
  const slug = row.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  return {
    id: row.id,
    name: row.name,
    slug,
    iconName: CATEGORY_ICONS[slug] || "Package",
    color: row.color,
    itemCount: 0,
  };
}

/**
 * Builds the category list with the synthetic "All Items" entry first.
 */
export function buildCategoryList(
  categoryRows: CategoryRow[],
  products: Product[]
): ProductCategory[] {
  return [
    {
      id: "all",
      name: "All Items",
      slug: "all",
      iconName: "LayoutGrid",
      color: "#3b82f6",
      itemCount: products.length,
    },
    ...categoryRows.map((row) => ({
      ...mapRowToCategory(row),
      itemCount: products.filter((product) => product.categoryId === row.id).length,
    })),
  ];
}

/**
 * Maps a database customer row to the UI customer model.
 */
export function mapRowToCustomer(row: CustomerRow): Customer {
  const tier = (row.tier as Customer["tier"]) || "Bronze";

  return {
    id: row.id,
    name: row.name,
    phone: row.phone || "",
    email: row.email || "",
    points: Number(row.loyalty_points),
    totalSpent: Number(row.total_spent),
    tier,
  };
}

/**
 * Maps the active shift join row to the UI shift model.
 */
export function mapRowToShift(row: ShiftRow): CashierShift {
  return {
    id: row.id,
    cashierId: row.cashier_id,
    cashierName: row.cashier_name,
    cashierRole: row.cashier_role,
    openedAt: new Date(row.opened_at).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    startingCash: Number(row.starting_float),
    totalSales: Number(row.total_sales),
    orderCount: Number(row.order_count),
    isOpen: row.is_open,
  };
}

/**
 * Maps the persisted payment enum to the UI payment method.
 */
export function mapPaymentMethod(value: string | null | undefined): PaymentMethod {
  if (value === "cash") return "cash";
  if (value === "mobile_wallet") return "qr_digital";
  return "card";
}

/**
 * Maps the UI payment method to the canonical database payment enum.
 */
export function toDatabasePaymentMethod(method: string): string {
  if (method === "qr_digital") return "mobile_wallet";
  return method;
}

/**
 * Builds a display order from persisted sale rows.
 */
export function mapSaleWithItemsToOrder(record: SaleWithItems): Order {
  const { sale, items } = record;
  const paymentMethod = mapPaymentMethod(record.paymentMethod);
  const saleItems: CartItem[] = items.map((item) => ({
    id: item.id,
    quantity: Number(item.quantity),
    unitPrice: Number(item.unit_price_snapshot),
    discountPercent: 0,
    product: {
      id: item.product_id,
      variantId: item.product_variant_id,
      name: item.item_name_snapshot,
      sku: item.item_name_snapshot,
      barcode: "",
      description: "",
      price: Number(item.unit_price_snapshot),
      cost: 0,
      categoryId: "all",
      categoryName: "General",
      categoryColor: "#4F46E5",
      stock: 0,
      lowStockThreshold: 0,
      isActive: true,
      createdAt: sale.created_at,
      updatedAt: sale.created_at,
      taxRateId: null,
      taxRateName: "",
      taxRatePercent: 0,
      taxIsInclusive: false,
    },
  }));

  return {
    id: sale.id,
    orderNumber: sale.sale_number
      ? `ORD-${String(sale.sale_number).padStart(6, "0")}`
      : `ORD-${sale.id.slice(0, 6).toUpperCase()}`,
    items: saleItems,
    subtotal: Number(sale.subtotal),
    taxAmount: Number(sale.tax_total),
    discountAmount: Number(sale.discount_total),
    total: Number(sale.total),
    paymentMethod,
    status: sale.status as Order["status"],
    cashierName: sale.cashier_name,
    createdAt: sale.completed_at
      ? new Date(sale.completed_at).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "",
    customerName: sale.customer_name || undefined,
  };
}

export type { SaleRow, SaleItemRow };
