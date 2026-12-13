import { motion } from "framer-motion";
import { SpotlightCard } from "./ui/SpotlightCard";
import type { KPIKey, KPIs } from "../types/metrics";
const definitions: {
  key: KPIKey;
  label: string;
  format: "percent" | "money" | "multiple";
}[] = [
  { key: "ctr", label: "Click-through rate", format: "percent" },
  {
    key: "purchase_conversion_rate",
    label: "Purchase conversion",
    format: "percent",
  },
  { key: "cpa", label: "Cost per purchase", format: "money" },
  { key: "roas", label: "Return on ad spend", format: "multiple" },
];
export function KPIComparison({
  baseline,
  comparison,
}: {
  baseline: KPIs;
  comparison: KPIs;
}) {
  return (
    <section
      aria-label="KPI comparison"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {definitions.map(({ key, label, format }, index) => {
        const before = baseline[key],
          after = comparison[key];
        const display = (value: number | null) =>
          value === null
            ? "Unavailable"
            : format === "percent"
              ? `${(value * 100).toFixed(2)}%`
              : format === "money"
                ? `$${value.toFixed(2)}`
                : `${value.toFixed(2)}×`;
        const delta =
          before === null || after === null || before === 0
            ? null
            : ((after - before) / before) * 100;
        return (
          <motion.div
            key={key}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.06 }}
          >
            <SpotlightCard className="h-full p-5">
              <h3 className="text-sm text-[var(--muted)]">{label}</h3>
              <p className="my-4 text-3xl font-semibold tracking-tight">
                {display(after)}
              </p>
              <p className="text-xs text-[var(--muted)]">
                Baseline {display(before)}
              </p>
              <p className="mt-3 text-sm font-medium">
                {delta === null
                  ? "Change unavailable"
                  : `${delta > 0 ? "+" : ""}${delta.toFixed(1)}% vs baseline`}
              </p>
            </SpotlightCard>
          </motion.div>
        );
      })}
    </section>
  );
}
