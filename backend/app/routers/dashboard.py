from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user, require_roles
from app.database import get_db
from app.models import CmsArticle, Ticket, TicketCategory, User


router = APIRouter(prefix="/api/v1", tags=["dashboard"])


@router.get("/dashboard/customer")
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


@router.get("/dashboard/agent")
def agent_dashboard(
    current_user: User = Depends(require_roles("agent", "admin")),
    db: Session = Depends(get_db),
):
    total = db.scalar(select(func.count()).select_from(Ticket)) or 0
    assigned = db.scalar(
        select(func.count())
        .select_from(Ticket)
        .where(Ticket.assigned_agent_id.is_not(None))
    ) or 0
    open_count = db.scalar(
        select(func.count())
        .select_from(Ticket)
        .where(Ticket.status == "open")
    ) or 0
    resolved = db.scalar(
        select(func.count())
        .select_from(Ticket)
        .where(Ticket.status == "resolved")
    ) or 0
    return {
        "total_tickets": total,
        "assigned": assigned,
        "open": open_count,
        "resolved": resolved,
    }


@router.get("/admin/dashboard")
def admin_dashboard(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    return {
        "users": db.scalar(select(func.count()).select_from(User)) or 0,
        "agents": db.scalar(
            select(func.count())
            .select_from(User)
            .where(User.role == "agent", User.is_active.is_(True))
        ) or 0,
        "tickets": db.scalar(select(func.count()).select_from(Ticket)) or 0,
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
    }
