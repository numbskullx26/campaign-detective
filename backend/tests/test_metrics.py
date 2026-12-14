"""API checks against the independently documented demo expectations."""
import unittest
from fastapi.testclient import TestClient
from backend.main import app
from backend.services.metrics import summarize
from backend.data.campaigns import DAILY_DATA

client = TestClient(app)


class MetricsTests(unittest.TestCase):
    def period(self, campaign="meadow-launch", start="2026-11-01", end="2026-11-15"):
        response = client.get("/api/metrics", params={"campaign_id": campaign, "start_date": start, "end_date": end})
        self.assertEqual(response.status_code, 200)
        return response.json()

    def test_seed_and_catalog(self):
        self.assertEqual(len(DAILY_DATA), 60)
        self.assertEqual(len({(row['campaign_id'], row['date']) for row in DAILY_DATA}), 60)
        catalog = client.get('/api/campaigns').json()['campaigns']
        self.assertEqual({c["id"] for c in catalog if c["dataset_id"] == "demo"},
                         {"meadow-launch", "atlas-evergreen"})
        self.assertEqual(client.get('/api/health').json(), {'status': 'ok'})

    def test_demo_baseline_exact(self):
        data = self.period()
        self.assertEqual(data['totals'], {'impressions': 300000, 'clicks': 6000, 'spend': 3000, 'purchases': 600, 'attributed_revenue': 30000})
        self.assertEqual(data['kpis'], {'ctr': .02, 'purchase_conversion_rate': .1, 'cpa': 5, 'roas': 10})
        self.assertEqual(data['days_with_data'], 15)
        self.assertEqual([note['note_id'] for note in data['notes']], ['meadow-creative-2026-11-05', 'meadow-budget-2026-11-10'])

    def test_demo_comparison_exact(self):
        data = self.period(start='2026-11-16', end='2026-11-30')
        self.assertEqual(data['totals'], {'impressions': 300000, 'clicks': 6000, 'spend': 3000, 'purchases': 300, 'attributed_revenue': 15000})
        self.assertEqual(data['kpis'], {'ctr': .02, 'purchase_conversion_rate': .05, 'cpa': 10, 'roas': 5})
        self.assertEqual(data['notes'][0]['event_date'], '2026-11-16')

    def test_other_campaign_and_full_month(self):
        data = self.period(campaign='atlas-evergreen', end='2026-11-30')
        self.assertEqual(data['totals'], {'impressions': 240000, 'clicks': 4800, 'spend': 2400, 'purchases': 240, 'attributed_revenue': 19200})
        self.assertEqual(data['kpis'], {'ctr': .02, 'purchase_conversion_rate': .05, 'cpa': 10, 'roas': 8})
        self.assertEqual(len(data['notes']), 4)
        self.assertTrue(all(note['campaign_id'] == 'atlas-evergreen' for note in data['notes']))
        full = self.period(end='2026-11-30')
        self.assertEqual(full['totals'], {'impressions': 600000, 'clicks': 12000, 'spend': 6000, 'purchases': 900, 'attributed_revenue': 45000})
        self.assertAlmostEqual(full['kpis']['cpa'], 6000 / 900)

    def test_filters_inclusive_and_empty(self):
        data = self.period(start='2026-11-16', end='2026-11-16')
        self.assertEqual(len(data['daily']), 1)
        self.assertEqual(data['totals']['purchases'], 10)
        empty = self.period(start='2027-01-01', end='2027-01-02')
        self.assertEqual(empty['daily'], [])
        self.assertTrue(all(value == 0 for value in empty['totals'].values()))
        self.assertTrue(all(value is None for value in empty['kpis'].values()))

    def test_validation(self):
        for params, status in [({}, 422), ({'campaign_id': 'missing', 'start_date': '2026-11-01', 'end_date': '2026-11-30'}, 404), ({'campaign_id': 'meadow-launch', 'start_date': '2026-11-30', 'end_date': '2026-11-01'}, 422), ({'campaign_id': 'meadow-launch', 'start_date': 'bad', 'end_date': '2026-11-30'}, 422)]:
            self.assertEqual(client.get('/api/metrics', params=params).status_code, status)

    def test_sums_before_ratios_and_zero_denominators(self):
        data = summarize([{'impressions': 100, 'clicks': 10, 'spend': 10, 'purchases': 1, 'attributed_revenue': 20}, {'impressions': 900, 'clicks': 0, 'spend': 0, 'purchases': 0, 'attributed_revenue': 0}])
        self.assertEqual(data['kpis']['ctr'], .01)  # Not the average daily CTR (.05).
        data = summarize([{'impressions': 10, 'clicks': 0, 'spend': 0, 'purchases': 0, 'attributed_revenue': 0}])
        self.assertEqual(data['kpis'], {'ctr': 0, 'purchase_conversion_rate': None, 'cpa': None, 'roas': None})


if __name__ == '__main__':
    unittest.main()
