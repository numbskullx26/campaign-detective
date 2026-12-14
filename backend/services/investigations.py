"""Versioned, conservative deterministic rules; no LLM or causal inference."""
from math import isclose

from backend.domain.models import InvestigationRequest, InvestigationResponse
from backend.services.rules import landing_page_contributor
from backend.retrieval.store import search_evidence
from backend.services.periods import period_summary


def metric_change(before: float | None, after: float | None, rate: bool = False) -> dict:
    absolute = None if before is None or after is None else after - before
    return {
        "absolute": absolute,
        "relative_percent": None if absolute is None or before == 0 else absolute / before * 100,
        "percentage_points": absolute * 100 if rate and absolute is not None else None,
    }


def retrieve_notes(campaign_id, start_date, end_date, query):
    return [hit.note for hit in search_evidence(campaign_id, start_date, end_date, query, top_k=8)]


def investigate(request: InvestigationRequest) -> InvestigationResponse:
    baseline = period_summary(request.campaign_id, request.baseline.start_date, request.baseline.end_date)
    comparison = period_summary(request.campaign_id, request.comparison.start_date, request.comparison.end_date)
    changes = {
        group: {key: metric_change(before, comparison[group][key], key in {"ctr", "purchase_conversion_rate"})
                for key, before in baseline[group].items()}
        for group in ("totals", "kpis")
    }
    before_conversion = baseline["kpis"]["purchase_conversion_rate"]
    after_conversion = comparison["kpis"]["purchase_conversion_rate"]
    query = "Campaign performance changes: landing-page releases, creative experiments, budget changes, promotions and tracking incidents."
    if before_conversion is not None and after_conversion is not None and after_conversion < before_conversion:
        query = "Landing-page release purchase form experiment causing lower purchase conversion and ROAS with stable click-through rate."
    notes_by_id = {}
    retrieved_chunk_ids = []
    for period in (request.baseline, request.comparison):
        for note in retrieve_notes(request.campaign_id, period.start_date, period.end_date, query):
            if note.chunk_id and note.chunk_id not in retrieved_chunk_ids:
                retrieved_chunk_ids.append(note.chunk_id)
            # Keep the best-ranked passage per document for the existing note UI.
            notes_by_id.setdefault(note.note_id, note)
    notes = sorted(notes_by_id.values(), key=lambda note: (note.event_date, note.note_id))
    limitations = [
        "Observational aggregates and event timing cannot establish causation.",
        "Conclusions depend on the completeness and accuracy of the daily data and campaign notes.",
        "Evidence is retrieved semantically from indexed Markdown, up to 8 chunks per selected period; earlier events and lower-ranked passages may be missed. Similarity is not causal evidence.",
        "Rules v1 supports only live landing-page releases at the comparison start with stable CTR and falling purchase conversion and ROAS; absence of a contributor does not exclude other causes.",
    ]
    complete = all(period["days_with_data"] == period["requested_days"] for period in (baseline, comparison))
    ordered = request.baseline.end_date < request.comparison.start_date
    if not complete:
        limitations.append("One or both periods have missing daily data. Changes use available rows only; contributor rules are disabled.")
    if not ordered:
        limitations.append("Periods overlap or the comparison is not after the baseline. Changes are descriptive only; contributor rules are disabled.")
    if baseline["requested_days"] != comparison["requested_days"]:
        limitations.append("Periods have unequal lengths. Raw total changes reflect duration as well as performance; they are not normalized per day.")
    if any(value is None for period in (baseline, comparison) for value in period["kpis"].values()):
        limitations.append("Some KPIs are unavailable because their denominators are zero. Dependent changes are null.")
    if any(value == 0 for group in ("totals", "kpis") for value in baseline[group].values()):
        limitations.append("Relative changes from a zero baseline are undefined and returned as null.")

    before, after = baseline["kpis"], comparison["kpis"]
    contributors, unselected = [], []
    for note in notes:
        contributor = landing_page_contributor(before, after, note, request.comparison.start_date,
                                              eligible=complete and ordered and all(value is not None for value in (*before.values(), *after.values())))
        if contributor:
            contributors.append(contributor)
        else:
            reason = (
                "Context-only event: no live campaign change is recorded."
                if not note.live_change else
                "No supported rule matches this event category, timing, metric pattern, or period coverage."
            )
            unselected.append({"note_id": note.note_id, "reason": reason})

    changed = any(value["absolute"] is not None and not isclose(value["absolute"], 0, abs_tol=1e-12)
                  for value in changes["kpis"].values())
    summary = (
        "Stable CTR with falling purchase conversion and ROAS; a cited landing-page release is a plausible contributor."
        if contributors else
        "KPI changes were observed, but no contributor is supported by the current rules and selected evidence."
        if changed else
        "No measurable KPI change was found in available values; no contributor is asserted."
    )
    if not complete or any(value is None for value in before.values()) or any(value is None for value in after.values()):
        summary = "Insufficient coverage or unavailable KPIs; no contributor is asserted."
    alternatives = []
    if changed:
        alternatives = [
            "Unverified hypothesis: audience or device mix may have changed; segmented delivery and conversion data would be needed.",
            "Unverified hypothesis: pricing, stock availability, or seasonality may affect purchase intent; product and offer history would be needed.",
            "Unverified hypothesis: attribution or measurement changes could affect reported results; event-level tracking and attribution audits would be needed. The supplied notes do not establish such a change.",
        ]
    return InvestigationResponse(
        rule_version="1.1", campaign_id=request.campaign_id,
        baseline=baseline, comparison=comparison, changes=changes, summary=summary,
        notes=notes, contributors=contributors, unselected_notes=unselected,
        limitations=limitations, alternative_explanations=alternatives,
        evidence_query=query, retrieved_chunk_ids=retrieved_chunk_ids,
    )
