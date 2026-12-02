import jwt
from datetime import datetime, timedelta, timezone
from fastapi import HTTPException
from sqlalchemy.exc import OperationalError

from app.core.dependencies import require_roles
from app.core.rate_limiter import login_rate_limiter
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from app.database import get_db
from app.main import app
from app.models import User


def add_user(Session, *, email, role="customer", active=True, password="ValidPass123"):
    with Session() as db:
        user = User(
            email=email,
            full_name="Auth Test User",
            password_hash=hash_password(password),
            role=role,
            is_active=active,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user.id


def test_password_hashing_and_verification():
    password_hash = hash_password("ValidPass123")
    assert password_hash.startswith("$2")
    assert verify_password("ValidPass123", password_hash)
    assert not verify_password("wrong-password", password_hash)


def test_jwt_create_decode_expiry_and_tampering():
    token = create_access_token(42, "customer")
    payload = decode_access_token(token)
    assert payload["sub"] == "42"
    assert payload["role"] == "customer"

    tampered = token[:-1] + ("A" if token[-1] != "A" else "B")
    try:
        decode_access_token(tampered)
        raise AssertionError("Tampered JWT was accepted")
    except jwt.InvalidTokenError:
        pass

    expired = jwt.encode(
        {
            "sub": "42",
            "role": "customer",
            "exp": datetime.now(timezone.utc) - timedelta(minutes=1),
        },
        __import__("app.config", fromlist=["settings"]).settings.jwt_secret,
        algorithm="HS256",
    )
    try:
        decode_access_token(expired)
        raise AssertionError("Expired JWT was accepted")
    except jwt.ExpiredSignatureError:
        pass


def test_missing_and_malformed_tokens(auth_client):
    client, _ = auth_client
    missing = client.get("/api/v1/auth/me")
    assert missing.status_code == 401
    assert missing.json()["error"]["code"] == "TOKEN_INVALID"

    malformed = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer not-a-jwt"},
    )
    assert malformed.status_code == 401
    assert malformed.json()["error"]["code"] == "TOKEN_INVALID"


def test_registration_defaults_to_customer(auth_client):
    client, Session = auth_client
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "NewUser@Example.com",
            "full_name": "New User",
            "password": "ValidPass123",
        },
    )
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "newuser@example.com"
    assert body["role"] == "customer"
    assert body["is_active"] is True
    assert "password_hash" not in body


def test_registration_forbids_privileged_fields(auth_client):
    client, _ = auth_client
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "escalation@example.com",
            "full_name": "Escalation User",
            "password": "ValidPass123",
            "role": "admin",
        },
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "SCHEMA_VALIDATION_ERROR"


def test_duplicate_registration_returns_conflict(auth_client):
    client, Session = auth_client
    add_user(Session, email="duplicate@example.com")
    response = client.post(
        "/api/v1/auth/register",
        json={
            "email": "Duplicate@Example.com",
            "full_name": "Duplicate User",
            "password": "ValidPass123",
        },
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "DUPLICATE_RESOURCE"


def test_login_me_and_invalid_credentials(auth_client):
    client, Session = auth_client
    add_user(
        Session,
        email="login@example.com",
        password="ValidPass123",
    )

    invalid = client.post(
        "/api/v1/auth/login",
        json={"email": "login@example.com", "password": "WrongPass123"},
    )
    assert invalid.status_code == 401
    assert invalid.json()["error"]["code"] == "INVALID_CREDENTIALS"

    login_rate_limiter.clear_failures("testclient", "login@example.com")
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "login@example.com", "password": "ValidPass123"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]

    me = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me.status_code == 200
    assert me.json()["email"] == "login@example.com"


def test_login_and_me_preserve_all_account_roles(auth_client):
    client, Session = auth_client
    for role in ("customer", "agent", "admin"):
        email = f"role-{role}@example.com"
        add_user(Session, email=email, role=role)
        login_rate_limiter.clear_failures("testclient", email)
        login = client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": "ValidPass123"},
        )
        assert login.status_code == 200
        assert login.json()["user"]["role"] == role

        me = client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {login.json()['access_token']}"},
        )
        assert me.status_code == 200
        assert me.json()["role"] == role


def test_login_database_outage_returns_safe_service_unavailable(auth_client, caplog):
    client, _ = auth_client
    existing_override = app.dependency_overrides[get_db]

    def unavailable_db():
        raise OperationalError(
            "SELECT ...",
            {},
            RuntimeError("private database diagnostic"),
        )

    app.dependency_overrides[get_db] = unavailable_db
    try:
        response = client.post(
            "/api/v1/auth/login",
            json={
                "email": "outage@example.com",
                "password": "not-a-real-password",
            },
        )
    finally:
        app.dependency_overrides[get_db] = existing_override

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "DATABASE_UNAVAILABLE"
    assert "private database diagnostic" not in response.text
    assert "private database diagnostic" not in caplog.text


def test_login_is_rate_limited_after_five_failures(auth_client):
    client, _ = auth_client
    login_rate_limiter._memory.clear()
    login_rate_limiter.clear_failures("testclient", "limited@example.com")

    for attempt in range(5):
        response = client.post(
            "/api/v1/auth/login",
            json={"email": "limited@example.com", "password": "WrongPass123"},
        )
        assert response.status_code == 401

    limited = client.post(
        "/api/v1/auth/login",
        json={"email": "limited@example.com", "password": "WrongPass123"},
    )
    assert limited.status_code == 429
    assert limited.headers["retry-after"].isdigit()
    assert limited.json()["error"]["code"] == "RATE_LIMIT_EXCEEDED"


def test_deactivated_user_and_expired_token(auth_client):
    client, Session = auth_client
    user_id = add_user(
        Session,
        email="deactivated@example.com",
        active=False,
    )
    token = create_access_token(user_id, "customer")
    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "ACCOUNT_DEACTIVATED"


def test_role_guard_rejects_customer(auth_client):
    _, Session = auth_client
    add_user(Session, email="rbac-customer@example.com", role="customer")
    with Session() as db:
        customer = db.query(User).filter_by(email="rbac-customer@example.com").one()
    admin_guard = require_roles("admin")
    try:
        admin_guard(customer)
        raise AssertionError("Role guard unexpectedly accepted a customer")
    except HTTPException as exc:
        assert exc.status_code == 403
        assert exc.detail["error"]["code"] == "INSUFFICIENT_PERMISSIONS"
