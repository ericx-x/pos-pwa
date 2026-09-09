"use client";

import React, { useState } from "react";
import { usePOS } from "@/context/pos-context";
import {
  Settings,
  Wifi,
  Printer,
  Smartphone,
  ShieldCheck,
  RotateCw,
  HardDrive,
  Moon,
  Sun,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * POS Settings, Hardware, and Offline PWA Sync Configuration View.
 */
export function SettingsView() {
  const { isOnline, shift, isDarkMode, toggleTheme } = usePOS();
  const [syncStatus, setSyncStatus] = useState<string>("Up to date");
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const handleManualSync = () => {
    setIsSyncing(true);
    setSyncStatus("Synchronizing with cloud...");
    setTimeout(() => {
      setIsSyncing(false);
      setSyncStatus("All transactions synchronized (Offline Cache Valid)");
    }, 1200);
  };

  return (
    <div className="flex flex-1 flex-col p-4 sm:p-6 overflow-y-auto h-[calc(100vh-4rem)] space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-[50%] bg-primary/10 text-primary">
            <Settings className="h-5 w-5" />
          </span>
          POS Terminal Settings & Hardware
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Configure offline PWA synchronization, thermal printer, cash drawer, and shift preferences.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* PWA & Offline Sync Card */}
        <div className="rounded-3xl bg-white border-none shadow-sm p-5 sm:p-6 space-y-4 ">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-[50%] bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                <HardDrive className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-foreground">
                  PWA Offline Storage & Sync
                </h4>
                <p className="text-xs text-muted-foreground">
                  IndexedDB local catalog & order queue
                </p>
              </div>
            </div>

            <span
              className={`rounded-full px-3 py-1 text-xs font-bold border ${
                isOnline
                  ? "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300"
              }`}
            >
              {isOnline ? "Cloud Online" : "Offline Storage Active"}
            </span>
          </div>

          <div className="rounded-2xl bg-muted/40 p-3.5 space-y-2 text-xs">
            <div className="flex justify-between text-muted-foreground">
              <span>Status:</span>
              <span className="font-semibold text-foreground">{syncStatus}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Local Cached Products:</span>
              <span className="font-mono font-medium text-foreground">16 items</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>PWA Service Worker:</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                Active & Standalone Ready
              </span>
            </div>
          </div>

          <Button
            type="button"
            shape="pill"
            onClick={handleManualSync}
            disabled={isSyncing || !isOnline}
            className="w-full text-xs font-bold gap-2"
          >
            <RotateCw className={`h-4 w-4 ${isSyncing ? "animate-spin" : ""}`} />
            {isSyncing ? "Syncing..." : "Sync Catalog & Orders Now"}
          </Button>
        </div>

        {/* Hardware & Peripherals */}
        <div className="rounded-3xl bg-white border-none shadow-sm p-5 sm:p-6 space-y-4 ">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-[50%] bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400">
              <Printer className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">
                Hardware & POS Peripherals
              </h4>
              <p className="text-xs text-muted-foreground">
                Receipt printer, barcode reader, and cash drawer
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/30 border border-border/60 text-xs">
              <div>
                <div className="font-bold text-foreground">ESC/POS Thermal Printer</div>
                <div className="text-[11px] text-muted-foreground">80mm USB / Network Printer</div>
              </div>
              <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 px-2.5 py-0.5 text-[10px] font-bold">
                Connected
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/30 border border-border/60 text-xs">
              <div>
                <div className="font-bold text-foreground">Automatic Cash Drawer (RJ11)</div>
                <div className="text-[11px] text-muted-foreground">Trigger on Cash checkout</div>
              </div>
              <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 px-2.5 py-0.5 text-[10px] font-bold">
                Armed
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/30 border border-border/60 text-xs">
              <div>
                <div className="font-bold text-foreground">Barcode / 2D Scanner</div>
                <div className="text-[11px] text-muted-foreground">HID Keyboard Emulation</div>
              </div>
              <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 px-2.5 py-0.5 text-[10px] font-bold">
                Ready (F4)
              </span>
            </div>
          </div>
        </div>

        {/* Shift Management & Register Info */}
        <div className="rounded-3xl bg-white border-none shadow-sm p-5 sm:p-6 space-y-4 ">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-[50%] bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">
                Active Shift Info
              </h4>
              <p className="text-xs text-muted-foreground">
                Cashier session and register identification
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-muted/40 p-4 space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Active Cashier:</span>
              <span className="font-bold text-foreground">{shift.cashierName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Role:</span>
              <span className="text-foreground">{shift.cashierRole}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Opened Time:</span>
              <span className="text-foreground">{shift.openedAt}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shift ID:</span>
              <span className="text-foreground">{shift.id}</span>
            </div>
          </div>
        </div>

        {/* Display & Interface Preferences */}
        <div className="rounded-3xl bg-white border-none shadow-sm p-5 sm:p-6 space-y-4 ">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-[50%] bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">
                Display & Theme
              </h4>
              <p className="text-xs text-muted-foreground">
                Dark mode and high-contrast terminal styling
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 rounded-2xl bg-muted/40 border border-border/70">
            <div>
              <div className="text-xs font-bold text-foreground">Theme Mode</div>
              <div className="text-[11px] text-muted-foreground">
                Current: {isDarkMode ? "Dark Theme" : "Light Theme"}
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              shape="pill"
              onClick={toggleTheme}
              className="text-xs gap-2"
            >
              {isDarkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
              {isDarkMode ? "Switch to Light" : "Switch to Dark"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
