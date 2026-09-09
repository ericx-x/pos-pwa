"use client";

import React, { useState } from "react";
import { usePOS } from "@/context/pos-context";
import { formatCurrency, cn } from "@/lib/utils";
import { Package, Plus, Minus, AlertTriangle, CheckCircle } from "lucide-react";
import { Input } from "@/components/ui/input";

/**
 * Inventory & Stock Management View for POS PWA.
 * Connected to PGLite local database for stock persistence.
 */
export function InventoryView() {
  const { products, updateStock } = usePOS();
  const [searchTerm, setSearchTerm] = useState<string>("");

  const handleAdjustStock = (productId: string, currentStock: number, delta: number) => {
    const newStock = Math.max(0, currentStock + delta);
    updateStock(productId, newStock);
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.barcode.includes(searchTerm)
  );

  return (
    <div className="flex flex-1 flex-col p-4 sm:p-6 overflow-y-auto h-[calc(100vh-4rem)] space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-[50%] bg-primary/10 text-primary">
              <Package className="h-5 w-5" />
            </span>
            Product Inventory
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Monitor real-time stock levels from local PGLite DB with quick inventory adjustments.
          </p>
        </div>

        <div className="w-full sm:w-72">
          <Input
            placeholder="Filter by name, SKU, or barcode..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            shape="pill"
            className="text-xs"
          />
        </div>
      </div>

      {/* Inventory Table Card */}
      <div className="rounded-3xl bg-white border-none shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-muted/50 border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-5 py-3.5">Product</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">SKU / Barcode</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Stock Level</th>
                <th className="px-5 py-3.5 text-right">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filtered.map((item) => {
                const stock = item.stock;
                const isLow = stock <= item.lowStockThreshold;

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-muted/30 transition-colors duration-150 ease-in"
                  >
                    <td className="px-5 py-3.5 font-bold text-foreground">
                      <div className="flex items-center gap-2">
                        {item.color && (
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                        )}
                        <span>{item.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium border border-border/50">
                        {item.categoryName}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                      <div>{item.sku}</div>
                      <div className="text-[10px] text-muted-foreground/70">{item.barcode}</div>
                    </td>
                    <td className="px-4 py-3.5 font-bold font-mono text-foreground">
                      {formatCurrency(item.price)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold border",
                            isLow
                              ? "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
                              : "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                          )}
                        >
                          {isLow ? (
                            <AlertTriangle className="h-3 w-3" />
                          ) : (
                            <CheckCircle className="h-3 w-3" />
                          )}
                          {stock} units
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {/* 50% Circular Adjust Buttons */}
                      <div className="inline-flex items-center gap-1.5 bg-muted/70 rounded-full p-1 border border-border/60">
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(item.id, stock, -1)}
                          className="flex h-6 w-6 items-center justify-center rounded-[50%] bg-card text-foreground hover:bg-muted shadow-xs transition-all duration-150 ease-in active:scale-90 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(item.id, stock, 1)}
                          className="flex h-6 w-6 items-center justify-center rounded-[50%] bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs transition-all duration-150 ease-in active:scale-90 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
