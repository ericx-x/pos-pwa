"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
import { cx } from "@/lib/utils";
import { useCart } from "@/features/cart/hooks/useCart";
import { useHeldOrders } from "@/features/orders/hooks/useHeldOrders";
import { useShift } from "@/features/shift/hooks/useShift";
import { useOnlineStatus } from "@/features/pwa/useOnlineStatus";
import { useShell } from "@/features/shell/ShellProvider";
import { useLocale } from "@/features/locale/LocaleProvider";
import styles from "./sidebar.module.css";

type RouteId = "pos" | "inventory" | "orders" | "customers" | "analytics" | "settings";

const ROUTES: Record<RouteId, string> = {
  pos: "/",
  inventory: "/inventory",
  orders: "/orders",
  customers: "/customers",
  analytics: "/analytics",
  settings: "/settings",
};

/**
 * Maps the route pathname to the active navigation item.
 */
function activeRouteFromPath(pathname: string): RouteId {
  if (pathname.startsWith("/inventory")) return "inventory";
  if (pathname.startsWith("/orders")) return "orders";
  if (pathname.startsWith("/customers")) return "customers";
  if (pathname.startsWith("/analytics")) return "analytics";
  if (pathname.startsWith("/settings")) return "settings";
  return "pos";
}

/**
 * Maps navigation icon names to Lucide components.
 */
function NavIcon({ id }: { id: RouteId }) {
  const size = 18;
  switch (id) {
    case "pos":
      return <ShoppingCart size={size} />;
    case "inventory":
      return <Package size={size} />;
    case "orders":
      return <Receipt size={size} />;
    case "customers":
      return <Users size={size} />;
    case "analytics":
      return <BarChart3 size={size} />;
    case "settings":
      return <Settings size={size} />;
  }
}

/**
 * Floating responsive sidebar with route links, live badges, and shift profile.
 */
export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { clear, itemCount } = useCart();
  const { heldOrders } = useHeldOrders();
  const { shift } = useShift();
  const isOnline = useOnlineStatus();
  const { isMobileSidebarOpen, closeMobileSidebar } = useShell();
  const { t } = useLocale();

  const active = activeRouteFromPath(pathname || "/");
  const navItems: Array<{ id: RouteId; label: string; description: string }> = [
    { id: "pos", label: t.nav.pos, description: t.nav.pos_desc },
    { id: "inventory", label: t.nav.inventory, description: t.nav.inventory_desc },
    { id: "orders", label: t.nav.orders, description: t.nav.orders_desc },
    { id: "customers", label: t.nav.customers, description: t.nav.customers_desc },
    { id: "analytics", label: t.nav.analytics, description: t.nav.analytics_desc },
    { id: "settings", label: t.nav.settings, description: t.nav.settings_desc },
  ];

  const badgeFor = (id: RouteId) => {
    if (id === "pos" && itemCount > 0) return { count: itemCount, warning: false };
    if (id === "orders" && heldOrders.length > 0) {
      return { count: heldOrders.length, warning: true };
    }
    return null;
  };

  return (
    <TooltipProvider delayDuration={150}>
      {isMobileSidebarOpen && (
        <div
          aria-hidden="true"
          onClick={closeMobileSidebar}
          className={styles["backdrop"]}
        />
      )}

      <div className={styles["spacer"]} />

      <aside
        className={cx(styles["aside"], isMobileSidebarOpen && styles["aside-open"])}
      >
        <div className={styles["brand-row"]}>
          <Link
            href="/"
            onClick={closeMobileSidebar}
            className={styles["brand-button"]}
          >
            <div className={styles["logo"]}>
              <Store size={20} />
              <span
                className={cx(
                  styles["status-dot"],
                  isOnline ? styles["status-online"] : styles["status-offline"]
                )}
              />
            </div>
            <div className={styles["brand-text"]}>
              <span className={styles["brand-name"]}>
                NOCTE POS
                <span className={styles["pwa-badge"]}>PWA</span>
              </span>
              <span className={styles["brand-sub"]}>{t.sidebar.register}</span>
            </div>
          </Link>
        </div>

        <div className={styles["new-sale-wrap"]}>
          <button
            type="button"
            onClick={() => {
              clear();
              router.push("/");
              closeMobileSidebar();
            }}
            className={styles["new-sale"]}
          >
            <span className={styles["new-sale-icon"]}>
              <PlusCircle size={20} />
            </span>
            <span className={styles["new-sale-label"]}>{t.sidebar.new_sale}</span>
          </button>
        </div>

        <nav className={styles["nav"]}>
          {navItems.map((item) => {
            const isActive = active === item.id;
            const badge = badgeFor(item.id);

            return (
              <Link
                key={item.id}
                href={ROUTES[item.id]}
                onClick={closeMobileSidebar}
                title={item.description}
                aria-current={isActive ? "page" : undefined}
                className={cx(styles["nav-item"], isActive && styles["nav-item-active"])}
              >
                <span className={styles["nav-icon-wrap"]}>
                  <NavIcon id={item.id} />
                </span>
                <span className={styles["nav-content"]}>
                  <span className={styles["nav-label"]}>{item.label}</span>
                  {badge && (
                    <span
                      className={cx(
                        styles["badge"],
                        badge.warning && styles["badge-warning"]
                      )}
                    >
                      {badge.count}
                    </span>
                  )}
                </span>
                {badge && (
                  <span
                    className={cx(
                      styles["badge-collapsed"],
                      badge.warning && styles["badge-warning"]
                    )}
                  >
                    {badge.count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className={styles["footer"]}>
          <div className={styles["profile"]}>
            <div className={styles["profile-avatar-wrap"]}>
              <Avatar className={styles["avatar"]}>
                <AvatarFallback>
                  {(shift?.cashierName ?? "Cashier")
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
            </div>
            <div className={styles["profile-content"]}>
              <div className={styles["profile-text"]}>
                <span className={styles["profile-name"]}>
                  {shift?.cashierName ?? "Cashier"}
                </span>
                <span className={styles["profile-status"]}>
                  <span className={styles["profile-status-dot"]} />
                  {t.sidebar.active_shift}
                </span>
              </div>
              <Link
                href="/settings"
                onClick={closeMobileSidebar}
                aria-label="Register Shift Info"
                className={styles["profile-action"]}
              >
                <Zap size={14} />
              </Link>
            </div>
          </div>
        </div>
      </aside>
    </TooltipProvider>
  );
}
