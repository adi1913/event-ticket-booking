"""Admin-only endpoints."""
from fastapi import APIRouter

from app.api.deps import AdminUser, DbSession
from app.schemas.booking import AdminStats
from app.services.booking_service import BookingService

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/stats", response_model=AdminStats)
def stats(_: AdminUser, db: DbSession):
    return BookingService(db).admin_stats()
