import os
from datetime import datetime, timezone

import bcrypt
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import CmsArticle, TicketCategory, User


def require_env(name: str) -> str:
    value = os.getenv(name, "").strip()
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
    else:
        user.full_name = full_name
        user.role = role
        user.is_active = True
        if not password_matches(user.password_hash, password):
            user.password_hash = hash_password(password)
    return user


def upsert_categories(session: Session) -> None:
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
        else:
            category.name = name
            category.description = description
            category.is_active = True


def upsert_articles(session: Session) -> None:
    admin = session.query(User).filter_by(role="admin").order_by(User.id.asc()).first()
    now = datetime.now(timezone.utc)
    articles = [
        (
            "how-to-reset-your-password",
            "How to Reset Your Password",
            "Account and Login",
            "Reset your password securely and regain account access.",
            "Use the password reset link on the sign-in page, enter your email, and follow the instructions in the reset message.",
        ),
        (
            "update-your-account-details",
            "How to Update Account Details",
            "Account and Login",
            "Update your profile and account contact information.",
            "Open your profile, edit the permitted fields, review the changes, and save the updated details.",
        ),
        (
            "troubleshoot-payment-failures",
            "Troubleshoot Payment Failures",
            "Billing and Payments",
            "Check common reasons for a failed payment.",
            "Verify the card or payment method details, available funds, billing address, and any bank or card restrictions before retrying.",
        ),
        (
            "submit-an-effective-support-ticket",
            "How to Submit an Effective Support Ticket",
            "General Questions",
            "Provide the details that help support resolve a request faster.",
            "Include a clear subject, the steps that reproduced the issue, relevant screenshots or files, and the result you expected.",
        ),
    ]
    for slug, title, category, summary, body in articles:
        article = session.query(CmsArticle).filter_by(slug=slug).one_or_none()
        if article is None:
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
        else:
            article.title = title
            article.category = category
            article.summary = summary
            article.body_markdown = body
            article.is_published = True
            if article.published_at is None:
                article.published_at = now
            if admin is not None:
                article.author_id = admin.id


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
        session.commit()


if __name__ == "__main__":
    main()
