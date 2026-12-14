import type { CampaignNote, KPIs, Period, Totals } from "./metrics";

export type InvestigationSelection = {
  campaignId: string;
  baseline: Period;
  comparison: Period;
};
export type MetricChange = {
  absolute: number | null;
  relative_percent: number | null;
  percentage_points: number | null;
};
type PeriodSummary = {
  start_date: string;
  end_date: string;
  requested_days: number;
  days_with_data: number;
  totals: Totals;
  kpis: KPIs;
};
export type Investigation = {
  rule_version: string;
  campaign_id: string;
  baseline: PeriodSummary;
  comparison: PeriodSummary;
  changes: {
    totals: Record<keyof Totals, MetricChange>;
    kpis: Record<keyof KPIs, MetricChange>;
  };
  summary: string;
  notes: CampaignNote[];
  contributors: {
    rule_id: string;
    title: string;
    explanation: string;
    reasoning_steps: string[];
    causal_limit: string;
    affected_metrics: string[];
    citations: {
      note_id: string;
      source_reference: string;
      chunk_id?: string | null;
    }[];
  }[];
  unselected_notes: { note_id: string; reason: string }[];
  limitations: string[];
  alternative_explanations: string[];
  evidence_query?: string;
  retrieved_chunk_ids?: string[];
};

export type ModelInvestigation = {
  status:
    | "complete"
    | "insufficient_evidence"
    | "no_evidence"
    | "model_unavailable"
    | "invalid_model_response"
    | "insufficient_data";
  baseline: PeriodSummary;
  comparison: PeriodSummary;
  observed_changes: Record<keyof KPIs, MetricChange>;
  plausible_contributors: { hypothesis: string; evidence_ids: string[] }[];
  suggested_checks: string[];
  evidence: Record<string, CampaignNote>;
};
