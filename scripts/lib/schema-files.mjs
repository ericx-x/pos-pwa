/**
 * Canonical schema file order shared by code generation scripts.
 * Keep in sync with db/schema/loader.ts.
 */
export const SCHEMA_FILES = [
  "extensions.sql",
  "enums/enums.sql",
  "stores.sql",
  "users.sql",
  "devices.sql",
  "customers.sql",
  "shifts.sql",
  "catalog.sql",
  "discounts.sql",
  "inventory.sql",
  "sales.sql",
  "held_orders.sql",
  "payments.sql",
  "sync.sql",
  "indexes/core.sql",
  "procedures/core.sql",
  "automation.sql",
];
