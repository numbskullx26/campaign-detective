import { motion } from "framer-motion";
import { Fingerprint, Sparkles, ArrowUpRight } from "lucide-react";
import { SpotlightCard } from "./ui/SpotlightCard";
export function InvestigationPreview() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, rotate: 2 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: 0.6, delay: 0.15 }}
      className="relative"
    >
      <div aria-hidden="true" className="hero-glow" />
      <SpotlightCard className="investigation-preview p-6 sm:p-8">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-5">
          <span className="flex items-center gap-2 text-sm font-medium">
            <Fingerprint size={18} className="text-[var(--accent)]" /> Inside an
            investigation
          </span>
          <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
            Preview
          </span>
        </div>
        <div className="py-7">
          <p className="text-xs text-[var(--muted)]">THE QUESTION</p>
          <p className="mt-3 text-2xl font-medium leading-snug tracking-tight">
            What changed.
            <br />
            <span className="text-[var(--muted)]">
              And what might explain it.
            </span>
          </p>
        </div>
        <div
          aria-hidden="true"
          className="flex h-28 items-end gap-2 rounded-xl bg-[var(--inset)] px-5 pt-5"
        >
          {[35, 48, 40, 62, 52, 73, 59, 83, 72, 95, 82, 100].map(
            (height, index) => (
              <motion.div
                key={index}
                className="flex-1 origin-bottom rounded-t-sm"
                style={{
                  height: `${height}%`,
                  background: index < 6 ? "var(--bar-muted)" : "var(--accent)",
                  opacity: 0.7,
                }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ delay: 0.25 + index * 0.035 }}
              />
            ),
          )}
        </div>
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-[var(--border)] p-4">
          <Sparkles
            size={18}
            className="mt-0.5 shrink-0 text-[var(--accent)]"
          />
          <div>
            <p className="text-sm font-medium">Evidence brings the context.</p>
            <p className="mt-1 text-xs leading-5 text-[var(--muted)]">
              Compare metrics, connect campaign notes, and follow every
              explanation to its source.
            </p>
          </div>
        </div>
        <p className="mt-5 flex items-center gap-2 text-[11px] text-[var(--muted)]">
          <ArrowUpRight size={13} /> Illustrative workflow · no campaign data
          connected
        </p>
      </SpotlightCard>
    </motion.div>
  );
}
