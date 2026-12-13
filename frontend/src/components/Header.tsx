import { ScanSearch, ArrowUpRight } from "lucide-react";
import { ThemeToggle } from "./ui/ThemeToggle";
export function Header() {
  return (
    <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-7 sm:px-10">
      <a
        href="#main"
        className="flex items-center gap-3 font-semibold tracking-tight"
        aria-label="Campaign Detective home"
      >
        <span className="brand-icon">
          <ScanSearch size={22} />
        </span>
        <span>
          Campaign<span className="text-[var(--muted)]"> Detective</span>
        </span>
      </a>
      <nav aria-label="Main navigation" className="flex items-center gap-6">
        <a
            href="#comparison"
          className="hidden items-center gap-1 text-sm text-[var(--muted)] sm:flex"
        >
            Compare campaigns <ArrowUpRight size={14} />
        </a>
        <ThemeToggle />
      </nav>
    </header>
  );
}
