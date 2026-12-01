import uuid

from sqlalchemy import select

from app.core.security import create_access_token, hash_password
from app.models import (
    AuditLog,
    Ticket,
    TicketCategory,
    TicketStatusHistory,
    User,
)


def add_user(Session, *, email, role="customer"):
    with Session() as db:
        user = User(
            email=email,
            full_name=f"{role.title()} Test User",
            password_hash=hash_password("ValidPass123"),
            role=role,
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user


def add_category(Session):
    with Session() as db:
        category = TicketCategory(
            name="Agent Test Category",
            slug="agent-test-category",
            description="Agent test category",
            is_active=True,
        )
        db.add(category)
        db.commit()
        db.refresh(category)
        return category


def add_ticket(Session, customer, category, **overrides):
    with Session() as db:
        ticket = Ticket(
            ticket_code=f"SUP-A-{uuid.uuid4().hex[:12].upper()}",
            customer_id=customer.id,
            category_id=category.id,
            subject=overrides.get("subject", "Agent queue test"),
            description="Testing agent queue management",
            priority=overrides.get("priority", "medium"),
            status=overrides.get("status", "open"),
        )
        db.add(ticket)
        db.flush()
        db.add(
            TicketStatusHistory(
                ticket_id=ticket.id,
                changed_by_id=customer.id,
                old_status=None,
                new_status="open",
                note="Ticket created",
            )
        )
        db.commit()
        db.refresh(ticket)
        return ticket


def bearer(user):
    return {"Authorization": f"Bearer {create_access_token(user.id, user.role)}"}


def test_customer_cannot_access_agent_queue(auth_client):
    client, Session = auth_client
    customer = add_user(Session, email="phase5-customer@example.test")
    response = client.get("/api/v1/agent/tickets", headers=bearer(customer))
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "INSUFFICIENT_PERMISSIONS"


def test_agent_queue_filters_and_pagination(auth_client):
    client, Session = auth_client
    agent = add_user(Session, email="phase5-agent@example.test", role="agent")
    customer = add_user(Session, email="phase5-owner@example.test")
    category = add_category(Session)
    add_ticket(Session, customer, category, priority="high", subject="Payment failed")
    add_ticket(Session, customer, category, priority="low", subject="Password reset")

    filtered = client.get(
        "/api/v1/agent/tickets",
        params={"priority": "high", "q": "payment", "page": 1, "limit": 10},
        headers=bearer(agent),
    )
    assert filtered.status_code == 200
    assert filtered.json()["pagination"]["total"] == 1
    assert filtered.json()["items"][0]["subject"] == "Payment failed"


def test_assignment_creates_audit_and_status_change_creates_history(auth_client):
    client, Session = auth_client
    admin = add_user(Session, email="phase5-admin@example.test", role="admin")
    agent = add_user(Session, email="phase5-assignee@example.test", role="agent")
    customer = add_user(Session, email="phase5-owner2@example.test")
    category = add_category(Session)
    ticket = add_ticket(Session, customer, category)

    response = client.patch(
        f"/api/v1/agent/tickets/{ticket.id}",
        headers=bearer(admin),
        json={
            "assigned_agent_id": agent.id,
            "status": "in_progress",
            "priority": "urgent",
            "note": "Started investigation",
        },
    )
    assert response.status_code == 200
    assert response.json()["assigned_agent_id"] == agent.id
    assert response.json()["status"] == "in_progress"
    assert response.json()["priority"] == "urgent"

    with Session() as db:
        audit = db.scalars(
            select(AuditLog).where(AuditLog.ticket_id == ticket.id)
        ).one()
        assert audit.performed_by_id == admin.id
        assert audit.old_assigned_agent_id is None
        assert audit.new_assigned_agent_id == agent.id
        assert audit.action_type == "ticket_assigned"

        history = db.scalars(
            select(TicketStatusHistory)
            .where(TicketStatusHistory.ticket_id == ticket.id)
            .order_by(TicketStatusHistory.id.asc())
        ).all()
        assert len(history) == 2
        assert history[-1].old_status == "open"
        assert history[-1].new_status == "in_progress"
        assert history[-1].note == "Started investigation"


def test_invalid_status_transition_returns_conflict(auth_client):
    client, Session = auth_client
    agent = add_user(Session, email="phase5-agent2@example.test", role="agent")
    customer = add_user(Session, email="phase5-owner3@example.test")
    category = add_category(Session)
    ticket = add_ticket(Session, customer, category)

    response = client.patch(
        f"/api/v1/agent/tickets/{ticket.id}",
        headers=bearer(agent),
        json={"status": "resolved"},
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "INVALID_STATE_TRANSITION"


def test_active_status_lifecycle_and_reassignment(auth_client):
    client, Session = auth_client
    agent = add_user(Session, email="phase5-agent3@example.test", role="agent")
    replacement = add_user(Session, email="phase5-agent4@example.test", role="agent")
    customer = add_user(Session, email="phase5-owner4@example.test")
    category = add_category(Session)
    ticket = add_ticket(Session, customer, category)

    transitions = ["in_progress", "pending", "resolved", "closed"]
    for index, new_status in enumerate(transitions):
        response = client.patch(
            f"/api/v1/agent/tickets/{ticket.id}",
            headers=bearer(agent),
            json={"status": new_status},
        )
        assert response.status_code == 200
        assert response.json()["status"] == new_status

    reopen = client.patch(
        f"/api/v1/agent/tickets/{ticket.id}",
        headers=bearer(agent),
        json={"status": "open", "assigned_agent_id": replacement.id},
    )
    assert reopen.status_code == 200
    assert reopen.json()["status"] == "open"
    assert reopen.json()["assigned_agent_id"] == replacement.id

    with Session() as db:
        audits = db.scalars(
            select(AuditLog).where(AuditLog.ticket_id == ticket.id)
        ).all()
        assert len(audits) == 1
        assert audits[0].new_assigned_agent_id == replacement.id
