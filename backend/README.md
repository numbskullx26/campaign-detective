# Backend layout

Run commands from the repository root, with `backend/.venv` activated.

```text
backend/
├── main.py                 FastAPI app factory and app export
├── api/
│   ├── router.py           Combines resource routes under /api
│   ├── dependencies.py     Shared campaign validation
│   └── routes/             Health, campaigns, metrics, investigations, evidence
├── core/
│   └── config.py           Paths, embedding identity, collection configuration
├── domain/
│   ├── models.py           Shared campaign, metric, and rule investigation models
│   └── model_investigation.py   Local model request, response, and citation schemas
├── services/
│   ├── metrics.py          Aggregate totals and KPI formulas
│   ├── periods.py          Campaign/date row selection and coverage
│   ├── notes.py            Markdown note browsing for metric event markers
│   ├── investigations.py   Comparison, evidence retrieval, response assembly
│   ├── ollama_investigation.py   Request-scoped evidence and validated Ollama hypotheses
│   └── rules.py            Deterministic contributor rules and causal limits
├── retrieval/
│   ├── documents.py        Markdown validation and stable section chunks
│   ├── embeddings.py       Lazy, cached, serialized MiniLM encoding
│   └── store.py            Chroma persistence, index synchronization, search
├── data/
│   ├── campaigns.py        Fictional campaign catalog and daily observations
│   └── notes/              Dated Markdown evidence documents
├── cli/
│   ├── index_notes.py      Index/synchronize Markdown evidence
│   └── verify_retrieval.py Real-model retrieval and API verification
├── tests/                  Unit, API, rule, note, and storage regression tests
├── requirements.txt
└── requirements-dev.txt
```

`main.py` only composes the application and registers the retrieval error
handler. Route modules handle HTTP concerns and call services. Services calculate
metrics, retrieve evidence, and apply rules without depending on FastAPI.
Retrieval modules own document processing, embeddings, and vector storage.
`core/config.py` anchors paths to the backend root and keeps shared constants in
one place; domain models define the contracts used across these layers.

Use explicit module imports (for example, `backend.services.metrics` and
`backend.retrieval.store`) rather than importing through package barrels.
Package `__init__.py` files mark responsibilities without eagerly loading models
or exporting unrelated functions. `backend.main` exports `app` and `create_app`;
`backend.api.router` exports the combined router.

## Commands

```bash
# Startup entry point is unchanged
uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000

# Maintenance commands are now grouped under cli
python -m backend.cli.index_notes
python -m backend.cli.verify_retrieval

# Run all backend tests, or one test module
python -m unittest discover -s backend/tests -t . -v
python -m unittest backend.tests.test_metrics -v
```

All HTTP paths and request/response contracts are unchanged. CLI modules and
Python import paths have moved; use the new paths above instead of the former
flat modules such as `backend.index_notes` or `backend.metrics`.

Chroma stays in `backend/.chroma/`, model weights stay in
`backend/.model-cache/`, and the virtual environment stays in `backend/.venv/`.
The source documents moved from `backend/demo_notes/` to `backend/data/notes/`.
Reindex after updating this checkout: provenance paths change, but stable chunk
IDs remain the same. No existing persistent storage needs to be deleted.
