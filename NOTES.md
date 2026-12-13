# Campaign-note model and fixtures

All notes and source references are fictional. Notes are validated Pydantic
records (`backend/models.py`), seeded in `backend/notes.py`. They remain in
memory; there is no database or note-writing endpoint yet.

| Field | Meaning |
| --- | --- |
| `note_id` | Stable, unique seed identifier, preserved across server restarts |
| `campaign_id` | Campaign owning the event |
| `event_date` | Validated calendar date, serialized as `YYYY-MM-DD` |
| `category` | `landing_page_release`, `creative_change`, `budget_adjustment`, `promotion`, or `tracking_incident` |
| `title` | Short event label for the UI |
| `description` | Event details, including scope and whether it affected the live campaign |
| `source_reference` | Traceable fictional log identifier, not a live URL |
| `live_change` | Boolean rule input; true only for recorded live changes, false by default |

Required strings cannot be blank. IDs use lowercase letters, digits, and
hyphens; categories are an enum; unknown fields are rejected. Records are
immutable. Tests check seed ID uniqueness and valid campaign references.

## Evidence-selection fixtures

The following expectations concern the Meadow November 1–15 versus November
16–30 demo. They document future explanation behavior; they are not a relevance
score baked into the notes or an implemented explanation engine.

| Note ID | Event | Expected use in a future explanation |
| --- | --- | --- |
| `meadow-release-2026-10-20` | Landing-page v1 published | Outside both demo periods; excluded by date retrieval |
| `meadow-creative-2026-11-05` | Creative staged, never activated | Baseline context; should not be blamed for a live conversion decline |
| `meadow-budget-2026-11-10` | Budget ceiling increased, actual spend below both limits | Baseline context; no recorded delivery change |
| `meadow-release-2026-11-16` | Landing-page v2 and additional form field | Plausible post-click contributor; timing does not prove causation |
| `meadow-tracking-2026-11-20` | Internal dashboard refresh delayed | In-period distractor; ingestion, attribution, and daily export unaffected |
| `meadow-promotion-2026-11-24` | Promotion drafted, never launched | In-period distractor; no live price or offer change |
| `atlas-budget-2026-11-12` | Atlas budget ceiling increased | Other campaign; excluded from Meadow retrieval |
| `atlas-creative-2026-11-17` | Atlas creative refreshed | Other campaign despite nearby date; excluded from Meadow retrieval |
| `atlas-promotion-2026-11-22` | Atlas-only free shipping | Other campaign; Meadow products excluded |

`select_notes()` retrieves candidates by exact campaign ID and inclusive event
dates, sorted by date then stable ID. It does not rank notes or assert causality.
In-period distractors are deliberately returned so a later explanation layer
must evaluate the descriptions rather than assume every returned note is causal.
No lookback window is applied; persistent effects from older events require a
future investigation policy. A deterministic investigation endpoint now evaluates
these candidates using structured `live_change` metadata and numeric conditions;
see [INVESTIGATIONS.md](INVESTIGATIONS.md) for the current rule scope.

`GET /api/metrics` now returns this model in `notes`, replacing the previous
`date`/`text` fields with `event_date`/`description` and adding campaign, category,
and source reference. The frontend consumes the new contract, labels chart
markers by category, and shows the source reference with each note. Citations
link to the note's on-page anchor; fictional references are displayed as text.
Notes may be returned even when no daily metrics exist for the requested dates.

Run all backend tests from the project root:

```bash
backend/.venv/bin/python -m unittest discover -s backend -t . -v
```
