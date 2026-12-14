import { useState } from "react";
import { BookOpen, Search } from "lucide-react";
import { useModelInvestigation } from "../hooks/useInvestigation";
import type { InvestigationSelection } from "../types/investigation";
import type { CampaignNote, KPIKey } from "../types/metrics";
import { EvidenceNoteDialog } from "./EvidenceNoteDialog";

const metrics: { key: KPIKey; label: string }[] = [
  { key: "ctr", label: "CTR" },
  { key: "purchase_conversion_rate", label: "Purchase conversion" },
  { key: "cpa", label: "Cost per purchase" },
  { key: "roas", label: "ROAS" },
];

function format(value: number | null, key: KPIKey) {
  if (value === null) return "Unavailable";
  if (key === "cpa") return `$${value.toFixed(2)}`;
  if (key === "roas") return `${value.toFixed(2)}×`;
  return `${(value * 100).toFixed(2)}%`;
}

const messages = {
  complete: "",
  insufficient_evidence:
    "The retrieved notes provide insufficient evidence for this question. Try a question about a documented event.",
  no_evidence: "No indexed excerpts match this campaign and these periods.",
  model_unavailable:
    "Ollama is unavailable. Your measured changes are ready. You can retry the investigation.",
  invalid_model_response:
    "The model returned an invalid explanation or citation. Retry to request a new explanation.",
  insufficient_data:
    "Hypotheses require complete data and a comparison period after the baseline.",
};

export function ComparisonInvestigation(selection: InvestigationSelection) {
  const { phase, result, error, investigate } =
    useModelInvestigation(selection);
  const [question, setQuestion] = useState("");
  const [openedNote, setOpenedNote] = useState<CampaignNote | null>(null);
  const loading = phase === "loading";
  return (
    <section
      className="spotlight-card space-y-5 p-5 sm:p-6"
      aria-labelledby="investigation-title"
    >
      <div>
        <h2 id="investigation-title" className="text-xl font-semibold">
          What might explain the change?
        </h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Investigate the selected periods using campaign notes and a local
          model.
        </p>
      </div>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void investigate(question);
        }}
      >
        <label className="min-w-0 flex-1 text-sm font-medium">
          Investigation question (optional)
          <input
            className="filter-input mt-2"
            placeholder="What changed in the purchase funnel?"
            value={question}
            maxLength={500}
            onChange={(event) => setQuestion(event.target.value)}
            disabled={loading}
          />
        </label>
        <button
          className="primary-button inline-flex items-center gap-2 disabled:opacity-60"
          disabled={loading}
        >
          <Search size={16} /> {loading ? "Investigating…" : "Investigate"}
        </button>
      </form>
      <p
        role="status"
        aria-live="polite"
        className="text-sm text-[var(--muted)]"
      >
        {loading
          ? "Retrieving campaign notes and consulting Ollama…"
          : result && messages[result.status]}
      </p>
      {error && <p role="alert">{error}</p>}
      {result && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <section
              aria-label="Observed changes"
              className="rounded-xl border border-[var(--border)] p-4"
            >
              <h3 className="font-semibold">Observed changes</h3>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Calculated from the selected campaign totals.
              </p>
              <ul className="mt-4 space-y-3">
                {metrics.map(({ key, label }) => {
                  const delta = result.observed_changes[key].relative_percent;
                  return (
                    <li key={key} className="text-sm">
                      {label} · {format(result.baseline.kpis[key], key)} →{" "}
                      {format(result.comparison.kpis[key], key)}
                      <span className="block text-xs text-[var(--muted)]">
                        {delta === null
                          ? "Relative change unavailable"
                          : `${delta.toFixed(1)}% vs baseline`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
            <section
              aria-label="Plausible hypotheses"
              className="rounded-xl border border-[var(--border)] p-4"
            >
              <h3 className="font-semibold">Plausible hypotheses</h3>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Campaign totals and event timing alone cannot establish
                causation.
              </p>
              {result.plausible_contributors.length === 0 && (
                <p className="mt-4 text-sm">No supported hypothesis to show.</p>
              )}
              {result.plausible_contributors.map((item, index) => (
                <article key={index} className="mt-4 space-y-2 text-sm">
                  <p>{item.hypothesis}</p>
                  {item.evidence_ids.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-haspopup="dialog"
                      className="mr-2 inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-2 py-1 text-xs text-[var(--accent)] underline"
                      onClick={() => setOpenedNote(result.evidence[id])}
                    >
                      <BookOpen size={13} />{" "}
                      {result.evidence[id].document_title} ·{" "}
                      {result.evidence[id].section}
                    </button>
                  ))}
                </article>
              ))}
            </section>
          </div>
          {result.suggested_checks.length > 0 && (
            <section aria-label="Suggested checks">
              <h3 className="font-semibold">Suggested checks</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {result.suggested_checks.map((check, i) => (
                  <li key={i}>{check}</li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
      {openedNote && (
        <EvidenceNoteDialog
          drawer
          note={openedNote}
          onClose={() => setOpenedNote(null)}
        />
      )}
    </section>
  );
}
