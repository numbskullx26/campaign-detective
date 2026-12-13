"""Fictional campaign logs and campaign/date retrieval, without causal ranking."""
from datetime import date

from .models import CampaignNote, NoteCategory


CAMPAIGN_NOTES = (
    CampaignNote(
        note_id="meadow-release-2026-10-20", campaign_id="meadow-launch",
        event_date=date(2026, 10, 20), category=NoteCategory.LANDING_PAGE_RELEASE,
        title="Landing-page v1 published",
        description="Landing-page v1 was published before the seeded reporting month. No additional release was recorded until November 16.",
        source_reference="fictional:deployment-log/MEADOW-101",
    ),
    CampaignNote(
        note_id="meadow-creative-2026-11-05", campaign_id="meadow-launch",
        event_date=date(2026, 11, 5), category=NoteCategory.CREATIVE_CHANGE,
        title="Creative variant prepared in staging",
        description="A new headline variant was uploaded to staging only. It was not activated in the live campaign; live creative remained unchanged.",
        source_reference="fictional:creative-log/MEADOW-112",
    ),
    CampaignNote(
        note_id="meadow-budget-2026-11-10", campaign_id="meadow-launch",
        event_date=date(2026, 11, 10), category=NoteCategory.BUDGET_ADJUSTMENT,
        title="Non-binding budget ceiling increased",
        description="The daily budget ceiling increased from $800 to $1,000. Actual daily spend remained between $100 and $300, below both ceilings; no delivery change was recorded.",
        source_reference="fictional:budget-log/MEADOW-118",
    ),
    CampaignNote(
        note_id="meadow-release-2026-11-16", campaign_id="meadow-launch",
        event_date=date(2026, 11, 16), category=NoteCategory.LANDING_PAGE_RELEASE,
        title="Landing-page v2 released",
        live_change=True,
        description="Landing-page v2 went live with a redesigned purchase form and an additional required field. Ad creative and delivery settings were unchanged. This event coincides with the seeded purchase-conversion decline; timing alone does not establish causation.",
        source_reference="fictional:deployment-log/MEADOW-124",
    ),
    CampaignNote(
        note_id="meadow-tracking-2026-11-20", campaign_id="meadow-launch",
        event_date=date(2026, 11, 20), category=NoteCategory.TRACKING_INCIDENT,
        title="Internal dashboard refresh delayed",
        description="The internal dashboard refresh was delayed by 30 minutes. Purchase-event ingestion and attribution were verified unaffected; the daily reporting export was complete.",
        source_reference="fictional:incident-log/MEADOW-129",
    ),
    CampaignNote(
        note_id="meadow-promotion-2026-11-24", campaign_id="meadow-launch",
        event_date=date(2026, 11, 24), category=NoteCategory.PROMOTION,
        title="Holiday promotion drafted, not launched",
        description="A holiday discount was drafted for review but not published. No discount code, price change, or promotional campaign went live during November.",
        source_reference="fictional:promotion-log/MEADOW-135",
    ),
    CampaignNote(
        note_id="atlas-budget-2026-11-12", campaign_id="atlas-evergreen",
        event_date=date(2026, 11, 12), category=NoteCategory.BUDGET_ADJUSTMENT,
        title="Atlas budget ceiling increased",
        description="Atlas daily budget ceiling increased from $150 to $200; actual spend stayed at $80 per day. This change applied only to Atlas.",
        source_reference="fictional:budget-log/ATLAS-208",
    ),
    CampaignNote(
        note_id="atlas-creative-2026-11-17", campaign_id="atlas-evergreen",
        event_date=date(2026, 11, 17), category=NoteCategory.CREATIVE_CHANGE,
        title="Atlas creative refreshed",
        live_change=True,
        description="Atlas activated a new evergreen image. The Meadow campaign did not use this creative or share its ad set.",
        source_reference="fictional:creative-log/ATLAS-214",
    ),
    CampaignNote(
        note_id="atlas-promotion-2026-11-22", campaign_id="atlas-evergreen",
        event_date=date(2026, 11, 22), category=NoteCategory.PROMOTION,
        title="Atlas free-shipping promotion launched",
        live_change=True,
        description="A free-shipping promotion launched for Atlas products only. Meadow products were excluded. The fictional Atlas daily aggregates remain stable.",
        source_reference="fictional:promotion-log/ATLAS-219",
    ),
)


def select_notes(campaign_id: str, start_date: date, end_date: date) -> list[CampaignNote]:
    """Retrieve candidates by campaign and inclusive event dates, not relevance."""
    return sorted(
        (note for note in CAMPAIGN_NOTES
         if note.campaign_id == campaign_id and start_date <= note.event_date <= end_date),
        key=lambda note: (note.event_date, note.note_id),
    )
