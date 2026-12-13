"""Booking endpoints for the signed-in user."""
from fastapi import APIRouter

from app.api.deps import CurrentUser, DbSession
from app.schemas.booking import BookingRead
from app.services.booking_service import BookingService

router = APIRouter(prefix="/bookings", tags=["Bookings"])


@router.get("/me", response_model=list[BookingRead])
def my_bookings(user: CurrentUser, db: DbSession):
    return [BookingRead.model_validate(b) for b in BookingService(db).list_for_user(user)]


@router.post("/{booking_id}/cancel", response_model=BookingRead)
def cancel_booking(booking_id: int, user: CurrentUser, db: DbSession):
    """Owner only, before the event starts, once. Restores the seats."""
    return BookingRead.model_validate(BookingService(db).cancel(user, booking_id))
