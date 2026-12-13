import { motion } from "framer-motion";
import {
  ChartNoAxesCombined,
  CalendarRange,
  FolderSearch,
  BookOpenText,
  ArrowRight,
} from "lucide-react";
import { SpotlightCard } from "./ui/SpotlightCard";
import { Link } from "react-router-dom";
const steps = [
  {
    icon: FolderSearch,
    title: "Pick your campaign",
    description:
      "Focus on the campaign you want to understand. Start with a clear scope.",
  },
  {
    icon: CalendarRange,
    title: "Set the comparison",
    description: "Choose two date ranges to put performance into perspective.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Spot the shifts",
    description:
      "See which metrics moved, by how much, and in which direction.",
  },
  {
    icon: BookOpenText,
    title: "Follow the evidence",
    description:
      "Explore plausible contributors, backed by cited campaign notes.",
  },
];
export function Workflow() {
  return (
    <section
      id="workflow"
      className="scroll-mt-8 border-t border-[var(--border)] pt-10"
      aria-labelledby="workflow-title"
    >
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">From a question to context</p>
          <h2
            id="workflow-title"
            className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            Four steps. A clearer picture.
          </h2>
        </div>
        <Link
          to="/compare"
          className="flex items-center gap-2 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs text-[var(--accent)]"
        >
          Begin with a comparison <ArrowRight size={13} />
        </Link>
      </div>
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ icon: Icon, title, description }, index) => (
          <motion.li
            key={title}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ delay: index * 0.08 }}
            whileHover={{ y: -5 }}
          >
            <SpotlightCard className="h-full p-6">
              <div className="mb-8 flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--inset)] text-[var(--accent)]">
                  <Icon size={21} strokeWidth={1.6} />
                </span>
                <span className="font-mono text-xs text-[var(--muted)]">
                  0{index + 1}
                </span>
              </div>
              <h3 className="text-base font-semibold tracking-tight">
                {title}
              </h3>
              <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
                {description}
              </p>
              <Link
                to={index === 3 ? "/investigate" : "/compare"}
                className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)]"
              >
                {index === 3 ? "Open investigation" : "Open comparison"}{" "}
                <ArrowRight size={12} />
              </Link>
            </SpotlightCard>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
