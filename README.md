# Campaign Detective

Backend organization, dependency boundaries, and current maintenance commands
are described in [backend/README.md](backend/README.md).

Campaign Detective compares campaign performance across two periods and explains plausible contributors using cited campaign notes. Use the seeded Meadow and Atlas campaigns or import daily metrics and dated notes in **Data library**.

## Prerequisites (macOS)

Install the command-line tools, Homebrew, Node.js, and Python if they are not already available:

```bash
xcode-select --install
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
brew install node python@3.13
```

Use Node.js 22.12 or newer and Python 3.11 or newer (tested with Python 3.13).

## One-time setup

From the repository root:

```bash
cd /Users/indrajeet/Projects/campaign-detective

python3.13 -m venv backend/.venv
source backend/.venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r backend/requirements.txt
python -m backend.cli.index_notes
deactivate

cd frontend
npm ci
cd ..
```

## Start the backend

In terminal 1:

```bash
cd /Users/indrajeet/Projects/campaign-detective
source backend/.venv/bin/activate
uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

The API is available at `http://127.0.0.1:8000`. Its health endpoint is `http://127.0.0.1:8000/api/health`.

## Start the frontend

In terminal 2:

```bash
cd /Users/indrajeet/Projects/campaign-detective/frontend
npm run dev
```

Open `http://localhost:5173`. Keep the backend running so the page can show its live status. During development, Vite proxies `/api` requests to `http://127.0.0.1:8000`.

## Verification commands

```bash
cd /Users/indrajeet/Projects/campaign-detective/frontend
npm run build

cd /Users/indrajeet/Projects/campaign-detective
source backend/.venv/bin/activate
uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Then, in another terminal:

```bash
curl --fail http://127.0.0.1:8000/api/health
```

The expected response is `{"status":"ok"}`.

## Import metrics and notes

Open **Data library** in the main navigation. Download the CSV and either or both note
templates, enter a dataset name, select the files together, and click **Import dataset**.
Each campaign in the saved dataset has a **Compare** link. Its date range is split
into two adjacent periods when possible. Adjust the dates or use **Investigate**
beneath the KPI cards. A one-day campaign can be browsed, but a before/after
investigation requires two non-overlapping periods with complete daily data.

The CSV is UTF-8, up to 5 MiB. Supply the seven columns below, one row per
campaign per calendar day. Counts are non-negative integers. Spend and revenue
are finite non-negative USD amounts. Campaign IDs can be reused across datasets.

```csv
date,campaign_id,impressions,clicks,spend,purchases,attributed_revenue
2026-12-01,coastal-launch,10000,200,100,20,1000
2026-12-02,coastal-launch,10000,200,100,20,1000
2026-12-03,coastal-launch,10000,200,100,10,500
2026-12-04,coastal-launch,10000,200,100,10,500
```

Each UTF-8 Markdown or text note starts with YAML metadata and ends with the
actual evidence. Supply an explicit `campaign_id`, `event_date`, and `title`.
The campaign must appear in this CSV and the date must fall within that campaign’s
inclusive date range. Up to 40 notes of 256 KiB each can accompany an import.

```text
---
campaign_id: coastal-launch
event_date: "2026-12-03"
title: Coastal checkout release
category: landing_page_release
live_change: true
source_reference: deployment/COAST-17
---

