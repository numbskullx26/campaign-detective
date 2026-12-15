# Campaign Context

Campaign Context is a local web app for investigating changes in advertising performance. Compare two date ranges, see which campaign KPIs moved, and open the dated notes behind each suggested explanation. Start with the fictional Meadow and Atlas campaigns or import your own daily metrics and campaign notes.

## What the website does

| Page | What you can do |
| --- | --- |
| **Home** (`/`) | See the workflow and navigate to a comparison or the data library. |
| **Compare** (`/compare`) | Select a campaign and two inclusive date ranges. Review period totals, daily trends, click-through rate (CTR), purchase conversion rate, cost per purchase (CPA), and return on ad spend (ROAS). Click **Investigate** beneath the KPI cards to ask the local model an optional question and open citations to exact note excerpts. |
| **Investigate** (`/investigate`) | Click **Investigate changes** to run the rule-based analysis for the selection carried over from Compare. Review the evidence, reasoning, and limitations. This workflow uses the notes index and runs independently of Ollama. |
| **Data library** (`/data`) | Download templates, import a metrics CSV with optional Markdown or text notes, and open saved campaigns in Compare. Validation errors identify the affected rows or files. |

The backend calculates each KPI from period totals. For example, purchase conversion is total purchases divided by total clicks, and ROAS is total attributed revenue divided by total spend. A zero denominator displays as **Unavailable**.

For a model investigation, FastAPI uses MiniLM and Chroma to retrieve notes scoped to the campaign and selected dates. It sends the measured changes and eligible note excerpts to local Ollama, then checks returned citation IDs against the retrieved evidence. The UI shows measured changes separately from hypotheses. A cited event may explain a change, and testing its causal effect requires more evidence. The charts and KPI cards remain usable when Ollama is unavailable.

## Run locally

Choose **Docker Compose** to run the full stack with one command, or use the **manual setup** to work directly on the React or Python code. Initial setup needs internet access to download dependencies and model weights. The app generates explanations locally without an API key.

### 1. Clone the repository

Install Git if needed, then run these commands in a terminal from the folder where you keep your projects.

```bash
git clone https://github.com/numbskullx26/campaign-detective.git
cd campaign-detective
```

### 2A. Start with Docker Compose

