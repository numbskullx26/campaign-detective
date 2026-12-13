import { createContext, useContext, useState, type ReactNode } from "react";
import type { Period } from "../types/metrics";

export const demoBaseline = { start: "2026-11-01", end: "2026-11-15" };
export const demoComparison = { start: "2026-11-16", end: "2026-11-30" };
type Selection = { campaignId: string; baseline: Period; comparison: Period };
const demo: Selection = {
  campaignId: "meadow-launch",
  baseline: demoBaseline,
  comparison: demoComparison,
};
type ComparisonContextValue = Selection & {
  setCampaignId: (value: string) => void;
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
        setCampaignId: (campaignId) =>
          setSelection((value) => ({ ...value, campaignId })),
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
