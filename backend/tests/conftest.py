import os
import secrets
from pathlib import Path

import pytest
from dotenv import dotenv_values
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError
from sqlalchemy.orm import sessionmaker


os.environ["JWT_SECRET"] = secrets.token_urlsafe(32)
PROTECTED_DATABASE_NAMES = {"assistflow", "postgres", "template0", "template1"}
test_database_url = os.getenv("TEST_DATABASE_URL", "").strip()
if not test_database_url:
    raise RuntimeError(
        "TEST_DATABASE_URL is required. Run tests against an isolated PostgreSQL database."
    )

try:
    test_url = make_url(test_database_url)
except (ArgumentError, TypeError):
    raise RuntimeError(
        "TEST_DATABASE_URL must be a valid PostgreSQL+psycopg URL."
    ) from None

if test_url.drivername != "postgresql+psycopg" or not test_url.database:
    raise RuntimeError(
        "TEST_DATABASE_URL must target a named PostgreSQL database using psycopg."
    )


def database_target(url: str, *, enforce_protected_name: bool = True) -> tuple[str, int, str]:
    try:
        parsed_url = make_url(url)
    except (ArgumentError, TypeError):
        raise RuntimeError(
            "A configured database URL is invalid; refusing to run destructive tests."
        ) from None

    parsed_database = (parsed_url.database or "").lower()
    # Never treat the development database name as a disposable test target,
    # regardless of host or port, so destructive fixtures cannot touch it.
    if enforce_protected_name and parsed_database in PROTECTED_DATABASE_NAMES:
        raise RuntimeError(
            "TEST_DATABASE_URL must not target the development database name. "
            "Use a separate PostgreSQL test database."
        )

    host = (parsed_url.host or "").lower()
    if host in {"127.0.0.1", "::1"}:
        host = "localhost"
    return host, parsed_url.port or 5432, parsed_database


test_target = database_target(test_database_url)
backend_env_path = Path(__file__).resolve().parents[1] / ".env"
backend_env = dotenv_values(backend_env_path)
development_urls = {
    configured_url
    for configured_url in (
        os.environ.get("DATABASE_URL"),
        backend_env.get("DATABASE_URL"),
    )
    if configured_url
}
if any(
    database_target(url, enforce_protected_name=False) == test_target
    for url in development_urls
):
    raise RuntimeError(
        "TEST_DATABASE_URL points to the configured development database. "
        "Use a separate PostgreSQL test database."
    )

os.environ["DATABASE_URL"] = test_database_url


@pytest.fixture
def db_session():
    engine = create_engine(test_database_url, pool_pre_ping=True)
    with engine.begin() as connection:
        connection.exec_driver_sql(
            "TRUNCATE TABLE users, ticket_categories, tickets, ticket_messages, "
            "attachments, ticket_status_history, notifications, cms_articles, "
            "audit_logs RESTART IDENTITY CASCADE"
        )
    Session = sessionmaker(bind=engine, expire_on_commit=False)
    with Session() as session:
        yield session
    with engine.begin() as connection:
        connection.exec_driver_sql(
            "TRUNCATE TABLE users, ticket_categories, tickets, ticket_messages, "
            "attachments, ticket_status_history, notifications, cms_articles, "
            "audit_logs RESTART IDENTITY CASCADE"
        )
    engine.dispose()


@pytest.fixture
def auth_client():
    from fastapi.testclient import TestClient

    from app.database import Base, get_db
    from app.main import app

    engine = create_engine(test_database_url, pool_pre_ping=True)
    Session = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    Base.metadata.create_all(engine)

    def override_get_db():
        db = Session()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as client:
        yield client, Session
    app.dependency_overrides.clear()
    with engine.begin() as connection:
        connection.exec_driver_sql(
            "TRUNCATE TABLE users, ticket_categories, tickets, ticket_messages, "
            "attachments, ticket_status_history, notifications, cms_articles, "
            "audit_logs CASCADE"
        )
    engine.dispose()
