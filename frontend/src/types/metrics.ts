export type Campaign = {
  id: string;
  name: string;
  currency: string;
  dataset_id: string;
  dataset_name: string;
  source_campaign_id: string;
  data_range: Period;
};
export type Period = { start: string; end: string };
export type KPIKey = "ctr" | "purchase_conversion_rate" | "cpa" | "roas";
export type KPIs = Record<KPIKey, number | null>;
export type Totals = {
  impressions: number;
  clicks: number;
  spend: number;
  purchases: number;
  attributed_revenue: number;
};
export type CampaignNote = {
  event_date: string;
  title: string;
  note_id: string;
  campaign_id: string;
  category:
    | "general"
    | "landing_page_release"
    | "creative_change"
    | "budget_adjustment"
    | "promotion"
    | "tracking_incident"
    | "experiment";
  description: string;
  source_reference: string;
  live_change: boolean;
  chunk_id?: string | null;
  document_title?: string | null;
  section?: string | null;
  source_path?: string | null;
};
export type Metrics = {
  campaign_id: string;
  start_date: string;
  end_date: string;
  days_with_data: number;
  totals: Totals;
  kpis: KPIs;
  daily: (Totals & { date: string; campaign_id: string; kpis: KPIs })[];
  notes: CampaignNote[];
};
