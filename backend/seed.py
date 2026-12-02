import os
from datetime import datetime, timezone
from pathlib import Path

import bcrypt
from dotenv import dotenv_values
from sqlalchemy.orm import Session

from app.config import settings  # noqa: F401
from app.database import SessionLocal
from app.models import CmsArticle, TicketCategory, User


ENV_FILE = Path(__file__).resolve().parent / ".env"


def require_env(name: str) -> str:
    if name in os.environ:
        value = os.environ[name].strip()
    else:
        value = (dotenv_values(ENV_FILE).get(name) or "").strip() if ENV_FILE.is_file() else ""
    if not value:
        raise RuntimeError(f"Required seed environment variable is missing: {name}")
    return value


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=12)).decode("utf-8")


def password_matches(password_hash: str, password: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except (TypeError, ValueError):
        return False


def upsert_user(
    session: Session,
    *,
    email: str,
    full_name: str,
    password: str,
    role: str,
) -> User:
    """Create user if missing; preserve existing users' roles, names, active state, and passwords."""
    normalized_email = email.strip().lower()
    user = session.query(User).filter_by(email=normalized_email).one_or_none()
    if user is None:
        user = User(
            email=normalized_email,
            full_name=full_name,
            password_hash=hash_password(password),
            role=role,
            is_active=True,
        )
        session.add(user)
    return user


def upsert_categories(session: Session) -> None:
    """Create missing seed categories without modifying existing records."""
    categories = [
        ("Account and Login", "account-login", "Sign-in, account access, and profile issues."),
        ("Billing and Payments", "billing-payments", "Billing, invoices, refunds, and payment issues."),
        ("Technical Support", "technical-support", "Product setup, bugs, and technical troubleshooting."),
        ("General Questions", "general-questions", "Other product and support questions."),
    ]
    for name, slug, description in categories:
        category = session.query(TicketCategory).filter_by(slug=slug).one_or_none()
        if category is None:
            session.add(
                TicketCategory(
                    name=name,
                    slug=slug,
                    description=description,
                    is_active=True,
                )
            )


def upsert_articles(session: Session) -> None:
    admin = session.query(User).filter_by(role="admin").order_by(User.id.asc()).first()
    now = datetime.now(timezone.utc)
    articles = [
        (
            "how-to-reset-your-password",
            "How to Reset Your Password",
            "Account & Login",
            "What to do if you forgot your password.",
            "The current AssistFlow MVP does not include an automated password-reset feature. Contact your support administrator to regain access to your account. Do not send your current password or other credentials in a support ticket.",
        ),
        (
            "update-your-account-details",
            "How to Update Account Details",
            "Account & Login",
            "Update your profile and account contact information.",
            "Open your profile, edit the permitted fields, review the changes, and save the updated details.",
        ),
        (
            "troubleshoot-payment-failures",
            "Troubleshoot Payment Failures",
            "Billing & Payments",
            "Check common reasons for a failed payment.",
            "Verify the card or payment method details, available funds, billing address, and any bank or card restrictions before retrying.",
        ),
        (
            "submit-an-effective-support-ticket",
            "How to Submit an Effective Support Ticket",
            "General Support",
            "Provide the details that help support resolve a request faster.",
            "Include a clear subject, the steps that reproduced the issue, relevant screenshots or files, and the result you expected.",
        ),
    ]
    for slug, title, category, summary, body in articles:
        article = session.query(CmsArticle).filter_by(slug=slug).one_or_none()
        if article is not None:
            continue
        session.add(
            CmsArticle(
                slug=slug,
                title=title,
                category=category,
                summary=summary,
                body_markdown=body,
                is_published=True,
                published_at=now,
                author_id=admin.id if admin is not None else None,
            )
        )
    session.flush()


def add_help_center_articles(session: Session) -> None:
    admin = session.query(User).filter_by(role="admin").order_by(User.id.asc()).first()
    articles = [
        (
            "how-to-login-to-assistflow",
            "How to Login to AssistFlow",
            "Account & Login",
            "Sign in to your AssistFlow account and find the right workspace.",
            """1. Open the **Sign in** page.
2. Enter the email address and password associated with your account.
3. Select **Sign in**. AssistFlow opens the workspace for your account role.

If you do not have an account, use **Create account** to register as a customer. The current AssistFlow MVP does not provide a self-service password reset flow; contact your support administrator if you cannot access your account. Never share your password.""",
        ),
        (
            "how-to-create-a-support-ticket",
            "How to Create a Support Ticket",
            "Ticket Management",
            "Send your issue to the support team with the details they need.",
            """1. Sign in to your customer account.
2. Open **New ticket**.
3. Enter a clear subject and describe the problem, including what you expected and what happened.
4. Choose the closest ticket category and priority.
5. Submit the ticket and keep the ticket number for reference.

You can add supporting files from the ticket details page after it has been created.""",
        ),
        (
            "how-to-track-your-ticket",
            "How to Track Your Ticket",
            "Ticket Management",
            "Find your ticket and check its latest status and conversation.",
            """1. Sign in and open **My tickets**.
2. Search or browse the list to find your ticket.
3. Open the ticket to review its status, replies, and available history.

The status and latest activity are shown on the ticket detail page. If you have new information, reply in that ticket instead of creating a duplicate request.""",
        ),
        (
            "how-to-reply-to-an-agent",
            "How to Reply to an Agent",
            "Ticket Management",
            "Continue a support conversation from your ticket.",
            """1. Open **My tickets** and select the ticket.
2. Enter your update in the customer reply box.
3. Select **Send reply**.

Replies are visible to the support team and become part of the ticket conversation. Internal staff notes are not shown in the customer view.""",
        ),
        (
            "how-to-upload-ticket-attachments",
            "How to Upload Attachments",
            "Attachments",
            "Add a file to a ticket so the support team can investigate.",
            """1. Open the ticket you want to update.
2. Choose a permitted file and select **Upload attachment**.
3. Wait for the upload to finish; the file then appears in the ticket's attachment list.

AssistFlow validates file type and size on the server. The current limit is 10 MB per file. Only upload files relevant to your support request and avoid including passwords or other sensitive information.""",
        ),
        (
            "how-to-check-notifications",
            "How to Check Notifications",
            "Notifications",
            "Review ticket updates and open the related ticket from a notification.",
            """1. Sign in and open **Notifications** from the workspace navigation.
2. Select a notification to mark it as read and open its related ticket when one is attached.
3. Use the unread filter or mark-all-read action to manage the list.

Notifications are private to the account that receives them.""",
        ),
    ]
    for slug, title, category, summary, body in articles:
        existing = session.query(CmsArticle).filter_by(slug=slug).one_or_none()
        if existing is None:
            session.add(
                CmsArticle(
                    slug=slug,
                    title=title,
                    category=category,
                    summary=summary,
                    body_markdown=body,
                    is_published=True,
                    published_at=datetime.now(timezone.utc),
                    author_id=admin.id if admin is not None else None,
                )
            )
    session.flush()


def main() -> None:
    admin_email = require_env("ADMIN_EMAIL")
    admin_name = require_env("ADMIN_FULL_NAME")
    admin_password = require_env("ADMIN_PASSWORD")
    agent_email = require_env("AGENT_EMAIL")
    agent_name = require_env("AGENT_FULL_NAME")
    agent_password = require_env("AGENT_PASSWORD")
    customer_email = require_env("CUSTOMER_EMAIL")
    customer_name = require_env("CUSTOMER_FULL_NAME")
    customer_password = require_env("CUSTOMER_PASSWORD")

    with SessionLocal() as session:
        upsert_user(
            session,
            email=admin_email,
            full_name=admin_name,
            password=admin_password,
            role="admin",
        )
        upsert_user(
            session,
            email=agent_email,
            full_name=agent_name,
            password=agent_password,
            role="agent",
        )
        upsert_user(
            session,
            email=customer_email,
            full_name=customer_name,
            password=customer_password,
            role="customer",
        )
        upsert_categories(session)
        session.flush()
        upsert_articles(session)
        add_help_center_articles(session)
        session.commit()


if __name__ == "__main__":
    main()
