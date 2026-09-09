"use client";

import React, { useState } from "react";
import { usePOS } from "@/context/pos-context";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { CheckoutModal } from "@/components/pos/checkout-modal";

/**
 * POS Register Cart / Ticket sidebar.
 * Optimized for rapid point-of-sale checkout workflows.
 */
export function POSCart() {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    updateDiscount,
    clearCart,
    cartItemCount,
    subtotal,
    taxAmount,
    discountAmount,
    cartTotal,
    holdCurrentOrder,
  } = usePOS();

  const [customerName, setCustomerName] = useState<string>("Walk-in Customer");
  const [isCheckoutOpen, setIsCheckoutOpen] = useState<boolean>(false);
  const [activeDiscountItem, setActiveDiscountItem] = useState<string | null>(null);

  const handleHold = () => {
    if (cart.length === 0) return;
    holdCurrentOrder(customerName);
  };

  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex h-full w-full flex-col justify-between rounded-[32px] border-none bg-white shadow-sm select-none overflow-hidden transition-all duration-200 ease-in">
        {/* Ticket Header */}
        <div className="p-4 bg-slate-50 border-none">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[50%] bg-primary/10 text-primary">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <h3 className="text-sm font-bold tracking-tight text-foreground flex items-center gap-1.5">
                  Current Ticket
                  <span className="rounded-full bg-primary/15 px-2 py-0.2 text-[11px] font-extrabold text-primary">
                    {cartItemCount} items
                  </span>
                </h3>
                <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <UserCheck className="h-3 w-3" />
                  {customerName}
                </span>
              </div>
            </div>

            {/* Quick Ticket Action Buttons (Hold & Clear) */}
            <div className="flex items-center gap-1.5">
              {/* 50% Circular Hold Order Button */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={handleHold}
                    disabled={cart.length === 0}
                    aria-label="Hold current order"
                    className="flex h-8 w-8 items-center justify-center rounded-[50%] bg-muted text-muted-foreground hover:bg-amber-100 hover:text-amber-700 dark:hover:bg-amber-950/60 dark:hover:text-amber-300 transition-all duration-200 ease-in active:scale-90 cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <PauseCircle className="h-4 w-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="rounded-full">
                  Hold Order
                </TooltipContent>
              </Tooltip>

              {/* 50% Circular Clear Cart Button */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={clearCart}
                    disabled={cart.length === 0}
                    aria-label="Clear cart"
                    className="flex h-8 w-8 items-center justify-center rounded-[50%] bg-muted text-muted-foreground hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400 transition-all duration-200 ease-in active:scale-90 cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="rounded-full">
                  Clear Ticket
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>

        {/* Cart Item List */}
        <ScrollArea className="flex-1 px-3 py-2">
          {cart.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center p-6">
              <div className="flex h-16 w-16 items-center justify-center rounded-[50%] bg-muted/60 text-muted-foreground mb-3">
                <ShoppingBag className="h-8 w-8 stroke-1" />
              </div>
              <p className="text-sm font-semibold text-foreground">
                No items in ticket
              </p>
              <p className="text-xs text-muted-foreground mt-1 max-w-[200px]">
                Click on any product in the catalog or scan a barcode to add it here.
              </p>
            </div>
          ) : (
            <div className="space-y-2 py-1">
              {cart.map((item) => {
                const itemTotal =
                  (item.unitPrice * item.quantity) -
                  (item.discountPercent
                    ? (item.unitPrice * item.quantity * item.discountPercent) / 100
                    : 0);

                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2 rounded-[24px] bg-slate-50 p-3 border-none transition-all duration-200 ease-in hover:bg-slate-100"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-col truncate">
                        <span className="text-xs sm:text-sm font-bold text-foreground truncate">
                          {item.product.name}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {formatCurrency(item.unitPrice)} each
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-xs sm:text-sm font-extrabold text-foreground">
                          {formatCurrency(itemTotal)}
                        </span>
                        {/* 50% Circular Delete Item Button */}
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          aria-label="Remove item"
                          className="flex h-6 w-6 items-center justify-center rounded-[50%] text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-150 ease-in cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Quantity Controls & Quick Discount Pill */}
                    <div className="flex items-center justify-between pt-1">
                      {/* 50% Circular Quantity Controls */}
                      <div className="flex items-center gap-1 bg-card rounded-full border border-border p-0.5 shadow-xs">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.product.id, item.quantity - 1)
                          }
                          aria-label="Decrease quantity"
                          className="flex h-6 w-6 items-center justify-center rounded-[50%] bg-muted hover:bg-secondary text-foreground transition-all duration-150 ease-in active:scale-90 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-bold font-mono">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.product.id, item.quantity + 1)
                          }
                          aria-label="Increase quantity"
                          className="flex h-6 w-6 items-center justify-center rounded-[50%] bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-150 ease-in active:scale-90 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      {/* Quick Discount Pill */}
                      <div className="flex items-center gap-1">
                        {[0, 10, 20].map((disc) => (
                          <button
                            key={disc}
                            onClick={() => updateDiscount(item.product.id, disc)}
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-semibold transition-all duration-150 ease-in cursor-pointer border",
                              item.discountPercent === disc && disc > 0
                                ? "bg-amber-500 text-white border-amber-600 shadow-xs"
                                : item.discountPercent === disc && disc === 0
                                ? "bg-card text-muted-foreground border-border"
                                : "bg-card/50 text-muted-foreground border-border hover:bg-muted"
                            )}
                          >
                            {disc === 0 ? "Reg" : `-${disc}%`}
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

        {/* Ticket Summary & Checkout Action */}
        <div className="border-none bg-slate-50 p-4 space-y-3">
          {/* Calculations list */}
          <div className="space-y-1 text-xs">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span className="font-mono font-medium text-foreground">
                {formatCurrency(subtotal)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                <span className="flex items-center gap-1">
                  <Percent className="h-3 w-3" /> Discount Applied
                </span>
                <span className="font-mono">-{formatCurrency(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-muted-foreground">
              <span>Sales Tax (8%)</span>
              <span className="font-mono font-medium text-foreground">
                {formatCurrency(taxAmount)}
              </span>
            </div>
            <div className="flex justify-between text-sm sm:text-base font-extrabold text-foreground pt-1.5 border-t border-border/60">
              <span>Total Due</span>
              <span className="font-mono text-primary text-base sm:text-lg">
                {formatCurrency(cartTotal)}
              </span>
            </div>
          </div>

          {/* Pay / Charge Button with 50% rounded pills & ease-in transitions */}
          <Button
            onClick={() => setIsCheckoutOpen(true)}
            disabled={cart.length === 0}
            shape="pill"
            className="w-full h-12 text-sm sm:text-base font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30 transition-all duration-200 ease-in active:scale-98 cursor-pointer flex items-center justify-between px-5"
          >
            <div className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              <span>CHARGE / PAY</span>
            </div>
            <span className="font-mono font-black text-white text-base">
              {formatCurrency(cartTotal)}
            </span>
          </Button>
        </div>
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
