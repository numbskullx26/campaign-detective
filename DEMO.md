# Reproducible landing-page demo

All observations and campaign notes are fictional. Currency is USD. There are
60 daily rows: 30 per campaign, November 1–30, 2026, with no missing dates.
Dates are inclusive. Click **Load demo** to restore Meadow and these periods.

| Meadow · Autumn launch | Baseline: Nov 1–15 | Comparison: Nov 16–30 |
| --- | ---: | ---: |
| Days | 15 | 15 |
| Impressions | 300,000 | 300,000 |
| Clicks | 6,000 | 6,000 |
| Spend (USD) | 3,000 | 3,000 |
| Purchases | 600 | 300 |
| Attributed revenue (USD) | 30,000 | 15,000 |
| CTR | 2% | 2% |
| Purchase conversion rate | 10% | 5% |
| CPA (USD) | 5 | 10 |
| ROAS | 10× | 5× |

CTR is unchanged; purchase conversion and ROAS each decline 50% relative to
baseline, while CPA rises 100%. Conversion drops 5 percentage points.
The fictional campaign log records a landing-page v2 release on November 16
(`meadow-release-2026-11-16`). The chart marks that date. Release timing is a
plausible contributor, not evidence of a causal effect.

## Seed recipe and cross-checks

For Meadow, each day's weight is `((day - 1) % 3) + 1`. Daily impressions are
`10,000 × weight`, clicks `200 × weight`, spend `100 × weight`, and purchases
`20 × weight` before November 16, `10 × weight` on/after November 16. Revenue
is purchases × $50. Each 15-day period has a total weight of 30.

Full-month Meadow totals: 600,000 impressions, 12,000 clicks, $6,000 spend,
900 purchases, $45,000 revenue; CTR 2%, conversion 7.5%, CPA $6.666666…,
ROAS 7.5×.

Atlas · Evergreen has daily values of 8,000 impressions, 160 clicks, $80 spend,
8 purchases, $640 revenue. Each 15-day period totals 120,000 impressions,
2,400 clicks, $1,200 spend, 120 purchases, $9,600 revenue. Full-month totals
are 240,000 impressions, 4,800 clicks, $2,400 spend, 240 purchases, $19,200
revenue. Both periods and the full month have CTR 2%, conversion 5%, CPA $10,
and ROAS 8×.

## API contract

`GET /api/campaigns` returns `campaigns` (id, name, currency) and `data_range`.

`GET /api/metrics?campaign_id=meadow-launch&start_date=2026-11-01&end_date=2026-11-15`
returns filters, `days_with_data`, `totals`, `kpis`, underlying `daily` rows
(including daily KPIs), and campaign/date-matched candidate `notes`. All three filters are required.
Unknown campaigns return 404; invalid/missing dates or reversed ranges return 422.
Periods outside the seed return zero totals, an empty daily array and null KPIs.
Partial periods aggregate only available rows; `days_with_data` reports coverage.

KPIs are ratios of period sums, never averages of daily ratios:
CTR = clicks / impressions; purchase conversion = purchases / clicks;
CPA = spend / purchases; ROAS = attributed revenue / spend.
Every zero denominator produces JSON `null`, displayed as **Unavailable**.
Ratios are unrounded in the API; the UI formats them to two decimal places.
Relative changes from a zero or unavailable baseline are unavailable too.

Run the API regression checks from the repository root:

```bash
backend/.venv/bin/python -m pip install -r backend/requirements-dev.txt
backend/.venv/bin/python -m unittest backend.tests.test_metrics -v
```

Notes now use a structured collection rather than a single release constant.
The baseline includes two notes (staged creative and budget ceiling); comparison
includes three (release, dashboard incident, unlaunched promotion). Numerical
totals above are unchanged. See [NOTES.md](NOTES.md) for the note schema, fixture
expectations, and the command to run all note and metrics tests.
