"use client";

import React, { useState } from "react";
import { usePOS } from "@/context/pos-context";
import { useLocale } from "@/context/locale-context";
import { Locale } from "@/lib/i18n";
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
import { cn } from "@/lib/utils";

/**
 * POS Settings, Hardware, and Offline PWA Sync Configuration View.
 * Conforms to UI/UX Design Guidelines:
 * - Minimal, monochromatic surfaces with subtle highlights
 * - Pill-based badges and circular 50% controls
 * - Refined spacing and clear visual hierarchy
 */
export function SettingsView() {
  const { isOnline, shift, isDarkMode, toggleTheme } = usePOS();
  const { t, locale, setLocale } = useLocale();

  const [syncStatus, setSyncStatus] = useState<string>(t.settings.up_to_date);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const handleManualSync = () => {
    setIsSyncing(true);
    setSyncStatus(t.settings.syncing);
    setTimeout(() => {
      setIsSyncing(false);
      setSyncStatus(t.settings.synced);
    }, 1200);
  };

  const LOCALES: { value: Locale; label: string; flag: string }[] = [
    { value: "en", label: t.settings.lang_en, flag: "🇺🇸" },
    { value: "es", label: t.settings.lang_es, flag: "🇲🇽" },
  ];

  return (
    <div className="flex flex-1 flex-col p-4 sm:p-6 overflow-y-auto h-[calc(100vh-5rem)] space-y-6">
      {/* ── Header ── */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs">
            <Settings className="h-5 w-5" />
          </span>
          {t.settings.title}
        </h2>
        <p className="text-xs text-muted-foreground mt-1">
          {t.settings.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* PWA & Offline Sync Card */}
        <div className="rounded-[28px] bg-white dark:bg-card border border-slate-100/80 dark:border-border/40 shadow-[0_2px_16px_rgba(0,0,0,0.03)] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                <HardDrive className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-foreground">
                  {t.settings.pwa_title}
                </h4>
                <p className="text-xs text-muted-foreground">
                  {t.settings.pwa_subtitle}
                </p>
              </div>
            </div>

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                isOnline
                  ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
              }`}
            >
              {isOnline ? t.settings.cloud_online : t.settings.offline_active}
            </span>
          </div>

          <div className="rounded-[20px] bg-slate-50/70 dark:bg-slate-900/30 p-4 space-y-2 text-xs border border-slate-100/60 dark:border-border/30">
            <div className="flex justify-between text-muted-foreground">
              <span>{t.settings.status}</span>
              <span className="font-semibold text-foreground">{syncStatus}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>{t.settings.cached_products}</span>
              <span className="font-mono font-medium text-foreground">16 items</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>{t.settings.service_worker}</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                {t.settings.service_worker_status}
              </span>
            </div>
          </div>

          <Button
            type="button"
            shape="pill"
            onClick={handleManualSync}
            disabled={isSyncing || !isOnline}
            className="w-full text-xs font-bold gap-2 bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 shadow-xs"
          >
            <RotateCw className={`h-4 w-4 ${isSyncing ? "animate-spin" : ""}`} />
            {isSyncing ? t.settings.syncing_btn : t.settings.sync_btn}
          </Button>
        </div>

        {/* Hardware & Peripherals */}
        <div className="rounded-[28px] bg-white dark:bg-card border border-slate-100/80 dark:border-border/40 shadow-[0_2px_16px_rgba(0,0,0,0.03)] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
              <Printer className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">
                {t.settings.hardware_title}
              </h4>
              <p className="text-xs text-muted-foreground">
                {t.settings.hardware_subtitle}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between p-3.5 rounded-[20px] bg-slate-50/70 dark:bg-slate-900/30 border border-slate-100/60 dark:border-border/30 text-xs">
              <div>
                <div className="font-bold text-foreground">{t.settings.printer}</div>
                <div className="text-[11px] text-muted-foreground">{t.settings.printer_desc}</div>
              </div>
              <span className="rounded-full bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 px-2.5 py-0.5 text-[10px] font-bold">
                {t.settings.connected}
              </span>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-[20px] bg-slate-50/70 dark:bg-slate-900/30 border border-slate-100/60 dark:border-border/30 text-xs">
              <div>
                <div className="font-bold text-foreground">{t.settings.drawer}</div>
                <div className="text-[11px] text-muted-foreground">{t.settings.drawer_desc}</div>
              </div>
              <span className="rounded-full bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 px-2.5 py-0.5 text-[10px] font-bold">
                {t.settings.armed}
              </span>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-[20px] bg-slate-50/70 dark:bg-slate-900/30 border border-slate-100/60 dark:border-border/30 text-xs">
              <div>
                <div className="font-bold text-foreground">{t.settings.scanner}</div>
                <div className="text-[11px] text-muted-foreground">{t.settings.scanner_desc}</div>
              </div>
              <span className="rounded-full bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 px-2.5 py-0.5 text-[10px] font-bold">
                {t.settings.scanner_status}
              </span>
            </div>
          </div>
        </div>

        {/* Shift Management & Register Info */}
        <div className="rounded-[28px] bg-white dark:bg-card border border-slate-100/80 dark:border-border/40 shadow-[0_2px_16px_rgba(0,0,0,0.03)] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">
                {t.settings.shift_title}
              </h4>
              <p className="text-xs text-muted-foreground">
                {t.settings.shift_subtitle}
              </p>
            </div>
          </div>

          <div className="rounded-[20px] bg-slate-50/70 dark:bg-slate-900/30 p-4 space-y-2 text-xs font-mono border border-slate-100/60 dark:border-border/30">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t.settings.cashier}</span>
              <span className="font-bold text-foreground">{shift.cashierName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t.settings.role}</span>
              <span className="text-foreground">{shift.cashierRole}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t.settings.opened}</span>
              <span className="text-foreground">{shift.openedAt}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t.settings.shift_id}</span>
              <span className="text-foreground">{shift.id}</span>
            </div>
          </div>
        </div>

        {/* Display & Interface Preferences */}
        <div className="rounded-[28px] bg-white dark:bg-card border border-slate-100/80 dark:border-border/40 shadow-[0_2px_16px_rgba(0,0,0,0.03)] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">
                {t.settings.display_title}
              </h4>
              <p className="text-xs text-muted-foreground">
                {t.settings.display_subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 rounded-[20px] bg-slate-50/70 dark:bg-slate-900/30 border border-slate-100/60 dark:border-border/30">
            <div>
              <div className="text-xs font-bold text-foreground">{t.settings.theme_mode}</div>
              <div className="text-[11px] text-muted-foreground">
                {t.settings.current_theme} {isDarkMode ? t.settings.dark_theme : t.settings.light_theme}
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              shape="pill"
              onClick={toggleTheme}
              className="text-xs gap-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              {isDarkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700 dark:text-slate-300" />}
              {isDarkMode ? t.settings.switch_light : t.settings.switch_dark}
            </Button>
          </div>

          {/* Language Selector */}
          <div className="flex items-center gap-3 pt-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 shrink-0">
              <Languages className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">
                {t.settings.language_title}
              </h4>
              <p className="text-xs text-muted-foreground">
                {t.settings.language_subtitle}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            {LOCALES.map((loc) => (
              <button
                key={loc.value}
                type="button"
                onClick={() => setLocale(loc.value)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold transition-all duration-200 ease-in-out cursor-pointer",
                  locale === loc.value
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                    : "bg-slate-50 dark:bg-slate-800/80 text-foreground border border-slate-200/60 dark:border-border/60 hover:bg-slate-100 dark:hover:bg-slate-800"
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
  );
}
