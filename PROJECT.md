# Campaign Detective

Campaign Detective helps a marketer understand why campaign performance changed between two periods.

## Milestone 1 workflow

1. Select a campaign to investigate.
2. Choose two date ranges to compare.
3. Review the changes in the campaign's key metrics between those ranges.
4. Explain plausible contributors to those changes using cited campaign notes.

This first milestone is intentionally limited to a working application scaffold: a React frontend, a FastAPI backend, and a live health check between them. Campaign selection, date comparison, metric analysis, and cited explanations will be implemented in later milestones.

## Milestone 2: campaign comparison

The app now includes 30 days of seeded daily data for each of two fictional
campaigns, campaign/date filters, aggregate KPI comparisons, and a daily trend
chart. The Load demo button restores the Meadow landing-page scenario. See
[DEMO.md](DEMO.md) for exact expected totals, formulas, API behavior, and checks.
The release note supplies scenario context; broader cited contributor analysis
remains a future milestone.

## Structured campaign notes

Campaign notes now have validated stable IDs, campaign IDs, event dates,
categories, descriptions, and fictional source references. Nine seeded events
include plausible contributors and distractors across campaigns and dates.
The metrics API retrieves date/campaign-matched candidates and the chart displays
their context. See [NOTES.md](NOTES.md) for schema and selection fixtures.
Relevance ranking and generated explanations remain future work.

## Deterministic investigations

`POST /api/investigations` now compares two periods, calculates absolute,
relative, and percentage-point changes, and evaluates a conservative landing-page
rule with citations, alternative hypotheses, and explicit limitations.
See [INVESTIGATIONS.md](INVESTIGATIONS.md) for the request/response contract,
rule scope, demo expectations, and checks. The dashboard's **Investigate changes**
button submits selected filters and displays the summary, measured KPI changes,
cited evidence, limitations, and alternatives. Changing filters clears the
investigation and cancels pending requests.

## Separate workspaces

The homepage (`/`) introduces the use case and links to concise workflow steps.
Comparison (`/compare`) contains campaign/date filters, KPIs and trends.
Investigation (`/investigate`) contains rule-based explanations and cited evidence.
Selections are shared across client-side navigation. Investigation requests run
only on an explicit button click, and leaving that page cancels pending requests.

## Explicit explanation rules

The landing-page rule now returns an ordered numeric reasoning chain and an
explicit causal limitation alongside each contributor and its citation. Pure
rules in `backend/rules.py` provide reference behavior without an LLM. The
investigation page displays observed metrics, inference, source evidence, and
what campaign-level aggregates cannot establish. Rule policy version is 1.1.

## Explanation alongside comparison

A compact panel beneath the comparison KPIs now separates measured observations
from contributor hypotheses. It fetches the existing investigation endpoint on
an explicit click, shows summary and expandable limitations, and opens cited
source notes in a modal. Full reasoning remains on the dedicated investigation
page so the comparison workspace stays focused.
