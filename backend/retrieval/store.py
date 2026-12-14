"""Local MiniLM embeddings and persistent, prefiltered Chroma evidence search."""
from datetime import date
from functools import lru_cache
import hashlib
import json
from pathlib import Path

from backend.data.datasets import upload_id
from backend.retrieval.documents import load_chunks
from backend.domain.models import CampaignNote, EvidenceHit

from backend.core.config import COLLECTION_NAME, CORPUS, DEMO_NOTES_DIR, MODEL_NAME, MODEL_REVISION, storage_path
from backend.retrieval.embeddings import TextTooLong, embed


class RetrievalUnavailable(RuntimeError):
    pass


@lru_cache(maxsize=4)
def client_for(path: str):
    import chromadb
    from chromadb.config import Settings
    return chromadb.PersistentClient(path=path, settings=Settings(anonymized_telemetry=False))


def filter_metadata(campaign_id: str, start_date: date, end_date: date, corpus: str = CORPUS) -> dict:
    return {"$and": [
        {"corpus": {"$eq": corpus}},
        {"campaign_id": {"$eq": campaign_id}},
        {"event_day": {"$gte": start_date.toordinal()}},
        {"event_day": {"$lte": end_date.toordinal()}},
    ]}


def index_notes(directory: Path = DEMO_NOTES_DIR, path: Path | None = None) -> dict:
    chunks = load_chunks(directory)  # Validate every source before touching the index.
    return sync_chunks(chunks, path or storage_path(), COLLECTION_NAME, CORPUS)


def sync_chunks(chunks: list[CampaignNote], path: Path, collection_name: str, corpus: str) -> dict:
    collection = client_for(str(path.resolve())).get_or_create_collection(
        collection_name, embedding_function=None,
        configuration={"hnsw": {"space": "cosine"}},
        metadata={"embedding_model": MODEL_NAME, "embedding_revision": MODEL_REVISION, "ready": False},
    )
    if collection.metadata.get("embedding_model") != MODEL_NAME:
        raise ValueError("Collection embedding model does not match MiniLM.")
    existing = collection.get(where={"corpus": corpus}, include=["metadatas"])
    old = dict(zip(existing["ids"], existing["metadatas"]))
    ids = {note.chunk_id for note in chunks}
    documents, metadata, changed_ids = [], [], []
    for note in chunks:
        values = note.model_dump(mode="json")
        fingerprint = hashlib.sha256(json.dumps({"note": values, "model": MODEL_NAME,
            "revision": MODEL_REVISION, "normalize": True, "chunker": "anchored-sections-v1"}, sort_keys=True).encode()).hexdigest()
        if old.get(note.chunk_id, {}).get("fingerprint") == fingerprint:
            continue
        documents.append(f"{note.document_title}\n{note.section}\n{note.description}")
        metadata.append({**values, "event_day": note.event_date.toordinal(),
                         "corpus": corpus, "fingerprint": fingerprint})
        changed_ids.append(note.chunk_id)
    embeddings = []
    for offset in range(0, len(documents), 128):
        batch = slice(offset, offset + 128)
        try:
            embeddings.extend(embed(documents[batch]))
        except TextTooLong as exc:
            filename = metadata[offset + exc.index]["source_path"]
            raise ValueError(f"{filename}: {exc}") from exc
    mutable_metadata = {key: value for key, value in collection.metadata.items() if not key.startswith('hnsw:')}
    mutable_metadata['embedding_revision'] = MODEL_REVISION
    collection.modify(metadata={**mutable_metadata, "ready": False})
    for offset in range(0, len(documents), 128):
        batch = slice(offset, offset + 128)
        collection.upsert(ids=changed_ids[batch], embeddings=embeddings[batch], documents=documents[batch], metadatas=metadata[batch])
    obsolete = sorted(set(old) - ids)
    if obsolete:
        collection.delete(ids=obsolete)  # Only IDs previously owned by this corpus.
    collection.modify(metadata={**mutable_metadata, "ready": True})
    return {"embedding_model": MODEL_NAME, "storage_path": str(path.resolve()),
            "indexed_chunks": len(chunks), "upserted": len(changed_ids),
            "removed_chunk_ids": obsolete, "chunk_ids": sorted(ids)}


def search_evidence(campaign_id: str, start_date: date, end_date: date,
                    query: str, top_k: int = 5) -> list[EvidenceHit]:
    if start_date > end_date or not query.strip() or not 1 <= top_k <= 20:
        raise ValueError("Invalid evidence-search parameters")
    try:
        path = storage_path()
        if not path.is_dir():
            raise RetrievalUnavailable("Evidence index missing. Run: python -m backend.cli.index_notes")
        dataset_id = upload_id(campaign_id)
        collection_name = f"upload_{dataset_id}" if dataset_id else COLLECTION_NAME
        collection = client_for(str(path)).get_collection(collection_name, embedding_function=None)
        if collection.metadata.get("embedding_model") != MODEL_NAME or collection.metadata.get("embedding_revision") != MODEL_REVISION or not collection.metadata.get("ready"):
            raise RetrievalUnavailable("Evidence index is not ready. Run: python -m backend.cli.index_notes")
        where = filter_metadata(campaign_id, start_date, end_date, dataset_id or CORPUS)
        candidates = collection.get(where=where, include=[])["ids"]
        if not candidates:
            return []
        result = collection.query(query_embeddings=embed([query]), where=where,
                                  n_results=min(top_k, len(candidates)),
                                  include=["metadatas", "distances"])
        hits = []
        fields = set(CampaignNote.model_fields)
        for chunk_id, metadata, distance in zip(result["ids"][0], result["metadatas"][0], result["distances"][0]):
            note = CampaignNote.model_validate({key: value for key, value in metadata.items() if key in fields})
            hits.append(EvidenceHit(chunk_id=chunk_id, distance=distance, note=note))
        return sorted(hits, key=lambda hit: (hit.distance, hit.chunk_id))
    except ValueError:
        raise
    except RetrievalUnavailable:
        raise
    except Exception as error:
        raise RetrievalUnavailable("Evidence retrieval failed; check the local model/index and run python -m backend.cli.index_notes.") from error
