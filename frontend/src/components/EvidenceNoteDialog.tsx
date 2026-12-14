import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import type { CampaignNote } from "../types/metrics";

export function EvidenceNoteDialog({
  note,
  onClose,
  drawer = false,
}: {
  note: CampaignNote;
  onClose: () => void;
  drawer?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const element = dialog.current;
    element?.showModal();
    return () => {
      element?.close();
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      data-drawer={drawer}
      aria-labelledby="evidence-note-title"
      aria-describedby="evidence-note-description"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="evidence-dialog rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-[var(--text)] shadow-2xl sm:p-8"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Campaign source note</p>
          <h2 id="evidence-note-title" className="mt-3 text-xl font-semibold">
            {note.document_title ?? note.title}
          </h2>
        </div>
        <button
          type="button"
          className="icon-button shrink-0"
          onClick={onClose}
          aria-label="Close source note"
        >
          <X size={18} />
        </button>
      </div>
      <p className="mt-3 text-xs text-[var(--muted)]">
        {note.event_date} · {note.category.replaceAll("_", " ")} ·{" "}
        {note.campaign_id}
      </p>
      <p
        id="evidence-note-description"
        className="mt-5 whitespace-pre-wrap text-sm leading-7"
      >
        {note.description}
      </p>
      <dl className="mt-5 space-y-2 break-words border-t border-[var(--border)] pt-4 text-xs text-[var(--muted)]">
        <div>
          <dt className="font-semibold">Note ID</dt>
          <dd className="mt-1">{note.note_id}</dd>
        </div>
        <div>
          <dt className="font-semibold">Source reference</dt>
          <dd className="mt-1">{note.source_reference}</dd>
        </div>
        {note.chunk_id && (
          <div>
            <dt className="font-semibold">Indexed passage</dt>
            <dd className="mt-1">
              {note.document_title} · {note.section}
              <br />
              {note.chunk_id}
              <br />
              {note.source_path}
            </dd>
          </div>
        )}
      </dl>
      <p className="mt-5 text-xs text-[var(--muted)]">
        Fictional seed reference. A recorded event is not proof that it caused a
        metric change.
      </p>
    </dialog>
  );
}
