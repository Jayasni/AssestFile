from math import ceil
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.dependencies import require_roles
from app.database import get_db
from app.models import (
    AuditLog,
    Ticket,
    TicketStatusHistory,
    User,
)
from app.schemas.ticket import (
    AgentTicketUpdateRequest,
    TicketPageResponse,
    TicketResponse,
)
from app.schemas.user import ActiveAgentResponse
from app.services.ticket_service import VALID_STATUS_TRANSITIONS
from app.services.notification_service import (
    notify_assignment,
    notify_status_change,
)


router = APIRouter(prefix="/api/v1/agent/tickets", tags=["agent-tickets"])
active_agents_router = APIRouter(prefix="/api/v1/agent", tags=["agent-management"])


@active_agents_router.get("/agents/active", response_model=list[ActiveAgentResponse])
def list_active_agents(
    current_user: User = Depends(require_roles("agent", "admin")),
    db: Session = Depends(get_db),
):
    return db.scalars(
        select(User)
        .where(
            User.role.in_(("agent", "admin")),
            User.is_active.is_(True),
        )
        .order_by(User.full_name.asc(), User.id.asc())
    ).all()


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


@router.get("", response_model=TicketPageResponse)
def get_ticket_queue(
    status_filter: Literal["open", "in_progress", "pending", "resolved", "closed"] | None = Query(default=None, alias="status"),
    priority: Literal["low", "medium", "high", "urgent"] | None = None,
    category_id: int | None = Query(default=None, ge=1),
    assigned: bool | None = None,
    assigned_to_me: bool = False,
    q: str | None = None,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(require_roles("agent", "admin")),
    db: Session = Depends(get_db),
):
    query = select(Ticket)
    if status_filter:
        query = query.where(Ticket.status == status_filter)
    if priority:
        query = query.where(Ticket.priority == priority)
    if category_id:
        query = query.where(Ticket.category_id == category_id)
    if assigned is True:
        query = query.where(Ticket.assigned_agent_id.is_not(None))
    elif assigned is False:
        query = query.where(Ticket.assigned_agent_id.is_(None))
    if assigned_to_me:
        query = query.where(Ticket.assigned_agent_id == current_user.id)
    if q:
        term = f"%{q.strip()}%"
        query = query.where(
            or_(
                Ticket.subject.ilike(term),
                Ticket.description.ilike(term),
                Ticket.ticket_code.ilike(term),
            )
        )

    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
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


@router.get("/{ticket_id}", response_model=TicketResponse)
def get_agent_ticket(
    ticket_id: int,
    current_user: User = Depends(require_roles("agent", "admin")),
    db: Session = Depends(get_db),
):
    ticket = db.get(Ticket, ticket_id)
    if ticket is None:
        http_error(404, "RESOURCE_NOT_FOUND", "Ticket not found.")
    return ticket


@router.patch("/{ticket_id}", response_model=TicketResponse)
def update_agent_ticket(
    ticket_id: int,
    payload: AgentTicketUpdateRequest,
    current_user: User = Depends(require_roles("agent", "admin")),
    db: Session = Depends(get_db),
):
    ticket = db.get(Ticket, ticket_id)
    if ticket is None:
        http_error(404, "RESOURCE_NOT_FOUND", "Ticket not found.")

    old_assignee = ticket.assigned_agent_id
    old_status = ticket.status
    assignment_provided = "assigned_agent_id" in payload.model_fields_set

    if assignment_provided and payload.assigned_agent_id is not None:
        assignee = db.get(User, payload.assigned_agent_id)
        if (
            assignee is None
            or not assignee.is_active
            or assignee.role not in {"agent", "admin"}
        ):
            http_error(
                409,
                "INVALID_STATE_TRANSITION",
                "Assigned agents must be active agent or admin users.",
            )

    if payload.status is not None and payload.status != ticket.status:
        allowed = VALID_STATUS_TRANSITIONS.get(ticket.status, set())
        if payload.status not in allowed:
            http_error(
                409,
                "INVALID_STATE_TRANSITION",
                "The requested status transition is not allowed.",
            )

    if assignment_provided and payload.assigned_agent_id != old_assignee:
        new_assignee = payload.assigned_agent_id
        db.add(
            AuditLog(
                ticket_id=ticket.id,
                performed_by_id=current_user.id,
                old_assigned_agent_id=old_assignee,
                new_assigned_agent_id=new_assignee,
                action_type="ticket_unassigned" if new_assignee is None else "ticket_assigned",
            )
        )
        ticket.assigned_agent_id = new_assignee
        if new_assignee is not None:
            notify_assignment(db, ticket, new_assignee)

    if payload.priority is not None:
        ticket.priority = payload.priority

    if payload.status is not None and payload.status != old_status:
        cleaned_note = payload.note.strip() if payload.note else None
        db.add(
            TicketStatusHistory(
                ticket_id=ticket.id,
                changed_by_id=current_user.id,
                old_status=old_status,
                new_status=payload.status,
                note=cleaned_note or None,
            )
        )
        ticket.status = payload.status
        if ticket.customer_id:
            notify_status_change(db, ticket, ticket.customer_id)

    db.commit()
    db.refresh(ticket)
    return ticket
