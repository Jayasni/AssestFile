from sqlalchemy import text
from sqlalchemy.orm import Session
from app.services.notification_service import add_notification

from app.models import (
    Ticket,
    TicketCategory,
    TicketStatusHistory,
)


def create_ticket(
    db: Session,
    *,
    customer_id: int,
    subject: str,
    description: str,
    category_id: int,
    priority: str,
) -> Ticket:
    category = db.get(TicketCategory, category_id)
    if category is None:
        raise ValueError("Invalid category.")
    if not category.is_active:
        raise ValueError("Inactive category.")

    db.execute(text("SELECT pg_advisory_xact_lock(424242)"))
    next_number = db.scalar(
        text(
            """
            SELECT COALESCE(
                MAX(NULLIF(regexp_replace(ticket_code, '^SUP-', ''), '')::integer),
                1000
            ) + 1
            FROM tickets
            """
        )
    )

    ticket = Ticket(
        ticket_code=f"SUP-{next_number}",
        customer_id=customer_id,
        category_id=category_id,
        subject=subject,
        description=description,
        priority=priority,
        status="open",
    )
    db.add(ticket)
    db.flush()

    db.add(
        TicketStatusHistory(
            ticket_id=ticket.id,
            changed_by_id=customer_id,
            old_status=None,
            new_status="open",
            note="Ticket created",
        )
    )
    add_notification(
        db,
        user_id=customer_id,
        ticket_id=ticket.id,
        notification_type="ticket_created",
        title=f"Ticket {ticket.ticket_code} created",
        message="Your support ticket was created and is open.",
    )
    db.commit()
    db.refresh(ticket)
    return ticket


def next_page(total: int, page: int, limit: int) -> int:
    return max(1, (total + limit - 1) // limit)


VALID_STATUS_TRANSITIONS = {
    "open": {"in_progress", "pending"},
    "in_progress": {"pending", "resolved", "open"},
    "pending": {"in_progress", "resolved"},
    "resolved": {"closed", "open", "in_progress"},
    "closed": {"open", "in_progress"},
}
