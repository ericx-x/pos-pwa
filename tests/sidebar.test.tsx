import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { POSProvider } from "@/context/pos-context";
import { Sidebar } from "@/components/layout/sidebar";

describe("Sidebar Navigation Component", () => {
  it("renders POS branding and all primary navigation items", () => {
    render(
      <POSProvider>
        <Sidebar />
      </POSProvider>
    );

    expect(screen.getByText("NOCTE POS")).toBeInTheDocument();
    expect(screen.getByText("POS Register")).toBeInTheDocument();
    expect(screen.getByText("Inventory")).toBeInTheDocument();
    expect(screen.getByText("Orders & Sales")).toBeInTheDocument();
    expect(screen.getByText("Customers")).toBeInTheDocument();
    expect(screen.getByText("Reports")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();
  });

  it("handles navigation click to switch views", () => {
    render(
      <POSProvider>
        <Sidebar />
      </POSProvider>
    );

    const inventoryButton = screen.getByText("Inventory").closest("button");
    expect(inventoryButton).toBeInTheDocument();
    if (inventoryButton) {
      fireEvent.click(inventoryButton);
      expect(inventoryButton).toHaveClass("bg-slate-50");
    }
  });
});
