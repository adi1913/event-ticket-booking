"""Event management and search rules."""
from sqlalchemy import update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError
from app.models.event import Event
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.schemas.common import Page
from app.schemas.event import EventCreate, EventFilters, EventRead, EventUpdate


class EventService:
    def __init__(self, db: Session):
        self.db = db
        self.events = EventRepository(db)
        self.bookings = BookingRepository(db)

    def create(self, data: EventCreate) -> Event:
        if self.events.get_by_code(data.event_code):
            raise ConflictError(f"An event with code '{data.event_code}' already exists")
        event = Event(**data.model_dump(), available_seats=data.total_seats)
        return self._commit(lambda: self.events.add(event), event_code=data.event_code)

    def get(self, event_id: int) -> Event:
        event = self.events.get(event_id)
        if event is None:
            raise NotFoundError("Event not found")
        return event

    def search(self, filters: EventFilters) -> Page[EventRead]:
        items, total = self.events.search(filters)
        return Page[EventRead](
            items=[EventRead.model_validate(e) for e in items],
            total=total,
            page=filters.page,
            page_size=filters.page_size,
            total_pages=self.events.total_pages(total, filters.page_size),
        )

    def update(self, event_id: int, data: EventUpdate) -> Event:
        event = self.get(event_id)
        changes = data.model_dump(exclude_unset=True)
        new_code = changes.get("event_code")
        if new_code and new_code != event.event_code:
            clash = self.events.get_by_code(new_code)
            if clash and clash.id != event.id:
                raise ConflictError(f"An event with code '{new_code}' already exists")
        for field, value in changes.items():
            # Only image_url may be cleared with an explicit null; other fields ignore nulls.
            if value is None and field != "image_url":
                continue
            setattr(event, field, value)
        return self._commit(lambda: event, event_code=new_code or event.event_code)

    def delete(self, event_id: int) -> None:
        event = self.get(event_id)
        if self.bookings.has_any_for_event(event.id):
            raise ConflictError("This event has bookings and cannot be deleted")
        self.events.delete(event)
        self.db.commit()

    def add_seats(self, event_id: int, seats: int) -> Event:
        """Atomic increment, so concurrent admin/booking requests never lose an update."""
        self.get(event_id)
        self.db.execute(
            update(Event)
            .where(Event.id == event_id)
            .values(total_seats=Event.total_seats + seats, available_seats=Event.available_seats + seats)
            .execution_options(synchronize_session=False)
        )
        self.db.commit()
        return self.db.get(Event, event_id, populate_existing=True)

    def _commit(self, action, event_code: str) -> Event:
        try:
            event = action()
            self.db.commit()
        except IntegrityError:  # unique event_code lost a race
            self.db.rollback()
            raise ConflictError(f"An event with code '{event_code}' already exists")
        return event
