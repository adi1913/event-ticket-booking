"""Booking and cancellation rules.

Overbooking is prevented by a single conditional UPDATE that decrements seats only if
enough remain (and the event has not started). The database applies it atomically and, on
PostgreSQL, holds the row lock until commit, so two simultaneous requests can never both
take the last seats. The booking row is written in the same transaction; any failure rolls
the seat change back.
"""
import secrets
from decimal import Decimal

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.core.exceptions import BadRequestError, ConflictError, ForbiddenError, NotFoundError
from app.core.time import utcnow
from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.models.user import User
from app.repositories.booking_repository import BookingRepository
from app.repositories.event_repository import EventRepository
from app.schemas.booking import AdminStats

_CENTS = Decimal("0.01")


def _new_reference() -> str:
    return "BK-" + secrets.token_hex(5).upper()


class BookingService:
    def __init__(self, db: Session):
        self.db = db
        self.events = EventRepository(db)
        self.bookings = BookingRepository(db)

    def book(self, user: User, event_id: int, tickets: int) -> Booking:
        # tickets >= 1 and whole number is enforced by the request schema.
        now = utcnow()
        try:
            result = self.db.execute(
                update(Event)
                .where(Event.id == event_id, Event.available_seats >= tickets, Event.event_date > now)
                .values(available_seats=Event.available_seats - tickets)
                .execution_options(synchronize_session=False)
            )
            if result.rowcount == 0:
                self.db.rollback()
                self._raise_booking_error(event_id, tickets, now)

            event = self.db.get(Event, event_id, populate_existing=True)
            unit_price = event.ticket_price
            booking = Booking(
                booking_reference=_new_reference(),
                user_id=user.id,
                event_id=event.id,
                tickets=tickets,
                ticket_price_at_booking=unit_price,
                total_price=(unit_price * tickets).quantize(_CENTS),
                booking_status=BookingStatus.CONFIRMED,
                booked_at=now,
            )
            self.bookings.add(booking)
            self.db.commit()
        except Exception:
            self.db.rollback()  # seats are restored automatically: nothing was committed
            raise
        return self.bookings.get_with_event(booking.id)

    def cancel(self, user: User, booking_id: int) -> Booking:
        booking = self.bookings.get_with_event(booking_id)
        if booking is None:
            raise NotFoundError("Booking not found")
        if booking.user_id != user.id:
            raise ForbiddenError("You can only cancel your own bookings")
        if booking.booking_status == BookingStatus.CANCELLED:
            raise ConflictError("This booking is already cancelled")
        now = utcnow()
        if booking.event.event_date <= now:
            raise BadRequestError("This event has already started, so the booking can no longer be cancelled")

        try:
            # Claim the cancellation atomically: only one of two simultaneous requests can succeed.
            claimed = self.db.execute(
                update(Booking)
                .where(Booking.id == booking.id, Booking.booking_status == BookingStatus.CONFIRMED)
                .values(booking_status=BookingStatus.CANCELLED, cancelled_at=now)
                .execution_options(synchronize_session=False)
            )
            if claimed.rowcount == 0:
                self.db.rollback()
                raise ConflictError("This booking is already cancelled")
            self.db.execute(
                update(Event)
                .where(Event.id == booking.event_id)
                .values(available_seats=Event.available_seats + booking.tickets)
                .execution_options(synchronize_session=False)
            )
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        self.db.expire_all()
        return self.bookings.get_with_event(booking_id)

    def list_for_user(self, user: User) -> list[Booking]:
        return self.bookings.list_for_user(user.id)

    def admin_stats(self) -> AdminStats:
        now = utcnow()
        total_events = self.db.scalar(select(func.count(Event.id))) or 0
        upcoming = self.db.scalar(select(func.count(Event.id)).where(Event.event_date > now)) or 0
        seats = self.db.scalar(select(func.coalesce(func.sum(Event.available_seats), 0)).where(Event.event_date > now)) or 0
        confirmed = Booking.booking_status == BookingStatus.CONFIRMED
        total_bookings = self.db.scalar(select(func.count(Booking.id)).where(confirmed)) or 0
        tickets_sold = self.db.scalar(select(func.coalesce(func.sum(Booking.tickets), 0)).where(confirmed)) or 0
        revenue = self.db.scalar(select(func.coalesce(func.sum(Booking.total_price), 0)).where(confirmed)) or 0
        return AdminStats(
            total_events=total_events,
            upcoming_events=upcoming,
            total_bookings=total_bookings,
            tickets_sold=int(tickets_sold),
            available_seats=int(seats),
            revenue=Decimal(str(revenue)).quantize(_CENTS),
        )

    def _raise_booking_error(self, event_id: int, tickets: int, now) -> None:
        """Work out why the atomic seat update matched nothing and raise a specific error."""
        event = self.events.get(event_id)
        if event is None:
            raise NotFoundError("Event not found")
        if event.event_date <= now:
            raise BadRequestError("This event has already started and can no longer be booked")
        if event.available_seats <= 0:
            raise ConflictError("This event is sold out")
        raise ConflictError(f"Only {event.available_seats} seat(s) left; you requested {tickets}")
