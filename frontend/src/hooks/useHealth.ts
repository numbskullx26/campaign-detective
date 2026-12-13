import { useEffect, useState } from "react";
type Health = { phase: "loading" | "online" | "offline"; message: string };
export function useHealth() {
  const [health, setHealth] = useState<Health>({
    phase: "loading",
    message: "Connecting to API",
  });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 8000);
    setHealth({ phase: "loading", message: "Connecting to API" });
    async function check() {
      try {
        const response = await fetch("/api/health", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const body: unknown = await response.json();
        if (
          !body ||
          typeof body !== "object" ||
          !("status" in body) ||
          typeof body.status !== "string"
        )
          throw new Error("Invalid health response");
        if (!controller.signal.aborted)
          setHealth({
            phase: "online",
            message: `API status: ${body.status} · HTTP ${response.status}`,
          });
      } catch (error) {
        if (controller.signal.aborted && !timedOut) return;
        setHealth({
          phase: "offline",
          message: timedOut
            ? "Connection timed out"
            : error instanceof Error
              ? error.message
              : "Unable to connect",
        });
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void check();
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt]);
  return { ...health, retry: () => setAttempt((value) => value + 1) };
}
