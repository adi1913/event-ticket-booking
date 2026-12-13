"""Admin-only endpoints must reject anonymous users (401) and normal users (403)."""
import pytest

from app.tests.factories import auth_headers, event_payload

ADMIN_ONLY = [
    ("post", "/api/events", lambda: event_payload()),
    ("put", "/api/events/1", lambda: {"name": "Renamed event"}),
    ("delete", "/api/events/1", lambda: None),
    ("post", "/api/events/1/add-seats", lambda: {"seats": 5}),
    ("get", "/api/admin/stats", lambda: None),
]


@pytest.mark.parametrize("method,url,body", ADMIN_ONLY)
def test_anonymous_is_rejected(client, method, url, body):
    resp = client.request(method, url, json=body())
    assert resp.status_code == 401


@pytest.mark.parametrize("method,url,body", ADMIN_ONLY)
def test_normal_user_is_forbidden(client, user, method, url, body):
    resp = client.request(method, url, json=body(), headers=auth_headers(user))
    assert resp.status_code == 403


def test_admin_passes_the_guard(client, admin):
    assert client.get("/api/admin/stats", headers=auth_headers(admin)).status_code == 200
