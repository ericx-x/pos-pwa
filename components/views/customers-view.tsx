"use client";

import React, { useState } from "react";
import { Users, UserPlus, Phone, Mail, Star } from "lucide-react";
import { useLocale } from "@/context/locale-context";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  points: number;
  totalSpent: number;
  tier: "Gold" | "Silver" | "Bronze";
}

const MOCK_CUSTOMERS: Customer[] = [
  {
    id: "cust-1",
    name: "Sophia Martinez",
    phone: "+1 (555) 234-5678",
    email: "sophia.m@example.com",
    points: 420,
    totalSpent: 384.5,
    tier: "Gold",
  },
  {
    id: "cust-2",
    name: "David Chen",
    phone: "+1 (555) 345-6789",
    email: "david.chen@example.com",
    points: 215,
    totalSpent: 195.0,
    tier: "Silver",
  },
  {
    id: "cust-3",
    name: "Emma Wilson",
    phone: "+1 (555) 456-7890",
    email: "emma.w@example.com",
    points: 90,
    totalSpent: 82.5,
    tier: "Bronze",
  },
  {
    id: "cust-4",
    name: "Lucas Garcia",
    phone: "+1 (555) 567-8901",
    email: "lucas.g@example.com",
    points: 560,
    totalSpent: 512.0,
    tier: "Gold",
  },
];

/**
 * Customers & Loyalty Directory View for POS PWA.
 * Refactored to conform to UI/UX guidelines with soft surfaces, pill badges, and refined typography.
 */
export function CustomersView() {
  const { t } = useLocale();
  const [query, setQuery] = useState<string>("");

  const filtered = MOCK_CUSTOMERS.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.phone.includes(query) ||
      c.email.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="flex flex-1 flex-col p-4 sm:p-6 overflow-y-auto h-[calc(100vh-5rem)] space-y-5">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs">
              <Users className="h-5 w-5" />
            </span>
            {t.customers.title}
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            {t.customers.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Input
            placeholder={t.customers.search_placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            shape="pill"
            className="w-full sm:w-64 text-xs bg-white dark:bg-card border border-slate-100 dark:border-border/50 shadow-xs"
          />
          <Button
            shape="pill"
            className="text-xs font-bold gap-1.5 shrink-0 bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 shadow-xs"
          >
            <UserPlus className="h-4 w-4" />
            {t.customers.new}
          </Button>
        </div>
      </div>

      {/* ── Customer List Grid ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {filtered.map((cust) => (
          <div
            key={cust.id}
            className="rounded-[28px] bg-white dark:bg-card border border-slate-100/80 dark:border-border/40 shadow-[0_2px_16px_rgba(0,0,0,0.03)] p-5 space-y-3.5 hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] transition-all duration-200 ease-in-out flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-foreground font-bold text-xs shadow-inner">
                  {cust.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    cust.tier === "Gold"
                      ? "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                      : cust.tier === "Silver"
                      ? "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200"
                      : "bg-orange-50 text-orange-800 dark:bg-orange-950/40 dark:text-orange-300"
                  }`}
                >
                  {cust.tier} {t.customers.member}
                </span>
              </div>

              <div>
                <h4 className="text-sm font-bold text-foreground">
                  {cust.name}
                </h4>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1 font-medium">
                  <Phone className="h-3 w-3 text-muted-foreground/70" />
                  {cust.phone}
                </p>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5 font-medium">
                  <Mail className="h-3 w-3 text-muted-foreground/70" />
                  {cust.email}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-border/40 flex items-center justify-between">
              <div className="flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-400">
                <Star className="h-3.5 w-3.5 fill-current" />
                <span>{cust.points} pts</span>
              </div>
              <span className="text-xs font-mono font-medium text-muted-foreground">
                ${cust.totalSpent.toFixed(2)} {t.customers.spent}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
