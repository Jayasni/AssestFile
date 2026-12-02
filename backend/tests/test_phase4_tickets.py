from app.core.security import create_access_token, hash_password
from sqlalchemy import select
from app.models import Notification, TicketCategory, TicketMessage, User


def add_user(Session, *, email, role="customer", password="ValidPass123"):
    with Session() as db:
        user = User(
            email=email,
            full_name=f"{role.title()} Test User",
            password_hash=hash_password(password),
            role=role,
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user


def add_category(Session, *, name="Account and Login", slug="account-login", active=True):
    with Session() as db:
        category = TicketCategory(
            name=name,
            slug=slug,
            description="Test category",
            is_active=active,
        )
        db.add(category)
        db.commit()
        db.refresh(category)
        return category


def bearer(user):
    return {"Authorization": f"Bearer {create_access_token(user.id, user.role)}"}


def test_active_categories_are_public(auth_client):
    client, Session = auth_client
    add_category(Session)
    add_category(Session, name="Inactive Category", slug="inactive-category", active=False)

    response = client.get("/api/v1/categories")
    assert response.status_code == 200
    assert [item["slug"] for item in response.json()] == ["account-login"]


def test_customer_creates_ticket_with_history(auth_client):
    client, Session = auth_client
    customer = add_user(Session, email="customer-ticket@example.test")
    category = add_category(Session)

    response = client.post(
        "/api/v1/tickets",
        headers=bearer(customer),
        json={
            "subject": "Cannot sign in",
            "description": "Password reset is not resolving the issue.",
            "category_id": category.id,
            "priority": "high",
        },
    )
    assert response.status_code == 201
    body = response.json()
    assert body["ticket_code"].startswith("SUP-")
    assert body["customer_id"] == customer.id
    assert body["status"] == "open"
    assert body["category_name"] == "Account and Login"

    with Session() as db:
        notification = db.scalar(
            select(Notification).where(
                Notification.user_id == customer.id,
                Notification.type == "ticket_created",
            )
        )
        assert notification is not None

    history = client.get(
        f"/api/v1/tickets/{body['id']}/history",
        headers=bearer(customer),
    )
    assert history.status_code == 200
    assert len(history.json()) == 1
    assert history.json()[0]["old_status"] is None
    assert history.json()[0]["new_status"] == "open"


def test_inactive_category_is_rejected(auth_client):
    client, Session = auth_client
    customer = add_user(Session, email="inactive-category@example.test")
    category = add_category(Session, active=False)

    response = client.post(
        "/api/v1/tickets",
        headers=bearer(customer),
        json={
            "subject": "Inactive category test",
            "description": "This ticket should be rejected.",
            "category_id": category.id,
        },
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"


def test_customer_list_and_cross_customer_detail_boundaries(auth_client):
    client, Session = auth_client
    customer = add_user(Session, email="owner@example.test")
    other = add_user(Session, email="other@example.test")
    category = add_category(Session)

    created = client.post(
        "/api/v1/tickets",
        headers=bearer(customer),
        json={
            "subject": "Owned ticket",
            "description": "Only the owner should see this.",
            "category_id": category.id,
        },
    )
    ticket_id = created.json()["id"]

    own_list = client.get(
        "/api/v1/tickets/my",
        headers=bearer(customer),
    )
    assert own_list.status_code == 200
    assert own_list.json()["pagination"]["total"] == 1

    forbidden = client.get(
        f"/api/v1/tickets/{ticket_id}",
        headers=bearer(other),
    )
    assert forbidden.status_code == 403
    assert forbidden.json()["error"]["code"] == "FORBIDDEN_RESOURCE"


def test_customer_public_reply_and_internal_note_privacy(auth_client):
    client, Session = auth_client
    customer = add_user(Session, email="reply-customer@example.test")
    agent = add_user(Session, email="reply-agent@example.test", role="agent")
    category = add_category(Session)

    created = client.post(
        "/api/v1/tickets",
        headers=bearer(customer),
        json={
            "subject": "Reply privacy",
            "description": "Testing public replies and internal notes.",
            "category_id": category.id,
        },
    )
    ticket_id = created.json()["id"]

    public_reply = client.post(
        f"/api/v1/tickets/{ticket_id}/messages",
        headers=bearer(customer),
        json={"body": "This is a public customer reply.", "is_internal_note": False},
    )
    assert public_reply.status_code == 201

    internal_attempt = client.post(
        f"/api/v1/tickets/{ticket_id}/messages",
        headers=bearer(customer),
        json={"body": "Customer cannot create this.", "is_internal_note": True},
    )
    assert internal_attempt.status_code == 403

    with Session() as db:
        db.add(
            TicketMessage(
                ticket_id=ticket_id,
                author_id=agent.id,
                body="Staff-only investigation note.",
                is_internal_note=True,
            )
        )
        db.commit()

    customer_detail = client.get(
        f"/api/v1/tickets/{ticket_id}",
        headers=bearer(customer),
    )
    assert customer_detail.status_code == 200
    messages = customer_detail.json()["messages"]
    assert len(messages) == 1
    assert messages[0]["body"] == "This is a public customer reply."

    agent_detail = client.get(
        f"/api/v1/tickets/{ticket_id}",
        headers=bearer(agent),
    )
    assert agent_detail.status_code == 200
    assert len(agent_detail.json()["messages"]) == 2


def test_agent_can_filter_queue_to_tickets_assigned_to_self(auth_client):
    client, Session = auth_client
    agent = add_user(Session, email="assigned-to-me@example.test", role="agent")
    other_agent = add_user(Session, email="assigned-to-other@example.test", role="agent")
    customer = add_user(Session, email="assigned-ticket-owner@example.test")
    category = add_category(Session)

    def create_ticket(subject):
        response = client.post(
            "/api/v1/tickets",
            headers=bearer(customer),
            json={
                "subject": subject,
                "description": "Assignment filtering test.",
                "category_id": category.id,
            },
        )
        assert response.status_code == 201
        return response.json()["id"]

    mine_id = create_ticket("Assigned to current agent")
    other_id = create_ticket("Assigned to another agent")
    for ticket_id, assignee in ((mine_id, agent), (other_id, other_agent)):
        response = client.patch(
            f"/api/v1/agent/tickets/{ticket_id}",
            headers=bearer(agent),
            json={"assigned_agent_id": assignee.id},
        )
        assert response.status_code == 200

    response = client.get(
        "/api/v1/agent/tickets",
        headers=bearer(agent),
        params={"assigned_to_me": True},
    )
    assert response.status_code == 200
    assert [ticket["id"] for ticket in response.json()["items"]] == [mine_id]
