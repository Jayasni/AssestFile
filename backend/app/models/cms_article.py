from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class CmsArticle(Base):
    __tablename__ = "cms_articles"
    __table_args__ = (
        CheckConstraint("length(BTRIM(slug)) > 0", name="ck_cms_articles_slug_not_blank"),
        CheckConstraint("length(BTRIM(title)) > 0", name="ck_cms_articles_title_not_blank"),
        CheckConstraint("length(BTRIM(category)) > 0", name="ck_cms_articles_category_not_blank"),
        CheckConstraint(
            "length(BTRIM(body_markdown)) > 0",
            name="ck_cms_articles_body_not_blank",
        ),
        Index(
            "idx_cms_articles_published_category",
            "is_published",
            "category",
            "updated_at",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(220), unique=True, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False)
    meta_description: Mapped[str | None] = mapped_column(String(300), nullable=True)
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    body_markdown: Mapped[str] = mapped_column(Text, nullable=False)
    is_published: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default="false",
    )
    published_at: Mapped[object | None] = mapped_column(DateTime(timezone=True), nullable=True)
    author_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    created_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[object] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    author: Mapped["User | None"] = relationship(foreign_keys=[author_id])
