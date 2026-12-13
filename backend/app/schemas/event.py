"""Event schemas."""
from datetime import datetime
from decimal import Decimal
from enum import Enum
from typing import Annotated

from pydantic import BaseModel, Field, StrictInt, computed_field, field_validator, model_validator

from app.core.time import utcnow
from app.schemas.common import ORMModel, UTCDatetime

Price = Annotated[Decimal, Field(ge=0, max_digits=10, decimal_places=2)]
EVENT_CODE_PATTERN = r"^[A-Za-z0-9_-]+$"


class EventBase(BaseModel):
    event_code: str = Field(min_length=2, max_length=30, pattern=EVENT_CODE_PATTERN)
    name: str = Field(min_length=2, max_length=200)
    description: str = Field(default="", max_length=5000)
    venue: str = Field(min_length=2, max_length=200)
    category: str = Field(min_length=2, max_length=50)
    event_date: UTCDatetime
    ticket_price: Price
    total_seats: StrictInt = Field(ge=1, le=1_000_000)
    image_url: str | None = Field(default=None, max_length=500)

    @field_validator("event_code")
    @classmethod
    def upper_code(cls, v: str) -> str:
        return v.upper()

    @field_validator("name", "venue", "category")
    @classmethod
    def strip_text(cls, v: str) -> str:
        return v.strip()


class EventCreate(EventBase):
    """Admins may create past events (useful for seeding), so event_date is not forced to the future."""


class EventUpdate(BaseModel):
    """Partial update. total_seats is absent on purpose: use the add-seats endpoint."""

    event_code: str | None = Field(default=None, min_length=2, max_length=30, pattern=EVENT_CODE_PATTERN)
    name: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    venue: str | None = Field(default=None, min_length=2, max_length=200)
    category: str | None = Field(default=None, min_length=2, max_length=50)
    event_date: UTCDatetime | None = None
    ticket_price: Price | None = None
    image_url: str | None = Field(default=None, max_length=500)

    @field_validator("event_code")
    @classmethod
    def upper_code(cls, v: str | None) -> str | None:
        return v.upper() if v else v


class AddSeatsRequest(BaseModel):
    seats: StrictInt = Field(ge=1, le=100_000)


class EventRead(ORMModel):
    id: int
    event_code: str
    name: str
    description: str
    venue: str
    category: str
    event_date: datetime
    ticket_price: Decimal
    total_seats: int
    available_seats: int
    image_url: str | None
    created_at: datetime

    @computed_field
    @property
    def is_sold_out(self) -> bool:
        return self.available_seats <= 0

    @computed_field
    @property
    def has_started(self) -> bool:
        return self.event_date <= utcnow()


class EventSummary(ORMModel):
    """Compact event info embedded in booking responses."""

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    event_date: datetime
    image_url: str | None


class EventSort(str, Enum):
    UPCOMING = "upcoming"
    PRICE_ASC = "price_asc"
    PRICE_DESC = "price_desc"


class EventFilters(BaseModel):
    """Query parameters for listing / searching events."""

    q: str | None = Field(default=None, max_length=200, description="Matches event name")
    venue: str | None = Field(default=None, max_length=200)
    category: str | None = Field(default=None, max_length=50)
    date_from: UTCDatetime | None = None
    date_to: UTCDatetime | None = None
    min_price: Decimal | None = Field(default=None, ge=0)
    max_price: Decimal | None = Field(default=None, ge=0)
    include_past: bool = Field(default=False, description="Include events that already started (admin tables)")
    sort: EventSort = EventSort.UPCOMING
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=12, ge=1, le=100)

    @model_validator(mode="after")
    def check_ranges(self) -> "EventFilters":
        if self.date_from and self.date_to and self.date_from > self.date_to:
            raise ValueError("date_from must not be after date_to")
        if self.min_price is not None and self.max_price is not None and self.min_price > self.max_price:
            raise ValueError("min_price must not be greater than max_price")
        return self
