"""Registration, login and JWT authentication."""
from datetime import timedelta

import jwt

from app.core.config import get_settings
from app.core.time import utcnow
from app.tests.factories import auth_headers

REGISTER = {"full_name": "Asha Rao", "email": "Asha@Example.com", "password": "Passw0rd1"}


def test_register_creates_user_and_returns_token(client):
    resp = client.post("/api/auth/register", json=REGISTER)
    assert resp.status_code == 201
    body = resp.json()
    assert body["token_type"] == "bearer" and body["access_token"]
    assert body["user"]["email"] == "asha@example.com"  # normalised to lowercase
    assert body["user"]["role"] == "user"
    assert "password" not in body["user"] and "hashed_password" not in body["user"]


def test_register_cannot_grant_admin_role(client):
    resp = client.post("/api/auth/register", json={**REGISTER, "role": "admin"})
    assert resp.status_code == 201
    assert resp.json()["user"]["role"] == "user"


def test_register_duplicate_email_is_rejected(client):
    client.post("/api/auth/register", json=REGISTER)
    resp = client.post("/api/auth/register", json={**REGISTER, "email": "asha@example.com"})
    assert resp.status_code == 409


def test_register_rejects_weak_password_and_bad_email(client):
    assert client.post("/api/auth/register", json={**REGISTER, "password": "short1"}).status_code == 422
    assert client.post("/api/auth/register", json={**REGISTER, "password": "onlyletters"}).status_code == 422
    assert client.post("/api/auth/register", json={**REGISTER, "email": "not-an-email"}).status_code == 422


def test_login_success(client, user):
    resp = client.post("/api/auth/login", json={"email": "user@example.com", "password": "Passw0rd1"})
    assert resp.status_code == 200
    assert resp.json()["user"]["id"] == user.id


def test_login_wrong_password_and_unknown_email_give_same_error(client, user):
    wrong_pw = client.post("/api/auth/login", json={"email": "user@example.com", "password": "Wrong123"})
    unknown = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "Passw0rd1"})
    assert wrong_pw.status_code == unknown.status_code == 401
    assert wrong_pw.json() == unknown.json()


def test_me_requires_a_token(client):
    assert client.get("/api/auth/me").status_code == 401


def test_me_returns_current_user(client, user):
    resp = client.get("/api/auth/me", headers=auth_headers(user))
    assert resp.status_code == 200
    assert resp.json()["email"] == "user@example.com"


def test_garbage_token_is_rejected(client):
    resp = client.get("/api/auth/me", headers={"Authorization": "Bearer not.a.jwt"})
    assert resp.status_code == 401


def test_expired_token_is_rejected(client, user):
    settings = get_settings()
    token = jwt.encode(
        {"sub": str(user.id), "role": "user", "exp": utcnow() - timedelta(minutes=1)},
        settings.secret_key,
        algorithm=settings.jwt_algorithm,
    )
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401


def test_token_signed_with_another_key_is_rejected(client, user):
    token = jwt.encode({"sub": str(user.id), "exp": utcnow() + timedelta(minutes=5)},
                       "some-other-secret-key-0123456789abcdef", algorithm="HS256")
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401


def test_token_for_deleted_user_is_rejected(client):
    from app.core.security import create_access_token

    token = create_access_token(99999, "user")
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401
