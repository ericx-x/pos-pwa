"use client";

import React from "react";
import { usePOS } from "@/context/pos-context";
import { useLocale } from "@/context/locale-context";
import { POSView } from "@/types/pos";
import { cn } from "@/lib/utils";
import {
  ShoppingCart,
  Package,
  Receipt,
  Users,
  BarChart3,
  Settings,
  Store,
  PlusCircle,
  Zap,
} from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

/**
 * Maps icon name to Lucide React component
 */
function getNavIcon(name: string, className = "h-5 w-5") {
  switch (name) {
    case "ShoppingCart":
      return <ShoppingCart className={className} />;
    case "Package":
      return <Package className={className} />;
    case "Receipt":
      return <Receipt className={className} />;
    case "Users":
      return <Users className={className} />;
    case "BarChart3":
      return <BarChart3 className={className} />;
    case "Settings":
      return <Settings className={className} />;
    default:
      return <Store className={className} />;
  }
}

/**
 * Functional POS Sidebar Component.
 * Aligned with UI/UX Design Guidelines:
 * - Glassmorphic floating rounded stadium container
 * - 50% circular controls and pill geometry
 * - Smooth ease-in-out transitions across collapse/expand, navigation hover, and active states
 * - Real-time badges for cart count and held orders
 */
export function Sidebar() {
  const {
    currentView,
    setCurrentView,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
    cartItemCount,
    heldOrders,
    shift,
    isOnline,
    clearCart,
  } = usePOS();

  const { t } = useLocale();

  // Navigation items built from translations so they stay in sync with the current locale
  const NAV_ITEMS = [
    { id: "pos" as POSView,       icon: "ShoppingCart", label: t.nav.pos,       description: t.nav.pos_desc },
    { id: "inventory" as POSView, icon: "Package",      label: t.nav.inventory, description: t.nav.inventory_desc },
    { id: "orders" as POSView,    icon: "Receipt",      label: t.nav.orders,    description: t.nav.orders_desc },
    { id: "customers" as POSView, icon: "Users",        label: t.nav.customers, description: t.nav.customers_desc },
    { id: "analytics" as POSView, icon: "BarChart3",    label: t.nav.analytics, description: t.nav.analytics_desc },
    { id: "settings" as POSView,  icon: "Settings",     label: t.nav.settings,  description: t.nav.settings_desc },
  ];

  // Dynamic badges for nav items
  const getItemBadge = (id: POSView) => {
    if (id === "pos" && cartItemCount > 0) {
      return { count: cartItemCount, variant: "bg-slate-900 text-white dark:bg-white dark:text-slate-900" };
    }
    if (id === "orders" && heldOrders.length > 0) {
      return { count: heldOrders.length, variant: "bg-amber-500 text-white" };
    }
    return null;
  };

  const handleNavClick = (viewId: POSView) => {
    setCurrentView(viewId);
    if (isMobileSidebarOpen) {
      setIsMobileSidebarOpen(false);
    }
  };

  return (
    <TooltipProvider delayDuration={150}>
      {/* Mobile Backdrop Overlay */}
      {isMobileSidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm transition-opacity duration-200 ease-in-out lg:hidden"
        />
      )}

      {/* Main Sidebar Spacer for desktop layout */}
      <div className="hidden lg:block w-[84px] shrink-0" />

      <aside
        className={cn(
          "fixed top-[88px] bottom-4 left-4 z-50 flex flex-col bg-white/75 dark:bg-black/70 backdrop-blur-md text-foreground shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-300 ease-in-out lg:z-30 select-none overflow-hidden group rounded-[36px] border border-white/60 dark:border-slate-800/60",
          "w-64 lg:w-[68px] lg:hover:w-64",
          isMobileSidebarOpen
            ? "translate-x-0"
            : "-translate-x-[150%] lg:translate-x-0"
        )}
      >
        {/* Top Header / Brand Logo */}
        <div className="flex h-[76px] items-center px-3.5 shrink-0">
          <div
            onClick={() => handleNavClick("pos")}
            className="flex items-center gap-3 cursor-pointer p-1 rounded-full transition-all duration-200 ease-in-out hover:bg-slate-50 dark:hover:bg-slate-800/60 w-full"
          >
            {/* 50% Circular Logo Icon */}
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-xs transition-transform duration-200 ease-in-out group-hover:scale-105">
              <Store className="h-5 w-5 text-slate-800 dark:text-slate-200" />
              {/* Online indicator dot */}
              <span
                className={cn(
                  "absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-slate-900 transition-colors duration-200",
                  isOnline ? "bg-emerald-500" : "bg-rose-500"
                )}
              />
            </div>

            <div className="flex flex-col overflow-hidden opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-200 ease-in-out w-[140px]">
              <span className="text-sm font-bold tracking-tight text-foreground flex items-center gap-1.5">
                NOCTE POS
                <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[9px] font-semibold text-muted-foreground">
                  PWA
                </span>
              </span>
              <span className="text-[11px] text-muted-foreground truncate font-medium">
                {t.sidebar.register}
              </span>
            </div>
          </div>
        </div>

        {/* Quick Sale Action Button */}
        <div className="px-3.5 pb-3.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              clearCart();
              setCurrentView("pos");
            }}
            className="relative flex items-center h-10 w-full rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 text-white shadow-xs transition-all duration-200 ease-in-out active:scale-95 cursor-pointer overflow-hidden"
          >
            <div className="absolute left-0 flex h-10 w-9 items-center justify-center shrink-0">
              <PlusCircle className="h-5 w-5" />
            </div>
            <span className="pl-9 text-xs font-semibold tracking-wide opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-200 ease-in-out whitespace-nowrap">
              {t.sidebar.new_sale}
            </span>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 px-2.5 py-1.5 overflow-y-auto overflow-x-hidden no-scrollbar">
          {NAV_ITEMS.map((item) => {
            const isActive = currentView === item.id;
            const badge = getItemBadge(item.id);

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={cn(
                  "relative flex w-full items-center h-[44px] rounded-full font-medium transition-all duration-200 ease-in-out cursor-pointer select-none text-left overflow-hidden",
                  isActive
                    ? "bg-slate-50 text-slate-900 dark:bg-slate-800/80 dark:text-white shadow-xs"
                    : "text-muted-foreground hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-foreground"
                )}
              >
                {/* 50% Circular Icon Container */}
                <div
                  className={cn(
                    "absolute left-0 flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full transition-all duration-200 ease-in-out",
                    isActive
                      ? "text-slate-900 dark:text-white"
                      : "text-slate-500 dark:text-slate-400"
                  )}
                >
                  {getNavIcon(item.icon, "h-[18px] w-[18px]")}
                </div>

                <div className="pl-[46px] pr-3 flex flex-1 items-center justify-between opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-200 ease-in-out whitespace-nowrap">
                  <span className="text-xs font-semibold leading-tight">
                    {item.label}
                  </span>

                  {/* Badge */}
                  {badge && (
                    <span
                      className={cn(
                        "ml-2 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold transition-all duration-200",
                        badge.variant
                      )}
                    >
                      {badge.count}
                    </span>
                  )}
                </div>

                {/* Badge for Collapsed View */}
                {badge && (
                  <span
                    className={cn(
                      "absolute top-1 right-1 hidden lg:flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-1 text-[8px] font-bold transition-all duration-200 opacity-100 group-hover:opacity-0 shadow-xs",
                      badge.variant
                    )}
                  >
                    {badge.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer / Cashier Shift Profile */}
        <div className="p-3 shrink-0 mt-auto">
          <div className="flex items-center h-[44px] rounded-full bg-slate-50/80 dark:bg-slate-900/60 transition-all duration-200 ease-in-out overflow-hidden relative">
            <div className="absolute left-0 flex h-[44px] w-[44px] items-center justify-center shrink-0">
              <Avatar className="h-8 w-8 rounded-full bg-white dark:bg-slate-800 shadow-xs border border-slate-200 dark:border-slate-700">
                <AvatarFallback className="bg-slate-100 dark:bg-slate-800 text-foreground font-bold text-[10px] rounded-full">
                  {shift.cashierName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
            </div>

            <div className="pl-[44px] pr-2 flex items-center justify-between w-full opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-200 ease-in-out whitespace-nowrap">
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-foreground">
                  {shift.cashierName}
                </span>
                <span className="text-[9px] text-muted-foreground flex items-center gap-1 font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block" />
                  {t.sidebar.active_shift}
                </span>
              </div>

              <button
                type="button"
                onClick={() => handleNavClick("settings")}
                aria-label="Register Shift Info"
                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-slate-200/80 dark:hover:bg-slate-800 text-muted-foreground transition-all duration-200 cursor-pointer"
              >
                <Zap className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </TooltipProvider>
  );
}
