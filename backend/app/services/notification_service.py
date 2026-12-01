from sqlalchemy.orm import Session

from app.models import Notification, Ticket


def add_notification(
    db: Session,
    *,
    user_id: int,
    ticket_id: int,
    notification_type: str,
    title: str,
    message: str,
) -> Notification:
    notification = Notification(
        user_id=user_id,
        ticket_id=ticket_id,
        type=notification_type,
        title=title,
        message=message,
        is_read=False,
    )
    db.add(notification)
    return notification


def notify_assignment(db: Session, ticket: Ticket, new_agent_id: int) -> None:
    add_notification(
        db,
        user_id=new_agent_id,
        ticket_id=ticket.id,
        notification_type="ticket_assigned",
        title=f"Ticket {ticket.ticket_code} assigned",
        message="You have been assigned a support ticket.",
    )


def notify_status_change(db: Session, ticket: Ticket, recipient_id: int) -> None:
    add_notification(
        db,
        user_id=recipient_id,
        ticket_id=ticket.id,
        notification_type="status_changed",
        title=f"Ticket {ticket.ticket_code} status changed",
        message=f"The ticket status changed to {ticket.status}.",
    )


def notify_public_reply(db: Session, ticket: Ticket, recipient_id: int) -> None:
    add_notification(
        db,
        user_id=recipient_id,
        ticket_id=ticket.id,
        notification_type="new_reply",
        title=f"New reply on {ticket.ticket_code}",
        message="A customer-visible reply was added to your ticket.",
    )
