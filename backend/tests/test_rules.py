"""Reference behavior for deterministic explanation and citation accuracy."""
from datetime import date
import unittest

from backend.domain.models import NoteCategory
from backend.services.notes import CAMPAIGN_NOTES
from backend.services.rules import landing_page_contributor


class ExplanationRuleTests(unittest.TestCase):
    def setUp(self):
        self.before = {'ctr': .02, 'purchase_conversion_rate': .1, 'roas': 10}
        self.after = {'ctr': .02, 'purchase_conversion_rate': .05, 'roas': 5}
        self.note = next(note for note in CAMPAIGN_NOTES if note.note_id == 'meadow-release-2026-11-16')

    def evaluate(self, after=None, note=None, eligible=True):
        return landing_page_contributor(self.before, self.after if after is None else after,
                                        self.note if note is None else note, date(2026, 11, 16), eligible)

    def test_reference_reasoning_and_exact_citation(self):
        result = self.evaluate()
        self.assertEqual(len(result['reasoning_steps']), 4)
        self.assertIn('2.00% to 2.00%', result['reasoning_steps'][0])
        self.assertIn('10.00% to 5.00%', result['reasoning_steps'][1])
        self.assertIn('10.00× to 5.00×', result['reasoning_steps'][1])
        self.assertIn('2026-11-16', result['reasoning_steps'][2])
        self.assertIn('plausible contributor, not a proven cause', result['reasoning_steps'][3])
        self.assertIn('Campaign-level aggregates cannot prove', result['causal_limit'])
        self.assertEqual(result['citations'], [{'note_id': self.note.note_id, 'source_reference': self.note.source_reference, 'chunk_id': self.note.chunk_id}])

    def test_each_numeric_premise_is_required(self):
        for changes in [{'ctr': .022}, {'purchase_conversion_rate': .1}, {'purchase_conversion_rate': .11}, {'roas': 10}, {'roas': 11}, {'ctr': None}, {'purchase_conversion_rate': None}, {'roas': None}]:
            with self.subTest(changes=changes):
                self.assertIsNone(self.evaluate(after={**self.after, **changes}))
        self.assertIsNone(self.evaluate(eligible=False))

    def test_stability_tolerance_includes_boundary_but_not_larger_changes(self):
        self.assertIsNotNone(self.evaluate(after={**self.after, 'ctr': .021}))
        self.assertIsNotNone(self.evaluate(after={**self.after, 'ctr': .019}))
        self.assertIsNone(self.evaluate(after={**self.after, 'ctr': .021001}))
        self.assertIsNone(self.evaluate(after={**self.after, 'ctr': .018999}))
        self.before['ctr'] = 0
        self.assertIsNone(self.evaluate())

    def test_event_category_live_status_and_boundary_are_required(self):
        for changes in [{'category': NoteCategory.CREATIVE_CHANGE}, {'live_change': False}, {'event_date': date(2026, 11, 17)}, {'event_date': date(2026, 11, 15)}]:
            with self.subTest(changes=changes):
                self.assertIsNone(self.evaluate(note=self.note.model_copy(update=changes)))

    def test_rule_uses_evidence_metadata_not_a_demo_campaign_id(self):
        note = self.note.model_copy(update={'campaign_id': 'another-campaign', 'note_id': 'another-release', 'source_reference': 'fictional:deployment/OTHER-1', 'chunk_id': 'another-release--details'})
        result = self.evaluate(note=note)
        self.assertEqual(result['citations'], [{'note_id': 'another-release', 'source_reference': 'fictional:deployment/OTHER-1', 'chunk_id': 'another-release--details'}])


if __name__ == '__main__':
    unittest.main()
