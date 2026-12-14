import type { Campaign, Period } from "../types/metrics";
type Props = {
  campaigns: Campaign[];
  campaignId: string;
  onCampaign: (campaign: Campaign) => void;
  baseline: Period;
  comparison: Period;
  onBaseline: (period: Period) => void;
  onComparison: (period: Period) => void;
};
export function ComparisonFilters({
  campaigns,
  campaignId,
  onCampaign,
  baseline,
  comparison,
  onBaseline,
  onComparison,
}: Props) {
  const range = campaigns.find((c) => c.id === campaignId)?.data_range;
  return (
    <section
      className="spotlight-card grid gap-6 p-6 lg:grid-cols-[1fr_1fr_1fr]"
      aria-label="Comparison filters"
    >
      <label className="text-sm font-medium">
        Campaign
        <select
          className="filter-input mt-3"
          value={campaignId}
          onChange={(event) => {
            const campaign = campaigns.find(
              (item) => item.id === event.target.value,
            );
            if (campaign) onCampaign(campaign);
          }}
        >
          {campaigns.map((campaign) => (
            <option key={campaign.id} value={campaign.id}>
              {campaign.dataset_name ? campaign.dataset_name + " · " : ""}
              {campaign.name}
            </option>
          ))}
        </select>
        <span className="mt-2 block text-xs text-[var(--muted)]">
          {range && (
            <>
              {range.start} – {range.end} ·{" "}
            </>
          )}
          USD
        </span>
      </label>
      {[
        { label: "Baseline", value: baseline, update: onBaseline },
        { label: "Comparison", value: comparison, update: onComparison },
      ].map(({ label, value, update }) => (
        <fieldset key={label}>
          <legend className="text-sm font-medium">{label} period</legend>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <label className="text-xs text-[var(--muted)]">
              From
              <input
                className="filter-input mt-1"
                type="date"
                aria-label={`${label} start date`}
                value={value.start}
                onChange={(event) =>
                  update({ ...value, start: event.target.value })
                }
              />
            </label>
            <label className="text-xs text-[var(--muted)]">
              Through
              <input
                className="filter-input mt-1"
                type="date"
                aria-label={`${label} end date`}
                value={value.end}
                onChange={(event) =>
                  update({ ...value, end: event.target.value })
                }
              />
            </label>
          </div>
        </fieldset>
      ))}
    </section>
  );
}
