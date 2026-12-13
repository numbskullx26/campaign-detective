# Deterministic investigations API

`POST /api/investigations` is read-only: it computes a response without saving
an investigation or invoking an LLM. All seed observations and notes are fictional.

```bash
curl --fail http://127.0.0.1:8000/api/investigations \
  -H 'Content-Type: application/json' \
  -d '{"campaign_id":"meadow-launch","baseline":{"start_date":"2026-11-01","end_date":"2026-11-15"},"comparison":{"start_date":"2026-11-16","end_date":"2026-11-30"}}'
```

All fields are required. Periods use inclusive ISO calendar dates. Missing or
invalid fields, unknown fields, and reversed dates inside a period return 422.
Unknown campaign IDs return 404. Overlapping or reversed period *order* is
accepted for descriptive comparison, but disables contributor rules.

## Response contract

- `rule_version`: `1.1`, identifying the explanation policy.
- `campaign_id`, `baseline`, `comparison`: filters, requested days, days with data,
  summed totals, and KPIs using the same data/calculations as `/api/metrics`.
- `changes.totals` and `changes.kpis`: each metric has `absolute`,
  `relative_percent`, and `percentage_points`.
- `summary`: deterministic interpretation of the available KPI pattern.
- `notes`: deduplicated campaign/date-matched evidence across the two periods,
  sorted by event date and note ID. These are candidates, not all causal evidence.
- `evidence_query`, `retrieved_chunk_ids`: semantic query and passage provenance
  from MiniLM/Chroma retrieval, now used instead of the hardcoded note collection.
- `contributors`: plausible hypotheses with rule ID, affected metrics,
  explanation, ordered `reasoning_steps`, explicit `causal_limit`, and citations
  containing both note ID and source reference.
  Citations also include the indexed `chunk_id`; see [RETRIEVAL.md](RETRIEVAL.md).
- `unselected_notes`: candidate note IDs and why the rules did not use them.
- `limitations`: causal, data-coverage, time-window, and rule-scope limitations.
- `alternative_explanations`: explicitly unverified hypotheses and data needed
  to evaluate them. Empty when no available KPI changed.

Absolute change is comparison minus baseline. Relative percent change is
`(comparison - baseline) / baseline * 100`, or null for zero/unavailable
baseline or unavailable comparison. Rate absolute changes remain decimal
ratios; their percentage-point change is absolute change × 100. Other metrics
have null `percentage_points`. Period sums are never normalized by duration.

## Rules v1

The first supported rule requires all of the following:

1. Complete daily coverage in both periods, with baseline ending before comparison.
2. Positive baseline CTR, with relative CTR movement no greater than 5%.
3. Available KPIs, falling purchase conversion, and falling ROAS.
4. A same-campaign `landing_page_release` note marked `live_change: true`,
   occurring exactly on the comparison start date.

The result is a plausible post-click contributor, never a causal conclusion.
The pure rule is in `backend/services/rules.py`. Its reference reasoning shows CTR at
2.00% → 2.00%, conversion at 10.00% → 5.00%, ROAS at 10.00× → 5.00×,
and the November 16 release at comparison start. The UI displays these premises
under “How this conclusion was reached” and separately states that campaign-level
aggregates cannot prove the release caused the decline. Language is generated
from fixed templates and numeric premises; there is no LLM or external call.
Version 1.1 adds this explicit reasoning and handles floating-point values at
the inclusive 5% stability boundary. Other rule eligibility conditions remain
unchanged. Unit tests exercise each premise, threshold boundaries, event timing,
live status, and exact citation provenance.
The rule operates on category, live-change metadata, dates, and numeric values;
it does not search descriptions for keywords or match a particular campaign ID.
`live_change` defaults to false on notes. Seed records explicitly mark live
releases, activated creative, and launched promotions true. Context-only events
(staged creative, non-binding budgets, unpublished offers, dashboard delay)
remain false. Other live event categories are not supported by rules v1.

No lookback is applied and no model estimates effect size. An event inside a
comparison period but after its start is not selected by this conservative rule.
Incomplete data or overlapping/reversed period order disables contributors.
Unequal lengths produce a warning about raw totals; ratio-based rules can still
run if coverage is complete. Empty data produces null KPIs and no contributor.

For the demo, CTR absolute/relative/percentage-point changes are all zero;
conversion changes are -0.05, -50%, and -5 percentage points; CPA changes are
+$5 and +100%; ROAS changes are -5 and -50%. Only
`meadow-release-2026-11-16` is cited as a contributor. Four in-period Meadow
context notes are retained but not selected. Atlas has stable KPIs and no
contributors, even though it has live event notes.

Code flow: `main.py` validates HTTP input → `investigations.py` orchestrates
period summaries, changes, notes and rules → `periods.py` retrieves rows →
`metrics.py` aggregates. Pydantic models in `models.py` define request and
response schemas, exposed in FastAPI's `/docs`. No frontend integration is
required to use the API directly. The `/compare` page links to `/investigate`,
where the **Investigate changes** button posts the currently selected campaign
and dates, then renders the summary, server-calculated KPI changes, contributors,
citations, coverage, limitations, alternatives, and source notes. Citation links
jump to the corresponding evidence card. Requests have a 15-second client timeout;
errors offer retry. Leaving the investigation page clears results and cancels
pending requests; the shared campaign/date selections remain available when
returning to comparison. Reloading the app restores the default demo selections.

Run checks:

```bash
backend/.venv/bin/python -m unittest discover -s backend/tests -t . -v
```
