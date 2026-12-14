"""Assemble resource routers under the existing /api prefix."""
from fastapi import APIRouter
from backend.api.routes import campaigns, datasets, evidence, health, investigations, metrics

router = APIRouter(prefix="/api")
for resource in (health, campaigns, metrics, investigations, evidence, datasets):
    router.include_router(resource.router)

__all__ = ["router"]
