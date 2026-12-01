from datetime import datetime
import re

from pydantic import BaseModel, ConfigDict, Field, field_validator


SLUG_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


class CmsArticleCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1, max_length=200)
    slug: str = Field(min_length=1, max_length=220)
    category: str = Field(min_length=1, max_length=80)
    summary: str | None = Field(default=None)
    meta_description: str | None = Field(default=None, max_length=300)
    body_markdown: str = Field(min_length=1)
    is_published: bool

    @field_validator("slug")
    @classmethod
    def validate_slug(cls, value: str) -> str:
        value = value.strip().lower()
        if not SLUG_PATTERN.fullmatch(value):
            raise ValueError("Slug must contain only lowercase letters, numbers, and hyphens.")
        return value

    @field_validator("title", "category", "body_markdown")
    @classmethod
    def validate_not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Field must not be blank.")
        return value.strip()


class CmsArticleUpdateRequest(CmsArticleCreateRequest):
    pass


class CmsArticleResponse(BaseModel):
    id: int
    slug: str
    title: str
    category: str
    meta_description: str | None
    summary: str | None
    body_markdown: str
    is_published: bool
    published_at: datetime | None
    author_id: int | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class CmsArticlePageMetadata(BaseModel):
    page: int
    limit: int
    total: int
    total_pages: int


class CmsArticlePageResponse(BaseModel):
    items: list[CmsArticleResponse]
    pagination: CmsArticlePageMetadata
