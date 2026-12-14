"""Lazy, cached MiniLM encoding shared by indexing and search."""
from functools import lru_cache
from threading import Lock

from backend.core.config import MODEL_NAME, MODEL_REVISION, MODEL_CACHE_DIR

EMBEDDING_LOCK = Lock()


class TextTooLong(ValueError):
    def __init__(self, index):
        self.index = index
        super().__init__("Text exceeds the MiniLM token window. Shorten the query or split the note section.")


@lru_cache(maxsize=1)
def embedding_model():
    from sentence_transformers import SentenceTransformer
    return SentenceTransformer(MODEL_NAME, revision=MODEL_REVISION, device="cpu",
                               cache_folder=str(MODEL_CACHE_DIR))


def embed(texts: list[str]) -> list[list[float]]:
    with EMBEDDING_LOCK:
        model = embedding_model()
        for index, text in enumerate(texts):
            if len(model.tokenizer.encode(text)) > model.max_seq_length:
                raise TextTooLong(index)
        return model.encode(texts, normalize_embeddings=True, show_progress_bar=False).tolist()
