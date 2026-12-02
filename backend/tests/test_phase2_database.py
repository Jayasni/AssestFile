from sqlalchemy import inspect, text
from sqlalchemy.exc import IntegrityError

from app.database import Base
from app.models import (
    Attachment,
    AuditLog,
    CmsArticle,
    Ticket,
    TicketCategory,
    TicketMessage,
    TicketStatusHistory,
    User,
)
import seed


EXPECTED_TABLES = {
    "users",
    "ticket_categories",
    "tickets",
    "ticket_messages",
    "attachments",
    "ticket_status_history",
    "notifications",
    "cms_articles",
    "audit_logs",
}


def make_user(db_session, email="phase2-test@example.test", role="customer"):
    user = User(
        email=email,
        full_name="Phase2 Test User",
        password_hash="not-a-real-password",
        role=role,
        is_active=True,
    )
    db_session.add(user)
    db_session.flush()
    return user


def make_category(db_session, slug="phase2-test"):
    category = TicketCategory(
        name=f"Phase2 Test Category {slug}",
        slug=slug,
        description="Disposable test category",
        is_active=True,
    )
    db_session.add(category)
    db_session.flush()
    return category


def make_ticket(db_session, customer, category):
    ticket = Ticket(
        ticket_code=f"SUP-P2-{customer.id}",
        customer_id=customer.id,
        category_id=category.id,
        subject="Phase2 database test",
        description="Disposable PostgreSQL integration test ticket",
        priority="medium",
        status="open",
    )
    db_session.add(ticket)
    db_session.flush()
    return ticket


def test_metadata_contains_all_nine_models():
    assert EXPECTED_TABLES <= set(Base.metadata.tables)


def test_postgres_migration_has_all_nine_tables(db_session):
    inspector = inspect(db_session.bind)
    assert EXPECTED_TABLES <= set(inspector.get_table_names())


def test_case_insensitive_email_uniqueness(db_session):
    db_session.add(
        User(
            email="phase2-unique@example.test",
            full_name="Phase2 User One",
            password_hash="not-a-real-password",
            role="customer",
            is_active=True,
        )
    )
    db_session.commit()

    db_session.add(
        User(
            email="PHASE2-UNIQUE@example.test",
            full_name="Phase2 User Two",
            password_hash="not-a-real-password",
            role="customer",
            is_active=True,
        )
    )
    try:
        db_session.commit()
        raise AssertionError("Duplicate case-insensitive email was accepted")
    except IntegrityError:
        db_session.rollback()


def test_category_restricts_deletion_when_ticket_references_it(db_session):
    customer = make_user(db_session)
    category = make_category(db_session)
    make_ticket(db_session, customer, category)
    db_session.commit()

    db_session.delete(category)
    try:
        db_session.commit()
        raise AssertionError("Referenced category was deleted")
    except IntegrityError:
        db_session.rollback()


def test_audit_log_persists_and_cascades_with_ticket(db_session):
    admin = make_user(db_session, "phase2-audit-admin@example.test", "admin")
    agent = make_user(db_session, "phase2-audit-agent@example.test", "agent")
    customer = make_user(db_session, "phase2-audit-customer@example.test", "customer")
    category = make_category(db_session, "phase2-audit")
    ticket = make_ticket(db_session, customer, category)
    ticket.assigned_agent_id = agent.id
    db_session.flush()

    audit = AuditLog(
        ticket_id=ticket.id,
        performed_by_id=admin.id,
        old_assigned_agent_id=None,
        new_assigned_agent_id=agent.id,
        action_type="ticket_assigned",
    )
    db_session.add(audit)
    db_session.commit()
    audit_id = audit.id

    db_session.delete(ticket)
    db_session.commit()
    db_session.expire_all()
    assert db_session.execute(
        text("SELECT count(*) FROM audit_logs WHERE id = :audit_id"),
        {"audit_id": audit_id},
    ).scalar_one() == 0


def test_attachment_message_delete_keeps_ticket_and_clears_message(db_session):
    customer = make_user(db_session, "phase2-attachment-customer@example.test")
    category = make_category(db_session, "phase2-attachment")
    ticket = make_ticket(db_session, customer, category)
    message = TicketMessage(
        ticket_id=ticket.id,
        author_id=customer.id,
        body="Attachment test message",
        is_internal_note=False,
    )
    db_session.add(message)
    db_session.flush()

    attachment = Attachment(
        ticket_id=ticket.id,
        message_id=message.id,
        uploaded_by=customer.id,
        original_filename="evidence.txt",
        stored_filename="phase2-attachment-test.txt",
        mime_type="text/plain",
        file_size_bytes=100,
        storage_path="tickets/phase2/phase2-attachment-test.txt",
    )
    db_session.add(attachment)
    db_session.commit()
    attachment_id = attachment.id

    db_session.delete(message)
    db_session.commit()

    db_session.expire_all()
    retained = db_session.get(Attachment, attachment_id)
    assert retained is not None
    assert retained.ticket_id == ticket.id
    assert retained.message_id is None


def test_seed_is_idempotent(monkeypatch, db_session):
    monkeypatch.setenv("ADMIN_EMAIL", "phase2-seed-admin@example.test")
    monkeypatch.setenv("ADMIN_FULL_NAME", "Phase2 Seed Admin")
    monkeypatch.setenv("ADMIN_PASSWORD", "Phase2SeedAdmin!TestOnly")
    monkeypatch.setenv("AGENT_EMAIL", "phase2-seed-agent@example.test")
    monkeypatch.setenv("AGENT_FULL_NAME", "Phase2 Seed Agent")
    monkeypatch.setenv("AGENT_PASSWORD", "Phase2SeedAgent!TestOnly")
    monkeypatch.setenv("CUSTOMER_EMAIL", "phase2-seed-customer@example.test")
    monkeypatch.setenv("CUSTOMER_FULL_NAME", "Phase2 Seed Customer")
    monkeypatch.setenv("CUSTOMER_PASSWORD", "Phase2SeedCustomer!TestOnly")

    def seeded_counts():
        users = db_session.execute(text("SELECT count(*) FROM users")).scalar_one()
        category_slugs = db_session.execute(
            text(
                "SELECT count(*) FROM ticket_categories "
                "WHERE slug IN ('account-login', 'billing-payments', "
                "'technical-support', 'general-questions')"
            )
        ).scalar_one()
        articles = db_session.execute(
            text("SELECT count(*) FROM cms_articles WHERE is_published = true")
        ).scalar_one()
        return users, category_slugs, articles

    seed.main()
    counts_after_first_seed = seeded_counts()
    seed.main()
    counts_after_second_seed = seeded_counts()

    assert counts_after_first_seed[0] >= 3
    assert counts_after_first_seed[1] == 4
    assert counts_after_first_seed[2] >= 4
    assert counts_after_second_seed == counts_after_first_seed
