from sqlalchemy import select

from app.core.security import create_access_token, hash_password
from app.models import (
    Notification,
    Ticket,
    TicketCategory,
    TicketStatusHistory,
    User,
)


def add_user(Session, *, email, role="customer", active=True):
    with Session() as db:
        user = User(
            email=email,
            full_name=f"{role.title()} Test User",
            password_hash=hash_password("ValidPass123"),
            role=role,
            is_active=active,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user


def add_category(Session, *, name="Phase 8 Category", slug="phase-8-category", active=True):
    with Session() as db:
        category = TicketCategory(
            name=name,
            slug=slug,
            description="Phase 8 test category",
            is_active=active,
        )
        db.add(category)
        db.commit()
        db.refresh(category)
        return category


def add_ticket(Session, customer, category):
    with Session() as db:
        ticket = Ticket(
            ticket_code=f"SUP-P8-{customer.id}-{category.id}",
            customer_id=customer.id,
            category_id=category.id,
            subject="Phase 8 test ticket",
            description="Testing notifications and administration",
            priority="medium",
            status="open",
        )
        db.add(ticket)
        db.flush()
        db.add(
            TicketStatusHistory(
                ticket_id=ticket.id,
                changed_by_id=customer.id,
                old_status=None,
                new_status="open",
            )
        )
        db.commit()
        db.refresh(ticket)
        return ticket


def bearer(user):
    return {"Authorization": f"Bearer {create_access_token(user.id, user.role)}"}


def test_notification_is_user_scoped_and_read_state(auth_client):
    client, Session = auth_client
    owner = add_user(Session, email="phase8-owner@example.test")
    other = add_user(Session, email="phase8-other@example.test")

    with Session() as db:
        notification = Notification(
            user_id=owner.id,
            ticket_id=None,
            type="new_reply",
            title="Test notification",
            message="This belongs to the owner.",
            is_read=False,
        )
        db.add(notification)
        db.commit()
        db.refresh(notification)
        notification_id = notification.id

    forbidden = client.patch(
        f"/api/v1/notifications/{notification_id}/read",
        headers=bearer(other),
    )
    assert forbidden.status_code == 403

    listed = client.get("/api/v1/notifications", headers=bearer(owner))
    assert listed.status_code == 200
    assert listed.json()["unread_count"] == 1
    assert listed.json()["pagination"]["total"] == 1

    read = client.patch(
        f"/api/v1/notifications/{notification_id}/read",
        headers=bearer(owner),
    )
    assert read.status_code == 200
    assert read.json()["is_read"] is True

    read_all = client.post(
        "/api/v1/notifications/read-all",
        headers=bearer(owner),
    )
    assert read_all.status_code == 200


def test_public_reply_creates_recipient_notification(auth_client):
    client, Session = auth_client
    customer = add_user(Session, email="phase8-customer@example.test")
    agent = add_user(Session, email="phase8-agent@example.test", role="agent")
    category = add_category(Session)
    ticket = add_ticket(Session, customer, category)

    assigned = client.patch(
        f"/api/v1/agent/tickets/{ticket.id}",
        headers=bearer(
            add_user(Session, email="phase8-admin@example.test", role="admin")
        ),
        json={"assigned_agent_id": agent.id},
    )
    assert assigned.status_code == 200

    public_reply = client.post(
        f"/api/v1/tickets/{ticket.id}/messages",
        headers=bearer(customer),
        json={"body": "Customer reply", "is_internal_note": False},
    )
    assert public_reply.status_code == 201

    with Session() as db:
        notifications = db.scalars(
            select(Notification).where(Notification.user_id == agent.id)
        ).all()
        assert any(item.type == "ticket_assigned" for item in notifications)
        assert any(item.type == "new_reply" for item in notifications)


def test_assignment_status_and_internal_note_notification_rules(auth_client):
    client, Session = auth_client
    admin = add_user(Session, email="phase8-admin2@example.test", role="admin")
    agent = add_user(Session, email="phase8-agent2@example.test", role="agent")
    customer = add_user(Session, email="phase8-customer2@example.test")
    category = add_category(Session)
    ticket = add_ticket(Session, customer, category)

    agent_assignment = client.patch(
        f"/api/v1/agent/tickets/{ticket.id}",
        headers=bearer(admin),
        json={"assigned_agent_id": agent.id, "status": "in_progress"},
    )
    assert agent_assignment.status_code == 200

    agent_public = client.post(
        f"/api/v1/tickets/{ticket.id}/messages",
        headers=bearer(agent),
        json={"body": "Public agent reply", "is_internal_note": False},
    )
    assert agent_public.status_code == 201

    internal = client.post(
        f"/api/v1/tickets/{ticket.id}/messages",
        headers=bearer(agent),
        json={"body": "Private staff note", "is_internal_note": True},
    )
    assert internal.status_code == 201

    with Session() as db:
        customer_notifications = db.scalars(
            select(Notification).where(Notification.user_id == customer.id)
        ).all()
        assert any(item.type == "status_changed" for item in customer_notifications)
        assert any(item.type == "new_reply" for item in customer_notifications)
        assert all("Private staff note" not in item.message for item in customer_notifications)


def test_admin_category_create_update_and_deactivate(auth_client):
    client, Session = auth_client
    admin = add_user(Session, email="phase8-category-admin@example.test", role="admin")
    customer = add_user(Session, email="phase8-category-customer@example.test")

    forbidden = client.get(
        "/api/v1/admin/categories",
        headers=bearer(customer),
    )
    assert forbidden.status_code == 403

    created = client.post(
        "/api/v1/admin/categories",
        headers=bearer(admin),
        json={"name": "Network Support", "description": "Network issues"},
    )
    assert created.status_code == 201
    category_id = created.json()["id"]
    assert created.json()["slug"] == "network-support"

    duplicate = client.post(
        "/api/v1/admin/categories",
        headers=bearer(admin),
        json={"name": "Network Support"},
    )
    assert duplicate.status_code == 409

    admin_list = client.get("/api/v1/admin/categories", headers=bearer(admin))
    assert admin_list.status_code == 200
    assert [item["id"] for item in admin_list.json()] == [category_id]

    updated = client.patch(
        f"/api/v1/admin/categories/{category_id}",
        headers=bearer(admin),
        json={"is_active": False},
    )
    assert updated.status_code == 200
    assert updated.json()["is_active"] is False

    public = client.get("/api/v1/categories")
    assert public.status_code == 200
    assert all(item["id"] != category_id for item in public.json())

    reactivated = client.patch(
        f"/api/v1/admin/categories/{category_id}",
        headers=bearer(admin),
        json={"is_active": True},
    )
    assert reactivated.status_code == 200
    assert reactivated.json()["is_active"] is True
    assert category_id in [item["id"] for item in client.get("/api/v1/categories").json()]


def test_admin_user_self_last_admin_and_assigned_ticket_guardrails(auth_client):
    client, Session = auth_client
    admin = add_user(Session, email="phase8-last-admin@example.test", role="admin")
    agent = add_user(Session, email="phase8-assigned-agent@example.test", role="agent")
    customer = add_user(Session, email="phase8-assigned-owner@example.test")
    category = add_category(Session)
    ticket = add_ticket(Session, customer, category)

    assigned = client.patch(
        f"/api/v1/agent/tickets/{ticket.id}",
        headers=bearer(admin),
        json={"assigned_agent_id": agent.id},
    )
    assert assigned.status_code == 200

    active_assigned = client.patch(
        f"/api/v1/admin/users/{agent.id}/status",
        headers=bearer(admin),
        json={"is_active": False},
    )
    assert active_assigned.status_code == 409

    self_role = client.patch(
        f"/api/v1/admin/users/{admin.id}/role",
        headers=bearer(admin),
        json={"role": "customer"},
    )
    assert self_role.status_code == 409

    last_admin = client.patch(
        f"/api/v1/admin/users/{admin.id}/status",
        headers=bearer(admin),
        json={"is_active": False},
    )
    assert last_admin.status_code == 409
