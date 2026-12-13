# Local evidence retrieval

There was no embedding/retriever implementation in the workspace to reuse.
The app now uses `sentence-transformers/all-MiniLM-L6-v2` (384-dimensional,
normalized CPU embeddings) with local persistent Chroma and cosine distance.
No API key or hosted LLM is required. Smaller distances mean greater similarity;
they are not confidence scores or evidence of causation.
The model revision is pinned to
`1110a243fdf4706b3f48f1d95db1a4f5529b4d41` so document and query embeddings
use the same model weights. Index fingerprints include this revision.

## Setup and indexing (macOS)

From the project root, using the existing Python virtual environment:

```bash
cd /Users/indrajeet/Projects/campaign-detective
source backend/.venv/bin/activate
python -m pip install -r backend/requirements-dev.txt
python -m backend.cli.index_notes
```

The first index command downloads MiniLM model files and encodes the Markdown
notes. Later runs reuse the local model cache and only embed changed/new chunks.
Default storage is `backend/.chroma/`; model files are cached in
`backend/.model-cache/`. Both are ignored by Git. Paths are anchored to the backend
directory, not the terminal's current directory. Dependencies include PyTorch;
the first installation/model load can take several minutes.

Optional paths:

```bash
python -m backend.cli.index_notes --notes-dir backend/data/notes --storage-path /private/tmp/campaign-detective-chroma
CAMPAIGN_CHROMA_PATH=/private/tmp/campaign-detective-chroma uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

The API and indexer must use the same storage path. `CAMPAIGN_CHROMA_PATH` can
also set the indexer's default. Stop the dev backend while reindexing; collection
synchronization is not a cross-process transaction. Restart it after indexing.

## Markdown is the source of truth

`backend/data/notes/*.md` replaces the Python hardcoded note collection. The ten
dated documents include landing-page releases, budget changes, staged/live
creative experiments, a promotion, and a tracking incident. One deliberately
similar Atlas release occurs on the same date as the Meadow release. It must
never appear in a Meadow result.

Each document has validated YAML frontmatter:

```markdown
---
note_id: meadow-release-2026-11-16
campaign_id: meadow-launch
event_date: "2026-11-16"
category: landing_page_release
title: "Landing-page v2 released"
source_reference: fictional:deployment-log/MEADOW-124
live_change: true
---

# Landing-page v2 released

## Release details {#release-details}

The event description goes here.
```

`retrieval/documents.py` creates one chunk per explicitly anchored section. Chunk ID is
`note_id--section-anchor`, so editing the body or renaming the file does not
change its identity. Changing an anchor intentionally creates a new chunk and
removes the old one on the next indexing run. Note IDs and section anchors must
be unique in their respective scopes. Sections must be short (at most 140 words)
and embedding inputs must fit the actual model token window; oversized sections
fail explicitly rather than being silently truncated.

Every index record retains `campaign_id`, ISO `event_date`, numeric `event_day`,
`document_title`, `section`, `chunk_id`, original `note_id`, `source_path`,
`source_reference`, category and live-change metadata. The numeric day exists
because Chroma's range comparisons use numeric metadata. Source references are
fictional fixture identifiers, not live external URLs.

`cli/index_notes.py` synchronizes the dedicated `campaign_detective_notes_v1`
collection using Chroma upserts. Content/metadata fingerprints skip unchanged
chunks. It removes only obsolete IDs owned by `campaign-detective-demo`, leaving
other corpus records alone. A valid empty directory removes all demo-owned
chunks; a missing directory, duplicate ID, or malformed document fails before
modifying the index. The collection is marked not ready while writes occur;
failed synchronization must be rerun before serving evidence.

## Evidence-search endpoint

Start the backend as described in README, then:

```bash
curl --fail http://127.0.0.1:8000/api/evidence/search \
  -H 'Content-Type: application/json' \
  -d '{"campaign_id":"meadow-launch","period":{"start_date":"2026-11-16","end_date":"2026-11-30"},"query":"Landing-page release purchase form experiment causing lower purchase conversion and ROAS with stable click-through rate.","top_k":3}'
```

`POST /api/evidence/search` returns the query, filters, model name and `results`.
Each hit contains `chunk_id`, cosine `distance`, and the complete note metadata
and passage text (`note.description`). Campaign ID, corpus ownership, and
inclusive date bounds are combined in Chroma's `where` argument during vector
retrieval. Results are not ranked globally and then filtered in application code.
There is no relevance cutoff yet: top-k results are semantically ranked
candidates, not a guarantee that the passages explain a change.

Unknown campaigns return 404. Missing/invalid fields, blank queries, reversed
dates, out-of-range top-k (1–20), or queries exceeding the model token window
return 422. A valid range with no evidence returns HTTP 200 and `results: []`.
A missing/unready index or model failure returns 503 with an indexing instruction;
there is no silent fallback to hardcoded evidence. Metadata-filtered empty ranges
return without loading the embedding model.

## Integration with existing features

- Metric arithmetic remains deterministic and uses the original daily values.
- `/api/metrics` browses notes from the Markdown files for event markers.
- `/api/investigations` builds a query from the metric pattern and searches
  Chroma separately for each period (up to 8 chunks per period).
- The best-ranked retrieved passage per note document feeds the existing
  explanation rules. The response exposes `evidence_query` and every
  `retrieved_chunk_id`; contributor citations now include `chunk_id`.
- The full investigation page exposes the retrieval trace. Evidence cards and
  the comparison citation modal show document, section, path, and chunk ID.
- Rules still decide whether a live release and numeric pattern support a
  plausible contributor. Semantic similarity alone cannot select a cause.

After changing Markdown, rerun indexing before investigating. Metric browsing
reads current files; investigations read the last indexed snapshot. A failed
index is reported, not replaced by a misleading explanation.

This is retrieval-augmented deterministic explanation, not LLM-generated prose.
It replaces hardcoded evidence with real local semantic search while preserving
tested calculations, citation provenance, and causal limits. Generated language
can be added later without handing arithmetic or isolation rules to an LLM.

## Verification

```bash
# Unit/API/persistent-store checks (test vectors for storage tests)
python -m unittest discover -s backend/tests -t . -v

# Real MiniLM embeddings, persisted Chroma, and API endpoints — no mocks
python -m backend.cli.verify_retrieval
```

The second command indexes, reruns to assert zero duplicate/upsert work, verifies
the Meadow release ranks first, checks Atlas isolation with an Atlas control
query, checks an empty date range, and verifies the investigation cites the
retrieved Meadow chunk. It prints the actual chunk IDs and distances. See
`RETRIEVAL_VERIFICATION.md` for the recorded run once verification completes.
