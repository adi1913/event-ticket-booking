"""Booking rules: validation, seat accounting, price snapshot, past events."""
from decimal import Decimal

import pytest

from app.tests.factories import auth_headers, available_seats, book, booking_rows, create_event


def test_successful_booking_stores_everything_and_reduces_seats(client, db, user, event):
    resp = book(client, user, event.id, 2)
    assert resp.status_code == 201
    body = resp.json()
    assert body["booking_reference"].startswith("BK-")
    assert body["tickets"] == 2
    assert Decimal(body["ticket_price_at_booking"]) == Decimal("500.00")
    assert Decimal(body["total_price"]) == Decimal("1000.00")
    assert body["booking_status"] == "confirmed"
    assert body["booked_at"] and body["cancelled_at"] is None
    assert body["event"]["id"] == event.id
    assert available_seats(db, event.id) == 8

    rows = booking_rows(db, event.id)
    assert len(rows) == 1 and rows[0].user_id == user.id and rows[0].tickets == 2


def test_price_is_snapshotted_at_booking_time(client, admin, user, event):
    book(client, user, event.id, 2)
    client.put(f"/api/events/{event.id}", json={"ticket_price": "900.00"}, headers=auth_headers(admin))
    mine = client.get("/api/bookings/me", headers=auth_headers(user)).json()
    assert Decimal(mine[0]["ticket_price_at_booking"]) == Decimal("500.00")
    assert Decimal(mine[0]["total_price"]) == Decimal("1000.00")


@pytest.mark.parametrize("tickets", [0, -3, 1.5, "2", True, None])
def test_invalid_ticket_quantity_is_rejected_and_changes_nothing(client, db, user, event, tickets):
    resp = client.post(f"/api/events/{event.id}/book", json={"tickets": tickets}, headers=auth_headers(user))
    assert resp.status_code == 422
    assert available_seats(db, event.id) == 10
    assert booking_rows(db, event.id) == []


def test_missing_quantity_is_rejected(client, user, event):
    resp = client.post(f"/api/events/{event.id}/book", json={}, headers=auth_headers(user))
    assert resp.status_code == 422


def test_cannot_book_more_than_available_seats(client, db, user):
    small = create_event(db, total_seats=3)
    resp = book(client, user, small.id, 4)
    assert resp.status_code == 409
    assert "Only 3" in resp.json()["detail"]
    assert available_seats(db, small.id) == 3
    assert booking_rows(db, small.id) == []


def test_booking_all_remaining_seats_then_sold_out(client, db, user, other_user):
    small = create_event(db, total_seats=3)
    assert book(client, user, small.id, 3).status_code == 201
    assert available_seats(db, small.id) == 0
    resp = book(client, other_user, small.id, 1)
    assert resp.status_code == 409
    assert "sold out" in resp.json()["detail"].lower()
    assert available_seats(db, small.id) == 0


def test_past_event_cannot_be_booked(client, db, user, past_event):
    resp = book(client, user, past_event.id, 1)
    assert resp.status_code == 400
    assert available_seats(db, past_event.id) == past_event.total_seats
    assert booking_rows(db, past_event.id) == []


def test_booking_requires_authentication(client, event):
    assert client.post(f"/api/events/{event.id}/book", json={"tickets": 1}).status_code == 401


def test_booking_unknown_event_returns_404(client, user):
    assert book(client, user, 424242, 1).status_code == 404


def test_my_bookings_lists_only_own_bookings_newest_first(client, user, other_user, event):
    first = book(client, user, event.id, 1).json()
    second = book(client, user, event.id, 2).json()
    book(client, other_user, event.id, 1)
    mine = client.get("/api/bookings/me", headers=auth_headers(user)).json()
    assert [b["id"] for b in mine] == [second["id"], first["id"]]
    assert all(b["can_cancel"] for b in mine)


def test_my_bookings_requires_authentication(client):
    assert client.get("/api/bookings/me").status_code == 401
