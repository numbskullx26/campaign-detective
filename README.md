# Campaign Detective

Backend organization, dependency boundaries, and current maintenance commands
are described in [backend/README.md](backend/README.md).

Milestone 1 is a working scaffold for Campaign Detective. It includes a React + TypeScript + Vite frontend and a FastAPI backend. The frontend calls the backend health endpoint through Vite's development proxy and displays the actual response status.

## Prerequisites (macOS)

Install the command-line tools, Homebrew, Node.js, and Python if they are not already available:

```bash
xcode-select --install
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
brew install node python
```

The scaffold expects Node.js 20 or newer and Python 3.11 or newer.

## One-time setup

From the repository root:

```bash
cd /Users/indrajeet/Projects/campaign-detective

python3 -m venv backend/.venv
source backend/.venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r backend/requirements.txt
python -m backend.cli.index_notes
deactivate

cd frontend
npm install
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

The app has three routes: `/` is the introductory homepage, `/compare` contains
filters, KPI cards and trends, and `/investigate` contains the investigation UI.
The header and homepage cards link to each workspace. The comparison page's
**Investigate this comparison** link carries the current campaign/date selection
to the investigation page. Click **Investigate changes** there to run the API.
For a compact explanation alongside the KPIs, click **Explain this comparison**
in the panel immediately beneath the cards. Measured facts and plausible
hypotheses are presented separately. Citation buttons open a modal showing the
underlying note and source reference; close it with the close button or Escape.
Limitations are expandable, and **Open full investigation** leads to detailed
reasoning and alternatives on the separate investigation page. Changing filters
clears the compact result and cancels its pending request.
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
