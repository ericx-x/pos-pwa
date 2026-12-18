import type { PGlite } from "@electric-sql/pglite";
import {
  CASHIER_ID,
  DEVICE_ID,
  SHIFT_ID,
  STORE_CURRENCY,
  STORE_ID,
  TAX_RATE_ID,
  TAX_RATE_PERCENT,
} from "./constants";

/**
 * Baseline store seed records. The PWA currently runs a single local store.
 */
export const SEED_CATEGORIES = [
  { id: "11111111-1111-4111-a111-111111111111", name: "Beverages & Coffee", color: "#8b5cf6" },
  { id: "22222222-2222-4222-a222-222222222222", name: "Bakery & Pastries", color: "#f59e0b" },
  { id: "33333333-3333-4333-a333-333333333333", name: "Main Meals", color: "#ef4444" },
  { id: "44444444-4444-4444-a444-444444444444", name: "Snacks & Sides", color: "#10b981" },
] as const;

export const SEED_PRODUCTS = [
  { id: "a1111111-0000-4000-8000-000000000001", categoryId: "11111111-1111-4111-a111-111111111111", sku: "BEV-001", name: "Espresso Double Shot", description: "Rich double shot espresso made with arabica beans", price: 3.5, cost: 0.8, stock: 84, reorderPoint: 15 },
  { id: "a1111111-0000-4000-8000-000000000002", categoryId: "11111111-1111-4111-a111-111111111111", sku: "BEV-002", name: "Iced Caramel Macchiato", description: "Espresso with milk and sweet caramel drizzle", price: 5.25, cost: 1.2, stock: 45, reorderPoint: 10 },
  { id: "a1111111-0000-4000-8000-000000000003", categoryId: "11111111-1111-4111-a111-111111111111", sku: "BEV-003", name: "Matcha Green Tea Latte", description: "Premium Japanese green tea matcha with steamed milk", price: 4.95, cost: 1.1, stock: 28, reorderPoint: 10 },
  { id: "a1111111-0000-4000-8000-000000000004", categoryId: "11111111-1111-4111-a111-111111111111", sku: "BEV-004", name: "Fresh Orange Juice 500ml", description: "Cold pressed 100% natural orange juice", price: 4, cost: 1, stock: 12, reorderPoint: 8 },
  { id: "b2222222-0000-4000-8000-000000000001", categoryId: "22222222-2222-4222-a222-222222222222", sku: "BAK-001", name: "Butter Croissant", description: "Flaky golden french croissant", price: 2.75, cost: 0.6, stock: 32, reorderPoint: 10 },
  { id: "b2222222-0000-4000-8000-000000000002", categoryId: "22222222-2222-4222-a222-222222222222", sku: "BAK-002", name: "Pain au Chocolat", description: "Flaky pastry filled with dark chocolate strips", price: 3.25, cost: 0.75, stock: 18, reorderPoint: 8 },
  { id: "b2222222-0000-4000-8000-000000000003", categoryId: "22222222-2222-4222-a222-222222222222", sku: "BAK-003", name: "Blueberry Muffin", description: "Moist muffin filled with fresh blueberries", price: 3.5, cost: 0.9, stock: 8, reorderPoint: 6 },
  { id: "b2222222-0000-4000-8000-000000000004", categoryId: "22222222-2222-4222-a222-222222222222", sku: "BAK-004", name: "Cinnamon Roll Glazed", description: "Warm cinnamon roll topped with cream cheese icing", price: 3.75, cost: 0.85, stock: 24, reorderPoint: 8 },
  { id: "c3333333-0000-4000-8000-000000000001", categoryId: "33333333-3333-4333-a333-333333333333", sku: "MEA-001", name: "Artisan Ham & Cheese Panini", description: "Toasted sourdough with prosciutto ham and swiss cheese", price: 8.5, cost: 2.5, stock: 19, reorderPoint: 5 },
  { id: "c3333333-0000-4000-8000-000000000002", categoryId: "33333333-3333-4333-a333-333333333333", sku: "MEA-002", name: "Smoked Turkey & Avocado Club", description: "Triple decker sandwich with smoked turkey breast", price: 9.75, cost: 3, stock: 14, reorderPoint: 5 },
  { id: "c3333333-0000-4000-8000-000000000003", categoryId: "33333333-3333-4333-a333-333333333333", sku: "MEA-003", name: "Grilled Chicken Caesar Wrap", description: "Tender chicken breast wrap with romaine and caesar dressing", price: 8.95, cost: 2.7, stock: 11, reorderPoint: 5 },
  { id: "c3333333-0000-4000-8000-000000000004", categoryId: "33333333-3333-4333-a333-333333333333", sku: "MEA-004", name: "Caprese Salad Bowl", description: "Fresh mozzarella, ripe tomatoes, and fresh basil", price: 7.95, cost: 2.2, stock: 7, reorderPoint: 5 },
  { id: "d4444444-0000-4000-8000-000000000001", categoryId: "44444444-4444-4444-a444-444444444444", sku: "SNK-001", name: "Sea Salt Kettle Chips", description: "Crunchy hand cooked potato chips", price: 2.25, cost: 0.5, stock: 42, reorderPoint: 12 },
  { id: "d4444444-0000-4000-8000-000000000002", categoryId: "44444444-4444-4444-a444-444444444444", sku: "SNK-002", name: "Organic Trail Mix 150g", description: "Nutritious blend of almonds, cashews, and cranberries", price: 3.95, cost: 1.2, stock: 22, reorderPoint: 10 },
  { id: "d4444444-0000-4000-8000-000000000003", categoryId: "44444444-4444-4444-a444-444444444444", sku: "SNK-003", name: "Dark Chocolate Brownie", description: "Rich chocolate brownie made with 70% cocoa", price: 3, cost: 0.7, stock: 15, reorderPoint: 8 },
  { id: "d4444444-0000-4000-8000-000000000004", categoryId: "44444444-4444-4444-a444-444444444444", sku: "SNK-004", name: "Greek Yogurt with Berries", description: "Creamy Greek yogurt topped with organic berry compote", price: 4.5, cost: 1.3, stock: 9, reorderPoint: 6 },
] as const;

