// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  act,
} from "@testing-library/react";
import { InvestigationPanel } from "./InvestigationPanel";
import { ComparisonInvestigation } from "./ComparisonInvestigation";
import type { Investigation } from "../types/investigation";

const selection = {
  campaignId: "meadow-launch",
  baseline: { start: "2026-11-01", end: "2026-11-15" },
  comparison: { start: "2026-11-16", end: "2026-11-30" },
};
const totals = {
  impressions: 300000,
  clicks: 6000,
  spend: 3000,
  purchases: 600,
  attributed_revenue: 30000,
};
const change = { absolute: 0, relative_percent: 0, percentage_points: null };
const fixture: Investigation = {
  rule_version: "1.0",
  campaign_id: selection.campaignId,
  baseline: {
    start_date: selection.baseline.start,
    end_date: selection.baseline.end,
    requested_days: 15,
    days_with_data: 15,
    totals,
    kpis: { ctr: 0.02, purchase_conversion_rate: 0.1, cpa: 5, roas: 10 },
  },
  comparison: {
    start_date: selection.comparison.start,
    end_date: selection.comparison.end,
    requested_days: 15,
    days_with_data: 15,
    totals: { ...totals, purchases: 300, attributed_revenue: 15000 },
    kpis: { ctr: 0.02, purchase_conversion_rate: 0.05, cpa: 10, roas: 5 },
  },
  changes: {
    totals: {
      impressions: change,
      clicks: change,
      spend: change,
      purchases: { ...change, absolute: -300, relative_percent: -50 },
      attributed_revenue: {
        ...change,
        absolute: -15000,
        relative_percent: -50,
      },
    },
    kpis: {
      ctr: { ...change, percentage_points: 0 },
      purchase_conversion_rate: {
        absolute: -0.05,
        relative_percent: -50,
        percentage_points: -5,
      },
      cpa: { ...change, absolute: 5, relative_percent: 100 },
      roas: { ...change, absolute: -5, relative_percent: -50 },
    },
  },
  summary: "Stable CTR with falling conversion.",
  contributors: [
    {
      rule_id: "landing-page-post-click-decline-v1",
      title: "Landing-page release may have contributed",
      explanation: "Timing does not prove causation.",
      reasoning_steps: [
        "CTR remained stable: 2.00% to 2.00%.",
        "Purchase conversion and ROAS declined.",
        "A live landing-page release occurred at the comparison start.",
      ],
      causal_limit:
        "Campaign-level aggregates cannot prove that the release caused the decline.",
      affected_metrics: ["purchase_conversion_rate"],
      citations: [
        {
          note_id: "release-1",
          source_reference: "fictional:release/1",
          chunk_id: "release-1--release-details",
        },
      ],
    },
  ],
  notes: [
    {
      note_id: "release-1",
      campaign_id: selection.campaignId,
      event_date: "2026-11-16",
      title: "Landing-page v2",
      category: "landing_page_release",
      description: "A new purchase form was released.",
      source_reference: "fictional:release/1",
      live_change: true,
      chunk_id: "release-1--release-details",
      document_title: "Landing-page v2",
      section: "Release details",
      source_path: "demo_notes/release.md",
    },
  ],
  unselected_notes: [],
  limitations: ["Observational data cannot establish causation."],
  alternative_explanations: ["Unverified hypothesis: audience mix changed."],
};
const response = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// jsdom does not implement the native modal-dialog methods.
Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
  configurable: true,
  value: function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  },
});
Object.defineProperty(HTMLDialogElement.prototype, "close", {
  configurable: true,
  value: function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  },
});

describe("dashboard model investigation", () => {
  const note = fixture.notes[0];
  const id = note.chunk_id!;
  const answer = {
    status: "complete",
    baseline: fixture.baseline,
    comparison: fixture.comparison,
    observed_changes: fixture.changes.kpis,
    plausible_contributors: [
      { hypothesis: "The new form may affect completion.", evidence_ids: [id] },
    ],
    evidence: { [id]: note },
    suggested_checks: ["Inspect form abandonment."],
  };

  it("sends the question and opens the exact cited passage", async () => {
    const fetch = vi.fn().mockResolvedValue(response(answer));
    vi.stubGlobal("fetch", fetch);
    render(<ComparisonInvestigation {...selection} />);
    fireEvent.change(screen.getByLabelText(/Investigation question/), {
      target: { value: "Why did conversion fall?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Investigate" }));
    const facts = await screen.findByRole("region", {
      name: "Observed changes",
    });
    expect(facts.textContent).toContain("10.00% → 5.00%");
    expect(facts.textContent).not.toContain(
      answer.plausible_contributors[0].hypothesis,
    );
    expect(
      screen.getByRole("region", { name: "Plausible hypotheses" }).textContent,
    ).toContain(answer.plausible_contributors[0].hypothesis);
    expect(fetch.mock.calls[0][0]).toBe("/api/investigate");
    expect(JSON.parse(fetch.mock.calls[0][1].body).question).toBe(
      "Why did conversion fall?",
    );
    const citation = screen.getByRole("button", {
      name: "Landing-page v2 · Release details",
    });
    citation.focus();
    fireEvent.click(citation);
    const drawer = screen.getByRole("dialog", { name: note.title });
    for (const part of [note.description, note.event_date, id])
      expect(drawer.textContent).toContain(part);
    fireEvent.click(screen.getByRole("button", { name: "Close source note" }));
    expect(document.activeElement).toBe(citation);
  });

  it.each([
    ["model_unavailable", "Ollama is unavailable"],
    ["no_evidence", "No indexed excerpts match"],
    ["invalid_model_response", "invalid explanation or citation"],
  ])("keeps the observations visible for %s", async (status, message) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        response({
          ...answer,
          status,
          plausible_contributors: [],
          suggested_checks: [],
        }),
      ),
    );
    render(<ComparisonInvestigation {...selection} />);
    fireEvent.click(screen.getByRole("button", { name: "Investigate" }));
    expect(
      await screen.findByRole("region", { name: "Observed changes" }),
    ).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain(message);
    expect(screen.getByText("No supported hypothesis to show.")).toBeTruthy();
  });
});

