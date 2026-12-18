"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

interface ShellContextValue {
  isScannerOpen: boolean;
  openScanner: () => void;
  closeScanner: () => void;
  isMobileSidebarOpen: boolean;
  openMobileSidebar: () => void;
  closeMobileSidebar: () => void;
}

const ShellContext = createContext<ShellContextValue | undefined>(undefined);

/**
 * Holds transient shell UI state shared by layout chrome and modals.
 */
export function ShellProvider({ children }: { children: React.ReactNode }) {
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const openScanner = useCallback(() => setIsScannerOpen(true), []);
  const closeScanner = useCallback(() => setIsScannerOpen(false), []);
  const openMobileSidebar = useCallback(() => setIsMobileSidebarOpen(true), []);
  const closeMobileSidebar = useCallback(() => setIsMobileSidebarOpen(false), []);

  const value = useMemo(
    () => ({
      isScannerOpen,
      openScanner,
      closeScanner,
      isMobileSidebarOpen,
      openMobileSidebar,
      closeMobileSidebar,
    }),
    [
      isScannerOpen,
      openScanner,
      closeScanner,
      isMobileSidebarOpen,
      openMobileSidebar,
      closeMobileSidebar,
    ]
  );

  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

/**
 * Consumes transient shell UI state.
 */
export function useShell(): ShellContextValue {
  const context = useContext(ShellContext);
  if (!context) {
    throw new Error("useShell must be used within a ShellProvider.");
  }
  return context;
}
