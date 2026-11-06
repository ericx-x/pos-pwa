"use client";

import React, { useEffect } from "react";
import { POSProvider, usePOS } from "@/context/pos-context";
import { LocaleProvider } from "@/context/locale-context";
import { Sidebar } from "@/components/layout/sidebar";
import { Navbar } from "@/components/layout/navbar";
import { POSTerminalView } from "@/components/views/pos-terminal-view";
import { InventoryView } from "@/components/views/inventory-view";
import { OrdersView } from "@/components/views/orders-view";
import { CustomersView } from "@/components/views/customers-view";
import { AnalyticsView } from "@/components/views/analytics-view";
import { SettingsView } from "@/components/views/settings-view";
import { BarcodeModal } from "@/components/pos/barcode-modal";

/**
 * Inner shell routing the views based on active POS state.
 */
function POSShellContent() {
  const { currentView, setCurrentView, isScannerOpen, setIsScannerOpen, clearCart } =
    usePOS();

  // POS Keyboard shortcut listener (F2: New Sale, F4: Barcode Scanner)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F2") {
        e.preventDefault();
        clearCart();
        setCurrentView("pos");
      } else if (e.key === "F4") {
        e.preventDefault();
        setIsScannerOpen(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [clearCart, setCurrentView, setIsScannerOpen]);

  const renderActiveView = () => {
    switch (currentView) {
      case "pos":
        return <POSTerminalView />;
      case "inventory":
        return <InventoryView />;
      case "orders":
        return <OrdersView />;
      case "customers":
        return <CustomersView />;
      case "analytics":
        return <AnalyticsView />;
      case "settings":
        return <SettingsView />;
      default:
        return <POSTerminalView />;
    }
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground">
      <Navbar />
      <div className="flex flex-1 overflow-hidden min-w-0 relative">
        <Sidebar />
        <main className="flex-1 overflow-hidden bg-background/50 relative">
          {renderActiveView()}
        </main>
      </div>

      {/* Global Barcode Scanning Modal */}
      <BarcodeModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
      />
    </div>
  );
}

/**
 * Root POS Shell with global Context Provider.
 */
export function POSShell() {
  return (
    <LocaleProvider>
      <POSProvider>
        <POSShellContent />
      </POSProvider>
    </LocaleProvider>
  );
}
