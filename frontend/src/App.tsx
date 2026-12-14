import { MotionConfig } from "framer-motion";
import { lazy, Suspense } from "react";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { Header } from "./components/Header";
import { ThemeProvider } from "./context/ThemeContext";
import { ComparisonProvider } from "./context/ComparisonContext";
import HomePage from "./pages/HomePage";
import { RouteFocus } from "./components/RouteFocus";
const CampaignDashboard = lazy(() =>
  import("./components/CampaignDashboard").then((module) => ({
    default: module.CampaignDashboard,
  })),
);
const InvestigationPage = lazy(() => import("./pages/InvestigationPage"));

const DataLibrary = lazy(() => import("./pages/DataLibrary"));

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ComparisonProvider>
          <MotionConfig reducedMotion="user">
            <div className="app-surface">
              <a className="skip-link" href="#main">
                Skip to content
              </a>
              <Header />
              <RouteFocus />
              <main
                id="main"
                tabIndex={-1}
                className="mx-auto max-w-7xl px-6 pb-10 sm:px-10"
              >
                <Suspense
                  fallback={
                    <p role="status" className="py-16">
                      Opening workspace…
                    </p>
                  }
                >
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/data" element={<DataLibrary />} />
                    <Route path="/compare" element={<CampaignDashboard />} />
                    <Route
                      path="/investigate"
                      element={<InvestigationPage />}
                    />
                    <Route
                      path="*"
                      element={
                        <div className="py-20">
                          <h1 className="text-3xl font-semibold">
                            Page not found
                          </h1>
                          <Link
                            to="/"
                            className="mt-5 inline-block text-[var(--accent)] underline"
                          >
                            Return home
                          </Link>
                        </div>
                      }
                    />
                  </Routes>
                </Suspense>
                <footer className="mt-12 flex flex-wrap justify-between gap-3 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted)]">
                  <span>Campaign Detective © {new Date().getFullYear()}</span>
                  <span>A little less guesswork. A lot more context.</span>
                </footer>
              </main>
            </div>
          </MotionConfig>
        </ComparisonProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
