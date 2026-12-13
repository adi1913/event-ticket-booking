"""Event endpoints (plus booking / add-seats, which hang off an event)."""
from typing import Annotated

from fastapi import APIRouter, Query, Response, status

from app.api.deps import AdminUser, CurrentUser, DbSession
from app.schemas.booking import BookEventRequest, BookingRead
from app.schemas.common import Page
from app.schemas.event import AddSeatsRequest, EventCreate, EventFilters, EventRead, EventUpdate
from app.services.booking_service import BookingService
from app.services.event_service import EventService

router = APIRouter(prefix="/events", tags=["Events"])

Filters = Annotated[EventFilters, Query()]


@router.post("", response_model=EventRead, status_code=status.HTTP_201_CREATED)
def create_event(data: EventCreate, _: AdminUser, db: DbSession):
    """Admin only. Rejects a duplicate event_code with 409."""
    return EventRead.model_validate(EventService(db).create(data))


@router.get("", response_model=Page[EventRead])
def list_events(filters: Filters, db: DbSession):
    """Public. Upcoming events by default (soonest first), paginated."""
    return EventService(db).search(filters)


# Declared before /{event_id} so "search" is not parsed as an id.
@router.get("/search", response_model=Page[EventRead])
def search_events(filters: Filters, db: DbSession):
    """Public. Filter by name (q), venue, category, date range and price range; sort and paginate."""
    return EventService(db).search(filters)


@router.get("/{event_id}", response_model=EventRead)
def get_event(event_id: int, db: DbSession):
    return EventRead.model_validate(EventService(db).get(event_id))


@router.put("/{event_id}", response_model=EventRead)
def update_event(event_id: int, data: EventUpdate, _: AdminUser, db: DbSession):
    return EventRead.model_validate(EventService(db).update(event_id, data))


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(event_id: int, _: AdminUser, db: DbSession) -> Response:
    EventService(db).delete(event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{event_id}/book", response_model=BookingRead, status_code=status.HTTP_201_CREATED)
def book_event(event_id: int, data: BookEventRequest, user: CurrentUser, db: DbSession):
    return BookingRead.model_validate(BookingService(db).book(user, event_id, data.tickets))


@router.post("/{event_id}/add-seats", response_model=EventRead)
def add_seats(event_id: int, data: AddSeatsRequest, _: AdminUser, db: DbSession):
    return EventRead.model_validate(EventService(db).add_seats(event_id, data.seats))
