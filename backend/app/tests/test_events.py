"""Event management: create, read, update, delete, add seats."""
from decimal import Decimal

import pytest

from app.tests.factories import auth_headers, available_seats, book, create_event, event_payload


def test_admin_creates_event(client, admin):
    resp = client.post("/api/events", json=event_payload(event_code="rock-01"), headers=auth_headers(admin))
    assert resp.status_code == 201
    body = resp.json()
    assert body["event_code"] == "ROCK-01"  # normalised to uppercase
    assert body["available_seats"] == body["total_seats"] == 100
    assert Decimal(body["ticket_price"]) == Decimal("750.00")
    assert body["is_sold_out"] is False and body["has_started"] is False


def test_duplicate_event_code_is_rejected_case_insensitively(client, admin):
    client.post("/api/events", json=event_payload(event_code="ROCK-01"), headers=auth_headers(admin))
    resp = client.post("/api/events", json=event_payload(event_code="rock-01"), headers=auth_headers(admin))
    assert resp.status_code == 409
    assert "ROCK-01" in resp.json()["detail"]


@pytest.mark.parametrize(
    "bad",
    [{"ticket_price": "-5"}, {"total_seats": 0}, {"total_seats": 1.5}, {"name": "x"}, {"event_code": "bad code!"}],
)
def test_invalid_event_payloads_are_rejected(client, admin, bad):
    resp = client.post("/api/events", json=event_payload(**bad), headers=auth_headers(admin))
    assert resp.status_code == 422


def test_get_event_by_id_is_public(client, event):
    resp = client.get(f"/api/events/{event.id}")
    assert resp.status_code == 200
    assert resp.json()["id"] == event.id


def test_get_unknown_event_returns_404(client):
    assert client.get("/api/events/424242").status_code == 404


def test_list_events_is_public_and_hides_past_events(client, event, past_event):
    resp = client.get("/api/events")
    assert resp.status_code == 200
    ids = [e["id"] for e in resp.json()["items"]]
    assert event.id in ids and past_event.id not in ids


def test_admin_updates_event(client, admin, event):
    resp = client.put(
        f"/api/events/{event.id}",
        json={"name": "Renamed Concert", "ticket_price": "650.00"},
        headers=auth_headers(admin),
    )
    assert resp.status_code == 200
    assert resp.json()["name"] == "Renamed Concert"
    assert Decimal(resp.json()["ticket_price"]) == Decimal("650.00")


def test_update_cannot_change_seat_counts(client, admin, event):
    resp = client.put(f"/api/events/{event.id}", json={"total_seats": 999}, headers=auth_headers(admin))
    assert resp.status_code == 200
    assert resp.json()["total_seats"] == 10


def test_update_to_an_existing_code_is_rejected(client, admin, db, event):
    other = create_event(db, event_code="TAKEN-1")
    resp = client.put(f"/api/events/{event.id}", json={"event_code": other.event_code}, headers=auth_headers(admin))
    assert resp.status_code == 409


def test_update_keeping_own_code_is_allowed(client, admin, event):
    resp = client.put(f"/api/events/{event.id}", json={"event_code": event.event_code}, headers=auth_headers(admin))
    assert resp.status_code == 200


def test_update_unknown_event_returns_404(client, admin):
    assert client.put("/api/events/424242", json={"name": "Nothing here"}, headers=auth_headers(admin)).status_code == 404


def test_admin_deletes_event(client, admin, event):
    assert client.delete(f"/api/events/{event.id}", headers=auth_headers(admin)).status_code == 204
    assert client.get(f"/api/events/{event.id}").status_code == 404


def test_event_with_bookings_cannot_be_deleted(client, admin, user, event):
    assert book(client, user, event.id, 1).status_code == 201
    resp = client.delete(f"/api/events/{event.id}", headers=auth_headers(admin))
    assert resp.status_code == 409
    assert client.get(f"/api/events/{event.id}").status_code == 200


def test_admin_adds_seats(client, admin, db, event):
    resp = client.post(f"/api/events/{event.id}/add-seats", json={"seats": 50}, headers=auth_headers(admin))
    assert resp.status_code == 200
    assert resp.json()["total_seats"] == 60
    assert resp.json()["available_seats"] == 60
    assert available_seats(db, event.id) == 60


def test_add_seats_keeps_booked_seats_booked(client, admin, user, db, event):
    book(client, user, event.id, 4)  # 6 left of 10
    client.post(f"/api/events/{event.id}/add-seats", json={"seats": 5}, headers=auth_headers(admin))
    assert available_seats(db, event.id) == 11


@pytest.mark.parametrize("seats", [0, -5, 1.5, "10"])
def test_add_seats_rejects_invalid_numbers(client, admin, db, event, seats):
    resp = client.post(f"/api/events/{event.id}/add-seats", json={"seats": seats}, headers=auth_headers(admin))
    assert resp.status_code == 422
    assert available_seats(db, event.id) == 10


def test_add_seats_unknown_event_returns_404(client, admin):
    resp = client.post("/api/events/424242/add-seats", json={"seats": 5}, headers=auth_headers(admin))
    assert resp.status_code == 404
