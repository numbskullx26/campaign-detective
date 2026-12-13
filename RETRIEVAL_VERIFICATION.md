# Recorded real-model retrieval verification

Executed in this workspace using Python 3.13.12, Chroma 1.5.9,
sentence-transformers 5.7.0, and `sentence-transformers/all-MiniLM-L6-v2`.
Model revision: `1110a243fdf4706b3f48f1d95db1a4f5529b4d41`.
This run used the actual model and the persistent `backend/.chroma` database,
not test embeddings or a mocked retriever.
The evidence-search endpoint was also called over real HTTP against a temporary
Uvicorn process on port 8766; it returned the same Meadow IDs and distances.

Command:

```bash
backend/.venv/bin/python -m backend.cli.verify_retrieval
```

Index count: **10 chunks**. Immediate repeat indexing: **0 upserts**, **0 obsolete
chunks**, with no duplicates. The verification ran in a separate process after
the initial index process, exercising persisted storage.

Query:

> Landing-page release purchase form experiment causing lower purchase conversion and ROAS with stable click-through rate.

Meadow filters: `campaign_id=meadow-launch`, November 16–30, 2026, inclusive,
`top_k=3`. Actual returned IDs in rank order:

| Rank | Chunk ID | Cosine distance |
| --- | --- | ---: |
| 1 | `meadow-release-2026-11-16--release-details` | 0.3029108644 |
| 2 | `meadow-tracking-2026-11-20--event-details` | 0.6339064240 |
| 3 | `meadow-promotion-2026-11-24--event-details` | 0.6918372512 |

The first hit is the relevant landing-page release. Lower-ranked candidates
remain contextual evidence; neither the dashboard incident nor the unlaunched
promotion becomes a contributor under the existing rules.

The deliberately similar Atlas document is absent from Meadow results. With
`campaign_id=atlas-evergreen` and the same query and dates, the control returned:

1. `atlas-release-2026-11-16--release-details`
2. `atlas-promotion-2026-11-22--event-details`
3. `atlas-creative-2026-11-17--experiment-details`

For Meadow, January 1–31, 2027 returned HTTP 200 with `results: []`.

The real `/api/investigations` request for the demo returned these retrieved IDs
(baseline search followed by comparison search):

1. `meadow-budget-2026-11-10--event-details`
2. `meadow-creative-2026-11-05--experiment-details`
3. `meadow-release-2026-11-16--release-details`
4. `meadow-tracking-2026-11-20--event-details`
5. `meadow-promotion-2026-11-24--event-details`

Exactly one contributor was produced, with this citation:

```json
{
  "note_id": "meadow-release-2026-11-16",
  "source_reference": "fictional:deployment-log/MEADOW-124",
  "chunk_id": "meadow-release-2026-11-16--release-details"
}
```

The separate unit suite uses test vectors for Chroma synchronization/filter
checks and confirms edits, renamed sections, deleted files, an empty corpus,
unrelated-corpus preservation, validation, and actionable missing-index errors.
Similarity distances can vary slightly by platform/library version; campaign
isolation, date filtering, stable IDs and the release-first assertion are checked
by the executable verification command.

Final checks: 33 backend tests passed, 9 frontend tests passed, and the Vite
production build passed. The temporary verification server was stopped afterward.

After the backend package reorganization, all 33 backend tests and the real-model
verification were rerun successfully through `backend.cli.verify_retrieval`.
Reindexing updated all ten provenance paths to `data/notes/` without changing
chunk IDs or deleting evidence. The subsequent indexing pass performed zero
upserts; release ranking and the recorded distances above were unchanged.
