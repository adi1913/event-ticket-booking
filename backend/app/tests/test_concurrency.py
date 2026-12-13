"""Simultaneous requests must never oversell or double-restore seats.

These drive the service layer from many threads, each with its own database session
(i.e. its own connection), released at the same instant by a barrier.
"""
import threading
from concurrent.futures import ThreadPoolExecutor

import pytest

from app.core.exceptions import ConflictError
from app.db.session import SessionLocal
from app.services.booking_service import BookingService
from app.tests.factories import available_seats, booking_rows, create_event

pytestmark = pytest.mark.concurrency


@pytest.mark.parametrize(
    "seats,per_booking,workers,expected_successes",
    [(5, 1, 12, 5), (10, 2, 8, 5), (7, 3, 6, 2)],
)
def test_simultaneous_bookings_never_oversell(db, user, seats, per_booking, workers, expected_successes):
    event = create_event(db, total_seats=seats)
    barrier = threading.Barrier(workers)

    def attempt(_):
        session = SessionLocal()
        try:
            barrier.wait(timeout=20)
            BookingService(session).book(user, event.id, per_booking)
            return "booked"
        except ConflictError:
            return "rejected"
        finally:
            session.close()

    with ThreadPoolExecutor(max_workers=workers) as pool:
        results = list(pool.map(attempt, range(workers)))

    assert results.count("booked") == expected_successes
    assert results.count("rejected") == workers - expected_successes
    remaining = available_seats(db, event.id)
    assert remaining == seats - expected_successes * per_booking
    assert remaining >= 0
    sold = sum(b.tickets for b in booking_rows(db, event.id))
    assert sold == expected_successes * per_booking


def test_simultaneous_cancellations_restore_seats_only_once(db, user):
    event = create_event(db, total_seats=10)
    booking = BookingService(db).book(user, event.id, 3)
    assert available_seats(db, event.id) == 7

    workers = 6
    barrier = threading.Barrier(workers)

    def attempt(_):
        session = SessionLocal()
        try:
            barrier.wait(timeout=20)
            BookingService(session).cancel(user, booking.id)
            return "cancelled"
        except ConflictError:
            return "rejected"
        finally:
            session.close()

    with ThreadPoolExecutor(max_workers=workers) as pool:
        results = list(pool.map(attempt, range(workers)))

    assert results.count("cancelled") == 1
    assert results.count("rejected") == workers - 1
    assert available_seats(db, event.id) == 10  # restored exactly once
