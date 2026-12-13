"""Shared schema building blocks."""
from datetime import datetime
from typing import Annotated, Generic, TypeVar

from pydantic import AfterValidator, BaseModel, ConfigDict

from app.core.time import ensure_utc

T = TypeVar("T")

# A datetime that is always normalised to aware UTC after validation.
UTCDatetime = Annotated[datetime, AfterValidator(ensure_utc)]


class ORMModel(BaseModel):
    """Base for response schemas built from SQLAlchemy objects."""

    model_config = ConfigDict(from_attributes=True)


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
    total_pages: int


class MessageResponse(BaseModel):
    detail: str
