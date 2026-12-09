# Campaign Detective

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
