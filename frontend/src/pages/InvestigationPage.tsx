import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useComparison } from "../context/ComparisonContext";
import { InvestigationPanel } from "../components/InvestigationPanel";

export default function InvestigationPage() {
  const { campaignId, campaignLabel, baseline, comparison } = useComparison();
  const valid =
    baseline.start &&
    baseline.end &&
    comparison.start &&
    comparison.end &&
    baseline.start <= baseline.end &&
    comparison.start <= comparison.end;
  return (
    <div className="space-y-7 py-10">
      <div>
        <p className="eyebrow">02 / Investigation</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
          Follow the evidence.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-[var(--muted)]">
          Bring context to the changes you observed. Review evidence-backed
          hypotheses and understand what the data can—and cannot—tell you.
        </p>
      </div>
      <div className="spotlight-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <p className="text-xs text-[var(--muted)]">Selected campaign</p>
          <p className="mt-1 font-medium">{campaignLabel ?? campaignId}</p>
          <p className="mt-2 text-xs text-[var(--muted)]">
            {baseline.start || "Choose start"} – {baseline.end || "Choose end"}{" "}
            compared with {comparison.start || "Choose start"} –{" "}
            {comparison.end || "Choose end"}
          </p>
        </div>
        <Link
          to="/compare"
          className="inline-flex items-center gap-2 text-sm text-[var(--accent)]"
        >
          <ArrowLeft size={16} /> Edit comparison
        </Link>
      </div>
      {valid ? (
        <InvestigationPanel
          key={JSON.stringify([campaignId, baseline, comparison])}
          campaignId={campaignId}
          baseline={baseline}
          comparison={comparison}
        />
      ) : (
        <p role="alert">
          Choose valid campaign date ranges on the{" "}
          <Link className="underline" to="/compare">
            comparison page
          </Link>{" "}
          before investigating.
        </p>
      )}
    </div>
  );
}
