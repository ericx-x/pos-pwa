"use client";

import React, { useState } from "react";
import { Folder, Plus, Pencil, Archive, Check, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/utils";
import { useCatalog } from "@/features/catalog/hooks/useCatalog";
import { useLocale } from "@/features/locale/LocaleProvider";
import styles from "./catalog-dialogs.module.css";

interface CategoryManagerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DEFAULT_COLOR = "#4F46E5";

/**
 * Dialog for creating, editing, recoloring, and archiving product categories.
 * Categories referenced by active products cannot be archived.
 */
export function CategoryManagerDialog({
  open,
  onOpenChange,
}: CategoryManagerDialogProps) {
  const {
    categories,
    createCategory,
    updateCategory,
    archiveCategory,
  } = useCatalog();
  const { t } = useLocale();

  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(DEFAULT_COLOR);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState(DEFAULT_COLOR);
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const activeCategories = categories.filter((category) => category.id !== "all");

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!newName.trim()) {
      setError(t.inventory.error_category_name);
      return;
    }

    setBusyId("new");
    setError(null);
    try {
      await createCategory({ name: newName.trim(), color: newColor });
      setNewName("");
      setNewColor(DEFAULT_COLOR);
    } catch (err) {
      setError(getErrorMessage(err, t.inventory.error_category_save));
    } finally {
      setBusyId(null);
    }
  };

  const startEditing = (categoryId: string, name: string, color: string) => {
    setEditingId(categoryId);
    setEditName(name);
    setEditColor(color);
    setConfirmArchiveId(null);
    setError(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditName("");
    setEditColor(DEFAULT_COLOR);
  };

  const handleUpdate = async (categoryId: string) => {
    if (!editName.trim()) {
      setError(t.inventory.error_category_name);
      return;
    }

    setBusyId(categoryId);
    setError(null);
    try {
      await updateCategory(categoryId, {
        name: editName.trim(),
        color: editColor,
      });
      cancelEditing();
    } catch (err) {
      setError(getErrorMessage(err, t.inventory.error_category_save));
    } finally {
      setBusyId(null);
    }
  };

  const handleArchive = async (categoryId: string) => {
    if (confirmArchiveId !== categoryId) {
      setConfirmArchiveId(categoryId);
      setError(null);
      return;
    }

    setBusyId(categoryId);
    setError(null);
    try {
      await archiveCategory(categoryId);
      setConfirmArchiveId(null);
    } catch (err) {
      setError(getErrorMessage(err, t.inventory.error_category_archive));
      setConfirmArchiveId(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={styles["dialog-content"]}>
        <DialogHeader>
          <DialogTitle className={styles["dialog-title"]}>
            <Folder size={18} />
            {t.inventory.categories_title}
          </DialogTitle>
          <DialogDescription>{t.inventory.categories_desc}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleCreate} className={styles["category-form"]}>
          <div className={styles["field"]}>
            <label className={styles["label"]} htmlFor="new-category-name">
              {t.inventory.category_name}
            </label>
            <Input
              id="new-category-name"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              shape="pill"
              autoFocus
            />
          </div>

          <div className={styles["color-field"]}>
            <label className={styles["label"]} htmlFor="new-category-color">
              {t.inventory.category_color}
            </label>
            <input
              id="new-category-color"
              type="color"
              value={newColor}
              onChange={(event) => setNewColor(event.target.value)}
              className={styles["color-input"]}
            />
          </div>

          <Button
            type="submit"
            size="sm"
            shape="pill"
            disabled={busyId === "new"}
          >
            <Plus size={14} />
            {t.inventory.add_category}
          </Button>
        </form>

        {error && (
          <p className={styles["error"]} role="alert">
            {error}
          </p>
        )}

        {activeCategories.length === 0 ? (
          <p className={styles["empty"]}>{t.inventory.categories_empty}</p>
        ) : (
          <div className={styles["category-list"]}>
            {activeCategories.map((category) => {
              const isEditing = editingId === category.id;
              const isConfirming = confirmArchiveId === category.id;
              const isBusy = busyId === category.id;

              return (
                <div key={category.id} className={styles["category-row"]}>
                  {isEditing ? (
                    <div className={styles["category-edit-row"]}>
                      <input
                        type="color"
                        value={editColor}
                        onChange={(event) => setEditColor(event.target.value)}
                        aria-label={t.inventory.category_color}
                        className={styles["color-input"]}
                      />
                      <Input
                        value={editName}
                        onChange={(event) => setEditName(event.target.value)}
                        shape="pill"
                        aria-label={t.inventory.category_name}
                      />
                    </div>
                  ) : (
                    <div className={styles["category-info"]}>
                      <span
                        className={styles["category-swatch"]}
                        style={{ backgroundColor: category.color }}
                      />
                      <div className={styles["category-text"]}>
                        <span className={styles["category-name"]}>
                          {category.name}
                        </span>
                        <span className={styles["category-count"]}>
                          {category.itemCount} {t.inventory.units}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className={styles["category-actions"]}>
                    {isEditing ? (
                      <>
                        <Button
                          type="button"
                          size="iconSm"
                          shape="circle"
                          aria-label={t.inventory.save}
                          disabled={isBusy}
                          onClick={() => void handleUpdate(category.id)}
                        >
                          <Check size={14} />
                        </Button>
                        <Button
                          type="button"
                          size="iconSm"
                          shape="circle"
                          variant="outline"
                          aria-label={t.checkout.cancel}
                          disabled={isBusy}
                          onClick={cancelEditing}
                        >
                          <X size={14} />
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          shape="pill"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() =>
                            startEditing(category.id, category.name, category.color)
                          }
                        >
                          <Pencil size={12} />
                          {t.inventory.edit}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          shape="pill"
                          variant={isConfirming ? "destructive" : "ghost"}
                          disabled={isBusy}
                          onClick={() => void handleArchive(category.id)}
                        >
                          <Archive size={12} />
                          {isConfirming
                            ? t.inventory.confirm_short
                            : t.inventory.archive_short}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className={styles["dialog-actions"]}>
          <div className={styles["action-group"]}>
            <Button
              type="button"
              variant="outline"
              shape="pill"
              onClick={() => onOpenChange(false)}
            >
              {t.inventory.close}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
