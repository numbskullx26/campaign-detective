import { useMotionTemplate, useMotionValue, motion } from "framer-motion";
import type { ReactNode } from "react";
/** Aceternity-inspired spotlight surface shared across feature cards. */
export function SpotlightCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const x = useMotionValue(0),
    y = useMotionValue(0);
  const background = useMotionTemplate`radial-gradient(320px circle at ${x}px ${y}px, var(--spotlight), transparent 80%)`;
  return (
    <div
      className={`spotlight-card group relative overflow-hidden ${className}`}
      onPointerMove={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        x.set(event.clientX - bounds.left);
        y.set(event.clientY - bounds.top);
      }}
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background }}
      />
      <div className="relative h-full">{children}</div>
    </div>
  );
}
