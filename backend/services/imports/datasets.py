"""Publish an immutable dataset after all inputs validate and evidence is indexed."""
from pathlib import Path
from uuid import uuid4

import yaml

from backend.core.config import storage_path
from backend.data.datasets import catalog, save_dataset
from backend.retrieval.store import client_for, sync_chunks
from backend.services.imports.parse import campaign_csv, dated_note


class ImportErrors(ValueError):
    def __init__(self, issues):
        self.issues = issues


def read_file(file, limit):
    content = file.file.read(limit + 1)
    if len(content) > limit:
        raise ValueError(f"File exceeds the {limit // 1024} KiB limit.")
    try:
        return content.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise ValueError("Save this file as UTF-8.") from exc


def import_dataset(name, csv_file, note_files):
    dataset_id = uuid4().hex
    filename = Path(csv_file.filename or "metrics.csv").name
    issues = []
    if not name.strip() or len(name.strip()) > 100:
        issues.append({"file": "Dataset name", "message": "Enter a name of 1–100 characters."})
    if len(note_files) > 40:
        raise ImportErrors([{"file": "Notes", "message": "Choose up to 40 note files per dataset."}])
    try:
        rows, ranges = campaign_csv(read_file(csv_file, 5 * 1024**2), filename, issues)
    except ValueError as exc:
        raise ImportErrors([*issues, {"file": filename, "message": str(exc)}]) from exc
    notes, filenames, note_ids = [], set(), set()
    for file in note_files:
        note_filename = Path(file.filename or "untitled").name
        try:
            if note_filename in filenames:
                raise ValueError("Duplicate note filename in this upload.")
            filenames.add(note_filename)
            chunks = dated_note(read_file(file, 256 * 1024), note_filename, ranges, dataset_id)
            key = chunks[0].campaign_id, chunks[0].note_id
            if key in note_ids:
                raise ValueError("Duplicate note_id for this campaign.")
            note_ids.add(key)
            notes.extend(chunks)
        except (ValueError, yaml.YAMLError) as exc:
            issues.append({"file": note_filename, "message": str(exc)})
    if issues:
        raise ImportErrors(issues)
    for row in rows:
        row["campaign_id"] = f"upload:{dataset_id}:{row['campaign_id']}"

    path = storage_path()
    collection = f"upload_{dataset_id}"
    try:
        sync_chunks(notes, path, collection, dataset_id)
        save_dataset(dataset_id, name.strip(), rows, ranges, notes, len(note_files))
    except Exception as exc:
        # This private collection cannot be referenced by any other import.
        client = client_for(str(path))
        if collection in (c.name for c in client.list_collections()):
            client.delete_collection(collection)
        if isinstance(exc, ValueError):
            raise ImportErrors([{"file": "Notes", "message": str(exc)}]) from exc
        raise
    return next(d for d in catalog() if d["id"] == dataset_id)
