"use client";

import React from "react";
import { useRouter } from "next/navigation";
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
import { formatCurrency, cx } from "@/lib/utils";
import { useCatalog } from "@/features/catalog/hooks/useCatalog";
import { useShell } from "@/features/shell/ShellProvider";
import { useHeldOrders } from "@/features/orders/hooks/useHeldOrders";
import { useShift } from "@/features/shift/hooks/useShift";
import { useTheme } from "@/features/theme/ThemeProvider";
import { useLocale } from "@/features/locale/LocaleProvider";
import { useOnlineStatus } from "@/features/pwa/useOnlineStatus";
import { useClock } from "@/features/clock/useClock";
import { useFullscreen } from "@/features/fullscreen/useFullscreen";
import styles from "./navbar.module.css";

/**
 * Top navigation bar with catalog search, status indicators, and quick actions.
 */
export function Navbar() {
  const router = useRouter();
  const { searchQuery, setSearchQuery } = useCatalog();
  const { openScanner, openMobileSidebar } = useShell();
  const { heldOrders } = useHeldOrders();
  const { shift } = useShift();
  const { isDarkMode, toggleTheme } = useTheme();
  const { t } = useLocale();
  const isOnline = useOnlineStatus();
  const currentTime = useClock();
  const { isFullscreen, toggleFullscreen } = useFullscreen();

  return (
    <TooltipProvider delayDuration={150}>
      <header className={styles["header"]}>
        <div className={styles["left"]}>
          <button
            type="button"
            onClick={openMobileSidebar}
            aria-label="Open navigation menu"
            className={styles["menu-button"]}
          >
            <Menu size={20} />
          </button>

          <div className={styles["search-wrap"]}>
            <span className={styles["search-icon"]}>
              <Search size={16} />
            </span>
            <Input
              type="text"
              placeholder={t.navbar.search_placeholder}
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              shape="pill"
              className={styles["search-input"]}
            />
            <div className={styles["scan-inline"]}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={openScanner}
                    aria-label="Open barcode scanner"
                    className={styles["icon-button"]}
                  >
                    <ScanBarcode size={14} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">{t.navbar.scan_barcode}</TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>

        <div className={styles["right"]}>
          <div className={cx(styles["pill"], styles["shift-pill"])}>
            <DollarSign size={14} />
            <span className={styles["shift-label"]}>{t.navbar.shift_sales}</span>
            <span className={styles["shift-value"]}>
              {formatCurrency(shift?.totalSales ?? 0)}
            </span>
          </div>

          <div className={styles["pill"]}>
            <span className={isOnline ? styles["online-dot"] : styles["offline-dot"]} />
            {isOnline ? (
              <>
                <Wifi size={14} />
                <span className={styles["online-text"]}>{t.navbar.online}</span>
              </>
            ) : (
              <>
                <WifiOff size={14} />
                <span className={styles["offline-text"]}>{t.navbar.offline}</span>
              </>
            )}
          </div>

          <div className={cx(styles["pill"], styles["clock"])}>
            <Clock size={14} />
            <span>{currentTime || "00:00:00"}</span>
          </div>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={openScanner}
                aria-label="Scan barcode"
                className={cx(styles["icon-button"], styles["icon-button-toolbar"])}
              >
                <ScanBarcode size={16} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">{t.navbar.barcode_scanner}</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => router.push("/orders")}
                aria-label="View held orders"
                className={cx(
                  styles["icon-button"],
                  styles["icon-button-toolbar"],
                  styles["relative"]
                )}
              >
                <Receipt size={16} />
                {heldOrders.length > 0 && (
                  <span className={styles["badge"]}>{heldOrders.length}</span>
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              {t.navbar.held_orders} ({heldOrders.length})
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className={cx(styles["icon-button"], styles["icon-button-toolbar"])}
              >
                {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              {isDarkMode ? t.navbar.light_mode : t.navbar.dark_mode}
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                aria-label="Toggle POS Fullscreen"
                className={cx(
                  styles["icon-button"],
                  styles["icon-button-toolbar"],
                  styles["fullscreen-button"]
                )}
              >
                {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              {isFullscreen ? t.navbar.exit_fullscreen : t.navbar.pos_fullscreen}
            </TooltipContent>
          </Tooltip>
        </div>
      </header>
    </TooltipProvider>
  );
}
