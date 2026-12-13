"""Helpers for building test data directly in the database and for calling the API."""
import uuid
from datetime import timedelta
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password
from app.core.time import utcnow
from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User, UserRole


def create_user(db: Session, *, email="user@example.com", full_name="Test User",
                password="Passw0rd1", role=UserRole.USER) -> User:
    user = User(full_name=full_name, email=email, hashed_password=hash_password(password), role=role)
    db.add(user)
    db.commit()
    return user


def create_event(db: Session, **overrides) -> Event:
    data = {
        "event_code": f"EV-{uuid.uuid4().hex[:8].upper()}",
        "name": "Test Concert",
        "description": "A test event",
        "venue": "Main Hall",
        "category": "concert",
        "event_date": utcnow() + timedelta(days=7),
        "ticket_price": Decimal("500.00"),
        "total_seats": 10,
        "image_url": None,
    }
    data.update(overrides)
    data.setdefault("available_seats", data["total_seats"])
    event = Event(**data)
    db.add(event)
    db.commit()
    return event


def auth_headers(user: User) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user.id, user.role.value)}"}


def event_payload(**overrides) -> dict:
    payload = {
        "event_code": f"NEW-{uuid.uuid4().hex[:6].upper()}",
        "name": "Sunset Sessions",
        "description": "An evening of live music.",
        "venue": "Lakeside Arena",
        "category": "concert",
        "event_date": (utcnow() + timedelta(days=30)).isoformat(),
        "ticket_price": "750.00",
        "total_seats": 100,
        "image_url": None,
    }
    payload.update(overrides)
    return payload


def available_seats(db: Session, event_id: int) -> int:
    """Fresh read straight from the database (never served from the session cache)."""
    return db.scalar(select(Event.available_seats).where(Event.id == event_id))


def booking_rows(db: Session, event_id: int | None = None) -> list[Booking]:
    query = select(Booking)
    if event_id is not None:
        query = query.where(Booking.event_id == event_id)
    return list(db.scalars(query).all())


def book(client, user: User, event_id: int, tickets: int):
    return client.post(f"/api/events/{event_id}/book", json={"tickets": tickets}, headers=auth_headers(user))
