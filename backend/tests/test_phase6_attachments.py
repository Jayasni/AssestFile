from io import BytesIO
from pathlib import Path
import tempfile
import uuid

from app.config import settings
from app.core.file_validator import sanitize_filename, validate_upload
from app.core.security import create_access_token, hash_password
from app.models import (
    Attachment,
    Ticket,
    TicketCategory,
    TicketStatusHistory,
    User,
)


def add_user(Session, *, email, role="customer"):
    with Session() as db:
        user = User(
            email=email,
            full_name=f"{role.title()} Test User",
            password_hash=hash_password("ValidPass123"),
            role=role,
            is_active=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return user


def add_ticket(Session, customer):
    with Session() as db:
        category = TicketCategory(
            name=f"Attachment Category {uuid.uuid4().hex}",
            slug=f"attachment-{uuid.uuid4().hex}",
            is_active=True,
        )
        db.add(category)
        db.flush()
        ticket = Ticket(
            ticket_code=f"SUP-{uuid.uuid4().hex[:12].upper()}",
            customer_id=customer.id,
            category_id=category.id,
            subject="Attachment test",
            description="Testing private attachments",
            priority="medium",
            status="open",
        )
        db.add(ticket)
        db.flush()
        db.add(
            TicketStatusHistory(
                ticket_id=ticket.id,
                changed_by_id=customer.id,
                old_status=None,
                new_status="open",
            )
        )
        db.commit()
        db.refresh(ticket)
        return ticket


def bearer(user):
    return {"Authorization": f"Bearer {create_access_token(user.id, user.role)}"}


def test_filename_sanitization_and_valid_pdf_validation():
    safe_name, mime_type = validate_upload(
        "..\\unsafe/report.pdf",
        "application/pdf",
        b"%PDF-1.7\n%%EOF",
        10_485_760,
    )
    assert safe_name == "report.pdf"
    assert mime_type == "application/pdf"
    assert sanitize_filename("bad\r\nname.txt") == "badname.txt"


def test_empty_spoofed_and_oversized_uploads_rejected():
    for content, filename, declared, expected in [
        (b"", "empty.txt", "text/plain", "VALIDATION_ERROR"),
        (b"MZ executable", "payload.pdf", "application/pdf", "INVALID_FILE_TYPE"),
        (b"A" * (10_485_761), "large.txt", "text/plain", "FILE_TOO_LARGE"),
    ]:
        try:
            validate_upload(filename, declared, content, 10_485_760)
            raise AssertionError("Invalid upload was accepted")
        except ValueError as exc:
            assert str(exc) == expected


def test_owner_upload_and_download(auth_client, tmp_path, monkeypatch):
    client, Session = auth_client
    customer = add_user(Session, email="phase6-owner@example.test")
    ticket = add_ticket(Session, customer)
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path))

    response = client.post(
        f"/api/v1/tickets/{ticket.id}/attachments",
        headers=bearer(customer),
        files={
            "file": (
                "evidence.pdf",
                BytesIO(b"%PDF-1.7\n%%EOF"),
                "application/pdf",
            )
        },
    )
    assert response.status_code == 201
    body = response.json()
    assert body["original_filename"] == "evidence.pdf"
    assert body["mime_type"] == "application/pdf"

    download = client.get(
        f"/api/v1/attachments/{body['id']}/download",
        headers=bearer(customer),
    )
    assert download.status_code == 200
    assert download.headers["content-disposition"].startswith("attachment")
    assert download.headers["x-content-type-options"] == "nosniff"
    assert download.content == b"%PDF-1.7\n%%EOF"


def test_cross_customer_download_is_forbidden(auth_client, tmp_path, monkeypatch):
    client, Session = auth_client
    owner = add_user(Session, email="phase6-owner2@example.test")
    other = add_user(Session, email="phase6-other@example.test")
    ticket = add_ticket(Session, owner)
    monkeypatch.setattr(settings, "upload_dir", str(tmp_path))

    upload = client.post(
        f"/api/v1/tickets/{ticket.id}/attachments",
        headers=bearer(owner),
        files={
            "file": (
                "private.txt",
                BytesIO("private text".encode("utf-8")),
                "text/plain",
            )
        },
    )
    assert upload.status_code == 201

    download = client.get(
        f"/api/v1/attachments/{upload.json()['id']}/download",
        headers=bearer(other),
    )
    assert download.status_code == 403
    assert download.json()["error"]["code"] == "FORBIDDEN_RESOURCE"
