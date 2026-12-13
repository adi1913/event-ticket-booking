"""Admin dashboard statistics."""
from decimal import Decimal

from app.tests.factories import auth_headers, book, create_event


def test_stats_reflect_confirmed_bookings_only(client, db, admin, user, other_user):
    upcoming = create_event(db, total_seats=10, ticket_price=Decimal("500.00"))
    create_event(db, name="Past", event_date=upcoming.event_date.replace(year=2020))

    cancelled = book(client, user, upcoming.id, 2).json()
    book(client, other_user, upcoming.id, 1)
    client.post(f"/api/bookings/{cancelled['id']}/cancel", headers=auth_headers(user))

    stats = client.get("/api/admin/stats", headers=auth_headers(admin)).json()
    assert stats["total_events"] == 2
    assert stats["upcoming_events"] == 1
    assert stats["total_bookings"] == 1
    assert stats["tickets_sold"] == 1
    assert stats["available_seats"] == 9
    assert Decimal(stats["revenue"]) == Decimal("500.00")
