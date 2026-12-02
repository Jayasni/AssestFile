from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Ticket(Base):
    __tablename__ = "tickets"
    __table_args__ = (
        CheckConstraint(
            "length(BTRIM(subject)) > 0",
            name="ck_tickets_subject_not_blank",
        ),
        CheckConstraint(
            "length(BTRIM(description)) > 0",
            name="ck_tickets_description_not_blank",
        ),
        CheckConstraint(
            "priority IN ('low', 'medium', 'high', 'urgent')",
            name="ck_tickets_priority",
        ),
        CheckConstraint(
            "status IN ('open', 'in_progress', 'pending', 'resolved', 'closed')",
            name="ck_tickets_status",
        ),
        Index("idx_tickets_customer_created", "customer_id", "created_at"),
        Index("idx_tickets_agent_status", "assigned_agent_id", "status"),
        Index(
            "idx_tickets_queue_filter",
            "status",
            "priority",
            "category_id",
            "created_at",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    ticket_code: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    customer_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    assigned_agent_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    category_id: Mapped[int] = mapped_column(
        ForeignKey("ticket_categories.id", ondelete="RESTRICT"),
        nullable=False,
    )
    subject: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    priority: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        server_default="medium",
    )
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        server_default="open",
    )
    created_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at: Mapped[object] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    customer: Mapped["User"] = relationship(foreign_keys=[customer_id])
    assigned_agent: Mapped["User | None"] = relationship(foreign_keys=[assigned_agent_id])
    category: Mapped["TicketCategory"] = relationship(back_populates="tickets")
    messages: Mapped[list["TicketMessage"]] = relationship(
        foreign_keys="TicketMessage.ticket_id",
        cascade="all, delete-orphan",
        back_populates="ticket",
    )

    @property
    def assigned_agent_name(self) -> str | None:
        if self.assigned_agent is None:
            return None
        return self.assigned_agent.full_name

    @property
    def category_name(self) -> str:
        return self.category.name

