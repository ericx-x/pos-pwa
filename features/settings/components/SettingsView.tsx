"use client";

import React from "react";
import {
  Settings,
  HardDrive,
  Printer,
  Smartphone,
  ShieldCheck,
  RotateCw,
  Moon,
  Sun,
  Languages,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cx } from "@/lib/utils";
import { Locale } from "@/lib/i18n";
import { useSyncStatus } from "@/features/settings/hooks/useSyncStatus";
import { useShift } from "@/features/shift/hooks/useShift";
import { useTheme } from "@/features/theme/ThemeProvider";
import { useOnlineStatus } from "@/features/pwa/useOnlineStatus";
import { useLocale } from "@/features/locale/LocaleProvider";
import { useCatalog } from "@/features/catalog/hooks/useCatalog";
import { ViewShell } from "@/features/shared/components/ViewShell";
import styles from "./settings-view.module.css";

/**
 * Settings route: real outbox and catalog status, shift details, theme, and
 * language preferences.
 */
export function SettingsView() {
  const { summary, status, refresh } = useSyncStatus();
  const { shift } = useShift();
  const { isDarkMode, toggleTheme } = useTheme();
  const isOnline = useOnlineStatus();
  const { t, locale, setLocale } = useLocale();
  const { products } = useCatalog();

  const pendingCount = summary?.pending ?? 0;
  const failedCount = summary?.failed ?? 0;

  const syncStatusText =
    failedCount > 0
      ? `${failedCount} failed · ${pendingCount} ${t.settings.pending_events}`
      : pendingCount > 0
        ? `${pendingCount} ${t.settings.pending_events}`
        : t.settings.up_to_date;

  const LOCALES: { value: Locale; label: string; flag: string }[] = [
    { value: "en", label: t.settings.lang_en, flag: "🇺🇸" },
    { value: "es", label: t.settings.lang_es, flag: "🇲🇽" },
  ];

  return (
    <ViewShell
      icon={<Settings size={20} />}
      title={t.settings.title}
      subtitle={t.settings.subtitle}
    >
      <div className={styles["grid"]}>
        <div className={styles["card"]}>
          <div className={styles["card-header"]}>
            <div className={styles["card-heading"]}>
              <span className={styles["card-icon"]}>
                <HardDrive size={18} />
              </span>
              <div>
                <h4 className={styles["card-title"]}>
                  {t.settings.pwa_title}
                </h4>
                <p className={styles["card-subtitle"]}>
                  {t.settings.pwa_subtitle}
                </p>
              </div>
            </div>

            <span
              className={cx(
                styles["pill"],
                isOnline ? styles["pill-ok"] : styles["pill-warn"]
              )}
            >
              {isOnline ? t.settings.cloud_online : t.settings.offline_active}
            </span>
          </div>

          <div className={styles["panel"]}>
            <div className={styles["row"]}>
              <span>{t.settings.status}</span>
              <span className={styles["row-value"]}>{syncStatusText}</span>
            </div>
            <div className={styles["row"]}>
              <span>{t.settings.outbox_events}</span>
              <span className={cx(styles["row-value"], styles["row-mono"])}>
                {summary?.total ?? 0} total · {pendingCount} pending ·{" "}
                {summary?.synced ?? 0} synced
              </span>
            </div>
            <div className={styles["row"]}>
              <span>{t.settings.cached_products}</span>
              <span className={cx(styles["row-value"], styles["row-mono"])}>
                {products.length} items
              </span>
            </div>
            <div className={styles["row"]}>
              <span>{t.settings.service_worker}</span>
              <span className={cx(styles["row-value"], styles["row-success"])}>
                {t.settings.service_worker_status}
              </span>
            </div>
          </div>

          <Button
            type="button"
            shape="pill"
            onClick={() => void refresh()}
            disabled={status === "loading" || !isOnline}
            className={styles["sync-button"]}
          >
            <RotateCw
              size={16}
              className={status === "loading" ? styles["spin"] : undefined}
            />
            {status === "loading"
              ? t.settings.refreshing
              : t.settings.refresh_sync}
          </Button>
        </div>

        <div className={styles["card"]}>
          <div className={styles["card-heading"]}>
            <span className={styles["card-icon"]}>
              <Printer size={18} />
            </span>
            <div>
              <h4 className={styles["card-title"]}>
                {t.settings.hardware_title}
              </h4>
              <p className={styles["card-subtitle"]}>
                {t.settings.hardware_subtitle}
              </p>
            </div>
          </div>

          <div className={styles["peripheral-list"]}>
            <div className={styles["peripheral"]}>
              <div>
                <div className={styles["peripheral-name"]}>
                  {t.settings.printer}
                </div>
                <div className={styles["peripheral-desc"]}>
                  {t.settings.printer_desc}
                </div>
              </div>
              <span className={cx(styles["pill"], styles["pill-ok"])}>
                {t.settings.connected}
              </span>
            </div>

            <div className={styles["peripheral"]}>
              <div>
                <div className={styles["peripheral-name"]}>
                  {t.settings.drawer}
                </div>
                <div className={styles["peripheral-desc"]}>
                  {t.settings.drawer_desc}
                </div>
              </div>
              <span className={cx(styles["pill"], styles["pill-ok"])}>
                {t.settings.armed}
              </span>
            </div>

            <div className={styles["peripheral"]}>
              <div>
                <div className={styles["peripheral-name"]}>
                  {t.settings.scanner}
                </div>
                <div className={styles["peripheral-desc"]}>
                  {t.settings.scanner_desc}
                </div>
              </div>
              <span className={cx(styles["pill"], styles["pill-ok"])}>
                {t.settings.scanner_status}
              </span>
            </div>
          </div>
        </div>

        <div className={styles["card"]}>
          <div className={styles["card-heading"]}>
            <span className={styles["card-icon"]}>
              <ShieldCheck size={18} />
            </span>
            <div>
              <h4 className={styles["card-title"]}>
                {t.settings.shift_title}
              </h4>
              <p className={styles["card-subtitle"]}>
                {t.settings.shift_subtitle}
              </p>
            </div>
          </div>

          <div className={styles["panel"]}>
            <div className={styles["row"]}>
              <span>{t.settings.cashier}</span>
              <span className={cx(styles["row-value"], styles["row-mono"])}>
                {shift?.cashierName ?? "—"}
              </span>
            </div>
            <div className={styles["row"]}>
              <span>{t.settings.role}</span>
              <span className={cx(styles["row-value"], styles["row-mono"])}>
                {shift?.cashierRole ?? "—"}
              </span>
            </div>
            <div className={styles["row"]}>
              <span>{t.settings.opened}</span>
              <span className={cx(styles["row-value"], styles["row-mono"])}>
                {shift?.openedAt ?? "—"}
              </span>
            </div>
            <div className={styles["row"]}>
              <span>{t.settings.shift_id}</span>
              <span className={cx(styles["row-value"], styles["row-mono"])}>
                {shift?.id ?? "—"}
              </span>
            </div>
          </div>
        </div>

        <div className={styles["card"]}>
          <div className={styles["card-heading"]}>
            <span className={styles["card-icon"]}>
              <Smartphone size={18} />
            </span>
            <div>
              <h4 className={styles["card-title"]}>
                {t.settings.display_title}
              </h4>
              <p className={styles["card-subtitle"]}>
                {t.settings.display_subtitle}
              </p>
            </div>
          </div>

          <div className={styles["preference"]}>
            <div className={styles["preference-row"]}>
              <div>
                <div className={styles["preference-name"]}>
                  {t.settings.theme_mode}
                </div>
                <div className={styles["preference-desc"]}>
                  {t.settings.current_theme}{" "}
                  {isDarkMode ? t.settings.dark_theme : t.settings.light_theme}
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                shape="pill"
                onClick={toggleTheme}
                className={styles["theme-button"]}
              >
                {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
                {isDarkMode
                  ? t.settings.switch_light
                  : t.settings.switch_dark}
              </Button>
            </div>

            <div className={styles["language-heading"]}>
              <span className={styles["card-icon"]}>
                <Languages size={18} />
              </span>
              <div>
                <h4 className={styles["card-title"]}>
                  {t.settings.language_title}
                </h4>
                <p className={styles["card-subtitle"]}>
                  {t.settings.language_subtitle}
                </p>
              </div>
            </div>

            <div className={styles["language-options"]}>
              {LOCALES.map((loc) => (
                <button
                  key={loc.value}
                  type="button"
                  onClick={() => setLocale(loc.value)}
                  aria-pressed={locale === loc.value}
                  className={cx(
                    styles["language-button"],
                    locale === loc.value && styles["language-button-active"]
                  )}
                >
                  <span>{loc.flag}</span>
                  <span>{loc.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </ViewShell>
  );
}
