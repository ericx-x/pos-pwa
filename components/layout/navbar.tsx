"use client";

import React, { useState, useEffect } from "react";
import { usePOS } from "@/context/pos-context";
import { cn, formatCurrency } from "@/lib/utils";
import {
  Search,
  ScanBarcode,
  Clock,
  Wifi,
  WifiOff,
  Maximize,
  Minimize,
  Moon,
  Sun,
  Menu,
  Receipt,
  Sparkles,
  Layers,
  Store,
  DollarSign,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

/**
 * POS Top Navigation Bar Component.
 * Features:
 * - High-speed search input with barcode integration
 * - Rounded 50% circular action triggers and pill badges
 * - Smooth `ease-in` transitions across hover, focus, and modal triggers
 * - Real-time PWA online/offline status & live digital clock
 * - Fullscreen toggle for dedicated POS hardware terminal mode
 */
export function Navbar() {
  const {
    searchQuery,
    setSearchQuery,
    isOnline,
    shift,
    heldOrders,
    setCurrentView,
    setIsScannerOpen,
    isDarkMode,
    toggleTheme,
    setIsMobileSidebarOpen,
  } = usePOS();

  const [currentTime, setCurrentTime] = useState<string>("");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Live POS digital clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Handle Fullscreen mode for POS Terminal
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
      }
    }
  };

  return (
    <TooltipProvider delayDuration={150}>
      <header className="sticky top-4 z-30 mx-4 mb-2 mt-4 flex h-16 shrink-0 items-center justify-between rounded-full border-none bg-white/70 backdrop-blur-md px-4 sm:px-6 transition-all duration-200 ease-in select-none shadow-md">
        {/* Left Section: Mobile Menu & Fast Search */}
        <div className="flex items-center gap-2 sm:gap-4 flex-1 max-w-xl">
          {/* 50% Circular Mobile Menu Button */}
          <button
            onClick={() => setIsMobileSidebarOpen(true)}
            aria-label="Open navigation menu"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[50%] bg-muted text-foreground hover:bg-accent transition-all duration-200 ease-in active:scale-95 lg:hidden cursor-pointer border border-border/60"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Search Bar with pill 50% rounded border and ease-in focus */}
          <div className="relative w-full">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted-foreground">
              <Search className="h-4 w-4" />
            </div>
            <Input
              type="text"
              placeholder="Search product, SKU, or barcode (e.g. 75010001)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              shape="pill"
              className="w-full pl-10 pr-24 bg-white text-slate-900 border-none text-xs sm:text-sm transition-all duration-200 ease-in focus:ring-2 focus:ring-slate-200 shadow-sm"
            />
            {/* Quick Barcode Scan Trigger Inside Input */}
            <div className="absolute inset-y-0 right-1 flex items-center pr-1.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => setIsScannerOpen(true)}
                    aria-label="Open barcode scanner"
                    className="flex h-7 w-7 items-center justify-center rounded-[50%] bg-slate-50 border-none text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-all duration-200 ease-in shadow-sm cursor-pointer active:scale-90"
                  >
                    <ScanBarcode className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="rounded-full">
                  Scan Barcode (F4)
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>

        {/* Right Section: Status Pills & Circular 50% Quick Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-3 pl-2">
          {/* Register Shift Summary Pill (Desktop) */}
          <div className="hidden xl:flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 border-none shadow-sm text-xs transition-all duration-200 ease-in">
            <DollarSign className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span className="text-slate-500 font-medium">Shift Sales:</span>
            <span className="font-bold text-slate-900">
              {formatCurrency(shift.totalSales)}
            </span>
          </div>

          {/* Real-time PWA Online / Offline Pill */}
          <div
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border-none transition-all duration-200 ease-in shadow-sm",
              isOnline
                ? "bg-white text-emerald-700"
                : "bg-white text-rose-700"
            )}
          >
            {isOnline ? (
              <>
                <span className="h-2 w-2 rounded-[50%] bg-emerald-500 animate-pulse" />
                <Wifi className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Online</span>
              </>
            ) : (
              <>
                <span className="h-2 w-2 rounded-[50%] bg-rose-500" />
                <WifiOff className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Offline Mode</span>
              </>
            )}
          </div>

          {/* Live POS Clock Pill */}
          <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-mono font-medium text-slate-700 border-none shadow-sm transition-all duration-200 ease-in">
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            <span>{currentTime || "00:00:00"}</span>
          </div>

          {/* 50% Circular Barcode Scanner Trigger */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => setIsScannerOpen(true)}
                aria-label="Scan barcode"
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-[50%] bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 border-none shadow-sm transition-all duration-200 ease-in active:scale-90 cursor-pointer"
              >
                <ScanBarcode className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="rounded-full shadow-sm bg-slate-900 text-white border-none">
              Barcode Scanner
            </TooltipContent>
          </Tooltip>

          {/* 50% Circular Held Orders Button with Badge */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => setCurrentView("orders")}
                aria-label="View held orders"
                className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-[50%] bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 border-none shadow-sm transition-all duration-200 ease-in active:scale-90 cursor-pointer"
              >
                <Receipt className="h-4 w-4" />
                {heldOrders.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-[50%] bg-amber-500 text-[10px] font-bold text-white shadow-sm animate-bounce border-none">
                    {heldOrders.length}
                  </span>
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="rounded-full shadow-sm bg-slate-900 text-white border-none">
              Held Orders ({heldOrders.length})
            </TooltipContent>
          </Tooltip>

          {/* 50% Circular Dark/Light Mode Switcher */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-[50%] bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 border-none shadow-sm transition-all duration-200 ease-in active:scale-90 cursor-pointer"
              >
                {isDarkMode ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-700" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="rounded-full shadow-sm bg-slate-900 text-white border-none">
              {isDarkMode ? "Light Mode" : "Dark Mode"}
            </TooltipContent>
          </Tooltip>

          {/* 50% Circular Fullscreen Button */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={toggleFullscreen}
                aria-label="Toggle POS Fullscreen"
                className="hidden md:flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-[50%] bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 border-none shadow-sm transition-all duration-200 ease-in active:scale-90 cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize className="h-4 w-4" />
                ) : (
                  <Maximize className="h-4 w-4" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="rounded-full shadow-sm bg-slate-900 text-white border-none">
              {isFullscreen ? "Exit Fullscreen" : "POS Fullscreen Mode"}
            </TooltipContent>
          </Tooltip>
        </div>
      </header>
    </TooltipProvider>
  );
}
