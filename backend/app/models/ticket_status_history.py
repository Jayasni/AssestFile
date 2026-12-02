from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class TicketStatusHistory(Base):
    __tablename__ = "ticket_status_history"
    __table_args__ = (
        CheckConstraint(
            "old_status IS NULL OR old_status IN ('open', 'in_progress', 'pending', 'resolved', 'closed')",
            name="ck_status_history_old_status",
        ),
        CheckConstraint(
            "new_status IN ('open', 'in_progress', 'pending', 'resolved', 'closed')",
            name="ck_status_history_new_status",
        ),
        Index("idx_status_history_ticket_created", "ticket_id", "created_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    ticket_id: Mapped[int] = mapped_column(
        ForeignKey("tickets.id", ondelete="CASCADE"),
        nullable=False,
    )
    changed_by_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    old_status: Mapped[str | None] = mapped_column(String(20), nullable=True)
    new_status: Mapped[str] = mapped_column(String(20), nullable=False)
    note: Mapped[str | None] = mapped_column(String(300), nullable=True)
    created_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())

    ticket: Mapped["Ticket"] = relationship(foreign_keys=[ticket_id])
    changed_by: Mapped["User"] = relationship(foreign_keys=[changed_by_id])

    @property
    def changed_by_name(self) -> str:
        return self.changed_by.full_name