describe("investigation UI", () => {
  it("waits for an explicit click, posts selected filters, and renders cited evidence", async () => {
    const fetch = vi.fn().mockResolvedValue(response(fixture));
    vi.stubGlobal("fetch", fetch);
    render(<InvestigationPanel {...selection} />);
    expect(fetch).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", { name: "Investigate changes" }),
    );
    expect(await screen.findByText(fixture.summary)).toBeTruthy();
    const [path, options] = fetch.mock.calls[0];
    expect(path).toBe("/api/investigations");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({
      campaign_id: selection.campaignId,
      baseline: {
        start_date: selection.baseline.start,
        end_date: selection.baseline.end,
      },
      comparison: {
        start_date: selection.comparison.start,
        end_date: selection.comparison.end,
      },
    });
    expect(screen.getByText("-5.00 pp")).toBeTruthy();
    const citation = screen.getByRole("link", { name: "release-1" });
    expect(citation.getAttribute("href")).toBe("#investigation-note-release-1");
    expect(
      document.getElementById("investigation-note-release-1")?.textContent,
    ).toContain("fictional:release/1");
    expect(screen.getByText(fixture.limitations[0])).toBeTruthy();
    expect(
      screen.getByText(fixture.contributors[0].reasoning_steps[0]),
    ).toBeTruthy();
    expect(screen.getByText(fixture.contributors[0].causal_limit)).toBeTruthy();
    expect(screen.getByText(fixture.alternative_explanations[0])).toBeTruthy();
  });

  it("shows API errors and allows retry", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(response({ detail: "Campaign not found" }, 404))
        .mockResolvedValueOnce(response(fixture)),
    );
    render(<InvestigationPanel {...selection} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Investigate changes" }),
    );
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Campaign not found",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Retry investigation" }),
    );
    expect(await screen.findByText(fixture.summary)).toBeTruthy();
  });

  it("aborts an obsolete selection and never displays its late result", async () => {
    let resolve!: (response: Response) => void;
    const fetch = vi.fn().mockImplementation(
      () =>
        new Promise<Response>((done) => {
          resolve = done;
        }),
    );
    vi.stubGlobal("fetch", fetch);
    const { rerender } = render(
      <InvestigationPanel key="meadow" {...selection} />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Investigate changes" }),
    );
    expect(
      (
        screen.getByRole("button", {
          name: "Investigating…",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    const signal = fetch.mock.calls[0][1].signal;
    rerender(
      <InvestigationPanel
        key="atlas"
        {...selection}
        campaignId="atlas-evergreen"
      />,
    );
    expect(signal.aborted).toBe(true);
    await act(async () => {
      resolve(response(fixture));
    });
    expect(screen.queryByText(fixture.summary)).toBeNull();
    expect(
      screen.getByRole("button", { name: "Investigate changes" }),
    ).toBeTruthy();
  });

  it("renders unavailable changes and no-contributor/no-evidence states", async () => {
    const unavailable = {
      ...fixture,
      contributors: [],
      notes: [],
      alternative_explanations: [],
      changes: {
        ...fixture.changes,
        kpis: {
          ...fixture.changes.kpis,
          ctr: {
            absolute: null,
            relative_percent: null,
            percentage_points: null,
          },
        },
      },
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response(unavailable)));
    render(<InvestigationPanel {...selection} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Investigate changes" }),
    );
    await waitFor(() =>
      expect(screen.getAllByText("Unavailable")).toHaveLength(2),
    );
    expect(
      screen.getByText(
        "No contributor is supported by the current rules and selected evidence.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("No notes match these periods.")).toBeTruthy();
  });
});
