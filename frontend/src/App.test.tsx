// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import App from "./App";

// Chart sizing is browser-specific; routing tests exercise the real pages/filters.
vi.mock("./components/TrendChart", () => ({
  TrendChart: () => <div>Daily trend chart</div>,
}));
vi.mock("./components/HealthStatus", () => ({
  HealthStatus: () => <span>API connected</span>,
}));

beforeEach(() => {
  window.history.replaceState({}, "", "/");
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  vi.stubGlobal("scrollTo", vi.fn());
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string) => {
      if (path === "/api/campaigns")
        return new Response(
          JSON.stringify({
            campaigns: [
              { id: "meadow-launch", name: "Meadow", currency: "USD" },
              { id: "atlas-evergreen", name: "Atlas", currency: "USD" },
            ],
          }),
        );
      return new Response(
        JSON.stringify({
          days_with_data: 15,
          totals: {
            impressions: 10000,
            clicks: 200,
            spend: 100,
            purchases: 20,
            attributed_revenue: 1000,
          },
          kpis: { ctr: 0.02, purchase_conversion_rate: 0.1, cpa: 5, roas: 10 },
          daily: [],
          notes: [],
        }),
      );
    }),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("page navigation", () => {
  it("opens a concise homepage without loading comparison APIs", async () => {
    render(<App />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
      "Every change",
    );
    expect(
      screen
        .getByRole("link", { name: "Start comparing" })
        .getAttribute("href"),
    ).toBe("/compare");
    expect(
      screen.getByRole("link", { name: "Home" }).getAttribute("aria-current"),
    ).toBe("page");
    expect(screen.queryByLabelText("Comparison filters")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Investigate changes" }),
    ).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps selections between comparison and investigation, without stacking pages", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("link", { name: "Start comparing" }));
    await screen.findByRole("heading", { name: "See what changed." });
    await screen.findByRole("option", { name: "Atlas" });
    fireEvent.change(screen.getByRole("combobox", { name: /^Campaign/ }), {
      target: { value: "atlas-evergreen" },
    });
    fireEvent.change(screen.getByLabelText("Baseline start date"), {
      target: { value: "2026-11-02" },
    });
    fireEvent.click(
      await screen.findByRole("link", {
        name: "Investigate this comparison →",
      }),
    );
    await screen.findByRole("heading", {
      level: 1,
      name: "Follow the evidence.",
    });
    expect(window.location.pathname).toBe("/investigate");
    expect(screen.getByText("atlas-evergreen")).toBeTruthy();
    expect(screen.queryByLabelText("Comparison filters")).toBeNull();
    expect(screen.queryByText("Daily trend chart")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Investigate changes" }),
    ).toBeTruthy();
    expect(
      vi
        .mocked(fetch)
        .mock.calls.some(([path]) => path === "/api/investigations"),
    ).toBe(false);
    fireEvent.click(screen.getByRole("link", { name: "Edit comparison" }));
    await screen.findByRole("heading", { name: "See what changed." });
    await waitFor(() =>
      expect(
        (
          screen.getByRole("combobox", {
            name: /^Campaign/,
          }) as HTMLSelectElement
        ).value,
      ).toBe("atlas-evergreen"),
    );
    expect(
      (screen.getByLabelText("Baseline start date") as HTMLInputElement).value,
    ).toBe("2026-11-02");
    expect(
      screen.queryByRole("button", { name: "Investigate changes" }),
    ).toBeNull();
  });

  it("supports directly opening investigation and recovering from unknown routes", async () => {
    window.history.replaceState({}, "", "/investigate");
    const view = render(<App />);
    await screen.findByRole("heading", {
      level: 1,
      name: "Follow the evidence.",
    });
    expect(screen.getByText("meadow-launch")).toBeTruthy();
    view.unmount();
    window.history.replaceState({}, "", "/unknown");
    render(<App />);
    expect(
      screen.getByRole("heading", { name: "Page not found" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: "Return home" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain(
      "Every change",
    );
  });
});
