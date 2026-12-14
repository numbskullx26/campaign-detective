from typing import Annotated
from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from backend.data.datasets import catalog
from backend.services.imports.datasets import ImportErrors, import_dataset

router = APIRouter(tags=["datasets"])


@router.get("/datasets")
def list_datasets() -> dict:
    return {"datasets": catalog()}


@router.post("/datasets", status_code=201)
def create_dataset(name: Annotated[str, Form()], metrics: Annotated[UploadFile, File()],
                   notes: Annotated[list[UploadFile] | None, File()] = None) -> dict:
    try:
        return import_dataset(name, metrics, notes or [])
    except ImportErrors as error:
        raise HTTPException(422, detail=error.issues) from error
