"use client";

import { useCallback, useEffect, useState } from "react";
import { inventoryRepository } from "@/db/repositories/inventoryRepository";
import { mapRowToInventoryMovement } from "@/db/mappers";
import type { ResourceStatus } from "@/features/catalog/hooks/useCatalog";
import type { InventoryMovement } from "@/types/pos";

/**
 * Loads recent inventory ledger movements for a product's default variant.
 */
export function useInventoryMovements(productId: string, limit = 100) {
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [status, setStatus] = useState<ResourceStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    let active = true;

    inventoryRepository
      .getMovements(productId, limit)
      .then((rows) => {
        if (!active) return;
        setMovements(rows.map(mapRowToInventoryMovement));
        setError(null);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error("Inventory movements loading failed:", err);
        setError(
          err instanceof Error ? err.message : "Unable to load inventory movements."
        );
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [productId, limit, refreshToken]);

  const refresh = useCallback(() => {
    setStatus("loading");
    setError(null);
    setRefreshToken((value) => value + 1);
  }, []);

  return { movements, status, error, refresh };
}
