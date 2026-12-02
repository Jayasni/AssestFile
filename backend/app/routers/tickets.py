from math import ceil
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database import get_db
from app.models import (
    Attachment,
    Ticket,
    TicketMessage,
    TicketStatusHistory,
    User,
)
from app.schemas.message import TicketMessageCreateRequest
from app.schemas.ticket import (
    TicketCreateRequest,
    TicketDetailResponse,
    TicketHistoryResponse,
    TicketMessageResponse,
    TicketPageResponse,
    TicketResponse,
)
from app.services.ticket_service import create_ticket
from app.services.notification_service import notify_public_reply


router = APIRouter(prefix="/api/v1/tickets", tags=["tickets"])


def http_error(status_code: int, code: str, message: str):
    raise HTTPException(
        status_code=status_code,
        detail={
            "error": {
                "code": code,
                "message": message,
                "details": None,
            }
        },
    )


def can_access_ticket(user: User, ticket: Ticket) -> bool:
    if user.role in {"agent", "admin"}:
        return True
    return ticket.customer_id == user.id


@router.post("", status_code=status.HTTP_201_CREATED, response_model=TicketResponse)
def create_customer_ticket(
    payload: TicketCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "customer":
        http_error(
            403,
            "INSUFFICIENT_PERMISSIONS",
            "Only customers can create support tickets.",
        )

    try:
        ticket = create_ticket(
            db,
            customer_id=current_user.id,
            subject=payload.subject,
            description=payload.description,
            category_id=payload.category_id,
            priority=payload.priority,
        )
    except ValueError as exc:
        message = str(exc)
        if message == "Inactive category.":
            http_error(400, "VALIDATION_ERROR", "This category is not active.")
        http_error(404, "RESOURCE_NOT_FOUND", "The selected category was not found.")
    return ticket


@router.get("/my", response_model=TicketPageResponse)
def list_my_tickets(
    status_filter: Literal["open", "in_progress", "pending", "resolved", "closed"] | None = Query(default=None, alias="status"),
    category_id: int | None = Query(default=None, ge=1),
    q: str | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "customer":
        http_error(
            403,
            "INSUFFICIENT_PERMISSIONS",
            "Only customers can use the customer ticket list.",
        )

    query = select(Ticket).where(Ticket.customer_id == current_user.id)
    if status_filter:
        query = query.where(Ticket.status == status_filter)
    if category_id:
        query = query.where(Ticket.category_id == category_id)
    if q:
        term = f"%{q.strip()}%"
        query = query.where(
            or_(
                Ticket.subject.ilike(term),
                Ticket.description.ilike(term),
                Ticket.ticket_code.ilike(term),
            )
        )

    total = db.scalar(
        select(func.count()).select_from(query.subquery())
    ) or 0
    tickets = db.scalars(
        query.order_by(Ticket.created_at.desc(), Ticket.id.desc())
        .offset((page - 1) * limit)
        .limit(limit)
    ).all()
    return {
        "items": tickets,
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "total_pages": ceil(total / limit) if total else 0,
        },
    }


@router.get("/{ticket_id}", response_model=TicketDetailResponse)
def get_ticket(
    ticket_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ticket = db.get(Ticket, ticket_id)
    if ticket is None:
        http_error(404, "RESOURCE_NOT_FOUND", "Ticket not found.")
    if not can_access_ticket(current_user, ticket):
        http_error(
            403,
            "FORBIDDEN_RESOURCE",
            "You do not have permission to access this ticket.",
        )

    message_query = select(TicketMessage).where(
        TicketMessage.ticket_id == ticket.id
    )
    if current_user.role == "customer":
        message_query = message_query.where(TicketMessage.is_internal_note.is_(False))
    messages = db.scalars(
        message_query.order_by(TicketMessage.created_at.asc(), TicketMessage.id.asc())
    ).all()

    history = db.scalars(
        select(TicketStatusHistory)
        .where(TicketStatusHistory.ticket_id == ticket.id)
        .order_by(TicketStatusHistory.created_at.asc(), TicketStatusHistory.id.asc())
    ).all()
    attachments = db.scalars(
        select(Attachment)
        .where(Attachment.ticket_id == ticket.id)
        .order_by(Attachment.created_at.asc(), Attachment.id.asc())
    ).all()
    result = {
        **{
            field: getattr(ticket, field)
            for field in (
                "id",
                "ticket_code",
                "customer_id",
                "assigned_agent_id",
                "category_id",
                "subject",
                "description",
                "priority",
                "status",
                "created_at",
                "updated_at",
            )
        },
        "messages": messages,
        "history": history,
        "attachments": attachments,
    }
    result["assigned_agent_name"] = (
        ticket.assigned_agent.full_name if ticket.assigned_agent is not None else None
    )
    result["category_name"] = ticket.category.name
    return result


@router.get("/{ticket_id}/history", response_model=list[TicketHistoryResponse])
def get_ticket_history(
    ticket_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ticket = db.get(Ticket, ticket_id)
    if ticket is None:
        http_error(404, "RESOURCE_NOT_FOUND", "Ticket not found.")
    if not can_access_ticket(current_user, ticket):
        http_error(
            403,
            "FORBIDDEN_RESOURCE",
            "You do not have permission to access this ticket.",
        )
    return db.scalars(
        select(TicketStatusHistory)
        .where(TicketStatusHistory.ticket_id == ticket.id)
        .order_by(TicketStatusHistory.created_at.asc(), TicketStatusHistory.id.asc())
    ).all()


@router.post(
    "/{ticket_id}/messages",
    status_code=status.HTTP_201_CREATED,
    response_model=TicketMessageResponse,
)
def post_ticket_message(
    ticket_id: int,
    payload: TicketMessageCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ticket = db.get(Ticket, ticket_id)
    if ticket is None:
        http_error(404, "RESOURCE_NOT_FOUND", "Ticket not found.")
    if not can_access_ticket(current_user, ticket):
        http_error(
            403,
            "FORBIDDEN_RESOURCE",
            "You do not have permission to access this ticket.",
        )
    if current_user.role == "customer" and payload.is_internal_note:
        http_error(
            403,
            "INSUFFICIENT_PERMISSIONS",
            "Customers cannot create internal notes.",
        )

    message = TicketMessage(
        ticket_id=ticket.id,
        author_id=current_user.id,
        body=payload.body,
        is_internal_note=payload.is_internal_note,
    )
    db.add(message)
    db.flush()
    if not payload.is_internal_note:
        if current_user.role == "customer":
            if ticket.assigned_agent_id is not None:
                notify_public_reply(db, ticket, ticket.assigned_agent_id)
        else:
            notify_public_reply(db, ticket, ticket.customer_id)
    db.commit()
    db.refresh(message)
    return message
