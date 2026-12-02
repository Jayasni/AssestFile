from math import ceil
import re

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.dependencies import require_roles
from app.database import get_db
from app.models import Ticket, TicketCategory, User
from app.schemas.category import (
    CategoryCreateRequest,
    CategoryResponse,
    CategoryUpdateRequest,
)
from app.schemas.user import (
    AdminUserPageResponse,
    AdminUserResponse,
    UserRoleUpdateRequest,
    UserStatusUpdateRequest,
)


router = APIRouter(tags=["admin"])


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


def slugify(value: str) -> str:
    value = value.strip().lower()
    value = re.sub(r"[^a-z0-9]+", "-", value)
    return value.strip("-")


@router.get("/api/v1/admin/categories", response_model=list[CategoryResponse])
def list_categories(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    return db.scalars(
        select(TicketCategory).order_by(TicketCategory.name.asc())
    ).all()


@router.post(
    "/api/v1/admin/categories",
    status_code=201,
    response_model=CategoryResponse,
)
def create_category(
    payload: CategoryCreateRequest,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    slug = payload.slug or slugify(payload.name)
    if not slug:
        http_error(422, "SCHEMA_VALIDATION_ERROR", "A valid category slug is required.")
    existing = db.scalar(
        select(TicketCategory).where(
            or_(
                func.lower(TicketCategory.name) == payload.name.lower(),
                TicketCategory.slug == slug,
            )
        )
    )
    if existing is not None:
        http_error(409, "DUPLICATE_RESOURCE", "A category with this name or slug already exists.")
    category = TicketCategory(
        name=payload.name,
        slug=slug,
        description=payload.description.strip() if payload.description else None,
        is_active=True,
    )
    db.add(category)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        http_error(409, "DUPLICATE_RESOURCE", "A category with this name or slug already exists.")
    db.refresh(category)
    return category


@router.patch(
    "/api/v1/admin/categories/{category_id}",
    response_model=CategoryResponse,
)
def update_category(
    category_id: int,
    payload: CategoryUpdateRequest,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    category = db.get(TicketCategory, category_id)
    if category is None:
        http_error(404, "RESOURCE_NOT_FOUND", "Category not found.")

    if payload.name is not None:
        duplicate_name = db.scalar(
            select(TicketCategory).where(
                func.lower(TicketCategory.name) == payload.name.lower(),
                TicketCategory.id != category_id,
            )
        )
        if duplicate_name is not None:
            http_error(409, "DUPLICATE_RESOURCE", "A category with this name or slug already exists.")
        category.name = payload.name
    if payload.slug is not None:
        duplicate_slug = db.scalar(
            select(TicketCategory).where(
                TicketCategory.slug == payload.slug,
                TicketCategory.id != category_id,
            )
        )
        if duplicate_slug is not None:
            http_error(409, "DUPLICATE_RESOURCE", "A category with this name or slug already exists.")
        category.slug = payload.slug
    if "description" in payload.model_fields_set:
        category.description = payload.description.strip() if payload.description else None
    if payload.is_active is not None:
        category.is_active = payload.is_active

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        http_error(409, "DUPLICATE_RESOURCE", "A category with this name or slug already exists.")
    db.refresh(category)
    return category


@router.get("/api/v1/admin/users", response_model=AdminUserPageResponse)
def list_users(
    role: str | None = None,
    is_active: bool | None = None,
    q: str | None = None,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    query = select(User)
    if role:
        query = query.where(User.role == role)
    if is_active is not None:
        query = query.where(User.is_active.is_(is_active))
    if q:
        term = f"%{q.strip()}%"
        query = query.where(
            or_(User.full_name.ilike(term), User.email.ilike(term))
        )
    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    users = db.scalars(
        query.order_by(User.created_at.desc(), User.id.desc())
        .offset((page - 1) * limit)
        .limit(limit)
    ).all()
    return {
        "items": users,
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "total_pages": ceil(total / limit) if total else 0,
        },
    }


@router.patch(
    "/api/v1/admin/users/{user_id}/role",
    response_model=AdminUserResponse,
)
def update_user_role(
    user_id: int,
    payload: UserRoleUpdateRequest,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    user = db.get(User, user_id)
    if user is None:
        http_error(404, "RESOURCE_NOT_FOUND", "User not found.")
    if user.id == current_user.id:
        http_error(409, "INVALID_STATE_TRANSITION", "Administrators cannot modify their own role.")

    if user.role in {"agent", "admin"} and payload.role not in {"agent", "admin"}:
        active_assigned = db.scalar(
            select(func.count())
            .select_from(Ticket)
            .where(
                Ticket.assigned_agent_id == user.id,
                Ticket.status.in_(("open", "in_progress", "pending")),
            )
        ) or 0
        if active_assigned:
            http_error(
                409,
                "INVALID_STATE_TRANSITION",
                "Reassign active tickets before changing this staff member's role.",
            )

    if user.role == "admin" and payload.role != "admin":
        active_admin_count = db.scalar(
            select(func.count()).select_from(User).where(
                User.role == "admin",
                User.is_active.is_(True),
            )
        ) or 0
        if active_admin_count <= 1:
            http_error(409, "INVALID_STATE_TRANSITION", "The last active admin cannot be demoted.")

    user.role = payload.role
    db.commit()
    db.refresh(user)
    return user


@router.patch(
    "/api/v1/admin/users/{user_id}/status",
    response_model=AdminUserResponse,
)
def update_user_status(
    user_id: int,
    payload: UserStatusUpdateRequest,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    user = db.get(User, user_id)
    if user is None:
        http_error(404, "RESOURCE_NOT_FOUND", "User not found.")
    if user.id == current_user.id:
        http_error(409, "INVALID_STATE_TRANSITION", "Administrators cannot modify their own status.")

    if not payload.is_active and user.role in {"agent", "admin"}:
        active_assigned = db.scalar(
            select(func.count())
            .select_from(Ticket)
            .where(
                Ticket.assigned_agent_id == user.id,
                Ticket.status.in_(("open", "in_progress", "pending")),
            )
        ) or 0
        if active_assigned:
            http_error(
                409,
                "INVALID_STATE_TRANSITION",
                "Reassign active tickets before deactivating this staff member.",
            )

    if not payload.is_active and user.role == "admin":
        active_admin_count = db.scalar(
            select(func.count()).select_from(User).where(
                User.role == "admin",
                User.is_active.is_(True),
            )
        ) or 0
        if active_admin_count <= 1:
            http_error(409, "INVALID_STATE_TRANSITION", "The last active admin cannot be deactivated.")

    user.is_active = payload.is_active
    db.commit()
    db.refresh(user)
    return user
