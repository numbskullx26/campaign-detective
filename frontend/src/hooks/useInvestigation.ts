import { useEffect, useRef, useState } from "react";
import { getJSON } from "../lib/api";
import type {
  Investigation,
  InvestigationSelection,
} from "../types/investigation";

type State = {
  phase: "idle" | "loading" | "error" | "success";
  result: Investigation | null;
  error: string;
};

/** Parent remounts this hook's panel whenever the selection changes. */
export function useInvestigation(selection: InvestigationSelection) {
  const [state, setState] = useState<State>({
    phase: "idle",
    result: null,
    error: "",
  });
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function investigate() {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setState({ phase: "loading", result: null, error: "" });
    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15000);
    try {
      const period = (value: InvestigationSelection["baseline"]) => ({
        start_date: value.start,
        end_date: value.end,
      });
      const result = await getJSON<Investigation>(
        "/api/investigations",
        controller.signal,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            campaign_id: selection.campaignId,
            baseline: period(selection.baseline),
            comparison: period(selection.comparison),
          }),
        },
      );
      if (!controller.signal.aborted)
        setState({ phase: "success", result, error: "" });
    } catch (error) {
      if (controller.signal.aborted && !timedOut) return;
      setState({
        phase: "error",
        result: null,
        error: timedOut
          ? "Investigation timed out. Please try again."
          : error instanceof Error
            ? error.message
            : "Unable to investigate this comparison.",
      });
    } finally {
      window.clearTimeout(timeout);
    }
  }
  return { ...state, investigate };
}
