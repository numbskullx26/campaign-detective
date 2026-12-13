import { RefreshCw, Server } from "lucide-react";
import { useHealth } from "../hooks/useHealth";
export function HealthStatus() {
  const { phase, message, retry } = useHealth();
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--muted)]">
      <Server size={14} aria-hidden="true" />
      <span className={`status-dot status-dot--${phase}`} aria-hidden="true" />
      <span role="status" aria-live="polite">
        {phase === "offline" ? `API unavailable · ${message}` : message}
      </span>
      {phase === "offline" && (
        <button
          type="button"
          onClick={retry}
          className="flex items-center gap-1 rounded px-2 py-1 text-[var(--accent)] hover:bg-[var(--accent-soft)]"
        >
          <RefreshCw size={12} /> Retry
        </button>
      )}
    </div>
  );
}
