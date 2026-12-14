import { Link } from "react-router-dom";
import { ArrowRight, ChartNoAxesCombined, BookOpenCheck } from "lucide-react";
import { Hero } from "../components/Hero";
import { Workflow } from "../components/Workflow";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Workflow />
      <section
        className="mt-12 grid gap-5 md:grid-cols-2"
        aria-label="Choose your workspace"
      >
        <Link
          to="/compare"
          className="spotlight-card group p-7 transition-colors hover:border-[var(--accent)]"
        >
          <ChartNoAxesCombined className="text-[var(--accent)]" size={24} />
          <h2 className="mt-5 text-xl font-semibold">Explore the numbers</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            Choose a campaign and two periods. Review KPI changes and daily
            trends in a focused comparison workspace.
          </p>
          <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)]">
            Open comparison <ArrowRight size={16} />
          </span>
        </Link>
        <Link
          to="/investigate"
          className="spotlight-card group p-7 transition-colors hover:border-[var(--accent)]"
        >
          <BookOpenCheck className="text-[var(--accent)]" size={24} />
          <h2 className="mt-5 text-xl font-semibold">Follow the evidence</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            Carry your selected periods into an investigation. Explore plausible
            contributors, source notes, and limitations.
          </p>
          <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-[var(--accent)]">
            Open investigation <ArrowRight size={16} />
          </span>
        </Link>
      </section>
      <p className="mt-6 text-center text-xs text-[var(--muted)]">
        Have campaign data of your own?{" "}
        <Link to="/data" className="font-medium text-[var(--accent)] underline">
          Import metrics and notes
        </Link>
      </p>
    </>
  );
}
