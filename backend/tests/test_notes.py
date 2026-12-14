"""Note validation and candidate-retrieval fixtures for future explanations."""
from datetime import date
import unittest

from fastapi.testclient import TestClient
from pydantic import ValidationError

from backend.data.campaigns import CAMPAIGNS
from backend.main import app
from backend.domain.models import CampaignNote, NoteCategory
from backend.services.notes import CAMPAIGN_NOTES, select_notes


class NotesTests(unittest.TestCase):
    def test_seed_integrity(self):
        self.assertEqual(len(CAMPAIGN_NOTES), 10)
        self.assertEqual(len({note.note_id for note in CAMPAIGN_NOTES}), 10)
        self.assertEqual({note.category for note in CAMPAIGN_NOTES}, set(NoteCategory) - {NoteCategory.GENERAL})
        campaign_ids = {campaign['id'] for campaign in CAMPAIGNS}
        self.assertTrue(all(note.campaign_id in campaign_ids for note in CAMPAIGN_NOTES))
        self.assertTrue(all(note.source_reference.startswith('fictional:') for note in CAMPAIGN_NOTES))

    def test_model_rejects_invalid_records(self):
        valid = CAMPAIGN_NOTES[0].model_dump()
        for field, value in [('note_id', 'not a stable id!'), ('campaign_id', ' '), ('event_date', '2026-02-30'), ('category', 'unknown'), ('description', ' '), ('source_reference', '')]:
            with self.subTest(field=field), self.assertRaises(ValidationError):
                CampaignNote(**{**valid, field: value})
        with self.assertRaises(ValidationError):
            CampaignNote(**{key: value for key, value in valid.items() if key != 'source_reference'})

    def test_inclusive_dates_and_no_cross_campaign_leak(self):
        notes = select_notes('meadow-launch', date(2026, 11, 16), date(2026, 11, 24))
        self.assertEqual([note.note_id for note in notes], [
            'meadow-release-2026-11-16', 'meadow-tracking-2026-11-20', 'meadow-promotion-2026-11-24',
        ])
        self.assertTrue(all(note.campaign_id == 'meadow-launch' for note in notes))
        self.assertEqual(select_notes('meadow-launch', date(2027, 1, 1), date(2027, 1, 31)), [])

    def test_out_of_period_note_excluded_but_retrievable(self):
        november = select_notes('meadow-launch', date(2026, 11, 1), date(2026, 11, 30))
        self.assertNotIn('meadow-release-2026-10-20', [note.note_id for note in november])
        october = select_notes('meadow-launch', date(2026, 10, 20), date(2026, 10, 20))
        self.assertEqual([note.note_id for note in october], ['meadow-release-2026-10-20'])

    def test_api_contract_and_distractors_are_preserved(self):
        with TestClient(app) as client:
            response = client.get('/api/metrics', params={'campaign_id': 'meadow-launch', 'start_date': '2026-11-01', 'end_date': '2026-11-30'})
        self.assertEqual(response.status_code, 200)
        notes = response.json()['notes']
        self.assertEqual(len(notes), 5)
        self.assertEqual(set(notes[0]), {'note_id', 'campaign_id', 'event_date', 'category', 'title', 'description', 'source_reference', 'live_change', 'chunk_id', 'document_title', 'section', 'source_path'})
        self.assertEqual([note['event_date'] for note in notes], sorted(note['event_date'] for note in notes))
        self.assertEqual(notes[2]['note_id'], 'meadow-release-2026-11-16')
        # Candidate retrieval intentionally retains in-period non-causal context.
        self.assertIn('not activated', notes[0]['description'])
        self.assertIn('unaffected', notes[3]['description'])


if __name__ == '__main__':
    unittest.main()
