import { MotionConfig } from "framer-motion";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Workflow } from "./components/Workflow";
import { ThemeProvider } from "./context/ThemeContext";

export default function App() {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <div className="app-surface">
          <a className="skip-link" href="#main">
            Skip to content
          </a>
          <Header />
          <main id="main" className="mx-auto max-w-7xl px-6 pb-10 sm:px-10">
            <Hero />
            <Workflow />
            <footer className="mt-12 flex flex-wrap justify-between gap-3 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted)]">
              <span>Campaign Detective © {new Date().getFullYear()}</span>
              <span>A little less guesswork. A lot more context.</span>
            </footer>
          </main>
        </div>
      </MotionConfig>
    </ThemeProvider>
  );
}
