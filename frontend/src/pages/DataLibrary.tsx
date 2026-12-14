import { useEffect, useState } from "react";
import { ArrowUpRight, Database } from "lucide-react";
import { Link } from "react-router-dom";
import { DatasetImport } from "../components/DatasetImport";
import { useComparison } from "../context/ComparisonContext";
import { getJSON } from "../lib/api";
import type { Dataset } from "../types/datasets";

export default function DataLibrary() {
  const { selectCampaign } = useComparison();
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    getJSON<{ datasets: Dataset[] }>("/api/datasets", controller.signal)
      .then((body) => {
        if (!controller.signal.aborted) setDatasets(body.datasets);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  return (
    <div className="space-y-7 py-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
          Data library
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--muted)]">
          Bring campaign metrics and dated notes together. Each import is saved
          locally as a separate dataset, ready to compare and investigate.
        </p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_1fr]">
        <DatasetImport
          onSaved={(dataset) => {
            setDatasets((current) => [
              dataset,
              ...current.filter((d) => d.id !== dataset.id),
            ]);
            setAttempt((value) => value + 1);
          }}
        />
        <section className="space-y-3" aria-labelledby="datasets-title">
          <h2 id="datasets-title" className="mb-4 text-xl font-semibold">
            Available datasets
          </h2>
          {loading && <p role="status">Loading library…</p>}
          {error && (
            <p role="alert">
              {error}{" "}
              <button
                className="underline"
                onClick={() => setAttempt((n) => n + 1)}
              >
                Retry
              </button>
            </p>
          )}
          {datasets.map((dataset) => (
            <article key={dataset.id} className="spotlight-card p-5">
              <div className="flex items-start gap-3">
                <span className="rounded-xl bg-[var(--accent-soft)] p-3 text-[var(--accent)]">
                  <Database size={18} />
                </span>
                <div className="min-w-0">
                  <h3 className="break-words font-semibold">{dataset.name}</h3>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {dataset.row_count.toLocaleString()} daily rows ·{" "}
                    {dataset.note_count}{" "}
                    {dataset.note_count === 1 ? "note" : "notes"}
                  </p>
                </div>
              </div>
              <ul className="mt-4 divide-y divide-[var(--border)] border-t border-[var(--border)]">
                {dataset.campaigns.map((campaign) => (
                  <li key={campaign.id}>
                    <Link
                      to="/compare"
                      onClick={() => selectCampaign(campaign)}
                      className="group flex items-center justify-between gap-3 pt-3 pb-2"
                    >
                      <span className="min-w-0">
                        <span className="block break-words text-sm font-medium group-hover:underline">
                          {campaign.name}
                        </span>
                        <span className="text-xs text-[var(--muted)]">
                          {campaign.data_range.start} –{" "}
                          {campaign.data_range.end}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)]">
                        Compare <ArrowUpRight size={14} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
