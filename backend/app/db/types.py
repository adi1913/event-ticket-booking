"""Custom column types."""
from datetime import datetime

from sqlalchemy import DateTime
from sqlalchemy.types import TypeDecorator

from app.core.time import ensure_utc


class UTCDateTime(TypeDecorator):
    """Timezone-aware UTC datetime that behaves identically on PostgreSQL and SQLite.

    SQLite discards tzinfo, so values are normalised to UTC on the way in and
    re-tagged as UTC on the way out.
    """

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect):
        return ensure_utc(value) if value is not None else None

    def process_result_value(self, value: datetime | None, dialect):
        return ensure_utc(value) if value is not None else None
