"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDatabase } from "@/features/database/DatabaseProvider";
import { useShell } from "@/features/shell/ShellProvider";
import { useCart } from "@/features/cart/hooks/useCart";
import { useLocale } from "@/features/locale/LocaleProvider";
import { Navbar } from "./Navbar";
import { Sidebar } from "./Sidebar";
import { BarcodeModal } from "@/features/scanner/components/BarcodeModal";
import { Button } from "@/components/ui/button";
import styles from "./pos-shell.module.css";

/**
 * Application shell shared by all register routes. Owns global shortcuts,
 * database readiness gating, and the persistent navigation chrome.
 */
export function PosShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { status, error, retry } = useDatabase();
  const { isScannerOpen, closeScanner, openScanner, closeMobileSidebar } = useShell();
  const { clear } = useCart();
  const { t } = useLocale();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "F2") {
        event.preventDefault();
        clear();
        router.push("/");
        closeMobileSidebar();
      } else if (event.key === "F4") {
        event.preventDefault();
        openScanner();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [clear, router, openScanner, closeMobileSidebar]);

  if (status === "initializing") {
    return (
      <div className={styles["status-screen"]}>
        <div className={styles["status-card"]}>
          <div className={styles["spinner"]} />
          <h1 className={styles["status-title"]}>{t.settings.pwa_title}</h1>
          <p className={styles["status-text"]}>Preparing local catalog…</p>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className={styles["status-screen"]}>
        <div className={styles["status-card"]}>
          <h1 className={styles["status-title"]}>Local storage unavailable</h1>
          <p className={`${styles["status-text"]} ${styles["status-error"]}`}>
            {error ?? "The local database could not be opened."}
          </p>
          <Button type="button" shape="pill" onClick={retry}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles["root"]}>
      <Navbar />
      <div className={styles["body"]}>
        <Sidebar />
        <main className={styles["main"]}>{children}</main>
      </div>
      <BarcodeModal isOpen={isScannerOpen} onClose={closeScanner} />
    </div>
  );
}
