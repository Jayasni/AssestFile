from sqlalchemy import BigInteger, CheckConstraint, DateTime, ForeignKey, ForeignKeyConstraint, Index, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Attachment(Base):
    __tablename__ = "attachments"
    __table_args__ = (
        CheckConstraint(
            "length(BTRIM(original_filename)) > 0",
            name="ck_attachments_original_filename_not_blank",
        ),
        CheckConstraint(
            "length(BTRIM(stored_filename)) > 0",
            name="ck_attachments_stored_filename_not_blank",
        ),
        CheckConstraint(
            "length(BTRIM(storage_path)) > 0",
            name="ck_attachments_storage_path_not_blank",
        ),
        CheckConstraint(
            "file_size_bytes > 0 AND file_size_bytes <= 10485760",
            name="ck_attachments_file_size",
        ),
        ForeignKeyConstraint(
            ["message_id", "ticket_id"],
            ["ticket_messages.id", "ticket_messages.ticket_id"],
            ondelete="SET NULL (message_id)",
            name="fk_attachments_message_ticket",
        ),
        Index("idx_attachments_ticket_id", "ticket_id"),
        Index("idx_attachments_message_id", "message_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    ticket_id: Mapped[int] = mapped_column(
        ForeignKey("tickets.id", ondelete="CASCADE"),
        nullable=False,
    )
    message_id: Mapped[int | None] = mapped_column(nullable=True)
    uploaded_by: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_filename: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False,
    )
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(BigInteger, nullable=False)
    storage_path: Mapped[str] = mapped_column(String(500), nullable=False)
    created_at: Mapped[object] = mapped_column(DateTime(timezone=True), nullable=False, server_default=func.now())

    ticket: Mapped["Ticket"] = relationship(foreign_keys=[ticket_id])
    uploader: Mapped["User"] = relationship(foreign_keys=[uploaded_by])
    message: Mapped["TicketMessage | None"] = relationship(
        foreign_keys=[message_id],
        primaryjoin="and_(Attachment.message_id == TicketMessage.id, Attachment.ticket_id == TicketMessage.ticket_id)",
    )
