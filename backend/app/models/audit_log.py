from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class AuditLog(Base):
    __tablename__ = "audit_logs"
    __table_args__ = (
        CheckConstraint(
            "length(BTRIM(action_type)) > 0",
            name="ck_audit_logs_action_type_not_blank",
        ),
        Index("idx_audit_logs_ticket_created", "ticket_id", "created_at"),
        Index("idx_audit_logs_performed_by", "performed_by_id", "created_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    ticket_id: Mapped[int] = mapped_column(
        ForeignKey("tickets.id", ondelete="CASCADE"),
        nullable=False,
    )
    performed_by_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    old_assigned_agent_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    new_assigned_agent_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    action_type: Mapped[str] = mapped_column(String(80), nullable=False)
    created_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())

    ticket: Mapped["Ticket"] = relationship(foreign_keys=[ticket_id])
    performed_by: Mapped["User"] = relationship(foreign_keys=[performed_by_id])
    old_assigned_agent: Mapped["User | None"] = relationship(foreign_keys=[old_assigned_agent_id])
    new_assigned_agent: Mapped["User | None"] = relationship(foreign_keys=[new_assigned_agent_id])

