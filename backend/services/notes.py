"""Campaign/date note browsing from the same Markdown corpus used for indexing."""
from datetime import date
from backend.retrieval.documents import load_chunks
from backend.domain.models import CampaignNote

# Compatibility for existing fixture/rule tests. Runtime browsing reloads files.
CAMPAIGN_NOTES = tuple(load_chunks())


def select_notes(campaign_id: str, start_date: date, end_date: date) -> list[CampaignNote]:
    return [note for note in load_chunks()
            if note.campaign_id == campaign_id and start_date <= note.event_date <= end_date]
