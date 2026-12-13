export type Campaign = { id: string; name: string; currency: string };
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
  date: string;
  title: string;
  note_id: string;
  text: string;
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
