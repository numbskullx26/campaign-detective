import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, BookOpen, Search } from "lucide-react";
import { useInvestigation } from "../hooks/useInvestigation";
import type { InvestigationSelection } from "../types/investigation";
import type { CampaignNote, KPIKey } from "../types/metrics";
import { EvidenceNoteDialog } from "./EvidenceNoteDialog";

const metrics: { key: KPIKey; label: string }[] = [
  { key: "ctr", label: "CTR" },
  { key: "purchase_conversion_rate", label: "Purchase conversion" },
  { key: "roas", label: "ROAS" },
];
function format(value: number | null, key: KPIKey) {
  if (value === null) return "Unavailable";
  return key === "roas"
    ? `${value.toFixed(2)}×`
    : `${(value * 100).toFixed(2)}%`;
}

/** Compact comparison context; full reasoning and alternatives live on /investigate. */
export function ComparisonInvestigation(selection: InvestigationSelection) {
  const { phase, result, error, investigate } = useInvestigation(selection);
  const [openedNote, setOpenedNote] = useState<CampaignNote | null>(null);
  return (
    <section
      className="spotlight-card p-5 sm:p-6"
      aria-labelledby="comparison-investigation-title"
      aria-busy={phase === "loading"}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">A little context</p>
          <h2
            id="comparison-investigation-title"
            className="mt-2 text-xl font-semibold"
          >
            What might explain the change?
          </h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Compare the facts with evidence-backed hypotheses.
          </p>
        </div>
        <button
          type="button"
          disabled={phase === "loading"}
          onClick={() => void investigate()}
          className="primary-button inline-flex items-center gap-2 disabled:cursor-wait disabled:opacity-60"
        >
          <Search size={15} />
          {phase === "loading"
            ? "Investigating…"
            : phase === "error"
              ? "Retry explanation"
              : result
                ? "Refresh explanation"
                : "Explain this comparison"}
        </button>
      </div>
      <p
        role="status"
        aria-live="polite"
        className="mt-3 text-sm text-[var(--muted)]"
      >
        {phase === "loading"
          ? "Reviewing the selected periods and notes…"
          : phase === "idle"
            ? "Run an explanation for these campaign and date selections."
            : phase === "success"
              ? "Explanation ready."
              : ""}
      </p>
      {error && (
        <p role="alert" className="mt-4 text-sm">
          Could not load explanation: {error}
        </p>
      )}
      {result && (
        <div className="mt-5 space-y-5">
          <p className="rounded-xl bg-[var(--inset)] p-4 text-sm leading-6">
            <span className="font-semibold">Summary: </span>
            {result.summary}
          </p>
          <div className="grid gap-5 lg:grid-cols-2">
            <section
              aria-labelledby="comparison-facts-title"
              className="rounded-xl border border-[var(--border)] p-4"
            >
              <h3 id="comparison-facts-title" className="text-sm font-semibold">
                Observed facts
              </h3>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Measured from campaign totals, not causal claims.
              </p>
              <ul className="mt-4 space-y-4">
                {metrics.map(({ key, label }) => {
                  const delta = result.changes.kpis[key].relative_percent;
                  return (
                    <li key={key} className="text-sm">
                      <p className="font-medium">
                        {label}: {format(result.baseline.kpis[key], key)} →{" "}
                        {format(result.comparison.kpis[key], key)}
                      </p>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {delta === null
                          ? "Relative change unavailable"
                          : delta === 0
                            ? "Unchanged from baseline"
                            : `${Math.abs(delta).toFixed(1)}% ${delta < 0 ? "decline" : "increase"} relative to baseline`}
                      </p>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-4 text-xs text-[var(--muted)]">
                Coverage: {result.baseline.days_with_data}/
                {result.baseline.requested_days} baseline days ·{" "}
                {result.comparison.days_with_data}/
                {result.comparison.requested_days} comparison days
              </p>
            </section>
            <section
              aria-labelledby="comparison-hypotheses-title"
              className="rounded-xl border border-[var(--border)] p-4"
            >
              <h3
                id="comparison-hypotheses-title"
                className="text-sm font-semibold"
              >
                Plausible hypotheses
              </h3>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Possible contributors, not proven causes.
              </p>
              {result.contributors.length === 0 ? (
                <p className="mt-4 text-sm text-[var(--muted)]">
                  No hypothesis is supported by the current rules and selected
                  evidence.
                </p>
              ) : (
                result.contributors.map((contributor) => (
                  <article
                    key={
                      contributor.rule_id +
                      contributor.citations
                        .map((citation) => citation.note_id)
                        .join("-")
                    }
                    className="mt-4"
                  >
                    <h4 className="text-sm font-medium">{contributor.title}</h4>
                    <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                      {contributor.explanation}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {contributor.citations.map((citation) => {
                        const note = result.notes.find(
                          (note) =>
                            note.note_id === citation.note_id &&
                            note.source_reference === citation.source_reference,
                        );
                        return note ? (
                          <button
                            key={citation.note_id}
                            type="button"
                            aria-haspopup="dialog"
                            onClick={() => setOpenedNote(note)}
                            className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-2 py-1 text-xs text-[var(--accent)] underline"
                          >
                            <BookOpen size={12} />
                            Open note: {citation.note_id}
                          </button>
                        ) : (
                          <span
                            key={citation.note_id}
                            className="text-xs text-[var(--muted)]"
                          >
                            Source note unavailable
                          </span>
                        );
                      })}
                    </div>
                    <p className="mt-3 text-xs leading-5 text-[var(--muted)]">
                      {contributor.causal_limit}
                    </p>
                  </article>
                ))
              )}
            </section>
          </div>
          <details className="rounded-xl bg-[var(--inset)] p-4">
            <summary className="cursor-pointer text-sm font-semibold">
              Limitations ({result.limitations.length})
            </summary>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-6 text-[var(--muted)]">
              {result.limitations.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </details>
        </div>
      )}
      <Link
        to="/investigate"
        className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-[var(--accent)]"
      >
        Open full investigation <ArrowUpRight size={15} />
      </Link>
      {openedNote && (
        <EvidenceNoteDialog
          note={openedNote}
          onClose={() => setOpenedNote(null)}
        />
      )}
    </section>
  );
}
