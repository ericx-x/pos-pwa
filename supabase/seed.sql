-- Generated from db/seed.ts by scripts/generate-supabase.mjs.
-- Do not edit manually; run npm run db:generate-supabase after seed changes.

BEGIN;

INSERT INTO stores (id, name, timezone, currency_code, is_active)
VALUES ('00000000-0000-4000-8000-000000000001', 'Nocte Demo Store', 'UTC', 'USD', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, store_id, email, full_name, role, is_active)
VALUES ('00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 'cashier@nocte.local', 'Alex Morgan', 'cashier', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO devices (id, store_id, device_name, device_secret_hash, is_active)
VALUES ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'POS Register #01', 'local-device-secret', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO categories (id, store_id, name, color, is_active)
VALUES ('11111111-1111-4111-a111-111111111111', '00000000-0000-4000-8000-000000000001', 'Beverages & Coffee', '#8b5cf6', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO categories (id, store_id, name, color, is_active)
VALUES ('22222222-2222-4222-a222-222222222222', '00000000-0000-4000-8000-000000000001', 'Bakery & Pastries', '#f59e0b', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO categories (id, store_id, name, color, is_active)
VALUES ('33333333-3333-4333-a333-333333333333', '00000000-0000-4000-8000-000000000001', 'Main Meals', '#ef4444', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO categories (id, store_id, name, color, is_active)
VALUES ('44444444-4444-4444-a444-444444444444', '00000000-0000-4000-8000-000000000001', 'Snacks & Sides', '#10b981', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO tax_rates (id, store_id, name, rate_percent, is_inclusive, is_active)
VALUES ('00000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000001', 'Sales Tax', 8, FALSE, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  'a1111111-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '11111111-1111-4111-a111-111111111111', 'a1111111-0000-4000-8000-000000000001',
  'Espresso Double Shot', 'Rich double shot espresso made with arabica beans', 'BEV-001', 'BEV-001', TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  'e1111111-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'a1111111-0000-4000-8000-000000000001', 'e1111111-0000-4000-8000-000000000001',
  'Default', 'BEV-001', 'BEV-001', 0.8, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT 'e1111111-0000-4000-8000-000000000001', 3.5, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = 'e1111111-0000-4000-8000-000000000001' AND valid_to IS NULL
);

INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  '00000000-0000-4000-8000-000000000001', 'e1111111-0000-4000-8000-000000000001', 84, 15
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;

INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES ('00000000-0000-4000-8000-000000000001', 'e1111111-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000005')
ON CONFLICT DO NOTHING;

INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  'a1111111-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', '11111111-1111-4111-a111-111111111111', 'a1111111-0000-4000-8000-000000000002',
  'Iced Caramel Macchiato', 'Espresso with milk and sweet caramel drizzle', 'BEV-002', 'BEV-002', TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  'e1111111-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'a1111111-0000-4000-8000-000000000002', 'e1111111-0000-4000-8000-000000000002',
  'Default', 'BEV-002', 'BEV-002', 1.2, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT 'e1111111-0000-4000-8000-000000000002', 5.25, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = 'e1111111-0000-4000-8000-000000000002' AND valid_to IS NULL
);

INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  '00000000-0000-4000-8000-000000000001', 'e1111111-0000-4000-8000-000000000002', 45, 10
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;

INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES ('00000000-0000-4000-8000-000000000001', 'e1111111-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000005')
ON CONFLICT DO NOTHING;

INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  'a1111111-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', '11111111-1111-4111-a111-111111111111', 'a1111111-0000-4000-8000-000000000003',
  'Matcha Green Tea Latte', 'Premium Japanese green tea matcha with steamed milk', 'BEV-003', 'BEV-003', TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  'e1111111-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 'a1111111-0000-4000-8000-000000000003', 'e1111111-0000-4000-8000-000000000003',
  'Default', 'BEV-003', 'BEV-003', 1.1, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT 'e1111111-0000-4000-8000-000000000003', 4.95, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = 'e1111111-0000-4000-8000-000000000003' AND valid_to IS NULL
);

INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  '00000000-0000-4000-8000-000000000001', 'e1111111-0000-4000-8000-000000000003', 28, 10
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;

INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES ('00000000-0000-4000-8000-000000000001', 'e1111111-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000005')
ON CONFLICT DO NOTHING;

INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  'a1111111-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', '11111111-1111-4111-a111-111111111111', 'a1111111-0000-4000-8000-000000000004',
  'Fresh Orange Juice 500ml', 'Cold pressed 100% natural orange juice', 'BEV-004', 'BEV-004', TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  'e1111111-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'a1111111-0000-4000-8000-000000000004', 'e1111111-0000-4000-8000-000000000004',
  'Default', 'BEV-004', 'BEV-004', 1, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT 'e1111111-0000-4000-8000-000000000004', 4, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = 'e1111111-0000-4000-8000-000000000004' AND valid_to IS NULL
);

INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  '00000000-0000-4000-8000-000000000001', 'e1111111-0000-4000-8000-000000000004', 12, 8
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;

INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES ('00000000-0000-4000-8000-000000000001', 'e1111111-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000005')
ON CONFLICT DO NOTHING;

INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  'b2222222-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '22222222-2222-4222-a222-222222222222', 'b2222222-0000-4000-8000-000000000001',
  'Butter Croissant', 'Flaky golden french croissant', 'BAK-001', 'BAK-001', TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  'e2222222-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'b2222222-0000-4000-8000-000000000001', 'e2222222-0000-4000-8000-000000000001',
  'Default', 'BAK-001', 'BAK-001', 0.6, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT 'e2222222-0000-4000-8000-000000000001', 2.75, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = 'e2222222-0000-4000-8000-000000000001' AND valid_to IS NULL
);

INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  '00000000-0000-4000-8000-000000000001', 'e2222222-0000-4000-8000-000000000001', 32, 10
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;

INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES ('00000000-0000-4000-8000-000000000001', 'e2222222-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000005')
ON CONFLICT DO NOTHING;

INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  'b2222222-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', '22222222-2222-4222-a222-222222222222', 'b2222222-0000-4000-8000-000000000002',
  'Pain au Chocolat', 'Flaky pastry filled with dark chocolate strips', 'BAK-002', 'BAK-002', TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  'e2222222-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'b2222222-0000-4000-8000-000000000002', 'e2222222-0000-4000-8000-000000000002',
  'Default', 'BAK-002', 'BAK-002', 0.75, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT 'e2222222-0000-4000-8000-000000000002', 3.25, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = 'e2222222-0000-4000-8000-000000000002' AND valid_to IS NULL
);

INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  '00000000-0000-4000-8000-000000000001', 'e2222222-0000-4000-8000-000000000002', 18, 8
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;

INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES ('00000000-0000-4000-8000-000000000001', 'e2222222-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000005')
ON CONFLICT DO NOTHING;

INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  'b2222222-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', '22222222-2222-4222-a222-222222222222', 'b2222222-0000-4000-8000-000000000003',
  'Blueberry Muffin', 'Moist muffin filled with fresh blueberries', 'BAK-003', 'BAK-003', TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  'e2222222-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 'b2222222-0000-4000-8000-000000000003', 'e2222222-0000-4000-8000-000000000003',
  'Default', 'BAK-003', 'BAK-003', 0.9, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT 'e2222222-0000-4000-8000-000000000003', 3.5, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = 'e2222222-0000-4000-8000-000000000003' AND valid_to IS NULL
);

INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  '00000000-0000-4000-8000-000000000001', 'e2222222-0000-4000-8000-000000000003', 8, 6
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;

INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES ('00000000-0000-4000-8000-000000000001', 'e2222222-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000005')
ON CONFLICT DO NOTHING;

INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  'b2222222-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', '22222222-2222-4222-a222-222222222222', 'b2222222-0000-4000-8000-000000000004',
  'Cinnamon Roll Glazed', 'Warm cinnamon roll topped with cream cheese icing', 'BAK-004', 'BAK-004', TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  'e2222222-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'b2222222-0000-4000-8000-000000000004', 'e2222222-0000-4000-8000-000000000004',
  'Default', 'BAK-004', 'BAK-004', 0.85, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT 'e2222222-0000-4000-8000-000000000004', 3.75, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = 'e2222222-0000-4000-8000-000000000004' AND valid_to IS NULL
);

INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  '00000000-0000-4000-8000-000000000001', 'e2222222-0000-4000-8000-000000000004', 24, 8
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;

INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES ('00000000-0000-4000-8000-000000000001', 'e2222222-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000005')
ON CONFLICT DO NOTHING;

INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  'c3333333-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '33333333-3333-4333-a333-333333333333', 'c3333333-0000-4000-8000-000000000001',
  'Artisan Ham & Cheese Panini', 'Toasted sourdough with prosciutto ham and swiss cheese', 'MEA-001', 'MEA-001', TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  'e3333333-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'c3333333-0000-4000-8000-000000000001', 'e3333333-0000-4000-8000-000000000001',
  'Default', 'MEA-001', 'MEA-001', 2.5, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT 'e3333333-0000-4000-8000-000000000001', 8.5, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = 'e3333333-0000-4000-8000-000000000001' AND valid_to IS NULL
);

INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  '00000000-0000-4000-8000-000000000001', 'e3333333-0000-4000-8000-000000000001', 19, 5
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;

INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES ('00000000-0000-4000-8000-000000000001', 'e3333333-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000005')
ON CONFLICT DO NOTHING;

INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  'c3333333-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', '33333333-3333-4333-a333-333333333333', 'c3333333-0000-4000-8000-000000000002',
  'Smoked Turkey & Avocado Club', 'Triple decker sandwich with smoked turkey breast', 'MEA-002', 'MEA-002', TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  'e3333333-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'c3333333-0000-4000-8000-000000000002', 'e3333333-0000-4000-8000-000000000002',
  'Default', 'MEA-002', 'MEA-002', 3, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT 'e3333333-0000-4000-8000-000000000002', 9.75, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = 'e3333333-0000-4000-8000-000000000002' AND valid_to IS NULL
);

INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  '00000000-0000-4000-8000-000000000001', 'e3333333-0000-4000-8000-000000000002', 14, 5
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;

INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES ('00000000-0000-4000-8000-000000000001', 'e3333333-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000005')
ON CONFLICT DO NOTHING;

INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  'c3333333-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', '33333333-3333-4333-a333-333333333333', 'c3333333-0000-4000-8000-000000000003',
  'Grilled Chicken Caesar Wrap', 'Tender chicken breast wrap with romaine and caesar dressing', 'MEA-003', 'MEA-003', TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  'e3333333-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 'c3333333-0000-4000-8000-000000000003', 'e3333333-0000-4000-8000-000000000003',
  'Default', 'MEA-003', 'MEA-003', 2.7, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT 'e3333333-0000-4000-8000-000000000003', 8.95, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = 'e3333333-0000-4000-8000-000000000003' AND valid_to IS NULL
);

INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  '00000000-0000-4000-8000-000000000001', 'e3333333-0000-4000-8000-000000000003', 11, 5
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;

INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES ('00000000-0000-4000-8000-000000000001', 'e3333333-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000005')
ON CONFLICT DO NOTHING;

INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  'c3333333-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', '33333333-3333-4333-a333-333333333333', 'c3333333-0000-4000-8000-000000000004',
  'Caprese Salad Bowl', 'Fresh mozzarella, ripe tomatoes, and fresh basil', 'MEA-004', 'MEA-004', TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  'e3333333-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'c3333333-0000-4000-8000-000000000004', 'e3333333-0000-4000-8000-000000000004',
  'Default', 'MEA-004', 'MEA-004', 2.2, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT 'e3333333-0000-4000-8000-000000000004', 7.95, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = 'e3333333-0000-4000-8000-000000000004' AND valid_to IS NULL
);

INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  '00000000-0000-4000-8000-000000000001', 'e3333333-0000-4000-8000-000000000004', 7, 5
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;

INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES ('00000000-0000-4000-8000-000000000001', 'e3333333-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000005')
ON CONFLICT DO NOTHING;

INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  'd4444444-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', '44444444-4444-4444-a444-444444444444', 'd4444444-0000-4000-8000-000000000001',
  'Sea Salt Kettle Chips', 'Crunchy hand cooked potato chips', 'SNK-001', 'SNK-001', TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  'e4444444-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'd4444444-0000-4000-8000-000000000001', 'e4444444-0000-4000-8000-000000000001',
  'Default', 'SNK-001', 'SNK-001', 0.5, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT 'e4444444-0000-4000-8000-000000000001', 2.25, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = 'e4444444-0000-4000-8000-000000000001' AND valid_to IS NULL
);

INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  '00000000-0000-4000-8000-000000000001', 'e4444444-0000-4000-8000-000000000001', 42, 12
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;

INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES ('00000000-0000-4000-8000-000000000001', 'e4444444-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000005')
ON CONFLICT DO NOTHING;

INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  'd4444444-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', '44444444-4444-4444-a444-444444444444', 'd4444444-0000-4000-8000-000000000002',
  'Organic Trail Mix 150g', 'Nutritious blend of almonds, cashews, and cranberries', 'SNK-002', 'SNK-002', TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  'e4444444-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'd4444444-0000-4000-8000-000000000002', 'e4444444-0000-4000-8000-000000000002',
  'Default', 'SNK-002', 'SNK-002', 1.2, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT 'e4444444-0000-4000-8000-000000000002', 3.95, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = 'e4444444-0000-4000-8000-000000000002' AND valid_to IS NULL
);

INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  '00000000-0000-4000-8000-000000000001', 'e4444444-0000-4000-8000-000000000002', 22, 10
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;

INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES ('00000000-0000-4000-8000-000000000001', 'e4444444-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000005')
ON CONFLICT DO NOTHING;

INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  'd4444444-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', '44444444-4444-4444-a444-444444444444', 'd4444444-0000-4000-8000-000000000003',
  'Dark Chocolate Brownie', 'Rich chocolate brownie made with 70% cocoa', 'SNK-003', 'SNK-003', TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  'e4444444-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 'd4444444-0000-4000-8000-000000000003', 'e4444444-0000-4000-8000-000000000003',
  'Default', 'SNK-003', 'SNK-003', 0.7, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT 'e4444444-0000-4000-8000-000000000003', 3, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = 'e4444444-0000-4000-8000-000000000003' AND valid_to IS NULL
);

INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  '00000000-0000-4000-8000-000000000001', 'e4444444-0000-4000-8000-000000000003', 15, 8
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;

INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES ('00000000-0000-4000-8000-000000000001', 'e4444444-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000005')
ON CONFLICT DO NOTHING;

INSERT INTO products (
  id, store_id, category_id, client_product_id,
  name, description, barcode, sku, is_active, track_inventory
) VALUES (
  'd4444444-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', '44444444-4444-4444-a444-444444444444', 'd4444444-0000-4000-8000-000000000004',
  'Greek Yogurt with Berries', 'Creamy Greek yogurt topped with organic berry compote', 'SNK-004', 'SNK-004', TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_variants (
  id, store_id, product_id, client_variant_id,
  name, sku, barcode, cost_price, is_default, is_active
) VALUES (
  'e4444444-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'd4444444-0000-4000-8000-000000000004', 'e4444444-0000-4000-8000-000000000004',
  'Default', 'SNK-004', 'SNK-004', 1.3, TRUE, TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO product_prices (product_variant_id, price, valid_from)
SELECT 'e4444444-0000-4000-8000-000000000004', 4.5, now()
WHERE NOT EXISTS (
  SELECT 1 FROM product_prices
  WHERE product_variant_id = 'e4444444-0000-4000-8000-000000000004' AND valid_to IS NULL
);

INSERT INTO inventory_items (
  store_id, product_variant_id, quantity_on_hand, reorder_point
) VALUES (
  '00000000-0000-4000-8000-000000000001', 'e4444444-0000-4000-8000-000000000004', 9, 6
) ON CONFLICT (store_id, product_variant_id) DO NOTHING;

INSERT INTO product_tax_rates (store_id, product_variant_id, tax_rate_id)
VALUES ('00000000-0000-4000-8000-000000000001', 'e4444444-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000005')
ON CONFLICT DO NOTHING;

INSERT INTO customers (
  id, store_id, name, phone, email, loyalty_points, total_spent, tier, is_active
) VALUES (
  'c0000001-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000001', 'Sophia Martinez', '+1 (555) 234-5678',
  'sophia.m@example.com', 420, 384.5, 'Gold', TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO customers (
  id, store_id, name, phone, email, loyalty_points, total_spent, tier, is_active
) VALUES (
  'c0000001-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000001', 'David Chen', '+1 (555) 345-6789',
  'david.chen@example.com', 215, 195, 'Silver', TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO customers (
  id, store_id, name, phone, email, loyalty_points, total_spent, tier, is_active
) VALUES (
  'c0000001-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000001', 'Emma Wilson', '+1 (555) 456-7890',
  'emma.w@example.com', 90, 82.5, 'Bronze', TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO customers (
  id, store_id, name, phone, email, loyalty_points, total_spent, tier, is_active
) VALUES (
  'c0000001-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', 'Lucas Garcia', '+1 (555) 567-8901',
  'lucas.g@example.com', 560, 512, 'Gold', TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO shifts (
  id, store_id, cashier_id, opened_at, starting_float,
  total_sales, order_count, is_open
) VALUES (
  '00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000003', now(), 150, 0, 0, TRUE
) ON CONFLICT (id) DO NOTHING;

COMMIT;
