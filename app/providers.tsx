"use client";

import React from "react";
import { DatabaseProvider } from "@/features/database/DatabaseProvider";
import { LocaleProvider } from "@/features/locale/LocaleProvider";
import { ThemeProvider } from "@/features/theme/ThemeProvider";
import { ShellProvider } from "@/features/shell/ShellProvider";
import { CatalogProvider } from "@/features/catalog/CatalogProvider";
import { CartProvider } from "@/features/cart/CartProvider";
import { SalesProvider } from "@/features/sales/SalesProvider";
import { ShiftProvider } from "@/features/shift/ShiftProvider";
import { HeldOrdersProvider } from "@/features/orders/HeldOrdersProvider";
import { CustomersProvider } from "@/features/customers/CustomersProvider";

/**
 * Composition root for application-wide feature providers.
 * Keep this list ordered from infrastructure to derived domain state.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <DatabaseProvider>
      <LocaleProvider>
        <ThemeProvider>
          <ShellProvider>
            <CatalogProvider>
              <CartProvider>
                <SalesProvider>
                  <ShiftProvider>
                    <HeldOrdersProvider>
                      <CustomersProvider>{children}</CustomersProvider>
                    </HeldOrdersProvider>
                  </ShiftProvider>
                </SalesProvider>
              </CartProvider>
            </CatalogProvider>
          </ShellProvider>
        </ThemeProvider>
      </LocaleProvider>
    </DatabaseProvider>
  );
}
