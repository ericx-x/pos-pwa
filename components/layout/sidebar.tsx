"use client";

import React from "react";
import { usePOS } from "@/context/pos-context";
import { POSView, NavItem } from "@/types/pos";
import { cn } from "@/lib/utils";
import {
  ShoppingCart,
  Package,
  Receipt,
  Users,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Store,
  Lock,
  PlusCircle,
  Wifi,
  WifiOff,
  Zap,
} from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

/**
 * Navigation items configuration for POS PWA
 */
const NAV_ITEMS: NavItem[] = [
  {
    id: "pos",
    label: "POS Register",
    icon: "ShoppingCart",
    description: "Checkout & Catalog",
  },
  {
    id: "inventory",
    label: "Inventory",
    icon: "Package",
    description: "Stock & Products",
  },
  {
    id: "orders",
    label: "Orders & Sales",
    icon: "Receipt",
    description: "History & Held Receipts",
  },
  {
    id: "customers",
    label: "Customers",
    icon: "Users",
    description: "Loyalty & Directory",
  },
  {
    id: "analytics",
    label: "Reports",
    icon: "BarChart3",
    description: "Z-Report & Metrics",
  },
  {
    id: "settings",
    label: "Settings",
    icon: "Settings",
    description: "Hardware & Offline Sync",
  },
];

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
 * Features:
 * - Tailwind 50% rounded borders (`rounded-[50%]` and `rounded-full` pills)
 * - Smooth `ease-in` transitions across collapse/expand, navigation hover, and active states
 * - Real-time badges for cart count, held orders, and stock alerts
 * - Mobile responsive drawer mode
 */
export function Sidebar() {
  const {
    currentView,
    setCurrentView,
    isSidebarCollapsed,
    setIsSidebarCollapsed,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
    cartItemCount,
    heldOrders,
    shift,
    isOnline,
    clearCart,
  } = usePOS();

  // Dynamic badges for nav items
  const getItemBadge = (id: POSView) => {
    if (id === "pos" && cartItemCount > 0) {
      return { count: cartItemCount, variant: "bg-blue-600 text-white" };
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
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm transition-opacity duration-200 ease-in lg:hidden"
        />
      )}

      {/* Main Sidebar Container */}
      {/* Spacer for desktop layout so the floating absolute sidebar doesn't hide content underneath its collapsed state */}
      <div className="hidden lg:block w-[84px] shrink-0" />
      
      <aside
        className={cn(
          "fixed top-[88px] bottom-4 left-4 z-50 flex flex-col bg-white/70 backdrop-blur-md text-slate-900 shadow-md transition-all duration-300 ease-in lg:z-30 select-none overflow-hidden group rounded-[40px]",
          "w-64 lg:w-[68px] lg:hover:w-64",
          isMobileSidebarOpen
            ? "translate-x-0"
            : "-translate-x-[150%] lg:translate-x-0"
        )}
      >
        {/* Top Header / Brand Logo */}
        <div className="flex h-[76px] items-center px-4 shrink-0">
          <div
            onClick={() => handleNavClick("pos")}
            className="flex items-center gap-3 cursor-pointer p-1 rounded-full transition-all duration-200 ease-in hover:bg-slate-50 w-full"
          >
            {/* 50% Rounded Logo Icon */}
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[50%] bg-white border border-slate-100 shadow-sm transition-transform duration-200 ease-in group-hover:scale-105">
              <Store className="h-5 w-5 text-slate-700" />
              {/* Online indicator dot */}
              <span
                className={cn(
                  "absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-[50%] border-2 border-white transition-colors duration-200 ease-in",
                  isOnline ? "bg-emerald-500" : "bg-rose-500"
                )}
              />
            </div>

            <div className="flex flex-col overflow-hidden opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-200 ease-in w-[140px]">
              <span className="text-sm font-bold tracking-tight text-slate-900 flex items-center gap-1.5">
                NOCTE POS
                <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600">
                  PWA
                </span>
              </span>
              <span className="text-[11px] text-slate-500 truncate">
                Register #01 • Retail
              </span>
            </div>
          </div>
        </div>

        {/* Quick Sale Action Button */}
        <div className="px-4 pb-4 shrink-0">
          <button
            onClick={() => {
              clearCart();
              setCurrentView("pos");
            }}
            className="relative flex items-center h-10 w-full rounded-full bg-slate-900 hover:bg-slate-800 text-white shadow-md transition-all duration-200 ease-in active:scale-95 cursor-pointer overflow-hidden"
          >
            <div className="absolute left-0 flex h-10 w-9 items-center justify-center shrink-0">
              <PlusCircle className="h-5 w-5" />
            </div>
            <span className="pl-10 text-xs font-medium tracking-wide opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-200 ease-in whitespace-nowrap">
              NEW SALE (F2)
            </span>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-2 px-3 py-2 overflow-y-auto overflow-x-hidden no-scrollbar">
          {NAV_ITEMS.map((item) => {
            const isActive = currentView === item.id;
            const badge = getItemBadge(item.id);

            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={cn(
                  "relative flex w-full items-center h-[44px] rounded-full font-medium transition-all duration-200 ease-in cursor-pointer select-none text-left overflow-hidden",
                  isActive
                    ? "bg-slate-50 text-slate-900 shadow-sm"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                {/* 50% Rounded Icon Container */}
                <div
                  className={cn(
                    "absolute left-0 flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[50%] transition-all duration-200 ease-in",
                    isActive
                      ? "text-slate-900"
                      : "text-slate-500"
                  )}
                >
                  {getNavIcon(item.icon, "h-[18px] w-[18px]")}
                </div>

                <div className="pl-[48px] pr-3 flex flex-1 items-center justify-between opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-200 ease-in whitespace-nowrap">
                  <span className="text-xs font-semibold leading-tight">
                    {item.label}
                  </span>

                  {/* Badge */}
                  {badge && (
                    <span
                      className={cn(
                        "ml-2 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold transition-all duration-200 ease-in",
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
                      "absolute top-1 right-1 hidden lg:flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-1 text-[8px] font-bold transition-all duration-200 ease-in opacity-100 group-hover:opacity-0 shadow-sm",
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
          <div className="flex items-center h-[44px] rounded-full bg-slate-50 transition-all duration-200 ease-in overflow-hidden relative">
            <div className="absolute left-0 flex h-[44px] w-[44px] items-center justify-center shrink-0">
              <Avatar className="h-8 w-8 rounded-[50%] bg-white shadow-sm border border-slate-200">
                <AvatarFallback className="bg-slate-200 text-slate-700 font-bold text-[10px] rounded-[50%]">
                  {shift.cashierName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
            </div>

            <div className="pl-[44px] pr-2 flex items-center justify-between w-full opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-200 ease-in whitespace-nowrap">
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold text-slate-900">
                  {shift.cashierName}
                </span>
                <span className="text-[9px] text-slate-500 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-[50%] bg-emerald-400 inline-block" />
                  Active Shift
                </span>
              </div>

              <button
                onClick={() => handleNavClick("settings")}
                aria-label="Register Shift Info"
                className="flex h-7 w-7 items-center justify-center rounded-[50%] hover:bg-slate-200 text-slate-500 transition-all duration-200 ease-in cursor-pointer"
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
