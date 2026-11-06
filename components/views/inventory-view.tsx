"use client";

import React, { useState } from "react";
import { usePOS } from "@/context/pos-context";
import { useLocale } from "@/context/locale-context";
import { formatCurrency, cn } from "@/lib/utils";
import { Package, Plus, Minus, AlertTriangle, CheckCircle } from "lucide-react";
import { Input } from "@/components/ui/input";

/**
 * Inventory & Stock Management View for POS PWA.
 * Connected to PGLite local database for stock persistence.
 * Conforms to UI/UX guidelines:
 * - Minimal, monochromatic surfaces with subtle highlights
 * - Pill-based badges and circular 50% controls
 * - Refined spacing and clear visual hierarchy
 */
export function InventoryView() {
  const { products, updateStock } = usePOS();
  const { t } = useLocale();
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
    <div className="flex flex-1 flex-col p-4 sm:p-6 overflow-y-auto h-[calc(100vh-5rem)] space-y-5">
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs">
              <Package className="h-5 w-5" />
            </span>
            {t.inventory.title}
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            {t.inventory.subtitle}
          </p>
        </div>

        <div className="w-full sm:w-72">
          <Input
            placeholder={t.inventory.filter_placeholder}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            shape="pill"
            className="text-xs bg-white dark:bg-card border border-slate-100 dark:border-border/50 shadow-xs"
          />
        </div>
      </div>

      {/* ── Inventory Table Card ── */}
      <div className="rounded-[28px] bg-white dark:bg-card border border-slate-100/80 dark:border-border/40 shadow-[0_2px_16px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50/75 dark:bg-slate-900/40 border-b border-slate-100/80 dark:border-border/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-5 py-3.5">{t.inventory.col_product}</th>
                <th className="px-4 py-3.5">{t.inventory.col_category}</th>
                <th className="px-4 py-3.5">{t.inventory.col_sku}</th>
                <th className="px-4 py-3.5">{t.inventory.col_price}</th>
                <th className="px-4 py-3.5">{t.inventory.col_stock}</th>
                <th className="px-5 py-3.5 text-right">{t.inventory.col_adjust}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/70 dark:divide-border/40">
              {filtered.map((item) => {
                const stock = item.stock;
                const isLow = stock <= item.lowStockThreshold;

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors duration-150"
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
                      <span className="rounded-full bg-slate-100/80 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium">
                        {item.categoryName}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                      <div>{item.sku}</div>
                      <div className="text-[10px] opacity-75">{item.barcode}</div>
                    </td>
                    <td className="px-4 py-3.5 font-bold font-mono text-foreground">
                      {formatCurrency(item.price)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                            isLow
                              ? "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                              : "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                          )}
                        >
                          {isLow ? (
                            <AlertTriangle className="h-3 w-3" />
                          ) : (
                            <CheckCircle className="h-3 w-3" />
                          )}
                          {stock} {t.inventory.units}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {/* Circular Stock Adjust Buttons */}
                      <div className="inline-flex items-center gap-1 bg-slate-100/80 dark:bg-slate-800 rounded-full p-0.5 shadow-2xs">
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(item.id, stock, -1)}
                          aria-label="Decrease stock"
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-white dark:bg-slate-700 text-foreground hover:bg-slate-200 dark:hover:bg-slate-600 shadow-2xs transition-all duration-150 active:scale-90 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAdjustStock(item.id, stock, 1)}
                          aria-label="Increase stock"
                          className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:bg-slate-800 shadow-2xs transition-all duration-150 active:scale-90 cursor-pointer"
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
