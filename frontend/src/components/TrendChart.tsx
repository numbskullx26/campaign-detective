import { useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { KPIKey, Metrics } from "../types/metrics";
const options: { key: KPIKey; label: string }[] = [
  { key: "ctr", label: "CTR" },
  { key: "purchase_conversion_rate", label: "Purchase conversion rate" },
  { key: "cpa", label: "CPA (USD)" },
  { key: "roas", label: "ROAS" },
];
export function TrendChart({
  baseline,
  comparison,
}: {
  baseline: Metrics;
  comparison: Metrics;
}) {
  const [metric, setMetric] = useState<KPIKey>("purchase_conversion_rate");
  const percentage = metric === "ctr" || metric === "purchase_conversion_rate";
  const rows = new Map<
    string,
    { date: string; baseline?: number | null; comparison?: number | null }
  >();
  for (const [period, data] of [
    ["baseline", baseline],
    ["comparison", comparison],
  ] as const) {
    for (const day of data.daily) {
      const value = day.kpis[metric];
      rows.set(day.date, {
        ...rows.get(day.date),
        date: day.date,
        [period]: value === null ? null : value * (percentage ? 100 : 1),
      });
    }
  }
  const data = [...rows.values()].sort((a, b) => a.date.localeCompare(b.date));
  const notes = [...baseline.notes, ...comparison.notes].filter(
    (note, index, all) =>
      all.findIndex((other) => other.note_id === note.note_id) === index,
  );
  return (
    <section
      className="spotlight-card p-4 sm:p-6"
      aria-labelledby="trend-title"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="trend-title" className="text-lg font-semibold">
            The daily picture
          </h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Actual dates · gaps have no seeded data · null values are
            unavailable
          </p>
        </div>
        <label className="text-xs">
          Trend metric
          <select
            className="filter-input mt-1"
            value={metric}
            onChange={(event) => setMetric(event.target.value as KPIKey)}
          >
            {options.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div
        className="h-72 w-full"
        role="img"
        aria-label={`${options.find((option) => option.key === metric)?.label} daily trend; baseline and comparison periods`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 24, right: 20, bottom: 10, left: 0 }}
          >
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickFormatter={(value) => value.slice(5)}
              stroke="var(--muted)"
              fontSize={11}
              minTickGap={30}
            />
            <YAxis
              stroke="var(--muted)"
              fontSize={11}
              tickFormatter={(value) =>
                `${value}${percentage ? "%" : metric === "roas" ? "×" : ""}`
              }
            />
            <Tooltip
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 12,
                color: "var(--text)",
              }}
              formatter={(value) =>
                typeof value === "number"
                  ? `${value.toFixed(2)}${percentage ? "%" : metric === "roas" ? "×" : " USD"}`
                  : "Unavailable"
              }
            />
            <Legend />
            <Line
              name="Baseline"
              dataKey="baseline"
              stroke="var(--accent)"
              strokeWidth={3}
              dot={{ r: 3 }}
              isAnimationActive={false}
            />
            <Line
              name="Comparison"
              dataKey="comparison"
              stroke="#cf8654"
              strokeWidth={3}
              dot={{ r: 3 }}
              isAnimationActive={false}
            />
            {notes.map((note) => (
              <ReferenceLine
                key={note.note_id}
                x={note.event_date}
                stroke="var(--muted)"
                strokeDasharray="4 4"
                label={{
                  value: note.category.replaceAll("_", " "),
                  fill: "var(--muted)",
                  position: "top",
                  fontSize: 11,
                }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {notes.length > 0 && (
        <p className="mt-5 text-xs text-[var(--muted)]">
          Campaign notes for the selected periods · events are context, not
          confirmed contributors. All sources are fictional seed references.
        </p>
      )}
      {notes.map((note) => (
        <aside
          key={note.note_id}
          id={note.note_id}
          className="mt-5 rounded-xl bg-[var(--inset)] p-4 text-sm"
        >
          <p className="font-medium">
            {note.title} · {note.event_date}
          </p>
          <p className="mt-2 leading-6 text-[var(--muted)]">
            {note.description}{" "}
            <a className="underline" href={`#${note.note_id}`}>
              [{note.note_id}]
            </a>
          </p>
          <p className="mt-2 break-words text-xs text-[var(--muted)]">
            {note.category.replaceAll("_", " ")} · Source:{" "}
            {note.source_reference}
          </p>
        </aside>
      ))}
    </section>
  );
}