The landing-page release added a required address field to the purchase form.
```

Both formats support plain paragraphs. Markdown level-two headings label passages.
Optional fields include `note_id`, `source_reference` (defaults to filename),
`category` (defaults to `general`), and `live_change` (defaults to false).
Mark actual changes as live to make them eligible for hypotheses. The UI identifies
invalid CSV rows and named note files. An invalid batch leaves the library intact.
The working [CSV](frontend/public/templates/campaign.csv), [Markdown](frontend/public/templates/release.md),
and [text](frontend/public/templates/budget.txt) examples are also available in the repository.

FastAPI accepts multipart `POST /api/datasets` with `name`, `metrics` (one CSV)
and optional repeated `notes` files. `GET /api/datasets` lists datasets and their
campaigns. Use the returned campaign `id` in the metrics and investigation APIs.
Each import gets a unique dataset identity and a separate Chroma collection.
SQLite stores its catalog, metrics and note passages under `backend/.chroma/uploads.sqlite3`.
Keep the entire storage directory between restarts. To use another directory,
set `CAMPAIGN_CHROMA_PATH` to the same absolute path for indexing and startup.
Rerunning the demo indexer only synchronizes the demo collection.

## Expected Meadow demo

On **Compare**, choose **Load demo**. Baseline is November 1–15, 2026 and
comparison is November 16–30, 2026. Each period has 300,000 impressions,
6,000 clicks, and $3,000 spend.

| Metric | Baseline | Comparison |
| --- | ---: | ---: |
| Purchases | 600 | 300 |
| Attributed revenue | $30,000 | $15,000 |
| CTR | 2% | 2% |
| Purchase conversion | 10% | 5% |
| CPA | $5 | $10 |
| ROAS | 10× | 5× |

Ask “Could the landing-page release explain the change in purchase conversion?”
and click **Investigate**. The expected citation is
`meadow-release-2026-11-16--release-details`. Open it to read the November 16
release note. Timing makes the release a plausible contributor. The note and the
campaign totals alone cannot establish causality. Ollama’s wording can vary.

For the uploaded CSV example, compare December 1–2 with December 3–4. Purchases
fall from 40 to 20 at the same spend, and the checkout release is dated December 3.
An explicit question needs a retrieved live-event passage with cosine similarity
of at least 0.40. This is a relevance heuristic. An unrelated question can return
`insufficient_evidence` with the measured changes still available.

## Frontend structure and styling

`src/App.tsx` composes the page, theme provider, and shared motion settings.
Page sections live in `src/components/`: `Header`, `CampaignDashboard`,
`ComparisonFilters`, `KPIComparison`, `TrendChart`, and `HealthStatus`.
`ComparisonContext` shares campaign and period selections across pages. The dashboard cancels stale requests
when filters change. Shared API/types live in `src/lib/` and `src/types/`.
Reusable `SpotlightCard` and `ThemeToggle`
components live in `src/components/ui/`. API request logic lives in
`src/hooks/useHealth.ts`, and theme state lives in `src/context/ThemeContext.tsx`.

Tailwind CSS is integrated through its Vite plugin. Theme colors are shared CSS
variables in `src/styles.css`. The header toggle switches light/dark themes and
saves the choice locally; the initial theme follows the operating system when
there is no saved choice. Framer Motion supplies entrance, chart, and hover
animations and respects the device's reduced-motion preference. Spotlight cards
use a local Aceternity-inspired implementation; no Aceternity package is required.

The comparison page loads real seeded data from the local API and uses Recharts
for daily trends. Select a campaign and two inclusive date ranges, or click
**Load demo** to restore the known landing-page scenario. See [DEMO.md](DEMO.md)
for exact expected totals, API examples, and the regression test command.

Campaign notes are modeled in `backend/domain/models.py`, authored in
`backend/data/notes/*.md`, and indexed using MiniLM and persistent Chroma.
Run `python -m backend.cli.index_notes` from the project root before investigating.
See [RETRIEVAL.md](RETRIEVAL.md) for setup, the evidence-search endpoint,
synchronization behavior, and real-model verification. See [NOTES.md](NOTES.md) for the schema, realistic event
fixtures, source-reference behavior, and the complete backend test command.

The backend also offers `POST /api/investigations` for deterministic comparisons
and cited contributor hypotheses. See [INVESTIGATIONS.md](INVESTIGATIONS.md)
for a runnable curl example and the rule policy. Explore API schemas at
`http://127.0.0.1:8000/docs` while the backend runs.

The app has four routes: `/` is the introductory homepage, `/compare` contains
filters, KPI cards and trends, `/investigate` runs the rule-based investigation, and `/data` contains the data library.
The header and homepage cards link to each workspace. The comparison page's
**Investigate this comparison** link carries the current campaign/date selection
to the investigation page. Click **Investigate changes** there to run the API.
On the comparison dashboard, **Investigate** runs the local model workflow described below.
Changing filters clears its results and cancels the pending browser request.
**Edit comparison** returns to the filters. Citation links jump to evidence cards.
Selections survive client-side navigation; a full reload restores the demo.
Leaving the investigation page cancels pending requests and clears its results.
Heavy workspaces load on demand; homepage navigation and theme controls work on mobile.

Vite serves these routes during development. Production hosting must rewrite
non-API app routes to `index.html` so direct links and refreshes work. `/api`
requests must still be routed to the backend.

Frontend interaction checks:

```bash
cd frontend
npm test
```

## Local model investigation

Install Ollama on macOS and start its local server in a separate terminal. If the
Ollama app already serves requests on port 11434, use that running instance.

```bash
brew install ollama
ollama serve
```

In another terminal, from the repository root, pull the model once, index the
notes, then start FastAPI with the desired model and URL.

```bash
ollama pull qwen2.5:0.5b
source backend/.venv/bin/activate
python -m backend.cli.index_notes
OLLAMA_MODEL=qwen2.5:0.5b OLLAMA_BASE_URL=http://127.0.0.1:11434 uvicorn backend.main:app --reload --port 8000
```

On `/compare`, load the demo, optionally ask “Could the landing-page release explain
the change in purchase conversion?”, and click **Investigate** beneath the KPI
cards. Click a hypothesis citation to read the exact dated passage in the drawer.
The separate `/investigate` page runs the deterministic rules.

```bash
curl -sS http://127.0.0.1:8000/api/investigate \
  -H 'Content-Type: application/json' \
  -d '{"campaign_id":"meadow-launch","baseline":{"start_date":"2026-11-01","end_date":"2026-11-15"},"comparison":{"start_date":"2026-11-16","end_date":"2026-11-30"},"question":"What could explain the purchase conversion decline?"}'
```

FastAPI computes both periods and KPI changes in Python, then retrieves up to five
excerpts per period with campaign and inclusive date filters. The question guides
retrieval. Ollama receives the computed values and quoted live-event passages and returns
hypotheses with chunk IDs and suggested checks. The API validates the structured
output and resolves citations against the retrieved live events. A valid citation
identifies a source; the reader can assess the hypothesis against its text.

The response includes `baseline`, `comparison`, `observed_changes`,
`plausible_contributors`, `suggested_checks`, and an `evidence` map keyed by
chunk ID. Empty retrieval, incomplete or overlapping periods, an unavailable
model, and rejected model output have explicit statuses and preserve the
observations. An unavailable evidence index returns HTTP 503 with setup guidance.
The dashboard loads its charts and KPI cards independently of the model.

Deployment files and the Oracle Always Free procedure are in [deploy/README.md](deploy/README.md).
