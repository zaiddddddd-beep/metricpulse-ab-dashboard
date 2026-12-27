import React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "@/components/ThemeProvider";
import { MetricPulseDashboard } from "@/components/MetricPulseDashboard";

function renderDashboard() {
  return render(
    <ThemeProvider>
      <MetricPulseDashboard />
    </ThemeProvider>
  );
}

describe("MetricPulseDashboard interactive flows", () => {
  it("recalculates KPI values when switching date ranges and channels", () => {
    renderDashboard();

    const revenueValue = screen.getByTestId("kpi-value-revenue");
    const initial30dRevenue = revenueValue.textContent;

    // Switch to 90D -> revenue should change
    fireEvent.click(screen.getByRole("button", { name: "90D" }));
    const revenue90d = revenueValue.textContent;
    expect(revenue90d).not.toBe(initial30dRevenue);

    // Filter by Meta Ads -> revenue should narrow
    fireEvent.click(screen.getByRole("button", { name: "Meta Ads" }));
    const revenueMeta90d = revenueValue.textContent;
    expect(revenueMeta90d).not.toBe(revenue90d);
  });

  it("updates experiment status, traffic split, and live preview conversion counters", () => {
    renderDashboard();

    // Change first experiment status to Paused
    const statusSelect = screen.getByLabelText("Status for Checkout Trust Badges");
    fireEvent.change(statusSelect, { target: { value: "Paused" } });
    expect(screen.getByTestId("experiment-status-badge-exp-checkout-trust")).toHaveTextContent(
      "Paused"
    );

    // Adjust traffic split slider
    const slider = screen.getByLabelText("Traffic split for Checkout Trust Badges");
    fireEvent.change(slider, { target: { value: "75" } });
    expect(screen.getByText("A 25% / B 75%")).toBeInTheDocument();

    // Variant B preview shows trust badges; switching to Variant A hides them
    expect(screen.getByTestId("preview-trust-badges")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Variant A" }));
    expect(screen.queryByTestId("preview-trust-badges")).not.toBeInTheDocument();

    // Switch back to Variant B and simulate conversion
    fireEvent.click(screen.getByRole("button", { name: "Variant B" }));
    const beforeCounter = screen.getByText(/358 \/ 6,385/);
    expect(beforeCounter).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("simulate-conversion-btn"));
    expect(screen.getByText(/359 \/ 6,386/)).toBeInTheDocument();
  });

  it("filters campaigns by search query and triggers CSV export", () => {
    renderDashboard();

    const searchInput = screen.getByLabelText("Search campaigns");
    fireEvent.change(searchInput, { target: { value: "Brand Search" } });

    expect(screen.getByText("Q2 Brand Search — Exact Match")).toBeInTheDocument();
    expect(screen.queryByText("US Lookalike 1% — Trial Conversion")).not.toBeInTheDocument();

    // Mock URL.createObjectURL, revokeObjectURL, and anchor click for CSV download
    const createObjectUrlSpy = vi.fn(() => "blob:mock-csv");
    const revokeObjectUrlSpy = vi.fn();
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    Object.defineProperty(URL, "createObjectURL", {
      value: createObjectUrlSpy,
      writable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: revokeObjectUrlSpy,
      writable: true,
    });

    fireEvent.click(screen.getByRole("button", { name: /Export CSV/i }));
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith("blob:mock-csv");
    anchorClickSpy.mockRestore();
  });

  it("persists dark/light mode toggle to localStorage", () => {
    renderDashboard();

    const toggleBtn = screen.getByRole("button", {
      name: /Switch to (light|dark) mode/i,
    });
    fireEvent.click(toggleBtn);

    const stored = window.localStorage.getItem("metricpulse-theme");
    expect(stored === "light" || stored === "dark").toBe(true);
  });
});
