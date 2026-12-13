"""Pure explanation rules with numeric premises and explicit evidence limits."""
from datetime import date
from math import isclose

from backend.domain.models import CampaignNote, NoteCategory

CTR_RELATIVE_TOLERANCE = 0.05
CAUSAL_LIMIT = "Campaign-level aggregates cannot prove that the landing-page release caused the decline. A controlled experiment or additional funnel-level evidence is needed to evaluate causality."


def landing_page_contributor(before: dict, after: dict, note: CampaignNote,
                             comparison_start: date, eligible: bool) -> dict | None:
    """Match a live boundary release to a post-click pattern, never a campaign ID."""
    required = ("ctr", "purchase_conversion_rate", "roas")
    if not eligible or any(before[key] is None or after[key] is None for key in required):
        return None
    if before["ctr"] <= 0:
        return None
    ctr_movement = abs(after["ctr"] - before["ctr"]) / before["ctr"]
    stable = ctr_movement <= CTR_RELATIVE_TOLERANCE or isclose(ctr_movement, CTR_RELATIVE_TOLERANCE, abs_tol=1e-12)
    if not (stable
            and after["purchase_conversion_rate"] < before["purchase_conversion_rate"]
            and after["roas"] < before["roas"]
            and note.category == NoteCategory.LANDING_PAGE_RELEASE
            and note.live_change and note.event_date == comparison_start):
        return None
    reasoning = [
        f"CTR remained stable: {before['ctr']:.2%} to {after['ctr']:.2%} (within a 5% relative-change tolerance).",
        f"Purchase conversion declined from {before['purchase_conversion_rate']:.2%} to {after['purchase_conversion_rate']:.2%}, while ROAS declined from {before['roas']:.2f}× to {after['roas']:.2f}×.",
        f"The campaign note records a live landing-page release on {note.event_date.isoformat()}, the first day of the comparison period.",
        "Stable click-through with weaker purchase conversion is consistent with a post-click funnel change. The release is therefore a plausible contributor, not a proven cause.",
    ]
    return {
        "rule_id": "landing-page-post-click-decline-v1",
        "title": "Landing-page release may have contributed to post-click decline",
        "explanation": "CTR remained stable, while purchase conversion and ROAS declined. A landing-page release occurred at the start of the comparison period, making a post-click funnel change a plausible contributor.",
        "reasoning_steps": reasoning,
        "causal_limit": CAUSAL_LIMIT,
        "affected_metrics": ["purchase_conversion_rate", "roas"],
        "citations": [{"note_id": note.note_id, "source_reference": note.source_reference,
                       "chunk_id": note.chunk_id}],
    }
