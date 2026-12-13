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
