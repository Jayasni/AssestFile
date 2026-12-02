from datetime import datetime

from pydantic import BaseModel


class CustomerDashboardResponse(BaseModel):
    total_tickets: int
    open: int
    in_progress: int
    resolved: int


class AgentDashboardResponse(BaseModel):
    total_tickets: int
    assigned: int
    open: int
    in_progress: int
    resolved: int


class AdminRecentTicketResponse(BaseModel):
    id: int
    ticket_code: str
    subject: str
    status: str
    priority: str
    updated_at: datetime


class AdminDashboardResponse(BaseModel):
    users: int
    customers: int
    agents: int
    tickets: int
    open_tickets: int
    in_progress_tickets: int
    resolved_tickets: int
    categories: int
    articles: int
    published_articles: int
    recent_tickets: list[AdminRecentTicketResponse]
