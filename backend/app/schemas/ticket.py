from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.attachment import AttachmentResponse


Priority = Literal["low", "medium", "high", "urgent"]
TicketStatus = Literal["open", "in_progress", "pending", "resolved", "closed"]


class TicketCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    subject: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1)
    category_id: int = Field(ge=1)
    priority: Priority = "medium"

    @field_validator("subject", "description")
    @classmethod
    def non_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Field must not be blank.")
        return value.strip()


class TicketUserResponse(BaseModel):
    id: int
    full_name: str
    email: str

    model_config = ConfigDict(from_attributes=True)


class TicketMessageResponse(BaseModel):
    id: int
    author_id: int
    body: str
    is_internal_note: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TicketHistoryResponse(BaseModel):
    id: int
    old_status: str | None
    new_status: str
    note: str | None
    changed_by_id: int
    changed_by_name: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TicketResponse(BaseModel):
    id: int
    ticket_code: str
    customer_id: int
    assigned_agent_id: int | None
    category_id: int
    subject: str
    description: str
    priority: Priority
    status: TicketStatus
    created_at: datetime
    updated_at: datetime
    assigned_agent_name: str | None = None
    category_name: str | None = None

    model_config = ConfigDict(from_attributes=True)


class TicketDetailResponse(TicketResponse):
    messages: list[TicketMessageResponse] = []
    history: list[TicketHistoryResponse] = []
    attachments: list[AttachmentResponse] = []


class PaginationMetadata(BaseModel):
    page: int
    limit: int
    total: int
    total_pages: int


class TicketPageResponse(BaseModel):
    items: list[TicketResponse]
    pagination: PaginationMetadata


class AgentTicketUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: TicketStatus | None = None
    priority: Priority | None = None
    assigned_agent_id: int | None = None
    note: str | None = Field(default=None, max_length=300)
