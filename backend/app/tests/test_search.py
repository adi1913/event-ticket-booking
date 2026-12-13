"""Backend search, filtering, sorting and pagination."""
from datetime import timedelta
from decimal import Decimal

import pytest

from app.core.time import utcnow
from app.tests.factories import create_event


@pytest.fixture
def catalog(db):
    now = utcnow()
    return {
        "jazz": create_event(db, name="Jazz Night", venue="Blue Note Club", category="concert",
                             ticket_price=Decimal("800.00"), event_date=now + timedelta(days=5)),
        "tech": create_event(db, name="Tech Summit 2027", venue="Convention Centre", category="conference",
                             ticket_price=Decimal("2500.00"), event_date=now + timedelta(days=10)),
        "derby": create_event(db, name="Derby Match", venue="City Stadium", category="sports",
                              ticket_price=Decimal("300.00"), event_date=now + timedelta(days=3)),
        "hamlet": create_event(db, name="Hamlet", venue="Royal Theatre", category="theatre",
                               ticket_price=Decimal("1200.00"), event_date=now + timedelta(days=20)),
        "old": create_event(db, name="Old Gig", venue="Old Barn", category="concert",
                            ticket_price=Decimal("100.00"), event_date=now - timedelta(days=5)),
    }


def names(resp):
    assert resp.status_code == 200, resp.text
    return [e["name"] for e in resp.json()["items"]]


def search(client, **params):
    return client.get("/api/events/search", params=params)


def test_default_order_is_soonest_first_and_excludes_past(client, catalog):
    assert names(search(client)) == ["Derby Match", "Jazz Night", "Tech Summit 2027", "Hamlet"]


def test_search_by_name_is_case_insensitive_and_partial(client, catalog):
    assert names(search(client, q="JAZZ")) == ["Jazz Night"]
    assert names(search(client, q="summ")) == ["Tech Summit 2027"]


def test_search_by_venue(client, catalog):
    assert names(search(client, venue="stadium")) == ["Derby Match"]


def test_search_by_category_ignores_case(client, catalog):
    assert names(search(client, category="Concert")) == ["Jazz Night"]


def test_search_by_date_range(client, catalog):
    now = utcnow()
    resp = search(client, date_from=(now + timedelta(days=4)).isoformat(), date_to=(now + timedelta(days=11)).isoformat())
    assert names(resp) == ["Jazz Night", "Tech Summit 2027"]


def test_search_by_price_range_is_inclusive(client, catalog):
    assert names(search(client, min_price="800", max_price="1200")) == ["Jazz Night", "Hamlet"]


def test_filters_combine(client, catalog):
    assert names(search(client, category="concert", min_price="900")) == []
    assert names(search(client, category="concert", max_price="900")) == ["Jazz Night"]


def test_sort_price_ascending_and_descending(client, catalog):
    assert names(search(client, sort="price_asc")) == ["Derby Match", "Jazz Night", "Hamlet", "Tech Summit 2027"]
    assert names(search(client, sort="price_desc")) == ["Tech Summit 2027", "Hamlet", "Jazz Night", "Derby Match"]


def test_include_past_shows_started_events(client, catalog):
    assert "Old Gig" in names(search(client, include_past="true"))


def test_pagination(client, catalog):
    resp = search(client, page=2, page_size=2)
    body = resp.json()
    assert [e["name"] for e in body["items"]] == ["Tech Summit 2027", "Hamlet"]
    assert body["total"] == 4 and body["total_pages"] == 2 and body["page"] == 2


def test_list_endpoint_supports_the_same_filters(client, catalog):
    resp = client.get("/api/events", params={"category": "sports"})
    assert names(resp) == ["Derby Match"]


def test_like_wildcards_are_treated_literally(client, catalog):
    assert names(search(client, q="%")) == []
    assert names(search(client, q="_")) == []


@pytest.mark.parametrize("params", [{"min_price": "500", "max_price": "100"}, {"min_price": "-1"}, {"page": 0}, {"page_size": 1000}, {"sort": "random"}])
def test_invalid_search_parameters_are_rejected(client, catalog, params):
    assert search(client, **params).status_code == 422


def test_reversed_date_range_is_rejected(client, catalog):
    now = utcnow()
    resp = search(client, date_from=(now + timedelta(days=9)).isoformat(), date_to=(now + timedelta(days=2)).isoformat())
    assert resp.status_code == 422
