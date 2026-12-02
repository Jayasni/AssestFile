from pydantic import BaseModel, ConfigDict
from typing import Literal


class UserRoleUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: Literal["customer", "agent", "admin"]


class UserStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_active: bool


class AdminUserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class ActiveAgentResponse(BaseModel):
    id: int
    full_name: str
    email: str
    role: str

    model_config = ConfigDict(from_attributes=True)


class AdminUserPageMetadata(BaseModel):
    page: int
    limit: int
    total: int
    total_pages: int


class AdminUserPageResponse(BaseModel):
    items: list[AdminUserResponse]
    pagination: AdminUserPageMetadata
