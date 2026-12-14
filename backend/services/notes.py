"""Campaign/date note browsing from the same Markdown corpus used for indexing."""
from datetime import date
from backend.data.datasets import upload_id, uploaded_notes
from backend.retrieval.documents import load_chunks
from backend.domain.models import CampaignNote

# Compatibility for existing fixture/rule tests. Runtime browsing reloads files.
CAMPAIGN_NOTES = tuple(load_chunks())


def select_notes(campaign_id: str, start_date: date, end_date: date) -> list[CampaignNote]:
    if upload_id(campaign_id):
        return uploaded_notes(campaign_id, start_date.isoformat(), end_date.isoformat())
    return [note for note in load_chunks()
            if note.campaign_id == campaign_id and start_date <= note.event_date <= end_date]
