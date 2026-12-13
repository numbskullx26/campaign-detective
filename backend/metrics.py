"""Aggregate counts and monetary values before computing period ratios."""
FIELDS = ("impressions", "clicks", "spend", "purchases", "attributed_revenue")


def ratio(numerator: float, denominator: float) -> float | None:
    return numerator / denominator if denominator else None


def summarize(rows: list[dict]) -> dict:
    totals = {field: sum(row[field] for row in rows) for field in FIELDS}
    return {
        "totals": totals,
        "kpis": {
            "ctr": ratio(totals["clicks"], totals["impressions"]),
            "purchase_conversion_rate": ratio(totals["purchases"], totals["clicks"]),
            "cpa": ratio(totals["spend"], totals["purchases"]),
            "roas": ratio(totals["attributed_revenue"], totals["spend"]),
        },
    }
