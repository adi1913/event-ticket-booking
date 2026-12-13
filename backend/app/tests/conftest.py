"""Pytest fixtures. Uses a throwaway SQLite *file* database (not in-memory) so that the
concurrency tests can open several real connections against the same database.

The environment is configured BEFORE the app is imported, so the application's own engine
points at the test database.
"""
import os
import tempfile

_TMP_DIR = tempfile.mkdtemp(prefix="ticket_tests_")
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(_TMP_DIR, 'test.db')}"
os.environ["AUTO_CREATE_TABLES"] = "false"
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-0123456789abcdef"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.db.base import Base  # noqa: E402
from app.db.session import SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models.user import UserRole  # noqa: E402
from app.tests.factories import create_event, create_user  # noqa: E402
from app.core.time import utcnow  # noqa: E402
from datetime import timedelta  # noqa: E402


@pytest.fixture(autouse=True)
def _fresh_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


@pytest.fixture
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client():
    # Not used as a context manager on purpose: that would run the startup hook.
    return TestClient(app)


@pytest.fixture
def user(db):
    return create_user(db, email="user@example.com", full_name="Regular User")


@pytest.fixture
def other_user(db):
    return create_user(db, email="other@example.com", full_name="Other User")


@pytest.fixture
def admin(db):
    return create_user(db, email="admin@example.com", full_name="Admin User", role=UserRole.ADMIN)


@pytest.fixture
def event(db):
    """Upcoming event: 10 seats at 500.00."""
    return create_event(db, name="Test Concert", total_seats=10)


@pytest.fixture
def past_event(db):
    return create_event(db, name="Old Gig", event_date=utcnow() - timedelta(days=2))
