"""AssistFlow bootstrap provisioning.

This module provisions the initial administrator and agent accounts and the
initial active ticket categories. It is safe to run repeatedly against a
development database: existing users keep their current password hash, name,
and active state, and existing categories are left untouched.

By default no existing user role is changed. An explicit opt-in repair is
available for the configured admin email only: set
``BOOTSTRAP_REPAIR_ADMIN_ROLE=true`` to promote that existing account to the
``admin`` role when it was mis-provisioned. This does not change passwords or
any non-admin account.

Credentials are read exclusively from environment variables (or the backend
``.env`` file loaded by ``app.config``). Nothing is hardcoded and no secret is
logged.

Run from the ``backend`` directory:

    python -m app.bootstrap
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import dotenv_values
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings  # noqa: F401  (loads backend/.env into the process)
from app.core.security import hash_password
from app.database import SessionLocal
from app.models import TicketCategory, User


VALID_ROLES = ("admin", "agent")
ENV_FILE = Path(__file__).resolve().parents[1] / ".env"

INITIAL_CATEGORIES: tuple[tuple[str, str, str], ...] = (
    ("Account Issues", "account-issues", "Account access, profile, and sign-in account problems."),
    ("Technical Support", "technical-support", "Product setup, bugs, and technical troubleshooting."),
    ("Billing and Payments", "billing-payments", "Billing, invoices, refunds, and payment issues."),
    ("General Support", "general-support", "Other product and support questions."),
    ("Login Problems", "login-problems", "Difficulty signing in or staying signed in."),
)


@dataclass(frozen=True)
class BootstrapAccount:
    role: str
    email: str
    full_name: str
    password: str


def _require_env(name: str) -> str:
    if name in os.environ:
        value = os.environ[name].strip()
    else:
        value = (dotenv_values(ENV_FILE).get(name) or "").strip() if ENV_FILE.is_file() else ""
    if not value:
        raise RuntimeError(f"Required bootstrap environment variable is missing: {name}")
    return value


def load_accounts() -> list[BootstrapAccount]:
    """Load the admin and agent bootstrap accounts from the environment."""

    accounts: list[BootstrapAccount] = []
    for role in VALID_ROLES:
        prefix = role.upper()
        accounts.append(
            BootstrapAccount(
                role=role,
                email=_require_env(f"{prefix}_EMAIL").lower(),
                full_name=_require_env(f"{prefix}_FULL_NAME"),
                password=_require_env(f"{prefix}_PASSWORD"),
            )
        )
    return accounts


def _repair_authorized() -> bool:
    if "BOOTSTRAP_REPAIR_ADMIN_ROLE" in os.environ:
        value = os.environ["BOOTSTRAP_REPAIR_ADMIN_ROLE"].strip().lower()
    else:
        value = (
            (dotenv_values(ENV_FILE).get("BOOTSTRAP_REPAIR_ADMIN_ROLE") or "").strip().lower()
            if ENV_FILE.is_file()
            else ""
        )
    return value in {"1", "true", "yes"}


def provision_account(session: Session, account: BootstrapAccount) -> tuple[User, bool, bool]:
    """Create the account if the email is unused.

    Existing users are never modified by default. The only exception is an
    explicit, opt-in repair for the configured bootstrap admin account: when
    ``BOOTSTRAP_REPAIR_ADMIN_ROLE=true`` and the configured admin email already
    exists with a non-admin role, its role is promoted to ``admin``. Passwords,
    names, active state, and non-admin accounts are never changed.

    Returns ``(user, created, repaired_role)``.
    """

    existing = session.scalar(select(User).where(User.email == account.email))
    if existing is not None:
        if (
            account.role == "admin"
            and existing.role != "admin"
            and _repair_authorized()
        ):
            existing.role = "admin"
            session.flush()
            return existing, False, True
        return existing, False, False

    user = User(
        email=account.email,
        full_name=account.full_name,
        password_hash=hash_password(account.password),
        role=account.role,
        is_active=True,
    )
    session.add(user)
    session.flush()
    return user, True, False


def provision_categories(session: Session) -> list[tuple[TicketCategory, bool]]:
    """Create any missing initial categories; leave existing categories untouched."""

    results: list[tuple[TicketCategory, bool]] = []
    for name, slug, description in INITIAL_CATEGORIES:
        existing = session.scalar(
            select(TicketCategory).where(TicketCategory.slug == slug)
        )
        if existing is not None:
            results.append((existing, False))
            continue
        category = TicketCategory(
            name=name,
            slug=slug,
            description=description,
            is_active=True,
        )
        session.add(category)
        session.flush()
        results.append((category, True))
    return results


def main() -> None:
    accounts = load_accounts()

    with SessionLocal() as session:
        for account in accounts:
            _, created, repaired = provision_account(session, account)
            session.commit()
            if created:
                state = "created"
            elif repaired:
                state = "existing account role repaired to admin (explicitly authorized)"
            else:
                state = "already present (unchanged)"
            print(f"{account.role} account {account.email}: {state}")

        for category, created in provision_categories(session):
            session.commit()
            state = "created" if created else "already present (unchanged)"
            print(f"category '{category.name}': {state}")


if __name__ == "__main__":
    main()