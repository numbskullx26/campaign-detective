import { ScanSearch } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { ThemeToggle } from "./ui/ThemeToggle";
export function Header() {
  return (
    <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-7 sm:px-10">
      <Link
        to="/"
        className="flex items-center gap-3 font-semibold tracking-tight"
        aria-label="Campaign Detective home"
      >
        <span className="brand-icon">
          <ScanSearch size={22} />
        </span>
        <span>
          Campaign<span className="text-[var(--muted)]"> Detective</span>
        </span>
      </Link>
      <nav
        aria-label="Main navigation"
        className="flex flex-wrap items-center gap-2 sm:gap-3"
      >
        {[
          ["/", "Home"],
          ["/compare", "Compare"],
          ["/investigate", "Investigate"],
          ["/data", "Data library"],
        ].map(([to, label]) => (
          <NavLink
            end={to === "/"}
            key={to}
            to={to}
            className={({ isActive }) =>
              `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-[var(--muted)] hover:text-[var(--text)]"}`
            }
          >
            {label}
          </NavLink>
        ))}
        <ThemeToggle />
      </nav>
    </header>
  );
}
