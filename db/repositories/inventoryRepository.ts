import { getDb } from "../client";
import { CASHIER_ID, STORE_ID } from "../constants";
import type {
  AdjustStockInput,
  InventoryMovementRow,
  InventoryReason,
} from "../types";
import { enqueueOutboxEvent } from "./outbox";

const ADJUSTABLE_REASONS: InventoryReason[] = [
  "sale_return",
  "purchase_receive",
  "manual_adjustment",
  "shrinkage",
  "stock_count",
  "transfer",
  "return_to_supplier",
  "damage",
];

function normalizeOptional(value: string | null | undefined): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

/**
 * Repository for inventory quantities, auditable stock movements, and their
 * transactional outbox events.
 */
export const inventoryRepository = {
  /**
   * Applies a signed stock delta to a product's default variant, records the
   * movement ledger row, optionally updates purchase cost, and enqueues sync
   * events in the same transaction.
   */
  async adjustStock(input: AdjustStockInput): Promise<number> {
    if (!Number.isFinite(input.delta) || input.delta === 0) {
      throw new Error("Adjustment quantity must be a non-zero number.");
    }

    if (!ADJUSTABLE_REASONS.includes(input.reason)) {
      throw new Error(`Inventory reason "${input.reason}" is not allowed for manual adjustments.`);
    }

    if (input.reason === "purchase_receive" && input.delta <= 0) {
      throw new Error("Purchase receipts must increase stock by a positive quantity.");
    }

    if (input.unitCost !== undefined) {
      if (!Number.isFinite(input.unitCost) || input.unitCost < 0) {
        throw new Error("Unit cost must be a non-negative number.");
      }
    }

    const db = await getDb();
    const now = new Date().toISOString();
    const notes = normalizeOptional(input.notes);

    let nextStock = 0;

    await db.transaction(async (tx) => {
      const targetResult = await tx.query<{
        product_id: string;
        variant_id: string;
        current_stock: number;
      }>(
        `SELECT
           p.id AS product_id,
           v.id AS variant_id,
           COALESCE(ii.quantity_on_hand, 0)::float AS current_stock
         FROM products p
         INNER JOIN product_variants v
           ON v.product_id = p.id
          AND v.store_id = p.store_id
          AND v.is_default = TRUE
          AND v.is_active = TRUE
         LEFT JOIN inventory_items ii
           ON ii.store_id = p.store_id
          AND ii.product_variant_id = v.id
         WHERE p.id = $1 AND p.store_id = $2 AND p.is_active = TRUE
         LIMIT 1;`,
        [input.productId, STORE_ID]
      );

      const target = targetResult.rows[0];
      if (!target) {
        throw new Error(`Product "${input.productId}" was not found or is inactive.`);
      }

      const currentStock = Number(target.current_stock);
      nextStock = currentStock + input.delta;

      if (nextStock < 0) {
        throw new Error(
          `Stock adjustment cannot reduce stock below zero (current ${currentStock}).`
        );
      }

      await tx.query(
        `INSERT INTO inventory_items (
           store_id, product_variant_id, quantity_on_hand, reorder_point
         ) VALUES ($1, $2, $3, 10)
         ON CONFLICT (store_id, product_variant_id)
         DO UPDATE SET quantity_on_hand = $3;`,
        [STORE_ID, target.variant_id, nextStock]
      );

      const movementId = crypto.randomUUID();
      const unitCost = input.unitCost === undefined ? null : input.unitCost;

      await tx.query(
        `INSERT INTO inventory_movements (
           id, store_id, product_variant_id, created_by, reason,
           quantity_delta, quantity_after, unit_cost, notes,
           client_movement_id, occurred_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11);`,
        [
          movementId,
          STORE_ID,
          target.variant_id,
          CASHIER_ID,
          input.reason,
          input.delta,
          nextStock,
          unitCost,
          notes,
          crypto.randomUUID(),
          now,
        ]
      );

      if (input.reason === "purchase_receive" && unitCost !== null) {
        await tx.query(
          `UPDATE product_variants
           SET cost_price = $3, updated_at = now()
           WHERE id = $1 AND store_id = $2;`,
          [target.variant_id, STORE_ID, unitCost]
        );

        await enqueueOutboxEvent(tx, {
          entityType: "product_variant",
          entityId: target.variant_id,
          operation: "update",
          payload: {
            variant_id: target.variant_id,
            product_id: target.product_id,
            store_id: STORE_ID,
            cost_price: unitCost,
            updated_at: now,
          },
        });
      }

      await enqueueOutboxEvent(tx, {
        entityType: "inventory_movement",
        entityId: movementId,
        operation: "create",
        payload: {
          movement_id: movementId,
          store_id: STORE_ID,
          product_id: target.product_id,
          product_variant_id: target.variant_id,
          reason: input.reason,
          quantity_delta: input.delta,
          quantity_after: nextStock,
          unit_cost: unitCost,
          notes,
          occurred_at: now,
        },
      });
    });

    await db.syncToFs();
    return nextStock;
  },

  /**
   * Returns the latest inventory movements for a product's default variant.
   */
  async getMovements(productId: string, limit = 100): Promise<InventoryMovementRow[]> {
    const db = await getDb();
    const safeLimit = Math.max(1, Math.min(Math.trunc(limit), 500));
    const result = await db.query<InventoryMovementRow>(
      `SELECT
         im.id,
         im.product_variant_id,
         im.reason,
         im.quantity_delta::float AS quantity_delta,
         im.quantity_after::float AS quantity_after,
         im.unit_cost::float AS unit_cost,
         im.notes,
         im.occurred_at,
         im.sale_id,
         u.full_name AS created_by_name
       FROM inventory_movements im
       INNER JOIN product_variants v
         ON v.id = im.product_variant_id
        AND v.store_id = im.store_id
        AND v.is_default = TRUE
       LEFT JOIN users u
         ON u.id = im.created_by
        AND u.store_id = im.store_id
       WHERE im.store_id = $1 AND v.product_id = $2
       ORDER BY im.occurred_at DESC, im.created_at DESC
       LIMIT $3;`,
      [STORE_ID, productId, safeLimit]
    );
    return result.rows;
  },
};
