"use client";

import React from "react";
import styles from "./view-shell.module.css";

interface ViewShellProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Shared page frame for non-terminal routes: scrolling container, icon title,
 * subtitle, and optional header actions.
 */
export function ViewShell({
  icon,
  title,
  subtitle,
  actions,
  children,
}: ViewShellProps) {
  return (
    <div className={styles["container"]}>
      <div className={styles["header"]}>
        <div className={styles["heading-group"]}>
          <div className={styles["title-row"]}>
            <span className={styles["title-icon"]}>{icon}</span>
            <h2 className={styles["title"]}>{title}</h2>
          </div>
          <p className={styles["subtitle"]}>{subtitle}</p>
        </div>
        {actions && <div className={styles["actions"]}>{actions}</div>}
      </div>
      {children}
    </div>
  );
}