1. Install and start Docker Desktop, or install Docker Engine with the Compose plugin on Linux. [Docker installation instructions](https://docs.docker.com/get-docker/)
2. From the repository root, build and start the services.

   ```bash
   docker compose up -d --build
   docker compose logs -f model-init api
   ```

   On the first run, Compose builds the frontend and API images, pulls the Ollama image, downloads `qwen2.5:0.5b`, and indexes the demo notes with `all-MiniLM-L6-v2`. The `model-init` container exits after pulling the model. Wait for the API to report **Application startup complete**. Press Ctrl+C to leave the log view while the services continue running.

3. Open [http://localhost](http://localhost). Check [API health](http://localhost/api/health) for `{"status":"ok"}`.

Run `docker compose ps -a` to check service status. Use `docker compose down` to stop the stack and keep the Docker volumes that store uploads, the evidence index, and model files. The Docker setup publishes ports 80 and 443. If either is already in use, use the manual setup below or free the port before starting Compose.

### 2B. Start without Docker

Use Node.js **22.12 or newer**, Python **3.13** (the version used in the backend container), and a local Ollama installation. On macOS, Linux, or WSL, use the commands below. [Ollama installation and setup](https://docs.ollama.com/quickstart)

1. **Start Ollama.** Open the Ollama desktop app or start the server in its own terminal with `ollama serve`. With the server running, pull the model in another terminal.

   ```bash
   ollama pull qwen2.5:0.5b
   ```

2. **Set up and start FastAPI.** In a terminal at the repository root, create the virtual environment, install dependencies, and build the demo evidence index before starting the API.

   ```bash
   python3.13 -m venv backend/.venv
   source backend/.venv/bin/activate
   python -m pip install -r backend/requirements.txt
   python -m backend.cli.index_notes
   python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
   ```

   Keep this terminal running. The API defaults to Ollama at `http://127.0.0.1:11434`. Set `OLLAMA_BASE_URL` or `OLLAMA_MODEL` before starting FastAPI to use another local endpoint or model.

3. **Start Vite.** In a second terminal at the repository root, install the frontend dependencies and start the development server.

   ```bash
   cd frontend
   npm ci
   npm run dev
   ```

4. **Open the app** at [http://localhost:5173](http://localhost:5173). Vite forwards `/api` requests to FastAPI on port 8000. Check [API health](http://127.0.0.1:8000/api/health) or open the [FastAPI endpoint reference](http://127.0.0.1:8000/docs).

For subsequent runs, start Ollama, activate the virtual environment and run Uvicorn, then run `npm run dev` from `frontend`. Rerun the index command if you edit the seeded notes or change the storage path. Stop the development servers with Ctrl+C.

## Try the seeded demo

1. Open **Compare** and click **Load demo**. This selects the Meadow campaign and compares November 1–15 with November 16–30, 2026.
2. Review the KPI cards and trend chart. Each period has 300,000 impressions, 6,000 clicks, and $3,000 spend.

   | Metric | Baseline | Comparison |
   | --- | ---: | ---: |
   | Purchases | 600 | 300 |
   | Attributed revenue | $30,000 | $15,000 |
   | CTR | 2% | 2% |
   | Purchase conversion | 10% | 5% |
   | CPA | $5 | $10 |
   | ROAS | 10× | 5× |

3. Under **What might explain the change?**, enter “Could the landing-page release explain the change in purchase conversion?” and click **Investigate**.
4. Open the landing-page release citation to read the November 16 note. The seeded evidence describes a checkout change on the first day of the comparison. The measured numbers are fixed and the model's wording can vary. [Demo data and expected totals](DEMO.md)

## Import your own campaign

1. Open **Data library** and enter a dataset name.
2. Select a campaign CSV and any related Markdown or text notes. To try a complete import, use the [Harbor sample files](sample-campaign-notes/). The app also offers downloadable [CSV](frontend/public/templates/campaign.csv), [Markdown](frontend/public/templates/release.md), and [text](frontend/public/templates/budget.txt) templates.
3. Click **Import dataset**, then click **Compare** beside the imported campaign. For Harbor, use October 1–7, 2026 as the baseline and October 8–14 as the comparison. Ask about the checkout release to try an investigation using your imported evidence.

The UTF-8 CSV must contain one row per campaign per calendar day. Use non-negative integers for counts and non-negative USD amounts for spend and revenue. The CSV limit is 5 MiB.

```csv
date,campaign_id,impressions,clicks,spend,purchases,attributed_revenue
2026-10-01,harbor-autumn,10000,200,100,20,1000
```

Each optional UTF-8 note starts with YAML metadata. Supply a `campaign_id` that appears in the CSV, an `event_date` within that campaign's date range, and a `title`. Set `live_change: true` for an event you want eligible as evidence for a hypothesis. An import accepts up to 40 notes at 256 KiB each.

```markdown
---
campaign_id: harbor-autumn
event_date: "2026-10-08"
title: Harbor checkout update
category: landing_page_release
live_change: true
source_reference: harbor-deploy-108
---

The landing-page release introduced a checkout form with a required phone number field.
```

Use campaign data covering both periods in full for a before-and-after investigation. Each import has its own dataset identity and Chroma collection. The data library is shared by anyone who can reach the running instance, so use public or fictional data if you share access.

## Project layout and data storage

| Path | Contents |
| --- | --- |
| [frontend/](frontend/) | React, TypeScript, Vite, Tailwind CSS, and Recharts |
| [backend/](backend/) | FastAPI routes, KPI calculations, CSV validation, retrieval, and Ollama integration |
| [backend/data/notes/](backend/data/notes/) | Seeded Markdown evidence |
| [sample-campaign-notes/](sample-campaign-notes/) | Example CSV and notes for testing imports |
| [compose.yaml](compose.yaml) | Local services and persistent volumes |

Manual runs store uploads and Chroma under `backend/.chroma/` and the MiniLM model cache under `backend/.model-cache/`. Set `CAMPAIGN_CHROMA_PATH` to use a different data directory, using the same setting for indexing and API startup. Compose keeps its data in Docker volumes separate from the manual setup.

If the app reports an unavailable evidence index, check the indexing output and rerun `python -m backend.cli.index_notes` for a manual setup. For Compose, inspect `docker compose logs model-init api`. If the model is unavailable in a manual setup, confirm Ollama is running and `ollama list` includes `qwen2.5:0.5b`.

For implementation details, see the [backend guide](backend/README.md), [retrieval guide](RETRIEVAL.md), [note format](NOTES.md), and [investigation API](INVESTIGATIONS.md). The [optional deployment guide](deploy/README.md) covers hosting the Docker stack.
