"""Lazy, cached MiniLM encoding shared by indexing and search."""
from functools import lru_cache
from threading import Lock

from backend.core.config import MODEL_NAME, MODEL_REVISION, MODEL_CACHE_DIR

EMBEDDING_LOCK = Lock()


@lru_cache(maxsize=1)
def embedding_model():
    from sentence_transformers import SentenceTransformer
    return SentenceTransformer(MODEL_NAME, revision=MODEL_REVISION, device="cpu",
                               cache_folder=str(MODEL_CACHE_DIR))


def embed(texts: list[str]) -> list[list[float]]:
    with EMBEDDING_LOCK:
        model = embedding_model()
        for text in texts:
            if len(model.tokenizer.encode(text)) > model.max_seq_length:
                raise ValueError("Text exceeds MiniLM token window; shorten the query or split the Markdown section.")
        return model.encode(texts, normalize_embeddings=True, show_progress_bar=False).tolist()
