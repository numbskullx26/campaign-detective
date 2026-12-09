from fastapi import FastAPI

app = FastAPI(title="Campaign Detective API", version="0.1.0")


@app.get("/api/health")
async def health() -> dict[str, str]:
    """Report whether the API is ready to receive requests."""
    return {"status": "ok"}
