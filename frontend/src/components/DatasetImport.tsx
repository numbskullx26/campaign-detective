import { useRef, useState, type FormEvent } from "react";
import { Download, FileSpreadsheet, FileText, Upload } from "lucide-react";
import type { Dataset, ImportIssue } from "../types/datasets";

export function DatasetImport({
  onSaved,
}: {
  onSaved: (dataset: Dataset) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [issues, setIssues] = useState<ImportIssue[]>([]);
  const [message, setMessage] = useState("");
  const submitting = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const payload = new FormData(form);
    // Browsers serialize an empty optional file input as an unnamed file.
    if (!(payload.get("notes") as File)?.name) payload.delete("notes");
    submitting.current = true;
    setBusy(true);
    setIssues([]);
    setMessage("");
    try {
      const res = await fetch("/api/datasets", {
        method: "POST",
        body: payload,
      });
      const body = await res.json();
      if (!res.ok) {
        if (
          Array.isArray(body.detail) &&
          body.detail.every((issue: ImportIssue) => issue.file && issue.message)
        ) {
          setIssues(body.detail);
          return;
        }
        throw new Error(
          typeof body.detail === "string"
            ? body.detail
            : "Import failed. Check the selected files and try again.",
        );
      }
      onSaved(body);
      setMessage(
        "Saved " +
          body.name +
          ". Choose a campaign in your library to compare its dates.",
      );
      form.reset();
    } catch (error) {
      setIssues([
        {
          file: "Import",
          message:
            error instanceof Error ? error.message : "Could not reach the API.",
        },
      ]);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <section
      className="spotlight-card p-5 sm:p-7"
      aria-labelledby="import-heading"
    >
      <h2 id="import-heading" className="text-xl font-semibold">
        Import a dataset
      </h2>
      <form onSubmit={submit} className="mt-5">
        <fieldset disabled={busy} className="space-y-5">
          <label className="block text-sm font-medium">
            Dataset name
            <input
              required
              name="name"
              maxLength={100}
              className="filter-input mt-2"
              placeholder="December launch review"
            />
          </label>
          <label className="file-field">
            <span>
              <FileSpreadsheet size={17} /> Campaign CSV
            </span>
            <small>
              One daily row per campaign. Use USD for spend and revenue.
            </small>
            <input required type="file" name="metrics" accept=".csv,text/csv" />
          </label>
          <label className="file-field">
            <span>
              <FileText size={17} /> Dated notes (optional)
            </span>
            <small>
              Choose .md or .txt files. Each needs a campaign ID matching the
              CSV, an event date within its range, and a title.
            </small>
            <input
              multiple
              type="file"
              name="notes"
              accept=".md,.txt,text/plain,text/markdown"
            />
          </label>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <span className="font-semibold">Templates</span>
            {[
              ["campaign.csv", "Campaign CSV"],
              ["release.md", "Markdown note"],
              ["budget.txt", "Text note"],
            ].map(([file, title]) => (
              <a
                className="inline-flex items-center gap-1 text-[var(--accent)] underline"
                key={file}
                href={"/templates/" + file}
                download
              >
                <Download size={13} />
                {title}
              </a>
            ))}
          </div>
          <button className="primary-button inline-flex items-center gap-2 disabled:opacity-60">
            <Upload size={16} />
            {busy ? "Importing…" : "Import dataset"}
          </button>
        </fieldset>
        <div
          role="status"
          aria-live="polite"
          className="mt-3 text-sm text-[var(--muted)]"
        >
          {busy ? "Validating rows and indexing notes…" : message}
        </div>
        {issues.length > 0 && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--inset)] p-4 text-sm"
          >
            <strong>Correct these issues and import again</strong>
            <ul className="mt-2 max-h-64 list-disc space-y-1 overflow-auto pl-5">
              {issues.map((issue, i) => (
                <li key={i}>
                  <strong>
                    {issue.file}
                    {issue.row ? " · row " + issue.row : ""}
                  </strong>{" "}
                  — {issue.message}
                </li>
              ))}
            </ul>
          </div>
        )}
      </form>
    </section>
  );
}
