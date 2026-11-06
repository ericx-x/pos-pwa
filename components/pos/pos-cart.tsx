"use client";

import React, { useState } from "react";
import { usePOS } from "@/context/pos-context";
import { useLocale } from "@/context/locale-context";
import { formatCurrency, cn } from "@/lib/utils";
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  PauseCircle,
  Percent,
  CreditCard,
  UserCheck,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CheckoutModal } from "@/components/pos/checkout-modal";

interface TicketBodyProps {
  customerName: string;
  onHold: () => void;
  onClear: () => void;
  onCheckout: () => void;
  isDropdown?: boolean;
}

/**
 * Shared Ticket Content presentation matching UI/UX design guidelines:
 * - Minimal, tactile surfaces with subtle highlights
 * - Pill-based badges and 50% circular controls
 * - Refined monochromatic typography with gentle tonal separation
 * - Preserves all existing business logic, calculations, and actions
 */
function TicketBody({
  customerName,
  onHold,
  onClear,
  onCheckout,
  isDropdown = false,
}: TicketBodyProps) {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    updateDiscount,
    cartItemCount,
    subtotal,
    taxAmount,
    discountAmount,
    cartTotal,
  } = usePOS();
  const { t } = useLocale();

  return (
    <div className="flex h-full w-full flex-col justify-between overflow-hidden select-none bg-white dark:bg-card">
      {/* ── Ticket Header ── */}
      <div className="p-4 sm:p-5 bg-slate-50/75 dark:bg-slate-900/50 border-b border-slate-100/80 dark:border-border/40">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold tracking-tight text-foreground">
                  {t.cart.current_ticket}
                </h3>
                <span className="rounded-full bg-slate-200/70 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-foreground">
                  {cartItemCount} {t.cart.items}
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5 font-medium">
                <UserCheck className="h-3 w-3" />
                {customerName}
              </span>
            </div>
          </div>

          {/* Quick Ticket Action Buttons (Hold & Clear) */}
          <div className="flex items-center gap-1.5">
            {/* Circular Hold Order Button */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onHold();
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                  disabled={cart.length === 0}
                  aria-label="Hold current order"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white dark:bg-slate-800 text-muted-foreground hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/60 dark:hover:text-amber-300 shadow-xs transition-all duration-200 ease-in-out active:scale-90 cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                >
                  <PauseCircle className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="rounded-full text-xs">
                {t.cart.hold_order}
              </TooltipContent>
            </Tooltip>

            {/* Circular Clear Cart Button */}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClear();
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                  disabled={cart.length === 0}
                  aria-label="Clear cart"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white dark:bg-slate-800 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 dark:hover:text-rose-400 shadow-xs transition-all duration-200 ease-in-out active:scale-90 cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="rounded-full text-xs">
                {t.cart.clear_ticket}
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>

      {/* ── Cart Item List ── */}
      <ScrollArea className={cn("flex-1 px-4 py-3", isDropdown ? "max-h-[380px]" : "")}>
        {cart.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center text-center p-6">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100/80 dark:bg-muted/60 text-muted-foreground mb-3 shadow-inner">
              <ShoppingBag className="h-6 w-6 stroke-[1.5]" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              {t.cart.no_items}
            </p>
            <p className="text-xs text-muted-foreground mt-1 max-w-[200px] leading-relaxed">
              {t.cart.no_items_desc}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 py-1">
            {cart.map((item) => {
              const itemTotal =
                item.unitPrice * item.quantity -
                (item.discountPercent
                  ? (item.unitPrice * item.quantity * item.discountPercent) / 100
                  : 0);

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-2 rounded-[20px] bg-slate-50/70 dark:bg-slate-900/40 p-3.5 border border-slate-100/60 dark:border-border/40 transition-all duration-200 ease-in-out hover:bg-slate-100/60 dark:hover:bg-slate-800/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col truncate pr-1">
                      <span className="text-xs sm:text-sm font-bold text-foreground truncate">
                        {item.product.name}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {formatCurrency(item.unitPrice)} {t.cart.each}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs sm:text-sm font-mono font-bold text-foreground">
                        {formatCurrency(itemTotal)}
                      </span>
                      {/* Circular Delete Item Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFromCart(item.product.id);
                        }}
                        onPointerDown={(e) => e.stopPropagation()}
                        aria-label="Remove item"
                        className="flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all duration-150 active:scale-90 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Quantity Controls & Quick Discount Pills */}
                  <div className="flex items-center justify-between pt-1">
                    {/* Circular Quantity Controls in Pill Container */}
                    <div className="flex items-center gap-1 bg-white dark:bg-card rounded-full p-0.5 shadow-xs border border-slate-200/60 dark:border-border/50">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateQuantity(item.product.id, item.quantity - 1);
                        }}
                        onPointerDown={(e) => e.stopPropagation()}
                        aria-label="Decrease quantity"
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 dark:bg-muted text-foreground hover:bg-slate-200 dark:hover:bg-muted/80 transition-all duration-150 active:scale-90 cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-7 text-center text-xs font-bold font-mono">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateQuantity(item.product.id, item.quantity + 1);
                        }}
                        onPointerDown={(e) => e.stopPropagation()}
                        aria-label="Increase quantity"
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:bg-slate-800 transition-all duration-150 active:scale-90 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    {/* Quick Discount Pill Selector */}
                    <div className="flex items-center gap-1">
                      {[0, 10, 20].map((disc) => (
                        <button
                          key={disc}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateDiscount(item.product.id, disc);
                          }}
                          onPointerDown={(e) => e.stopPropagation()}
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold transition-all duration-150 active:scale-95 cursor-pointer",
                            item.discountPercent === disc && disc > 0
                              ? "bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200 shadow-xs"
                              : item.discountPercent === disc && disc === 0
                              ? "bg-slate-200/80 text-foreground dark:bg-slate-800"
                              : "bg-white dark:bg-card text-muted-foreground hover:bg-slate-100 shadow-xs"
                          )}
                        >
                          {disc === 0 ? t.cart.reg : `-${disc}%`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>

      {/* ── Ticket Summary & Checkout Action ── */}
      <div className="bg-slate-50/75 dark:bg-slate-900/50 p-4 sm:p-5 space-y-3.5 border-t border-slate-100/80 dark:border-border/40">
        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between text-muted-foreground">
            <span>{t.cart.subtotal}</span>
            <span className="font-mono font-medium text-foreground">
              {formatCurrency(subtotal)}
            </span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-medium">
              <span className="flex items-center gap-1">
                <Percent className="h-3 w-3" /> {t.cart.discount_applied}
              </span>
              <span className="font-mono">-{formatCurrency(discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between text-muted-foreground">
            <span>{t.cart.sales_tax}</span>
            <span className="font-mono font-medium text-foreground">
              {formatCurrency(taxAmount)}
            </span>
          </div>
          <div className="flex justify-between text-sm sm:text-base font-bold text-foreground pt-2 border-t border-slate-200/60 dark:border-border/40">
            <span>{t.cart.total_due}</span>
            <span className="font-mono text-base sm:text-lg font-black text-slate-900 dark:text-white">
              {formatCurrency(cartTotal)}
            </span>
          </div>
        </div>

        {/* Charge / Pay Button */}
        <Button
          onClick={(e) => {
            e.stopPropagation();
            onCheckout();
          }}
          disabled={cart.length === 0}
          shape="pill"
          className="w-full h-12 text-sm sm:text-base font-bold bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 shadow-md transition-all duration-200 ease-in-out active:scale-[0.98] cursor-pointer flex items-center justify-between px-5"
        >
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            <span>{t.cart.charge_pay}</span>
          </div>
          <span className="font-mono font-black text-base">
            {formatCurrency(cartTotal)}
          </span>
        </Button>
      </div>
    </div>
  );
}

/**
 * POS Register Cart / Ticket Sidebar component.
 *
 * Responsive behavior:
 * - Desktop (lg and above): Renders as a dedicated, persistent right-hand sidebar.
 * - Mobile & Tablet (< lg): Transforms into a clean dropdown menu that stays sticky
 *   in the top-right of the viewport.
 *
 * Follows the UI/UX design guidelines:
 * - Monochromatic elegance, soft tactile surfaces, pill geometry, smooth ease-in-out motion.
 */
export function POSCart() {
  const { cart, clearCart, cartItemCount, cartTotal, holdCurrentOrder } = usePOS();
  const { t } = useLocale();

  const [customerName, setCustomerName] = useState<string>("Walk-in Customer");
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);

  const handleHold = () => {
    if (cart.length === 0) return;
    holdCurrentOrder(customerName);
  };

  return (
    <TooltipProvider delayDuration={150}>
      {/* ── 1. Desktop View (lg and above): Classic Ticket Sidebar ── */}
      <aside
        aria-label="Current Sale Ticket"
        className="hidden lg:flex h-full w-full flex-col justify-between rounded-[32px] bg-white dark:bg-card shadow-[0_4px_24px_rgba(0,0,0,0.04)] border border-slate-100/80 dark:border-border/40 select-none overflow-hidden transition-all duration-200 ease-in-out"
      >
        <TicketBody
          customerName={customerName}
          onHold={handleHold}
          onClear={clearCart}
          onCheckout={() => setIsCheckoutOpen(true)}
          isDropdown={false}
        />
      </aside>

      {/* ── 2. Smartphones & Tablets (< lg): Sticky Dropdown Menu at Top Right of Viewport ── */}
      <div className="lg:hidden fixed top-3.5 right-4 sm:right-6 z-40">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Open current ticket"
              className={cn(
                "flex h-10 items-center gap-2 rounded-full px-3.5 shadow-sm border border-slate-200/60 dark:border-border/60 bg-white/90 dark:bg-card/90 backdrop-blur-md text-slate-800 dark:text-slate-100 transition-all duration-200 ease-in-out active:scale-95 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800",
                cartItemCount > 0 && "ring-2 ring-slate-900/20 dark:ring-white/20 shadow-md"
              )}
            >
              <div className="relative flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                <ShoppingBag className="h-3.5 w-3.5" />
                {cartItemCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-slate-900 dark:bg-white text-[9px] font-black text-white dark:text-slate-900 shadow-xs">
                    {cartItemCount}
                  </span>
                )}
              </div>
              <div className="flex flex-col text-left">
                <span className="text-[11px] font-bold leading-tight">
                  {cartItemCount > 0 ? formatCurrency(cartTotal) : t.cart.current_ticket}
                </span>
              </div>
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            sideOffset={8}
            className="w-[calc(100vw-2rem)] sm:w-[420px] max-h-[85vh] p-0 rounded-[32px] border border-slate-100/80 dark:border-border/40 bg-white dark:bg-card shadow-2xl overflow-hidden"
          >
            <div className="flex h-[78vh] max-h-[620px] flex-col justify-between">
              <TicketBody
                customerName={customerName}
                onHold={handleHold}
                onClear={clearCart}
                onCheckout={() => setIsCheckoutOpen(true)}
                isDropdown={true}
              />
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Checkout Processing Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        customerName={customerName}
      />
    </TooltipProvider>
  );
}
