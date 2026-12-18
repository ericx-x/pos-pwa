"use client";

import React from "react";
import { Coffee, Croissant, Utensils, Cookie, LayoutGrid, Package } from "lucide-react";
import { cx } from "@/lib/utils";
import { useCatalog } from "@/features/catalog/hooks/useCatalog";
import styles from "./category-bar.module.css";

/**
 * Maps a category icon key to a Lucide icon.
 */
function CategoryIcon({ name }: { name: string }) {
  const size = 14;
  switch (name) {
    case "Coffee":
      return <Coffee size={size} />;
    case "Croissant":
      return <Croissant size={size} />;
    case "Utensils":
      return <Utensils size={size} />;
    case "Cookie":
      return <Cookie size={size} />;
    case "LayoutGrid":
      return <LayoutGrid size={size} />;
    default:
      return <Package size={size} />;
  }
}

/**
 * Horizontal category selector bound to catalog filters.
 */
export function CategoryBar() {
  const { categories, selectedCategory, setSelectedCategory } = useCatalog();

  return (
    <div className={styles["bar"]}>
      {categories.map((category) => {
        const isSelected = selectedCategory === category.id;

        return (
          <button
            key={category.id}
            type="button"
            onClick={() => setSelectedCategory(category.id)}
            aria-pressed={isSelected}
            className={cx(styles["chip"], isSelected && styles["chip-active"])}
          >
            <span className={styles["icon-wrap"]}>
              <CategoryIcon name={category.iconName} />
            </span>
            <span>{category.name}</span>
            <span className={styles["count"]}>{category.itemCount}</span>
          </button>
        );
      })}
    </div>
  );
}
