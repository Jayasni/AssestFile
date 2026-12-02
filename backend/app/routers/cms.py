from math import ceil
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.dependencies import require_roles
from app.database import get_db
from app.models import CmsArticle, User
from app.schemas.cms import (
    CmsArticleCreateRequest,
    CmsArticlePageResponse,
    CmsArticleResponse,
    CmsArticleUpdateRequest,
)


router = APIRouter(tags=["knowledge-base"])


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


@router.get("/api/v1/kb/articles", response_model=CmsArticlePageResponse)
def list_public_articles(
    q: str | None = None,
    category: str | None = None,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = select(CmsArticle).where(CmsArticle.is_published.is_(True))
    if q:
        term = f"%{q.strip()}%"
        query = query.where(
            or_(
                CmsArticle.title.ilike(term),
                CmsArticle.summary.ilike(term),
                CmsArticle.body_markdown.ilike(term),
            )
        )
    if category:
        query = query.where(func.lower(CmsArticle.category) == category.strip().lower())

    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    articles = db.scalars(
        query.order_by(CmsArticle.updated_at.desc(), CmsArticle.id.desc())
        .offset((page - 1) * limit)
        .limit(limit)
    ).all()
    return {
        "items": articles,
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "total_pages": ceil(total / limit) if total else 0,
        },
    }


@router.get("/api/v1/kb/categories", response_model=list[str])
def list_public_article_categories(db: Session = Depends(get_db)):
    return db.scalars(
        select(CmsArticle.category)
        .where(CmsArticle.is_published.is_(True))
        .group_by(CmsArticle.category)
        .order_by(func.lower(CmsArticle.category), CmsArticle.category)
    ).all()


@router.get("/api/v1/kb/articles/{slug}", response_model=CmsArticleResponse)
def get_public_article(slug: str, db: Session = Depends(get_db)):
    article = db.scalar(
        select(CmsArticle).where(
            CmsArticle.slug == slug,
            CmsArticle.is_published.is_(True),
        )
    )
    if article is None:
        http_error(404, "RESOURCE_NOT_FOUND", "Article not found.")
    return article


@router.get(
    "/api/v1/admin/cms/articles",
    response_model=CmsArticlePageResponse,
)
def list_admin_articles(
    q: str | None = None,
    category: str | None = None,
    is_published: bool | None = None,
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    query = select(CmsArticle)
    if q:
        term = f"%{q.strip()}%"
        query = query.where(
            or_(
                CmsArticle.title.ilike(term),
                CmsArticle.slug.ilike(term),
                CmsArticle.body_markdown.ilike(term),
            )
        )
    if category:
        query = query.where(func.lower(CmsArticle.category) == category.strip().lower())
    if is_published is not None:
        query = query.where(CmsArticle.is_published.is_(is_published))

    total = db.scalar(select(func.count()).select_from(query.subquery())) or 0
    articles = db.scalars(
        query.order_by(CmsArticle.updated_at.desc(), CmsArticle.id.desc())
        .offset((page - 1) * limit)
        .limit(limit)
    ).all()
    return {
        "items": articles,
        "pagination": {
            "page": page,
            "limit": limit,
            "total": total,
            "total_pages": ceil(total / limit) if total else 0,
        },
    }


@router.post(
    "/api/v1/admin/cms/articles",
    status_code=status.HTTP_201_CREATED,
    response_model=CmsArticleResponse,
)
def create_article(
    payload: CmsArticleCreateRequest,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    existing = db.scalar(
        select(CmsArticle).where(CmsArticle.slug == payload.slug)
    )
    if existing is not None:
        http_error(409, "DUPLICATE_RESOURCE", "An article with this slug already exists.")

    now = datetime.now(timezone.utc)
    article = CmsArticle(
        slug=payload.slug,
        title=payload.title,
        category=payload.category,
        summary=payload.summary,
        meta_description=payload.meta_description,
        body_markdown=payload.body_markdown,
        is_published=payload.is_published,
        published_at=now if payload.is_published else None,
        author_id=current_user.id,
    )
    db.add(article)
    db.commit()
    db.refresh(article)
    return article


@router.put(
    "/api/v1/admin/cms/articles/{article_id}",
    response_model=CmsArticleResponse,
)
def update_article(
    article_id: int,
    payload: CmsArticleUpdateRequest,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    article = db.get(CmsArticle, article_id)
    if article is None:
        http_error(404, "RESOURCE_NOT_FOUND", "Article not found.")

    duplicate = db.scalar(
        select(CmsArticle).where(
            CmsArticle.slug == payload.slug,
            CmsArticle.id != article_id,
        )
    )
    if duplicate is not None:
        http_error(409, "DUPLICATE_RESOURCE", "An article with this slug already exists.")

    was_published = article.is_published
    article.slug = payload.slug
    article.title = payload.title
    article.category = payload.category
    article.summary = payload.summary
    article.meta_description = payload.meta_description
    article.body_markdown = payload.body_markdown
    article.author_id = current_user.id

    if payload.is_published and not was_published:
        article.is_published = True
        article.published_at = datetime.now(timezone.utc)
    elif not payload.is_published and was_published:
        article.is_published = False
        article.published_at = None
    else:
        article.is_published = payload.is_published

    db.commit()
    db.refresh(article)
    return article


@router.delete(
    "/api/v1/admin/cms/articles/{article_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_article(
    article_id: int,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    article = db.get(CmsArticle, article_id)
    if article is None:
        http_error(404, "RESOURCE_NOT_FOUND", "Article not found.")
    db.delete(article)
    db.commit()
