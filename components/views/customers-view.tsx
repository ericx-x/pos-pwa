"use client";

import React, { useState } from "react";
import { Users, UserPlus, Phone, Mail, Star, Search } from "lucide-react";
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
 */
export function CustomersView() {
  const [query, setQuery] = useState<string>("");

  const filtered = MOCK_CUSTOMERS.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.phone.includes(query) ||
      c.email.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="flex flex-1 flex-col p-4 sm:p-6 overflow-y-auto h-[calc(100vh-4rem)] space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-[50%] bg-primary/10 text-primary">
              <Users className="h-5 w-5" />
            </span>
            Customer & Loyalty Club
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Quick lookup for loyalty points, store credit, and customer discounts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Input
            placeholder="Search customer by name or phone..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            shape="pill"
            className="w-full sm:w-64 text-xs"
          />
          <Button shape="pill" className="text-xs font-bold gap-1.5 shrink-0">
            <UserPlus className="h-4 w-4" />
            New
          </Button>
        </div>
      </div>

      {/* Customer List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {filtered.map((cust) => (
          <div
            key={cust.id}
            className="rounded-3xl bg-white border-none shadow-sm p-5 space-y-3  hover:shadow-md transition-all duration-200 ease-in flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-[50%] bg-primary/10 text-primary font-bold text-sm">
                  {cust.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")}
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold border ${
                    cust.tier === "Gold"
                      ? "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300"
                      : cust.tier === "Silver"
                      ? "bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200"
                      : "bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300"
                  }`}
                >
                  {cust.tier} Member
                </span>
              </div>

              <div>
                <h4 className="text-sm font-bold text-foreground">
                  {cust.name}
                </h4>
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <Phone className="h-3 w-3" />
                  {cust.phone}
                </p>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Mail className="h-3 w-3" />
                  {cust.email}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-border/60 flex items-center justify-between">
              <div className="flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                <Star className="h-3.5 w-3.5 fill-current" />
                <span>{cust.points} pts</span>
              </div>
              <span className="text-xs font-mono font-medium text-muted-foreground">
                ${cust.totalSpent.toFixed(2)} spent
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
