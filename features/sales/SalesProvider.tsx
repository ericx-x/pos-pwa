"use client";

import React, { useCallback, useEffect, useState } from "react";
import { salesRepository } from "@/db/repositories/salesRepository";
import { mapSaleWithItemsToOrder } from "@/db/mappers";
import { useDatabase } from "@/features/database/DatabaseProvider";
import type { Order } from "@/types/pos";
import type { CreateSaleInput } from "@/db/types";
import type { ResourceStatus } from "@/features/catalog/hooks/useCatalog";
import { SalesContext } from "./hooks/useSales";

/**
 * Loads completed sales history and exposes transactional sale creation.
 */
export function SalesProvider({ children }: { children: React.ReactNode }) {
  const { status: dbStatus } = useDatabase();
  const [sales, setSales] = useState<Order[]>([]);
  const [status, setStatus] = useState<ResourceStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const refreshSales = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const records = await salesRepository.getSalesWithItems();
      setSales(records.map(mapSaleWithItemsToOrder));
      setStatus("ready");
    } catch (err) {
      console.error("Sales history loading failed:", err);
      setError(err instanceof Error ? err.message : "Unable to load sales history.");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    if (dbStatus !== "ready") return;
    let active = true;

    salesRepository
      .getSalesWithItems()
      .then((records) => {
        if (!active) return;
        setSales(records.map(mapSaleWithItemsToOrder));
        setError(null);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error("Sales history loading failed:", err);
        setError(err instanceof Error ? err.message : "Unable to load sales history.");
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [dbStatus]);

  const createSale = useCallback(async (input: CreateSaleInput): Promise<Order> => {
    try {
      const record = await salesRepository.createSale(input);
      const order = mapSaleWithItemsToOrder(record);
      setSales((previous) => [order, ...previous]);
      setError(null);
      return order;
    } catch (err) {
      const message = err instanceof Error ? err.message : "The sale could not be saved.";
      setError(message);
      throw err;
    }
  }, []);

  return (
    <SalesContext.Provider value={{ sales, status, error, refreshSales, createSale }}>
      {children}
    </SalesContext.Provider>
  );
}
