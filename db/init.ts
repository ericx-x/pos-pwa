import { getDb } from "./client";
import { PGlite } from "@electric-sql/pglite";

/**
 * SQL DDL Schema string derived directly from `./db/schema.sql`.
 */
const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    color VARCHAR(20) DEFAULT '#4F46E5',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    sku VARCHAR(64) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
    cost NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (cost >= 0),
    stock NUMERIC(10, 3) NOT NULL DEFAULT 0.000,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
    discount NUMERIC(12, 2) NOT NULL CHECK (discount >= 0),
    total NUMERIC(12, 2) NOT NULL CHECK (total >= 0),
    payment_method VARCHAR(50) NOT NULL,
    amount_paid NUMERIC(12, 2) NOT NULL CHECK (amount_paid >= 0),
    change_given NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (change_given >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'completed',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sale_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_id UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id),
    product_name VARCHAR(255) NOT NULL,
    quantity NUMERIC(10, 3) NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
    subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0)
);

CREATE TABLE IF NOT EXISTS sync_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    payload JSONB NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    attempts INT NOT NULL DEFAULT 0,
    last_error TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_sales_created ON sales(created_at DESC);
`;

/**
 * Initial Seeds Definition
 */
const SEED_CATEGORIES = [
  { id: "11111111-1111-4111-a111-111111111111", name: "Beverages & Coffee", color: "#8b5cf6" },
  { id: "22222222-2222-4222-a222-222222222222", name: "Bakery & Pastries", color: "#f59e0b" },
  { id: "33333333-3333-4333-a333-333333333333", name: "Main Meals", color: "#ef4444" },
  { id: "44444444-4444-4444-a444-444444444444", name: "Snacks & Sides", color: "#10b981" },
];

const SEED_PRODUCTS = [
  { id: "a1111111-0000-4000-8000-000000000001", categoryId: "11111111-1111-4111-a111-111111111111", sku: "BEV-001", name: "Espresso Double Shot", description: "Rich double shot espresso made with arabica beans", price: 3.50, cost: 0.80, stock: 84 },
  { id: "a1111111-0000-4000-8000-000000000002", categoryId: "11111111-1111-4111-a111-111111111111", sku: "BEV-002", name: "Iced Caramel Macchiato", description: "Espresso with milk and sweet caramel drizzle", price: 5.25, cost: 1.20, stock: 45 },
  { id: "a1111111-0000-4000-8000-000000000003", categoryId: "11111111-1111-4111-a111-111111111111", sku: "BEV-003", name: "Matcha Green Tea Latte", description: "Premium Japanese green tea matcha with steamed milk", price: 4.95, cost: 1.10, stock: 28 },
  { id: "a1111111-0000-4000-8000-000000000004", categoryId: "11111111-1111-4111-a111-111111111111", sku: "BEV-004", name: "Fresh Orange Juice 500ml", description: "Cold pressed 100% natural orange juice", price: 4.00, cost: 1.00, stock: 12 },
  { id: "b2222222-0000-4000-8000-000000000001", categoryId: "22222222-2222-4222-a222-222222222222", sku: "BAK-001", name: "Butter Croissant", description: "Flaky golden french croissant", price: 2.75, cost: 0.60, stock: 32 },
  { id: "b2222222-0000-4000-8000-000000000002", categoryId: "22222222-2222-4222-a222-222222222222", sku: "BAK-002", name: "Pain au Chocolat", description: "Flaky pastry filled with dark chocolate strips", price: 3.25, cost: 0.75, stock: 18 },
  { id: "b2222222-0000-4000-8000-000000000003", categoryId: "22222222-2222-4222-a222-222222222222", sku: "BAK-003", name: "Blueberry Muffin", description: "Moist muffin filled with fresh blueberries", price: 3.50, cost: 0.90, stock: 8 },
  { id: "b2222222-0000-4000-8000-000000000004", categoryId: "22222222-2222-4222-a222-222222222222", sku: "BAK-004", name: "Cinnamon Roll Glazed", description: "Warm cinnamon roll topped with cream cheese icing", price: 3.75, cost: 0.85, stock: 24 },
  { id: "c3333333-0000-4000-8000-000000000001", categoryId: "33333333-3333-4333-a333-333333333333", sku: "MEA-001", name: "Artisan Ham & Cheese Panini", description: "Toasted sourdough with prosciutto ham and swiss cheese", price: 8.50, cost: 2.50, stock: 19 },
  { id: "c3333333-0000-4000-8000-000000000002", categoryId: "33333333-3333-4333-a333-333333333333", sku: "MEA-002", name: "Smoked Turkey & Avocado Club", description: "Triple decker sandwich with smoked turkey breast", price: 9.75, cost: 3.00, stock: 14 },
  { id: "c3333333-0000-4000-8000-000000000003", categoryId: "33333333-3333-4333-a333-333333333333", sku: "MEA-003", name: "Grilled Chicken Caesar Wrap", description: "Tender chicken breast wrap with romaine and caesar dressing", price: 8.95, cost: 2.70, stock: 11 },
  { id: "c3333333-0000-4000-8000-000000000004", categoryId: "33333333-3333-4333-a333-333333333333", sku: "MEA-004", name: "Caprese Salad Bowl", description: "Fresh mozzarella, ripe tomatoes, and fresh basil", price: 7.95, cost: 2.20, stock: 7 },
  { id: "d4444444-0000-4000-8000-000000000001", categoryId: "44444444-4444-4444-a444-444444444444", sku: "SNK-001", name: "Sea Salt Kettle Chips", description: "Crunchy hand cooked potato chips", price: 2.25, cost: 0.50, stock: 42 },
  { id: "d4444444-0000-4000-8000-000000000002", categoryId: "44444444-4444-4444-a444-444444444444", sku: "SNK-002", name: "Organic Trail Mix 150g", description: "Nutritious blend of almonds, cashews, and cranberries", price: 3.95, cost: 1.20, stock: 22 },
  { id: "d4444444-0000-4000-8000-000000000003", categoryId: "44444444-4444-4444-a444-444444444444", sku: "SNK-003", name: "Dark Chocolate Brownie", description: "Rich chocolate brownie made with 70% cocoa", price: 3.0, cost: 0.70, stock: 15 },
  { id: "d4444444-0000-4000-8000-000000000004", categoryId: "44444444-4444-4444-a444-444444444444", sku: "SNK-004", name: "Greek Yogurt with Berries", description: "Creamy Greek yogurt topped with organic berry compote", price: 4.50, cost: 1.30, stock: 9 },
];

/**
 * Initializes database schema and seeds initial categories & products if `products` table is empty.
 */
export async function initDatabase(): Promise<PGlite> {
  const db = await getDb();

  try {
    // Execute DDL schema
    await db.exec(SCHEMA_SQL);
  } catch (err) {
    console.error("DDL Schema Execution Warning:", err);
  }

  // Check if products table is empty
  const countRes = await db.query<{ count: string | number }>(
    `SELECT COUNT(*) as count FROM products;`
  );
  const productCount = Number(countRes.rows[0]?.count || 0);

  if (productCount === 0) {
    await seedDatabase(db);
  }

  return db;
}

/**
 * Inserts seeds for categories and products.
 */
export async function seedDatabase(db: PGlite): Promise<void> {
  // Seed Categories
  for (const cat of SEED_CATEGORIES) {
    await db.query(
      `INSERT INTO categories (id, name, color, is_active)
       VALUES ($1, $2, $3, TRUE)
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, color = EXCLUDED.color;`,
      [cat.id, cat.name, cat.color]
    );
  }

  // Seed Products
  for (const prod of SEED_PRODUCTS) {
    await db.query(
      `INSERT INTO products (id, category_id, sku, name, description, price, cost, stock, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE)
       ON CONFLICT (id) DO UPDATE SET
         category_id = EXCLUDED.category_id,
         sku = EXCLUDED.sku,
         name = EXCLUDED.name,
         description = EXCLUDED.description,
         price = EXCLUDED.price,
         cost = EXCLUDED.cost,
         stock = EXCLUDED.stock;`,
      [
        prod.id,
        prod.categoryId,
        prod.sku,
        prod.name,
        prod.description,
        prod.price,
        prod.cost,
        prod.stock,
      ]
    );
  }
}
