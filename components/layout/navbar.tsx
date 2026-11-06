"use client";

import { useState, useEffect } from "react";
import { usePOS } from "@/context/pos-context";
import { useLocale } from "@/context/locale-context";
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
  DollarSign,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/**
 * POS Top Navigation Bar Component.
 * Refactored to align with UI/UX Design Guidelines:
 * - Minimal, glassmorphic header with diffuse ambient elevation
 * - Monochromatic palette with subtle highlights and soft surface separation
 * - Pill-based badges and 50% circular controls
 * - Responsive spacing reserving top-right space on mobile/tablet for the sticky Ticket Dropdown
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

  const { t } = useLocale();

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
      document.documentElement
        .requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(() => {});
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
      }
    }
  };

  return (
    <TooltipProvider delayDuration={150}>
      <header
        className={cn(
          "sticky top-3 z-30 mx-4 mb-2 mt-4 flex h-16 shrink-0 items-center justify-between rounded-full select-none transition-all duration-200 ease-in-out",
          "backdrop-blur-md px-4 sm:px-6",
          "lg:pr-6 pr-16 sm:pr-20", // Reserved breathing room on mobile/tablet for the sticky top-right Ticket dropdown
          isDarkMode
            ? "bg-black/70 border border-slate-800/60 shadow-[0_4px_24px_rgba(0,0,0,0.3)] text-slate-100"
            : "bg-white/75 border border-white/60 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.04)] text-slate-900"
        )}
      >
        {/* ── Left Section: Mobile Menu Trigger & Unified Search ── */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 max-w-xl">
          {/* Circular Mobile Navigation Menu Trigger */}
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(true)}
            aria-label="Open navigation menu"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white dark:bg-slate-900 text-foreground hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs border border-slate-100 dark:border-slate-800 transition-all duration-200 ease-in-out active:scale-90 lg:hidden cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Search Bar with pill geometry and recessed soft shadow */}
          <div className="relative w-full">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted-foreground">
              <Search className="h-4 w-4" />
            </div>
            <Input
              type="text"
              placeholder={t.navbar.search_placeholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              shape="pill"
              className="w-full pl-10 pr-10 bg-white/90 dark:bg-slate-900/90 text-foreground border border-slate-100 dark:border-slate-800 text-xs sm:text-sm shadow-xs transition-all duration-200 ease-in-out focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-700"
            />

            {/* Quick Barcode Scan Trigger Inside Input */}
            <div className="absolute inset-y-0 right-1 flex items-center pr-1.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => setIsScannerOpen(true)}
                    aria-label="Open barcode scanner"
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-50 dark:bg-slate-800 text-slate-500 hover:text-foreground hover:bg-slate-100 dark:hover:bg-slate-700 transition-all duration-200 ease-in-out shadow-xs cursor-pointer active:scale-90"
                  >
                    <ScanBarcode className="h-3.5 w-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="rounded-full text-xs">
                  {t.navbar.scan_barcode}
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>

        {/* ── Right Section: Status Badges & Circular Action Controls ── */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 pl-2">
          {/* Register Shift Summary Pill (Desktop) */}
          <div className="hidden xl:flex items-center gap-2 rounded-full bg-white dark:bg-slate-900 px-3.5 py-1.5 shadow-xs border border-slate-100 dark:border-slate-800 text-xs transition-all duration-200">
            <DollarSign className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" />
            <span className="text-muted-foreground font-medium">
              {t.navbar.shift_sales}
            </span>
            <span className="font-bold font-mono text-foreground">
              {formatCurrency(shift.totalSales)}
            </span>
          </div>

          {/* Real-time PWA Online / Offline Pill */}
          <div className="flex items-center gap-1.5 rounded-full bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold shadow-xs border border-slate-100 dark:border-slate-800 transition-all duration-200">
            {isOnline ? (
              <>
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <Wifi className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="hidden md:inline">{t.navbar.online}</span>
              </>
            ) : (
              <>
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                <WifiOff className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                <span className="hidden md:inline">{t.navbar.offline}</span>
              </>
            )}
          </div>

          {/* Live POS Digital Clock Pill */}
          <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-mono font-medium text-slate-700 dark:text-slate-300 shadow-xs border border-slate-100 dark:border-slate-800 transition-all duration-200">
            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
            <span>{currentTime || "00:00:00"}</span>
          </div>

          {/* Circular Barcode Scanner Trigger Button */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => setIsScannerOpen(true)}
                aria-label="Scan barcode"
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs border border-slate-100 dark:border-slate-800 transition-all duration-200 ease-in-out active:scale-90 cursor-pointer"
              >
                <ScanBarcode className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="rounded-full text-xs">
              {t.navbar.barcode_scanner}
            </TooltipContent>
          </Tooltip>

          {/* Circular Held Orders Button with Badge */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => setCurrentView("orders")}
                aria-label="View held orders"
                className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs border border-slate-100 dark:border-slate-800 transition-all duration-200 ease-in-out active:scale-90 cursor-pointer"
              >
                <Receipt className="h-4 w-4" />
                {heldOrders.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 dark:bg-white text-[10px] font-bold text-white dark:text-slate-900 shadow-xs animate-in zoom-in-75">
                    {heldOrders.length}
                  </span>
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="rounded-full text-xs">
              {t.navbar.held_orders} ({heldOrders.length})
            </TooltipContent>
          </Tooltip>

          {/* Circular Dark/Light Mode Switcher */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs border border-slate-100 dark:border-slate-800 transition-all duration-200 ease-in-out active:scale-90 cursor-pointer"
              >
                {isDarkMode ? (
                  <Sun className="h-4 w-4 text-amber-400" />
                ) : (
                  <Moon className="h-4 w-4 text-slate-700" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="rounded-full text-xs">
              {isDarkMode ? t.navbar.light_mode : t.navbar.dark_mode}
            </TooltipContent>
          </Tooltip>

          {/* Circular Fullscreen Toggle */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label="Toggle POS Fullscreen"
                className="hidden md:flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs border border-slate-100 dark:border-slate-800 transition-all duration-200 ease-in-out active:scale-90 cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize className="h-4 w-4" />
                ) : (
                  <Maximize className="h-4 w-4" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="rounded-full text-xs">
              {isFullscreen ? t.navbar.exit_fullscreen : t.navbar.pos_fullscreen}
            </TooltipContent>
          </Tooltip>
        </div>
      </header>
    </TooltipProvider>
  );
}
