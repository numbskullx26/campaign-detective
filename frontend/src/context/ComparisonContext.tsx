import { createContext, useContext, useState, type ReactNode } from "react";
import type { Campaign, Period } from "../types/metrics";

export const demoBaseline = { start: "2026-11-01", end: "2026-11-15" };
export const demoComparison = { start: "2026-11-16", end: "2026-11-30" };
type Selection = {
  campaignId: string;
  campaignLabel?: string;
  baseline: Period;
  comparison: Period;
};
const demo: Selection = {
  campaignId: "meadow-launch",
  baseline: demoBaseline,
  comparison: demoComparison,
};
type ComparisonContextValue = Selection & {
  selectCampaign: (campaign: Campaign) => void;
  setBaseline: (value: Period) => void;
  setComparison: (value: Period) => void;
  loadDemo: () => void;
};
const ComparisonContext = createContext<ComparisonContextValue | null>(null);

export function ComparisonProvider({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<Selection>(demo);
  return (
    <ComparisonContext.Provider
      value={{
        ...selection,
        selectCampaign: (campaign) => {
          const range = campaign.data_range;
          const campaignLabel =
            campaign.dataset_id && campaign.dataset_id !== "demo"
              ? campaign.dataset_name + " · " + campaign.name
              : campaign.id;
          if (!range) {
            setSelection((value) => ({
              ...value,
              campaignId: campaign.id,
              campaignLabel,
            }));
            return;
          }
          const day = 86400000;
          const first = Date.parse(range.start),
            last = Date.parse(range.end);
          const middle = first + Math.floor((last - first) / day / 2) * day;
          const iso = (time: number) =>
            new Date(time).toISOString().slice(0, 10);
          setSelection({
            campaignId: campaign.id,
            campaignLabel,
            baseline: { start: range.start, end: iso(middle) },
            comparison: {
              start: iso(Math.min(last, middle + day)),
              end: range.end,
            },
          });
        },
        setBaseline: (baseline) =>
          setSelection((value) => ({ ...value, baseline })),
        setComparison: (comparison) =>
          setSelection((value) => ({ ...value, comparison })),
        loadDemo: () =>
          setSelection({
            ...demo,
            baseline: { ...demoBaseline },
            comparison: { ...demoComparison },
          }),
      }}
    >
      {children}
    </ComparisonContext.Provider>
  );
}
export function useComparison() {
  const value = useContext(ComparisonContext);
  if (!value) throw new Error("useComparison requires ComparisonProvider");
  return value;
}
