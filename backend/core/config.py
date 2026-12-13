"""Paths and retrieval identity, independent of the current working directory."""
import os
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
DEMO_NOTES_DIR = BACKEND_ROOT / "data" / "notes"
MODEL_CACHE_DIR = BACKEND_ROOT / ".model-cache"
MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"
MODEL_REVISION = "1110a243fdf4706b3f48f1d95db1a4f5529b4d41"
COLLECTION_NAME = "campaign_detective_notes_v1"
CORPUS = "campaign-detective-demo"


def storage_path() -> Path:
    return Path(os.environ.get("CAMPAIGN_CHROMA_PATH", str(BACKEND_ROOT / ".chroma"))).resolve()
