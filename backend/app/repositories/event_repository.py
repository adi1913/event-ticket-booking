"""Database access for events, including search."""
import math

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.time import utcnow
from app.models.event import Event
from app.schemas.event import EventFilters, EventSort


def _like_pattern(term: str) -> str:
    """Escape LIKE wildcards so user input is matched literally."""
    escaped = term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"


class EventRepository:
    def __init__(self, db: Session):
        self.db = db

    def get(self, event_id: int) -> Event | None:
        return self.db.get(Event, event_id)

    def get_by_code(self, code: str) -> Event | None:
        return self.db.scalar(select(Event).where(Event.event_code == code.upper()))

    def add(self, event: Event) -> Event:
        self.db.add(event)
        self.db.flush()
        return event

    def delete(self, event: Event) -> None:
        self.db.delete(event)
        self.db.flush()

    def search(self, f: EventFilters) -> tuple[list[Event], int]:
        """Return (items for the requested page, total matching rows)."""
        conditions = []
        if not f.include_past:
            conditions.append(Event.event_date > utcnow())
        if f.q:
            conditions.append(Event.name.ilike(_like_pattern(f.q), escape="\\"))
        if f.venue:
            conditions.append(Event.venue.ilike(_like_pattern(f.venue), escape="\\"))
        if f.category:
            conditions.append(func.lower(Event.category) == f.category.strip().lower())
        if f.date_from:
            conditions.append(Event.event_date >= f.date_from)
        if f.date_to:
            conditions.append(Event.event_date <= f.date_to)
        if f.min_price is not None:
            conditions.append(Event.ticket_price >= f.min_price)
        if f.max_price is not None:
            conditions.append(Event.ticket_price <= f.max_price)

        order = {
            EventSort.UPCOMING: (Event.event_date.asc(), Event.id.asc()),
            EventSort.PRICE_ASC: (Event.ticket_price.asc(), Event.event_date.asc(), Event.id.asc()),
            EventSort.PRICE_DESC: (Event.ticket_price.desc(), Event.event_date.asc(), Event.id.asc()),
        }[f.sort]

        total = self.db.scalar(select(func.count()).select_from(Event).where(*conditions)) or 0
        items = self.db.scalars(
            select(Event)
            .where(*conditions)
            .order_by(*order)
            .offset((f.page - 1) * f.page_size)
            .limit(f.page_size)
        ).all()
        return list(items), total

    @staticmethod
    def total_pages(total: int, page_size: int) -> int:
        return math.ceil(total / page_size) if total else 0
