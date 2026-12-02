from sqlalchemy import select, text

from app.bootstrap import (
    INITIAL_CATEGORIES,
    BootstrapAccount,
    main,
    provision_account,
    provision_categories,
)
from app.core.security import hash_password, verify_password
from app.models import TicketCategory, User


ADMIN = BootstrapAccount(
    role="admin",
    email="bootstrap-admin@example.com",
    full_name="Bootstrap Admin",
    password="BootstrapAdmin!TestOnly",
)
AGENT = BootstrapAccount(
    role="agent",
    email="bootstrap-agent@example.com",
    full_name="Bootstrap Agent",
    password="BootstrapAgent!TestOnly",
)


def set_bootstrap_env(monkeypatch):
    monkeypatch.setenv("ADMIN_EMAIL", ADMIN.email)
    monkeypatch.setenv("ADMIN_FULL_NAME", ADMIN.full_name)
    monkeypatch.setenv("ADMIN_PASSWORD", ADMIN.password)
    monkeypatch.setenv("AGENT_EMAIL", AGENT.email)
    monkeypatch.setenv("AGENT_FULL_NAME", AGENT.full_name)
    monkeypatch.setenv("AGENT_PASSWORD", AGENT.password)


def test_provision_creates_admin_and_agent_with_hashed_passwords(db_session):
    admin, admin_created, admin_repaired = provision_account(db_session, ADMIN)
    agent, agent_created, agent_repaired = provision_account(db_session, AGENT)
    db_session.commit()

    assert admin_created is True
    assert agent_created is True
    assert admin_repaired is False
    assert agent_repaired is False
    assert admin.role == "admin"
    assert agent.role == "agent"
    assert admin.is_active is True and agent.is_active is True
    assert admin.password_hash != ADMIN.password
    assert verify_password(ADMIN.password, admin.password_hash)
    assert verify_password(AGENT.password, agent.password_hash)


def test_provision_is_create_only_and_preserves_existing_user(db_session):
    existing = User(
        email="existing-customer@example.com",
        full_name="Existing Customer",
        password_hash=hash_password("OriginalCustomer!Pass"),
        role="customer",
        is_active=True,
    )
    db_session.add(existing)
    db_session.commit()
    original_hash = existing.password_hash

    # Reusing the existing email must not create a duplicate or change the role.
    conflict = BootstrapAccount(
        role="admin",
        email="existing-customer@example.com",
        full_name="Should Not Apply",
        password="ShouldNotApply!Pass",
    )
    user, created, repaired = provision_account(db_session, conflict)
    db_session.commit()

    assert created is False
    assert repaired is False
    assert user.id == existing.id
    assert user.role == "customer"
    assert user.full_name == "Existing Customer"
    assert user.password_hash == original_hash
    assert verify_password("OriginalCustomer!Pass", user.password_hash)

    total = db_session.execute(
        text("SELECT count(*) FROM users WHERE email = 'existing-customer@example.com'")
    ).scalar_one()
    assert total == 1


def test_provision_categories_creates_all_and_is_idempotent(db_session):
    first = provision_categories(db_session)
    db_session.commit()
    assert [created for _, created in first] == [True] * len(INITIAL_CATEGORIES)

    second = provision_categories(db_session)
    db_session.commit()
    assert [created for _, created in second] == [False] * len(INITIAL_CATEGORIES)

    slugs = db_session.scalars(select(TicketCategory.slug)).all()
    assert sorted(slugs) == sorted(slug for _, slug, _ in INITIAL_CATEGORIES)
    assert all(
        category.is_active
        for category in db_session.scalars(select(TicketCategory)).all()
    )


def test_provision_categories_preserves_existing_category_state(db_session):
    existing = TicketCategory(
        name="Custom Existing",
        slug="technical-support",
        description="Custom description",
        is_active=False,
    )
    db_session.add(existing)
    db_session.commit()

    provision_categories(db_session)
    db_session.commit()

    db_session.expire_all()
    retained = db_session.scalar(
        select(TicketCategory).where(TicketCategory.slug == "technical-support")
    )
    assert retained.id == existing.id
    assert retained.name == "Custom Existing"
    assert retained.description == "Custom description"
    assert retained.is_active is False


def test_bootstrap_main_requires_all_environment_variables(db_session, monkeypatch, tmp_path):
    import app.bootstrap as bootstrap

    monkeypatch.setattr(bootstrap, "ENV_FILE", tmp_path / ".env")
    set_bootstrap_env(monkeypatch)
    monkeypatch.delenv("AGENT_PASSWORD", raising=False)

    try:
        main()
        raise AssertionError("Missing agent password was accepted")
    except RuntimeError as exc:
        assert "AGENT_PASSWORD" in str(exc)

    assert db_session.execute(text("SELECT count(*) FROM users")).scalar_one() == 0


def test_bootstrap_main_creates_accounts_and_categories_once(monkeypatch, db_session):
    set_bootstrap_env(monkeypatch)

    import app.bootstrap as bootstrap

    class _Session:
        def __enter__(self):
            return db_session

        def __exit__(self, *args):
            return False

    monkeypatch.setattr(bootstrap, "SessionLocal", lambda: _Session())

    main()
    users_after_first = db_session.execute(text("SELECT count(*) FROM users")).scalar_one()
    categories_after_first = db_session.execute(
        text("SELECT count(*) FROM ticket_categories")
    ).scalar_one()

    main()
    users_after_second = db_session.execute(text("SELECT count(*) FROM users")).scalar_one()
    categories_after_second = db_session.execute(
        text("SELECT count(*) FROM ticket_categories")
    ).scalar_one()

    assert users_after_first == 2
    assert categories_after_first == len(INITIAL_CATEGORIES)
    assert users_after_second == users_after_first
    assert categories_after_second == categories_after_first


def test_provision_repairs_admin_role_only_when_explicitly_authorized(db_session, monkeypatch):
    existing = User(
        email=ADMIN.email,
        full_name="Misprovisioned Admin",
        password_hash=hash_password("Original!Pass"),
        role="customer",
        is_active=True,
    )
    db_session.add(existing)
    db_session.commit()
    original_hash = existing.password_hash

    monkeypatch.delenv("BOOTSTRAP_REPAIR_ADMIN_ROLE", raising=False)
    user, created, repaired = provision_account(db_session, ADMIN)
    db_session.commit()
    assert created is False
    assert repaired is False
    assert user.role == "customer"
    assert user.password_hash == original_hash

    monkeypatch.setenv("BOOTSTRAP_REPAIR_ADMIN_ROLE", "true")
    user, created, repaired = provision_account(db_session, ADMIN)
    db_session.commit()
    assert created is False
    assert repaired is True
    assert user.role == "admin"
    assert user.full_name == "Misprovisioned Admin"
    assert user.is_active is True
    assert user.password_hash == original_hash
    assert verify_password("Original!Pass", user.password_hash)


def test_provision_repair_does_not_affect_non_admin_accounts(db_session, monkeypatch):
    monkeypatch.setenv("BOOTSTRAP_REPAIR_ADMIN_ROLE", "true")
    existing = User(
        email=AGENT.email,
        full_name="Wrong Role Agent",
        password_hash=hash_password("Original!Pass"),
        role="customer",
        is_active=True,
    )
    db_session.add(existing)
    db_session.commit()

    user, created, repaired = provision_account(db_session, AGENT)
    db_session.commit()
    assert created is False
    assert repaired is False
    assert user.role == "customer"