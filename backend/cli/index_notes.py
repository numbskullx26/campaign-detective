"""Run from the repository root: python -m backend.cli.index_notes."""
import argparse
import json
from pathlib import Path
from backend.core.config import DEMO_NOTES_DIR
from backend.retrieval.store import index_notes


def main():
    parser = argparse.ArgumentParser(description="Synchronize demo Markdown notes into persistent Chroma.")
    parser.add_argument("--notes-dir", type=Path, default=DEMO_NOTES_DIR)
    parser.add_argument("--storage-path", type=Path)
    args = parser.parse_args()
    print(json.dumps(index_notes(args.notes_dir, args.storage_path), indent=2))


if __name__ == "__main__":
    main()
