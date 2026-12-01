"""Create initial AssistFlow schema

Revision ID: 0001_initial
Revises:
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0001_initial"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("full_name", sa.String(length=120), nullable=False),
        sa.Column("password_hash", sa.Text(), nullable=False),
        sa.Column("role", sa.String(length=20), nullable=False, server_default="customer"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.CheckConstraint("email = LOWER(BTRIM(email))", name="ck_users_email_normalized"),
        sa.CheckConstraint("length(BTRIM(full_name)) > 0", name="ck_users_full_name_not_blank"),
        sa.CheckConstraint("role IN ('customer', 'agent', 'admin')", name="ck_users_role"),
    )
    op.create_index("uq_users_email_lower", "users", [sa.text("LOWER(email)")], unique=True)
    op.create_index("idx_users_role_active", "users", ["role", "is_active"])

    op.create_table(
        "ticket_categories",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column("slug", sa.String(length=100), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.CheckConstraint("length(BTRIM(name)) > 0", name="ck_categories_name_not_blank"),
        sa.CheckConstraint("length(BTRIM(slug)) > 0", name="ck_categories_slug_not_blank"),
        sa.UniqueConstraint("name", name="uq_ticket_categories_name"),
        sa.UniqueConstraint("slug", name="uq_ticket_categories_slug"),
    )
    op.create_index("idx_ticket_categories_active", "ticket_categories", ["is_active"])

    op.create_table(
        "tickets",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("ticket_code", sa.String(length=20), nullable=False),
        sa.Column("customer_id", sa.Integer(), nullable=False),
        sa.Column("assigned_agent_id", sa.Integer(), nullable=True),
        sa.Column("category_id", sa.Integer(), nullable=False),
        sa.Column("subject", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("priority", sa.String(length=20), nullable=False, server_default="medium"),
        sa.Column("status", sa.String(length=20), nullable=False, server_default="open"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.CheckConstraint("length(BTRIM(subject)) > 0", name="ck_tickets_subject_not_blank"),
        sa.CheckConstraint("length(BTRIM(description)) > 0", name="ck_tickets_description_not_blank"),
        sa.CheckConstraint("priority IN ('low', 'medium', 'high', 'urgent')", name="ck_tickets_priority"),
        sa.CheckConstraint("status IN ('open', 'in_progress', 'pending', 'resolved', 'closed')", name="ck_tickets_status"),
        sa.ForeignKeyConstraint(["customer_id"], ["users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["assigned_agent_id"], ["users.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["category_id"], ["ticket_categories.id"], ondelete="RESTRICT"),
        sa.UniqueConstraint("ticket_code", name="uq_tickets_ticket_code"),
    )
    op.create_index("idx_tickets_customer_created", "tickets", ["customer_id", "created_at"])
    op.create_index("idx_tickets_agent_status", "tickets", ["assigned_agent_id", "status"])
    op.create_index("idx_tickets_queue_filter", "tickets", ["status", "priority", "category_id", "created_at"])

    op.create_table(
        "ticket_messages",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("ticket_id", sa.Integer(), nullable=False),
        sa.Column("author_id", sa.Integer(), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("is_internal_note", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.CheckConstraint("length(BTRIM(body)) > 0", name="ck_ticket_messages_body_not_blank"),
        sa.ForeignKeyConstraint(["ticket_id"], ["tickets.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["author_id"], ["users.id"], ondelete="RESTRICT"),
        sa.UniqueConstraint("id", "ticket_id", name="uq_ticket_messages_id_ticket"),
    )
    op.create_index("idx_ticket_messages_ticket_created", "ticket_messages", ["ticket_id", "created_at"])

    op.create_table(
        "attachments",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("ticket_id", sa.Integer(), nullable=False),
        sa.Column("message_id", sa.Integer(), nullable=True),
        sa.Column("uploaded_by", sa.Integer(), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("stored_filename", sa.String(length=255), nullable=False),
        sa.Column("mime_type", sa.String(length=100), nullable=False),
        sa.Column("file_size_bytes", sa.BigInteger(), nullable=False),
        sa.Column("storage_path", sa.String(length=500), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.CheckConstraint("length(BTRIM(original_filename)) > 0", name="ck_attachments_original_filename_not_blank"),
        sa.CheckConstraint("length(BTRIM(stored_filename)) > 0", name="ck_attachments_stored_filename_not_blank"),
        sa.CheckConstraint("length(BTRIM(storage_path)) > 0", name="ck_attachments_storage_path_not_blank"),
        sa.CheckConstraint("file_size_bytes > 0 AND file_size_bytes <= 10485760", name="ck_attachments_file_size"),
        sa.ForeignKeyConstraint(["ticket_id"], ["tickets.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["uploaded_by"], ["users.id"], ondelete="RESTRICT"),
        sa.UniqueConstraint("stored_filename", name="uq_attachments_stored_filename"),
    )
    op.execute(
        sa.text(
            "ALTER TABLE attachments ADD CONSTRAINT fk_attachments_message_ticket "
            "FOREIGN KEY (message_id, ticket_id) REFERENCES ticket_messages (id, ticket_id) "
            "ON DELETE SET NULL (message_id)"
        )
    )
    op.create_index("idx_attachments_ticket_id", "attachments", ["ticket_id"])
    op.create_index("idx_attachments_message_id", "attachments", ["message_id"])

    op.create_table(
        "ticket_status_history",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("ticket_id", sa.Integer(), nullable=False),
        sa.Column("changed_by_id", sa.Integer(), nullable=False),
        sa.Column("old_status", sa.String(length=20), nullable=True),
        sa.Column("new_status", sa.String(length=20), nullable=False),
        sa.Column("note", sa.String(length=300), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.CheckConstraint("old_status IS NULL OR old_status IN ('open', 'in_progress', 'pending', 'resolved', 'closed')", name="ck_status_history_old_status"),
        sa.CheckConstraint("new_status IN ('open', 'in_progress', 'pending', 'resolved', 'closed')", name="ck_status_history_new_status"),
        sa.ForeignKeyConstraint(["ticket_id"], ["tickets.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["changed_by_id"], ["users.id"], ondelete="RESTRICT"),
    )
    op.create_index("idx_status_history_ticket_created", "ticket_status_history", ["ticket_id", "created_at"])

    op.create_table(
        "notifications",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("ticket_id", sa.Integer(), nullable=True),
        sa.Column("type", sa.String(length=40), nullable=False),
        sa.Column("title", sa.String(length=160), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("is_read", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.CheckConstraint("type IN ('ticket_created', 'ticket_assigned', 'status_changed', 'new_reply')", name="ck_notifications_type"),
        sa.CheckConstraint("length(BTRIM(title)) > 0", name="ck_notifications_title_not_blank"),
        sa.CheckConstraint("length(BTRIM(message)) > 0", name="ck_notifications_message_not_blank"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["ticket_id"], ["tickets.id"], ondelete="CASCADE"),
    )
    op.create_index("idx_notifications_user_unread_created", "notifications", ["user_id", "is_read", "created_at"])

    op.create_table(
        "cms_articles",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("slug", sa.String(length=220), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("category", sa.String(length=80), nullable=False),
        sa.Column("meta_description", sa.String(length=300), nullable=True),
        sa.Column("summary", sa.Text(), nullable=True),
        sa.Column("body_markdown", sa.Text(), nullable=False),
        sa.Column("is_published", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("published_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("author_id", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.CheckConstraint("length(BTRIM(slug)) > 0", name="ck_cms_articles_slug_not_blank"),
        sa.CheckConstraint("length(BTRIM(title)) > 0", name="ck_cms_articles_title_not_blank"),
        sa.CheckConstraint("length(BTRIM(category)) > 0", name="ck_cms_articles_category_not_blank"),
        sa.CheckConstraint("length(BTRIM(body_markdown)) > 0", name="ck_cms_articles_body_not_blank"),
        sa.ForeignKeyConstraint(["author_id"], ["users.id"], ondelete="SET NULL"),
        sa.UniqueConstraint("slug", name="uq_cms_articles_slug"),
    )
    op.create_index("idx_cms_articles_published_category", "cms_articles", ["is_published", "category", "updated_at"])

    op.create_table(
        "audit_logs",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("ticket_id", sa.Integer(), nullable=False),
        sa.Column("performed_by_id", sa.Integer(), nullable=False),
        sa.Column("old_assigned_agent_id", sa.Integer(), nullable=True),
        sa.Column("new_assigned_agent_id", sa.Integer(), nullable=True),
        sa.Column("action_type", sa.String(length=80), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.CheckConstraint("length(BTRIM(action_type)) > 0", name="ck_audit_logs_action_type_not_blank"),
        sa.ForeignKeyConstraint(["ticket_id"], ["tickets.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["performed_by_id"], ["users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["old_assigned_agent_id"], ["users.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["new_assigned_agent_id"], ["users.id"], ondelete="SET NULL"),
    )
    op.create_index("idx_audit_logs_ticket_created", "audit_logs", ["ticket_id", "created_at"])
    op.create_index("idx_audit_logs_performed_by", "audit_logs", ["performed_by_id", "created_at"])


def downgrade() -> None:
    op.drop_table("audit_logs")
    op.drop_table("cms_articles")
    op.drop_table("notifications")
    op.drop_table("ticket_status_history")
    op.drop_table("attachments")
    op.drop_table("ticket_messages")
    op.drop_table("tickets")
    op.drop_table("ticket_categories")
    op.drop_table("users")
