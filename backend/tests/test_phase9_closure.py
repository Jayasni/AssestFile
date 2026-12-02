from io import BytesIO
from sqlalchemy import select

from app.core.security import create_access_token, hash_password
from app.models import Attachment, CmsArticle, Ticket, TicketCategory, User


def add_user(Session, *, email, role="customer", active=True):
    with Session() as db:
        user = User(
            email=email,
            full_name=f"{role.title()} User",
            password_hash=hash_password("ValidPass123"),
            role=role,
            is_active=active,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user


def add_category(Session, slug="phase9-category"):
    with Session() as db:
        category = TicketCategory(
            name="Phase 9 Category",
            slug=slug,
            is_active=True,
        )
        db.add(category)
        db.commit()
        db.refresh(category)
        return category


def add_ticket(Session, customer, category):
    with Session() as db:
        ticket = Ticket(
            ticket_code=f"SUP-P9-{customer.id}-{category.id}",
            customer_id=customer.id,
            category_id=category.id,
            subject="Phase 9 closure ticket",
            description="Testing closure endpoints",
            priority="medium",
            status="open",
        )
        db.add(ticket)
        db.commit()
        db.refresh(ticket)
        return ticket


def bearer(user):
    return {"Authorization": f"Bearer {create_access_token(user.id, user.role)}"}


def test_attachment_listing_owner_and_cross_customer(auth_client, tmp_path, monkeypatch):
    client, Session = auth_client
    owner = add_user(Session, email="p9-owner@example.test")
    other = add_user(Session, email="p9-other@example.test")
    category = add_category(Session)
    ticket = add_ticket(Session, owner, category)

    from app.config import settings
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path))

    uploaded = client.post(
        f"/api/v1/tickets/{ticket.id}/attachments",
        headers=bearer(owner),
        files={"file": ("evidence.txt", BytesIO(b"evidence text"), "text/plain")},
    )
    assert uploaded.status_code == 201

    listing = client.get(
        f"/api/v1/tickets/{ticket.id}/attachments",
        headers=bearer(owner),
    )
    assert listing.status_code == 200
    assert listing.json()[0]["original_filename"] == "evidence.txt"
    assert "storage_path" not in listing.json()[0]

    forbidden = client.get(
        f"/api/v1/tickets/{ticket.id}/attachments",
        headers=bearer(other),
    )
    assert forbidden.status_code == 403


def test_attachment_download_authorization(auth_client, tmp_path, monkeypatch):
    client, Session = auth_client
    owner = add_user(Session, email="p9-download-owner@example.test")
    other = add_user(Session, email="p9-download-other@example.test")
    category = add_category(Session, "phase9-download")
    ticket = add_ticket(Session, owner, category)

    from app.config import settings
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path))

    uploaded = client.post(
        f"/api/v1/tickets/{ticket.id}/attachments",
        headers=bearer(owner),
        files={"file": ("download.txt", BytesIO(b"download content"), "text/plain")},
    )
    attachment_id = uploaded.json()["id"]

    forbidden = client.get(
        f"/api/v1/attachments/{attachment_id}/download",
        headers=bearer(other),
    )
    assert forbidden.status_code == 403

    allowed = client.get(
        f"/api/v1/attachments/{attachment_id}/download",
        headers=bearer(owner),
    )
    assert allowed.status_code == 200
    assert allowed.content == b"download content"


def test_active_agent_listing_and_assignment(auth_client):
    client, Session = auth_client
    admin = add_user(Session, email="p9-admin@example.test", role="admin")
    agent = add_user(Session, email="p9-agent@example.test", role="agent")
    inactive_agent = add_user(Session, email="p9-inactive-agent@example.test", role="agent", active=False)
    customer = add_user(Session, email="p9-agent-owner@example.test")
    category = add_category(Session, "phase9-agent")
    ticket = add_ticket(Session, customer, category)

    listing = client.get(
        "/api/v1/agent/agents/active",
        headers=bearer(admin),
    )
    assert listing.status_code == 200
    ids = {item["id"] for item in listing.json()}
    assert agent.id in ids
    assert inactive_agent.id not in ids

    assigned = client.patch(
        f"/api/v1/agent/tickets/{ticket.id}",
        headers=bearer(admin),
        json={"assigned_agent_id": agent.id},
    )
    assert assigned.status_code == 200
    assert assigned.json()["assigned_agent_id"] == agent.id
    assert assigned.json()["assigned_agent_name"] == agent.full_name


def test_customer_agent_and_admin_dashboard_counts(auth_client):
    client, Session = auth_client
    admin = add_user(Session, email="p9-dashboard-admin@example.test", role="admin")
    agent = add_user(Session, email="p9-dashboard-agent@example.test", role="agent")
    customer = add_user(Session, email="p9-dashboard-customer@example.test")
    category = add_category(Session, "phase9-dashboard")
    ticket = add_ticket(Session, customer, category)

    with Session() as db:
        persisted_ticket = db.get(Ticket, ticket.id)
        persisted_ticket.assigned_agent_id = agent.id
        db.add(
            CmsArticle(
                slug="phase9-published",
                title="Phase 9 Published",
                category="General",
                body_markdown="Published article",
                is_published=True,
            )
        )
        db.commit()

    customer_dashboard = client.get(
        "/api/v1/dashboard/customer",
        headers=bearer(customer),
    )
    assert customer_dashboard.status_code == 200
    assert customer_dashboard.json()["total_tickets"] >= 1

    agent_dashboard = client.get(
        "/api/v1/dashboard/agent",
        headers=bearer(agent),
    )
    assert agent_dashboard.status_code == 200
    assert agent_dashboard.json()["total_tickets"] >= 1
    assert agent_dashboard.json()["assigned"] >= 1
    assert "in_progress" in agent_dashboard.json()

    admin_dashboard = client.get(
        "/api/v1/admin/dashboard",
        headers=bearer(admin),
    )
    assert admin_dashboard.status_code == 200
    assert admin_dashboard.json()["users"] >= 3
    assert admin_dashboard.json()["tickets"] >= 1
    assert "customers" in admin_dashboard.json()
    assert "open_tickets" in admin_dashboard.json()
    assert "in_progress_tickets" in admin_dashboard.json()
    assert "resolved_tickets" in admin_dashboard.json()
    assert "recent_tickets" in admin_dashboard.json()
    assert admin_dashboard.json()["articles"] >= 1
    assert admin_dashboard.json()["published_articles"] >= 1
