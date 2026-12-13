"""Database access for bookings."""
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking


class BookingRepository:
    def __init__(self, db: Session):
        self.db = db

    def add(self, booking: Booking) -> Booking:
        self.db.add(booking)
        self.db.flush()
        return booking

    def get_with_event(self, booking_id: int) -> Booking | None:
        return self.db.scalar(
            select(Booking).options(joinedload(Booking.event)).where(Booking.id == booking_id)
        )

    def list_for_user(self, user_id: int) -> list[Booking]:
        return list(
            self.db.scalars(
                select(Booking)
                .options(joinedload(Booking.event))
                .where(Booking.user_id == user_id)
                .order_by(Booking.booked_at.desc(), Booking.id.desc())
            ).all()
        )

    def has_any_for_event(self, event_id: int) -> bool:
        return self.db.scalar(select(Booking.id).where(Booking.event_id == event_id).limit(1)) is not None