export const SEED_CUSTOMERS = [
  { id: "c0000001-0000-4000-8000-000000000001", name: "Sophia Martinez", phone: "+1 (555) 234-5678", email: "sophia.m@example.com", points: 420, totalSpent: 384.5, tier: "Gold" },
  { id: "c0000001-0000-4000-8000-000000000002", name: "David Chen", phone: "+1 (555) 345-6789", email: "david.chen@example.com", points: 215, totalSpent: 195, tier: "Silver" },
  { id: "c0000001-0000-4000-8000-000000000003", name: "Emma Wilson", phone: "+1 (555) 456-7890", email: "emma.w@example.com", points: 90, totalSpent: 82.5, tier: "Bronze" },
  { id: "c0000001-0000-4000-8000-000000000004", name: "Lucas Garcia", phone: "+1 (555) 567-8901", email: "lucas.g@example.com", points: 560, totalSpent: 512, tier: "Gold" },
] as const;

/**
 * Derives the deterministic default variant UUID from a product UUID.
 */
export function variantIdForProduct(productId: string): string {
  return `e${productId.slice(1)}`;
}

/**
 * Seeds the local store, terminal identity, catalog, customers, and active shift.
 * Runs inside a single transaction so a failed seed never leaves partial data.
 */
export async function seedDatabase(db: PGlite): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.query(
      `INSERT INTO stores (id, name, timezone, currency_code, is_active)
       VALUES ($1, $2, $3, $4, TRUE)
       ON CONFLICT (id) DO NOTHING;`,
      [STORE_ID, "Nocte Demo Store", "UTC", STORE_CURRENCY]
    );

    await tx.query(
      `INSERT INTO users (id, store_id, email, full_name, role, is_active)
       VALUES ($1, $2, $3, $4, 'cashier', TRUE)
       ON CONFLICT (id) DO NOTHING;`,
      [CASHIER_ID, STORE_ID, "cashier@nocte.local", "Alex Morgan"]
    );

    await tx.query(
      `INSERT INTO devices (id, store_id, device_name, device_secret_hash, is_active)
       VALUES ($1, $2, 'POS Register #01', 'local-device-secret', TRUE)
       ON CONFLICT (id) DO NOTHING;`,
      [DEVICE_ID, STORE_ID]
    );

    for (const category of SEED_CATEGORIES) {
      await tx.query(
        `INSERT INTO categories (id, store_id, name, color, is_active)
         VALUES ($1, $2, $3, $4, TRUE)
         ON CONFLICT (id) DO NOTHING;`,
        [category.id, STORE_ID, category.name, category.color]
      );
    }

    await tx.query(
      `INSERT INTO tax_rates (id, store_id, name, rate_percent, is_inclusive, is_active)
       VALUES ($1, $2, 'Sales Tax', $3, FALSE, TRUE)
       ON CONFLICT (id) DO NOTHING;`,
      [TAX_RATE_ID, STORE_ID, TAX_RATE_PERCENT]
    );

    for (const product of SEED_PRODUCTS) {
      const variantId = variantIdForProduct(product.id);

      await tx.query(
        `INSERT INTO products (
           id, store_id, category_id, client_product_id,
           name, description, barcode, sku, is_active, track_inventory
         ) VALUES ($1, $2, $3, $1, $4, $5, $6, $6, TRUE, TRUE)
         ON CONFLICT (id) DO NOTHING;`,
        [
          product.id,
          STORE_ID,
          product.categoryId,
          product.name,
          product.description,
          product.sku,
        ]
      );

      await tx.query(
        `INSERT INTO product_variants (
           id, store_id, product_id, client_variant_id,
           name, sku, barcode, cost_price, is_default, is_active
         ) VALUES ($1, $2, $3, $1, 'Default', $4, $4, $5, TRUE, TRUE)
         ON CONFLICT (id) DO NOTHING;`,
        [variantId, STORE_ID, product.id, product.sku, product.cost]
      );

      await tx.query(
        `INSERT INTO product_prices (product_variant_id, price, valid_from)
         SELECT $1, $2, now()
         WHERE NOT EXISTS (
           SELECT 1 FROM product_prices
           WHERE product_variant_id = $1 AND valid_to IS NULL
         );`,
        [variantId, product.price]
      );

      await tx.query(
        `INSERT INTO inventory_items (
           store_id, product_variant_id, quantity_on_hand, reorder_point
         ) VALUES ($1, $2, $3, $4)
         ON CONFLICT (store_id, product_variant_id) DO NOTHING;`,
        [STORE_ID, variantId, product.stock, product.reorderPoint]
      );

      await tx.query(
        `INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
         VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING;`,
        [STORE_ID, variantId, TAX_RATE_ID]
      );
    }

    for (const customer of SEED_CUSTOMERS) {
      await tx.query(
        `INSERT INTO customers (
           id, store_id, name, phone, email, loyalty_points, total_spent, tier, is_active
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
         ON CONFLICT (id) DO NOTHING;`,
        [
          customer.id,
          STORE_ID,
          customer.name,
          customer.phone,
          customer.email,
          customer.points,
          customer.totalSpent,
          customer.tier,
        ]
      );
    }

    await tx.query(
      `INSERT INTO shifts (
         id, store_id, cashier_id, opened_at, starting_float,
         total_sales, order_count, is_open
       ) VALUES ($1, $2, $3, now(), 150, 0, 0, TRUE)
       ON CONFLICT (id) DO NOTHING;`,
      [SHIFT_ID, STORE_ID, CASHIER_ID]
    );
  });
}
