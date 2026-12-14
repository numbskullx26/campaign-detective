import { useEffect, useRef, useState } from "react";
import { getJSON } from "../lib/api";
import type {
  Investigation,
  InvestigationSelection,
  ModelInvestigation,
} from "../types/investigation";

type State<T> = {
  phase: "idle" | "loading" | "error" | "success";
  result: T | null;
  error: string;
};

/** Parent remounts this hook's panel whenever the selection changes. */
export function useInvestigation(selection: InvestigationSelection) {
  return useInvestigationRequest<Investigation>(
    selection,
    "/api/investigations",
    15000,
  );
}

export function useModelInvestigation(selection: InvestigationSelection) {
  return useInvestigationRequest<ModelInvestigation>(
    selection,
    "/api/investigate",
    120000,
  );
}

function useInvestigationRequest<T>(
  selection: InvestigationSelection,
  path: string,
  timeoutMs: number,
) {
  const [state, setState] = useState<State<T>>({
    phase: "idle",
    result: null,
    error: "",
  });
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function investigate(question?: string) {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setState({ phase: "loading", result: null, error: "" });
    let timedOut = false;
    const timeout = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    try {
      const period = (value: InvestigationSelection["baseline"]) => ({
        start_date: value.start,
        end_date: value.end,
      });
      const result = await getJSON<T>(path, controller.signal, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaign_id: selection.campaignId,
          question: question?.trim() || undefined,
          baseline: period(selection.baseline),
          comparison: period(selection.comparison),
        }),
      });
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
