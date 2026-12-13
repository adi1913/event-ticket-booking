"""Cancellation rules and seat restoration."""
from datetime import timedelta

from sqlalchemy import update

from app.core.time import utcnow
from app.models.event import Event
from app.tests.factories import auth_headers, available_seats, book


def cancel(client, user, booking_id):
    return client.post(f"/api/bookings/{booking_id}/cancel", headers=auth_headers(user))


def test_owner_can_cancel_and_seats_are_restored(client, db, user, event):
    booking = book(client, user, event.id, 3).json()
    assert available_seats(db, event.id) == 7

    resp = cancel(client, user, booking["id"])
    assert resp.status_code == 200
    body = resp.json()
    assert body["booking_status"] == "cancelled"
    assert body["cancelled_at"] is not None
    assert body["can_cancel"] is False
    assert available_seats(db, event.id) == 10


def test_other_users_cannot_cancel_a_booking(client, db, user, other_user, event):
    booking = book(client, user, event.id, 2).json()
    resp = cancel(client, other_user, booking["id"])
    assert resp.status_code == 403
    assert available_seats(db, event.id) == 8
    mine = client.get("/api/bookings/me", headers=auth_headers(user)).json()
    assert mine[0]["booking_status"] == "confirmed"


def test_admin_cannot_cancel_someone_elses_booking(client, db, user, admin, event):
    booking = book(client, user, event.id, 2).json()
    assert cancel(client, admin, booking["id"]).status_code == 403
    assert available_seats(db, event.id) == 8


def test_double_cancellation_is_rejected_and_seats_restored_only_once(client, db, user, event):
    booking = book(client, user, event.id, 4).json()
    assert cancel(client, user, booking["id"]).status_code == 200
    second = cancel(client, user, booking["id"])
    assert second.status_code == 409
    assert available_seats(db, event.id) == 10  # not 14


def test_cannot_cancel_after_event_has_started(client, db, user, event):
    booking = book(client, user, event.id, 2).json()
    db.execute(update(Event).where(Event.id == event.id).values(event_date=utcnow() - timedelta(hours=1)))
    db.commit()

    resp = cancel(client, user, booking["id"])
    assert resp.status_code == 400
    assert available_seats(db, event.id) == 8
    mine = client.get("/api/bookings/me", headers=auth_headers(user)).json()
    assert mine[0]["booking_status"] == "confirmed" and mine[0]["can_cancel"] is False


def test_cancelling_unknown_booking_returns_404(client, user):
    assert cancel(client, user, 424242).status_code == 404


def test_cancellation_requires_authentication(client, user, event):
    booking = book(client, user, event.id, 1).json()
    assert client.post(f"/api/bookings/{booking['id']}/cancel").status_code == 401


def test_cancelled_seats_can_be_booked_again(client, db, user, other_user):
    from app.tests.factories import create_event

    small = create_event(db, total_seats=2)
    booking = book(client, user, small.id, 2).json()
    assert book(client, other_user, small.id, 1).status_code == 409
    cancel(client, user, booking["id"])
    assert book(client, other_user, small.id, 2).status_code == 201
