import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { POSProvider } from "@/context/pos-context";
import { Navbar } from "@/components/layout/navbar";

describe("Navbar Component", () => {
  it("renders search input with placeholder and barcode scanner trigger", () => {
    render(
      <POSProvider>
        <Navbar />
      </POSProvider>
    );

    const input = screen.getByPlaceholderText(/search product, sku, or barcode/i);
    expect(input).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "Espresso" } });
    expect(input).toHaveValue("Espresso");
  });

  it("renders online status badge and action triggers", () => {
    render(
      <POSProvider>
        <Navbar />
      </POSProvider>
    );

    expect(screen.getByText("Online")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /scan barcode/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /view held orders/i })).toBeInTheDocument();
  });
});
