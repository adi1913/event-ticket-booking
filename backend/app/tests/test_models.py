"""Database-level safety nets that back up the service-layer rules."""
import pytest
from sqlalchemy.exc import IntegrityError

from app.tests.factories import create_event, create_user


def test_database_rejects_available_seats_above_total(db):
    with pytest.raises(IntegrityError):
        create_event(db, total_seats=5, available_seats=6)
    db.rollback()


def test_database_rejects_negative_available_seats(db):
    with pytest.raises(IntegrityError):
        create_event(db, total_seats=5, available_seats=-1)
    db.rollback()


def test_database_enforces_unique_event_code(db):
    create_event(db, event_code="SAME-1")
    with pytest.raises(IntegrityError):
        create_event(db, event_code="SAME-1")
    db.rollback()


def test_database_enforces_unique_email(db):
    create_user(db, email="dup@example.com")
    with pytest.raises(IntegrityError):
        create_user(db, email="dup@example.com")
    db.rollback()
