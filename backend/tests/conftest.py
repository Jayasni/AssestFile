import os

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker


os.environ.setdefault("JWT_SECRET", "test-only-secret")
test_database_url = os.getenv("TEST_DATABASE_URL")
if not test_database_url:
    raise RuntimeError(
        "TEST_DATABASE_URL is required. Run tests against an isolated PostgreSQL database."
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
