from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.dependencies import require_roles
from app.database import get_db
from app.models import CmsArticle, Ticket, TicketCategory, User
from app.schemas.dashboard import (
    AdminDashboardResponse,
    AgentDashboardResponse,
    CustomerDashboardResponse,
)


router = APIRouter(prefix="/api/v1", tags=["dashboard"])


@router.get("/dashboard/customer", response_model=CustomerDashboardResponse)
def customer_dashboard(
    current_user: User = Depends(require_roles("customer")),
    db: Session = Depends(get_db),
):
    base = select(func.count()).select_from(Ticket).where(
        Ticket.customer_id == current_user.id
    )
    open_count = db.scalar(
        base.where(Ticket.status == "open")
    ) or 0
    progress_count = db.scalar(
        base.where(Ticket.status == "in_progress")
    ) or 0
    resolved_count = db.scalar(
        base.where(Ticket.status == "resolved")
    ) or 0
    total = db.scalar(base) or 0
    return {
        "total_tickets": total,
        "open": open_count,
        "in_progress": progress_count,
        "resolved": resolved_count,
    }


@router.get("/dashboard/agent", response_model=AgentDashboardResponse)
def agent_dashboard(
    current_user: User = Depends(require_roles("agent", "admin")),
    db: Session = Depends(get_db),
):
    if current_user.role == "agent":
        scope = Ticket.assigned_agent_id == current_user.id
    else:
        scope = Ticket.assigned_agent_id.is_not(None)

    base = select(func.count()).select_from(Ticket).where(scope)
    return {
        "total_tickets": db.scalar(base) or 0,
        "assigned": db.scalar(base) or 0,
        "open": db.scalar(base.where(Ticket.status == "open")) or 0,
        "in_progress": db.scalar(base.where(Ticket.status == "in_progress")) or 0,
        "resolved": db.scalar(base.where(Ticket.status == "resolved")) or 0,
    }


@router.get("/admin/dashboard", response_model=AdminDashboardResponse)
def admin_dashboard(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    recent_tickets = db.scalars(
        select(Ticket).order_by(Ticket.updated_at.desc(), Ticket.id.desc()).limit(8)
    ).all()
    open_count = db.scalar(
        select(func.count()).select_from(Ticket).where(Ticket.status == "open")
    ) or 0
    progress_count = db.scalar(
        select(func.count()).select_from(Ticket).where(Ticket.status == "in_progress")
    ) or 0
    resolved_count = db.scalar(
        select(func.count()).select_from(Ticket).where(Ticket.status == "resolved")
    ) or 0
    return {
        "users": db.scalar(select(func.count()).select_from(User)) or 0,
        "customers": db.scalar(
            select(func.count()).select_from(User).where(
                User.role == "customer",
                User.is_active.is_(True),
            )
        ) or 0,
        "agents": db.scalar(
            select(func.count())
            .select_from(User)
            .where(User.role == "agent", User.is_active.is_(True))
        ) or 0,
        "tickets": db.scalar(select(func.count()).select_from(Ticket)) or 0,
        "open_tickets": open_count,
        "in_progress_tickets": progress_count,
        "resolved_tickets": resolved_count,
        "categories": db.scalar(
            select(func.count()).select_from(TicketCategory)
        ) or 0,
        "articles": db.scalar(
            select(func.count()).select_from(CmsArticle)
        ) or 0,
        "published_articles": db.scalar(
            select(func.count())
            .select_from(CmsArticle)
            .where(CmsArticle.is_published.is_(True))
        ) or 0,
        "recent_tickets": [
            {
                "id": ticket.id,
                "ticket_code": ticket.ticket_code,
                "subject": ticket.subject,
                "status": ticket.status,
                "priority": ticket.priority,
                "updated_at": ticket.updated_at.isoformat(),
            }
            for ticket in recent_tickets
        ],
    }
