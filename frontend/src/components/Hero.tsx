import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { InvestigationPreview } from "./InvestigationPreview";
export function Hero() {
  return (
    <section
      className="relative grid items-center gap-14 py-16 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:py-24"
      aria-labelledby="hero-title"
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <span className="eyebrow">
          <span className="size-1.5 rounded-full bg-current" /> Your next
          insight starts here
        </span>
        <h1
          id="hero-title"
          className="mt-7 text-5xl font-semibold leading-[1.08] tracking-[-0.055em] sm:text-6xl xl:text-7xl"
        >
          Every change
          <br />
          has a <span className="text-[var(--accent)]">story.</span>
        </h1>
        <p className="mt-6 max-w-md text-base leading-7 text-[var(--muted)]">
          Go beyond the numbers. Connect performance shifts to the campaign
          decisions behind them.
        </p>
        <Link
          to="/compare"
          className="primary-button mt-8 inline-flex items-center gap-3"
        >
          Start comparing <ArrowRight size={16} />
        </Link>
        <a
          href="#workflow"
          className="ml-5 inline-flex py-3 text-sm text-[var(--muted)] underline underline-offset-4"
        >
          How it works
        </a>
        <p className="mt-5 text-xs text-[var(--muted)]">
          Two campaigns. Thirty days. One clearer picture. Try the guided demo.
        </p>
      </motion.div>
      <InvestigationPreview />
    </section>
  );
}
