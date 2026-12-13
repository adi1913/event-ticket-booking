"""Booking and admin statistics schemas."""
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field, StrictInt, computed_field

from app.core.time import ensure_utc, utcnow
from app.models.booking import BookingStatus
from app.schemas.common import ORMModel
from app.schemas.event import EventSummary


class BookEventRequest(BaseModel):
    # StrictInt rejects 1.5, "2" and true, so only whole numbers get through.
    tickets: StrictInt = Field(ge=1, le=100)


class BookingRead(ORMModel):
    id: int
    booking_reference: str
    tickets: int
    ticket_price_at_booking: Decimal
    total_price: Decimal
    booking_status: BookingStatus
    booked_at: datetime
    cancelled_at: datetime | None
    event: EventSummary

    @computed_field
    @property
    def can_cancel(self) -> bool:
        """True while the booking is confirmed and the event has not started."""
        return self.booking_status == BookingStatus.CONFIRMED and ensure_utc(self.event.event_date) > utcnow()


class AdminStats(BaseModel):
    total_events: int
    upcoming_events: int
    total_bookings: int  # confirmed bookings only
    tickets_sold: int
    available_seats: int  # across upcoming events
    revenue: Decimal  # confirmed bookings only
