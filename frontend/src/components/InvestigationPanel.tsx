import { Search, LoaderCircle, BookOpen } from "lucide-react";
import { useInvestigation } from "../hooks/useInvestigation";
import type {
  InvestigationSelection,
  MetricChange,
} from "../types/investigation";

const labels = {
  ctr: "CTR",
  purchase_conversion_rate: "Purchase conversion",
  cpa: "CPA",
  roas: "ROAS",
};
const signed = (value: number) => `${value > 0 ? "+" : ""}${value.toFixed(2)}`;
function absolute(change: MetricChange, key: string) {
  if (change.absolute === null) return "Unavailable";
  if (change.percentage_points !== null)
    return `${signed(change.percentage_points)} pp`;
  return `${signed(change.absolute)}${key === "cpa" ? " USD" : "×"}`;
}

export function InvestigationPanel(selection: InvestigationSelection) {
  const { phase, result, error, investigate } = useInvestigation(selection);
  return (
    <section
      className="spotlight-card p-5 sm:p-7"
      aria-labelledby="investigation-title"
      aria-busy={phase === "loading"}
    >
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="eyebrow">From numbers to context</p>
          <h2 id="investigation-title" className="mt-2 text-xl font-semibold">
            Investigate this comparison
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--muted)]">
            Run the deterministic rules on your selected periods. Review
            plausible contributors and trace each citation to its campaign note.
          </p>
        </div>
        <button
          type="button"
          disabled={phase === "loading"}
          onClick={() => void investigate()}
          className="primary-button inline-flex items-center gap-2 disabled:cursor-wait disabled:opacity-60"
        >
          {phase === "loading" ? (
            <LoaderCircle size={16} aria-hidden="true" />
          ) : (
            <Search size={16} aria-hidden="true" />
          )}
          {phase === "loading"
            ? "Investigating…"
            : phase === "error"
              ? "Retry investigation"
              : result
                ? "Run again"
                : "Investigate changes"}
        </button>
      </div>
      <p className="mt-4 text-xs text-[var(--muted)]">
        Baseline {selection.baseline.start} through {selection.baseline.end} ·
        Comparison {selection.comparison.start} through{" "}
        {selection.comparison.end}
      </p>
      <div role="status" aria-live="polite" className="mt-4 text-sm">
        {phase === "loading"
          ? "Gathering metrics and campaign evidence…"
          : phase === "success"
            ? "Investigation complete."
            : phase === "idle"
              ? "Ready when you are. Changing filters clears this investigation."
              : ""}
      </div>
      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-[var(--border)] p-4"
        >
          Could not complete investigation: {error}
        </p>
      )}
      {result && (
        <div className="mt-6 space-y-6">
          {result.retrieved_chunk_ids && (
            <details className="rounded-xl border border-[var(--border)] p-4 text-xs text-[var(--muted)]">
              <summary className="cursor-pointer font-semibold">
                Retrieved evidence ({result.retrieved_chunk_ids.length}{" "}
                passages)
              </summary>
              <p className="mt-3 leading-6">
                Semantic query: {result.evidence_query}
              </p>
              <ul className="mt-2 space-y-1 break-all">
                {result.retrieved_chunk_ids.map((id) => (
                  <li key={id}>{id}</li>
                ))}
              </ul>
              <p className="mt-3">
                Search is restricted to this campaign and each selected date
                range. Similarity is not proof of causation.
              </p>
            </details>
          )}
          <div className="rounded-xl bg-[var(--accent-soft)] p-5">
            <p className="eyebrow">
              Observed pattern · Rules {result.rule_version}
            </p>
            <p className="mt-2 text-lg font-medium">{result.summary}</p>
            <p className="mt-3 text-xs text-[var(--muted)]">
              Coverage: {result.baseline.days_with_data}/
              {result.baseline.requested_days} baseline days ·{" "}
              {result.comparison.days_with_data}/
              {result.comparison.requested_days} comparison days
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="mb-3 text-left font-semibold">
                Measured KPI changes
              </caption>
              <thead>
                <tr>
                  <th className="p-2">Metric</th>
                  <th className="p-2">Absolute change</th>
                  <th className="p-2">Relative change</th>
                </tr>
              </thead>
              <tbody>
                {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
                  <tr key={key} className="border-t border-[var(--border)]">
                    <th className="p-2 font-medium">{labels[key]}</th>
                    <td className="p-2">
                      {absolute(result.changes.kpis[key], key)}
                    </td>
                    <td className="p-2">
                      {result.changes.kpis[key].relative_percent === null
                        ? "Unavailable"
                        : `${signed(result.changes.kpis[key].relative_percent)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-[var(--muted)]">
              pp = percentage points. Changes use the backend investigation
              response.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">Plausible contributors</h3>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Hypotheses supported by the current rules, not proven causes.
            </p>
            {result.contributors.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--muted)]">
                No contributor is supported by the current rules and selected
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
                  className="mt-4 rounded-xl border border-[var(--border)] p-5"
                >
                  <h4 className="font-medium">{contributor.title}</h4>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                    {contributor.explanation}
                  </p>
                  <h5 className="mt-4 text-sm font-semibold">
                    How this conclusion was reached
                  </h5>
                  <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-[var(--muted)]">
                    {contributor.reasoning_steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                  <div className="mt-4 rounded-lg bg-[var(--inset)] p-4">
                    <h5 className="text-sm font-semibold">
                      What this evidence cannot establish
                    </h5>
                    <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                      {contributor.causal_limit}
                    </p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {contributor.citations.map((citation) => (
                      <a
                        key={citation.note_id}
                        href={`#investigation-note-${citation.note_id}`}
                        className="inline-flex items-center gap-1 break-all text-xs text-[var(--accent)] underline"
                      >
                        <BookOpen size={13} aria-hidden="true" />
                        {citation.note_id}
                      </a>
                    ))}
                  </div>
                </article>
              ))
            )}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <h3 className="font-semibold">Limitations</h3>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-[var(--muted)]">
                {result.limitations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-semibold">Alternative explanations</h3>
              {result.alternative_explanations.length ? (
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-[var(--muted)]">
                  {result.alternative_explanations.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-[var(--muted)]">
                  No alternatives were generated for this result.
                </p>
              )}
            </div>
          </div>
          <div>
            <h3 className="font-semibold">Campaign evidence</h3>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Sources are scoped to the selected campaign and periods.
            </p>
            {result.notes.length === 0 && (
              <p className="mt-3 text-sm text-[var(--muted)]">
                No notes match these periods.
              </p>
            )}
            {result.notes.map((note) => (
              <article
                id={`investigation-note-${note.note_id}`}
                tabIndex={-1}
                key={note.note_id}
                className="mt-3 scroll-mt-6 rounded-xl bg-[var(--inset)] p-4 target:outline-2 target:outline-[var(--accent)]"
              >
                <h4 className="text-sm font-medium">
                  {note.title} · {note.event_date}
                </h4>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                  {note.description}
                </p>
                <p className="mt-2 break-all text-xs text-[var(--muted)]">
                  {note.note_id} · Source: {note.source_reference}
                </p>
                {note.chunk_id && (
                  <p className="mt-2 break-all text-xs text-[var(--muted)]">
                    Passage: {note.chunk_id} · {note.document_title} /{" "}
                    {note.section} · {note.source_path}
                  </p>
                )}
                {result.unselected_notes
                  .filter((item) => item.note_id === note.note_id)
                  .map((item) => (
                    <p
                      key={item.note_id}
                      className="mt-2 text-xs text-[var(--muted)]"
                    >
                      Not selected: {item.reason}
                    </p>
                  ))}
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
