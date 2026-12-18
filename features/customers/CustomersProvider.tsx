"use client";

import React, { useCallback, useEffect, useState } from "react";
import { customerRepository } from "@/db/repositories/customerRepository";
import { mapRowToCustomer } from "@/db/mappers";
import { useDatabase } from "@/features/database/DatabaseProvider";
import type { Customer } from "@/types/pos";
import type { ResourceStatus } from "@/features/catalog/hooks/useCatalog";
import { CustomersContext } from "./hooks/useCustomers";

/**
 * Loads the customer directory and supports creating new customers.
 */
export function CustomersProvider({ children }: { children: React.ReactNode }) {
  const { status: dbStatus } = useDatabase();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [status, setStatus] = useState<ResourceStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const refreshCustomers = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const rows = await customerRepository.getAll();
      setCustomers(rows.map(mapRowToCustomer));
      setStatus("ready");
    } catch (err) {
      console.error("Customers loading failed:", err);
      setError(err instanceof Error ? err.message : "Unable to load customers.");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    if (dbStatus !== "ready") return;
    let active = true;

    customerRepository
      .getAll()
      .then((rows) => {
        if (!active) return;
        setCustomers(rows.map(mapRowToCustomer));
        setError(null);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error("Customers loading failed:", err);
        setError(err instanceof Error ? err.message : "Unable to load customers.");
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [dbStatus]);

  const createCustomer = useCallback(
    async (input: { name: string; phone?: string; email?: string }): Promise<Customer> => {
      try {
        const row = await customerRepository.create(input);
        const customer = mapRowToCustomer(row);
        setCustomers((previous) => [...previous, customer].sort((a, b) => a.name.localeCompare(b.name)));
        setError(null);
        return customer;
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unable to create customer.";
        setError(message);
        throw err;
      }
    },
    []
  );

  return (
    <CustomersContext.Provider value={{ customers, status, error, refreshCustomers, createCustomer }}>
      {children}
    </CustomersContext.Provider>
  );
}
