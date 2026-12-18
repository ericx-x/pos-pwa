"use client";

import React, { useMemo, useState } from "react";
import { Users, UserPlus, Phone, Mail, Star } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cx, formatCurrency, getErrorMessage } from "@/lib/utils";
import { useCustomers } from "@/features/customers/hooks/useCustomers";
import { useLocale } from "@/features/locale/LocaleProvider";
import { ViewShell } from "@/features/shared/components/ViewShell";
import styles from "./customers-view.module.css";

const TIER_CLASS: Record<string, string> = {
  Gold: styles["tier-gold"],
  Silver: styles["tier-silver"],
  Bronze: styles["tier-bronze"],
};

/**
 * Customer directory with live search and a persisted create-customer dialog.
 */
export function CustomersView() {
  const { customers, status, createCustomer } = useCustomers();
  const { t } = useLocale();

  const [query, setQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return customers;

    return customers.filter(
      (customer) =>
        customer.name.toLowerCase().includes(normalized) ||
        customer.phone.toLowerCase().includes(normalized) ||
        customer.email.toLowerCase().includes(normalized)
    );
  }, [customers, query]);

  const resetForm = () => {
    setName("");
    setPhone("");
    setEmail("");
    setFormError(null);
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!name.trim()) {
      setFormError("Customer name is required.");
      return;
    }

    setIsSaving(true);
    setFormError(null);
    try {
      await createCustomer({
        name: name.trim(),
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
      });
      resetForm();
      setIsDialogOpen(false);
    } catch (err) {
      setFormError(getErrorMessage(err, "Unable to create customer."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ViewShell
      icon={<Users size={20} />}
      title={t.customers.title}
      subtitle={t.customers.subtitle}
      actions={
        <>
          <Input
            placeholder={t.customers.search_placeholder}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            shape="pill"
            className={styles["search"]}
          />
          <Button
            type="button"
            shape="pill"
            onClick={() => {
              resetForm();
              setIsDialogOpen(true);
            }}
            className={styles["new-button"]}
          >
            <UserPlus size={16} />
            {t.customers.new}
          </Button>
        </>
      }
    >
      {filtered.length === 0 ? (
        <div className={styles["empty"]}>
          {status === "loading"
            ? "Loading customers…"
            : "No customers match your search."}
        </div>
      ) : (
        <div className={styles["grid"]}>
          {filtered.map((customer) => (
            <div key={customer.id} className={styles["card"]}>
              <div>
                <div className={styles["card-top"]}>
                  <div className={styles["avatar"]}>
                    {customer.name
                      .split(" ")
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)}
                  </div>
                  <span
                    className={cx(
                      styles["tier"],
                      TIER_CLASS[customer.tier] ?? styles["tier-bronze"]
                    )}
                  >
                    {customer.tier} {t.customers.member}
                  </span>
                </div>

                <div className={styles["details"]}>
                  <h4 className={styles["name"]}>{customer.name}</h4>
                  {customer.phone && (
                    <p className={styles["contact"]}>
                      <Phone size={12} />
                      {customer.phone}
                    </p>
                  )}
                  {customer.email && (
                    <p className={styles["contact"]}>
                      <Mail size={12} />
                      {customer.email}
                    </p>
                  )}
                </div>
              </div>

              <div className={styles["footer"]}>
                <span className={styles["points"]}>
                  <Star size={14} fill="currentColor" />
                  {customer.points} pts
                </span>
                <span className={styles["spent"]}>
                  {formatCurrency(customer.totalSpent)} {t.customers.spent}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className={styles["dialog-content"]}>
          <DialogHeader>
            <DialogTitle className={styles["dialog-title"]}>
              <UserPlus size={18} />
              {t.customers.new}
            </DialogTitle>
            <DialogDescription>
              Add a customer to the local loyalty directory.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} className={styles["form"]}>
            <div className={styles["field"]}>
              <label className={styles["label"]} htmlFor="customer-name">
                Name
              </label>
              <Input
                id="customer-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                shape="pill"
                autoFocus
              />
            </div>

            <div className={styles["field"]}>
              <label className={styles["label"]} htmlFor="customer-phone">
                Phone
              </label>
              <Input
                id="customer-phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                shape="pill"
              />
            </div>

            <div className={styles["field"]}>
              <label className={styles["label"]} htmlFor="customer-email">
                Email
              </label>
              <Input
                id="customer-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                shape="pill"
              />
            </div>

            {formError && (
              <p className={styles["error"]} role="alert">
                {formError}
              </p>
            )}

            <div className={styles["dialog-actions"]}>
              <Button
                type="button"
                variant="outline"
                shape="pill"
                onClick={() => setIsDialogOpen(false)}
                disabled={isSaving}
              >
                {t.checkout.cancel}
              </Button>
              <Button type="submit" shape="pill" disabled={isSaving}>
                {isSaving ? "Saving…" : t.customers.new}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </ViewShell>
  );
}
