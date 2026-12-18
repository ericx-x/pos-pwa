"use client";

import React, { useCallback, useEffect, useState } from "react";
import { heldOrdersRepository } from "@/db/repositories/heldOrdersRepository";
import { useDatabase } from "@/features/database/DatabaseProvider";
import type { CartItem, HeldOrder } from "@/types/pos";
import { HeldOrdersContext, type HoldOrderDraft } from "./hooks/useHeldOrders";

interface HeldOrderPayload {
  items: CartItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
}

/**
 * Persists paused tickets in PGlite so they survive reloads and offline restarts.
 */
export function HeldOrdersProvider({ children }: { children: React.ReactNode }) {
  const { status: dbStatus } = useDatabase();
  const [heldOrders, setHeldOrders] = useState<HeldOrder[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (dbStatus !== "ready") return;
    let active = true;

    heldOrdersRepository
      .getAll()
      .then((rows) => {
        if (!active) return;
        setHeldOrders(
          rows.map((row) => {
            const payload = row.payload as HeldOrderPayload;
            return {
              id: row.id,
              orderNumber: row.order_number,
              customerName: row.customer_name,
              items: payload.items || [],
              subtotal: Number(payload.subtotal || 0),
              discountAmount: Number(payload.discountAmount || 0),
              taxAmount: Number(payload.taxAmount || 0),
              total: Number(payload.total || 0),
              createdAt: new Date(row.created_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }),
            };
          })
        );
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error("Held orders loading failed:", err);
        setError(err instanceof Error ? err.message : "Unable to load held tickets.");
      });

    return () => {
      active = false;
    };
  }, [dbStatus]);

  const holdOrder = useCallback(async (draft: HoldOrderDraft): Promise<HeldOrder> => {
    const payload: HeldOrderPayload = {
      items: draft.items,
      subtotal: draft.subtotal,
      discountAmount: draft.discountAmount,
      taxAmount: draft.taxAmount,
      total: draft.total,
    };

    try {
      const row = await heldOrdersRepository.create({
        orderNumber: draft.orderNumber,
        customerName: draft.customerName,
        payload,
      });
      const order: HeldOrder = {
        id: row.id,
        orderNumber: row.order_number,
        customerName: row.customer_name,
        items: draft.items,
        subtotal: draft.subtotal,
        discountAmount: draft.discountAmount,
        taxAmount: draft.taxAmount,
        total: draft.total,
        createdAt: new Date(row.created_at).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setHeldOrders((previous) => [order, ...previous]);
      setError(null);
      return order;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to hold the ticket.";
      setError(message);
      throw err;
    }
  }, []);

  const deleteHeldOrder = useCallback(async (orderId: string) => {
    try {
      await heldOrdersRepository.remove(orderId);
      setHeldOrders((previous) => previous.filter((order) => order.id !== orderId));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to delete the held ticket.";
      setError(message);
      throw err;
    }
  }, []);

  return (
    <HeldOrdersContext.Provider value={{ heldOrders, error, holdOrder, deleteHeldOrder }}>
      {children}
    </HeldOrdersContext.Provider>
  );
}
