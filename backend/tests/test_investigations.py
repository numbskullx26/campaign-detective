import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from backend.main import app
from backend.services.investigations import metric_change

client = TestClient(app)


def payload(campaign="meadow-launch", start="2026-11-01", end="2026-11-15", compare_start="2026-11-16", compare_end="2026-11-30"):
    return {"campaign_id": campaign, "baseline": {"start_date": start, "end_date": end},
            "comparison": {"start_date": compare_start, "end_date": compare_end}}


class InvestigationTests(unittest.TestCase):
    def setUp(self):
        # Fast rule/API unit tests use the Markdown corpus; real MiniLM/Chroma
        # integration is exercised separately by backend.cli.verify_retrieval.
        from backend.services.notes import select_notes
        mock = patch('backend.services.investigations.retrieve_notes', side_effect=lambda c, s, e, q: select_notes(c, s, e))
        mock.start()
        self.addCleanup(mock.stop)
    def investigate(self, body=None):
        response = client.post('/api/investigations', json=body or payload())
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def test_demo_totals_changes_and_citations(self):
        data = self.investigate()
        self.assertEqual(data['baseline']['totals']['purchases'], 600)
        self.assertEqual(data['comparison']['totals']['purchases'], 300)
        self.assertEqual(data['changes']['totals']['purchases'], {'absolute': -300, 'relative_percent': -50, 'percentage_points': None})
        changes = data['changes']['kpis']
        self.assertEqual(changes['purchase_conversion_rate'], {'absolute': -.05, 'relative_percent': -50, 'percentage_points': -5})
        self.assertEqual(changes['ctr'], {'absolute': 0, 'relative_percent': 0, 'percentage_points': 0})
        self.assertEqual(changes['cpa']['absolute'], 5)
        self.assertEqual(changes['cpa']['relative_percent'], 100)
        self.assertEqual(changes['roas']['absolute'], -5)
        self.assertEqual(changes['roas']['relative_percent'], -50)
        self.assertEqual(len(data['contributors']), 1)
        self.assertEqual(data['rule_version'], '1.1')
        self.assertIn('2.00% to 2.00%', data['contributors'][0]['reasoning_steps'][0])
        self.assertIn('Campaign-level aggregates cannot prove', data['contributors'][0]['causal_limit'])
        citation = data['contributors'][0]['citations'][0]
        self.assertEqual(citation, {'note_id': 'meadow-release-2026-11-16', 'source_reference': 'fictional:deployment-log/MEADOW-124', 'chunk_id': 'meadow-release-2026-11-16--release-details'})
        notes = {note['note_id']: note for note in data['notes']}
        for contributor in data['contributors']:
            for cite in contributor['citations']:
                self.assertEqual(cite['source_reference'], notes[cite['note_id']]['source_reference'])
        self.assertEqual(len(notes), 5)
        self.assertEqual(len(data['unselected_notes']), 4)
        self.assertTrue(all(note['campaign_id'] == 'meadow-launch' for note in notes.values()))
        self.assertTrue(data['limitations'])
        self.assertTrue(all('Unverified hypothesis' in item for item in data['alternative_explanations']))
        self.assertEqual(data, self.investigate())

    def test_period_results_match_metrics_endpoint(self):
        data = self.investigate()
        for period in ('baseline', 'comparison'):
            response = client.get('/api/metrics', params={'campaign_id': data['campaign_id'], 'start_date': data[period]['start_date'], 'end_date': data[period]['end_date']}).json()
            self.assertEqual(response['totals'], data[period]['totals'])
            self.assertEqual(response['kpis'], data[period]['kpis'])

    def test_stable_campaign_has_no_contributors(self):
        data = self.investigate(payload(campaign='atlas-evergreen'))
        self.assertEqual(data['contributors'], [])
        self.assertEqual(len(data['notes']), 4)
        self.assertEqual(data['alternative_explanations'], [])

    def test_overlap_and_reversed_period_order_disable_rules(self):
        for body in [payload(end='2026-11-20'), payload(start='2026-11-16', end='2026-11-30', compare_start='2026-11-01', compare_end='2026-11-15')]:
            data = self.investigate(body)
            self.assertEqual(data['contributors'], [])
            self.assertTrue(any('overlap' in message for message in data['limitations']))
            ids = [note['note_id'] for note in data['notes']]
            self.assertEqual(len(ids), len(set(ids)))

    def test_incomplete_and_empty_periods(self):
        for body in [payload(start='2026-10-31'), payload(start='2027-01-01', end='2027-01-15', compare_start='2027-01-16', compare_end='2027-01-30')]:
            data = self.investigate(body)
            self.assertEqual(data['contributors'], [])
            self.assertTrue(any('missing daily data' in item for item in data['limitations']))
        self.assertTrue(all(value is None for value in data['baseline']['kpis'].values()))
        self.assertEqual(data['changes']['kpis']['ctr']['absolute'], None)
        self.assertEqual(data['changes']['totals']['clicks']['relative_percent'], None)

    def test_unequal_lengths_flag_raw_total_comparison(self):
        data = self.investigate(payload(start='2026-11-02'))
        self.assertTrue(any('unequal lengths' in item for item in data['limitations']))

    def test_release_must_be_at_comparison_boundary(self):
        data = self.investigate(payload(end='2026-11-14', compare_start='2026-11-15'))
        self.assertEqual(data['contributors'], [])
        self.assertIn('meadow-release-2026-11-16', [note['note_id'] for note in data['notes']])

    def test_zero_and_null_change_semantics(self):
        self.assertEqual(metric_change(0, 2), {'absolute': 2, 'relative_percent': None, 'percentage_points': None})
        self.assertEqual(metric_change(None, 2, True), {'absolute': None, 'relative_percent': None, 'percentage_points': None})

    def test_missing_evidence_never_invents_citations(self):
        with patch('backend.services.investigations.retrieve_notes', return_value=[]):
            data = self.investigate()
        self.assertEqual(data['notes'], [])
        self.assertEqual(data['contributors'], [])
        self.assertTrue(data['alternative_explanations'])

    def test_context_only_release_does_not_trigger_rule(self):
        from backend.services.notes import CAMPAIGN_NOTES
        release = next(note for note in CAMPAIGN_NOTES if note.note_id == 'meadow-release-2026-11-16')
        with patch('backend.services.investigations.retrieve_notes', return_value=[release.model_copy(update={'live_change': False})]):
            data = self.investigate()
        self.assertEqual(data['contributors'], [])
        self.assertEqual(len(data['notes']), 1)

    def test_validation(self):
        bad = payload(); bad['baseline']['end_date'] = '2026-10-31'
        for body, status in [({}, 422), (bad, 422), (payload(campaign='unknown'), 404), ({**payload(), 'extra': True}, 422), ({**payload(), 'comparison': {'start_date': 'invalid', 'end_date': '2026-11-30'}}, 422)]:
            self.assertEqual(client.post('/api/investigations', json=body).status_code, status)


if __name__ == '__main__':
    unittest.main()
