import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { getJSON } from "../lib/api";
import type { Campaign, Metrics, Period } from "../types/metrics";
import { Link } from "react-router-dom";
import { useComparison } from "../context/ComparisonContext";
import { ComparisonFilters } from "./ComparisonFilters";
import { KPIComparison } from "./KPIComparison";
import { TrendChart } from "./TrendChart";
import { HealthStatus } from "./HealthStatus";
import { ComparisonInvestigation } from "./ComparisonInvestigation";
export function CampaignDashboard() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const {
    campaignId,
    setCampaignId,
    baseline,
    setBaseline,
    comparison,
    setComparison,
    loadDemo,
  } = useComparison();
  const [result, setResult] = useState<{
    baseline: Metrics;
    comparison: Metrics;
  } | null>(null);
  const [error, setError] = useState("");
  const [campaignError, setCampaignError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setCampaignError("");
    getJSON<{ campaigns: Campaign[] }>("/api/campaigns", controller.signal)
      .then((data) => setCampaigns(data.campaigns))
      .catch((error) => {
        if (!controller.signal.aborted) setCampaignError(error.message);
      });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError("");
    setLoading(true);
    if (
      !baseline.start ||
      !baseline.end ||
      !comparison.start ||
      !comparison.end ||
      baseline.start > baseline.end ||
      comparison.start > comparison.end
    ) {
      setError("Choose valid start and end dates for both periods.");
      setLoading(false);
      return () => controller.abort();
    }
    const load = (period: Period) =>
      getJSON<Metrics>(
        `/api/metrics?${new URLSearchParams({ campaign_id: campaignId, start_date: period.start, end_date: period.end })}`,
        controller.signal,
      );
    Promise.all([load(baseline), load(comparison)])
      .then(([before, after]) => {
        if (!controller.signal.aborted)
          setResult({ baseline: before, comparison: after });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [campaignId, baseline, comparison, attempt]);
  return (
    <div id="comparison" className="space-y-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">01 / Comparison</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
            See what changed.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-[var(--muted)]">
            Compare two periods of fictional campaign data. Start with the
            landing-page demo to see stable engagement and a changing purchase
            funnel.
          </p>
        </div>
        <button
          className="primary-button inline-flex items-center gap-2"
          type="button"
          onClick={loadDemo}
        >
          <Sparkles size={16} /> Load demo
        </button>
      </div>
      <HealthStatus />
      {campaignError && (
        <p role="alert">Could not load campaigns: {campaignError}</p>
      )}
      <ComparisonFilters
        campaigns={campaigns}
        campaignId={campaignId}
        onCampaign={setCampaignId}
        baseline={baseline}
        comparison={comparison}
        onBaseline={setBaseline}
        onComparison={setComparison}
      />
      {loading && <p role="status">Loading campaign metrics…</p>}
      {error && <p role="alert">{error}</p>}
      {(error || campaignError) && (
        <button
          className="primary-button"
          onClick={() => setAttempt((value) => value + 1)}
        >
          Retry requests
        </button>
      )}
      {result && (
        <>
          <p className="text-xs text-[var(--muted)]">
            Inclusive dates · {result.baseline.days_with_data} baseline days /{" "}
            {result.comparison.days_with_data} comparison days with data ·
            Percentage changes are relative to baseline.
          </p>
          {(!result.baseline.days_with_data ||
            !result.comparison.days_with_data) && (
            <p role="status">
              A selected period has no data. Its KPIs are unavailable.
            </p>
          )}
          <KPIComparison
            baseline={result.baseline.kpis}
            comparison={result.comparison.kpis}
          />
          <ComparisonInvestigation
            key={JSON.stringify([campaignId, baseline, comparison])}
            campaignId={campaignId}
            baseline={baseline}
            comparison={comparison}
          />
          <TrendChart
            baseline={result.baseline}
            comparison={result.comparison}
          />
          <div className="spotlight-card flex flex-wrap items-center justify-between gap-4 p-6">
            <div>
              <h2 className="font-semibold">Rule-based investigation</h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Review the same periods against the demo rules, including
                their reasoning, limitations, and alternative explanations.
              </p>
            </div>
            <Link to="/investigate" className="primary-button">
              Investigate this comparison →
            </Link>
          </div>
          <section
            className="spotlight-card overflow-x-auto p-6"
            aria-label="Underlying period totals"
          >
            <h2 className="mb-4 font-semibold">Underlying totals · USD</h2>
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="p-2">Period</th>
                  {[
                    "Impressions",
                    "Clicks",
                    "Spend",
                    "Purchases",
                    "Attributed revenue",
                  ].map((label) => (
                    <th key={label} className="p-2">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(["baseline", "comparison"] as const).map((period) => (
                  <tr key={period} className="border-t border-[var(--border)]">
                    <th className="p-2 capitalize">{period}</th>
                    {(
                      [
                        "impressions",
                        "clicks",
                        "spend",
                        "purchases",
                        "attributed_revenue",
                      ] as const
                    ).map((field) => (
                      <td key={field} className="p-2">
                        {result[period].totals[field].toLocaleString("en-US")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
