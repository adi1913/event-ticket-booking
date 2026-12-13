"""Import every model so Base.metadata (and Alembic) sees all tables."""
from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.models.user import User, UserRole

__all__ = ["Booking", "BookingStatus", "Event", "User", "UserRole"]
