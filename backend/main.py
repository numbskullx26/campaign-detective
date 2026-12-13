"""Application composition; development entry point: backend.main:app."""
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from backend.api.router import router
from backend.retrieval.store import RetrievalUnavailable


def create_app() -> FastAPI:
    application = FastAPI(title="Campaign Detective API", version="0.1.0")
    application.include_router(router)

    @application.exception_handler(RetrievalUnavailable)
    async def retrieval_unavailable(_request: Request, error: RetrievalUnavailable):
        return JSONResponse(status_code=503, content={"detail": str(error)})

    return application


app = create_app()

__all__ = ["app", "create_app"]
