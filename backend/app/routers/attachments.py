from pathlib import Path
from uuid import uuid4
import shutil

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.core.dependencies import get_current_user
from app.core.file_validator import sanitize_filename, validate_upload
from app.database import get_db
from app.models import Attachment, Ticket, TicketMessage, User
from app.schemas.attachment import AttachmentResponse


router = APIRouter(tags=["attachments"])


def http_error(status_code: int, code: str, message: str):
    raise HTTPException(
        status_code=status_code,
        detail={
            "error": {
                "code": code,
                "message": message,
                "details": None,
            }
        },
    )


def can_access_ticket(user: User, ticket: Ticket) -> bool:
    if user.role in {"agent", "admin"}:
        return True
    return ticket.customer_id == user.id


@router.get(
    "/api/v1/tickets/{ticket_id}/attachments",
    response_model=list[AttachmentResponse],
)
def list_ticket_attachments(
    ticket_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ticket = db.get(Ticket, ticket_id)
    if ticket is None:
        http_error(404, "RESOURCE_NOT_FOUND", "Ticket not found.")
    if not can_access_ticket(current_user, ticket):
        http_error(
            403,
            "FORBIDDEN_RESOURCE",
            "You do not have permission to access this ticket.",
        )
    return db.scalars(
        select(Attachment)
        .where(Attachment.ticket_id == ticket_id)
        .order_by(Attachment.created_at.asc(), Attachment.id.asc())
    ).all()


@router.post(
    "/api/v1/tickets/{ticket_id}/attachments",
    status_code=status.HTTP_201_CREATED,
    response_model=AttachmentResponse,
)
async def upload_attachment(
    ticket_id: int,
    file: UploadFile = File(...),
    message_id: int | None = Form(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ticket = db.get(Ticket, ticket_id)
    if ticket is None:
        http_error(404, "RESOURCE_NOT_FOUND", "Ticket not found.")
    if not can_access_ticket(current_user, ticket):
        http_error(
            403,
            "FORBIDDEN_RESOURCE",
            "You do not have permission to access this ticket.",
        )

    if message_id is not None:
        message = db.get(TicketMessage, message_id)
        if message is None or message.ticket_id != ticket.id:
            http_error(
                400,
                "VALIDATION_ERROR",
                "The message does not belong to this ticket.",
            )

    content = await file.read(settings.max_upload_bytes + 1)
    await file.close()
    try:
        safe_name, mime_type = validate_upload(
            file.filename or "",
            file.content_type or "",
            content,
            settings.max_upload_bytes,
        )
    except ValueError as exc:
        code = str(exc)
        if code == "FILE_TOO_LARGE":
            http_error(413, "FILE_TOO_LARGE", "The uploaded file exceeds 10 MB.")
        if code == "VALIDATION_ERROR":
            http_error(400, "VALIDATION_ERROR", "The uploaded file is empty.")
        http_error(400, "INVALID_FILE_TYPE", "The uploaded file type is not allowed.")

    upload_root = Path(settings.upload_dir).resolve()
    ticket_dir = upload_root / "tickets" / str(ticket.id)
    ticket_dir.mkdir(parents=True, exist_ok=True)
    extension = Path(safe_name).suffix.lower()
    stored_filename = f"{uuid4()}{extension}"
    storage_path = ticket_dir / stored_filename

    try:
        with storage_path.open("xb") as target:
            target.write(content)
    except OSError:
        http_error(500, "INTERNAL_SERVER_ERROR", "The attachment could not be stored.")

    relative_path = Path("tickets") / str(ticket.id) / stored_filename
    attachment = Attachment(
        ticket_id=ticket.id,
        message_id=message_id,
        uploaded_by=current_user.id,
        original_filename=safe_name,
        stored_filename=stored_filename,
        mime_type=mime_type,
        file_size_bytes=len(content),
        storage_path=str(relative_path).replace("\\", "/"),
    )
    db.add(attachment)
    try:
        db.commit()
    except Exception:
        db.rollback()
        try:
            storage_path.unlink(missing_ok=True)
        except OSError:
            pass
        raise
    db.refresh(attachment)
    return attachment


@router.get("/api/v1/attachments/{attachment_id}/download")
def download_attachment(
    attachment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    attachment = db.get(Attachment, attachment_id)
    if attachment is None:
        http_error(404, "RESOURCE_NOT_FOUND", "Attachment not found.")
    ticket = db.get(Ticket, attachment.ticket_id)
    if ticket is None or not can_access_ticket(current_user, ticket):
        http_error(
            403,
            "FORBIDDEN_RESOURCE",
            "You do not have permission to access this attachment.",
        )

    upload_root = Path(settings.upload_dir).resolve()
    resolved = (upload_root / attachment.storage_path).resolve()
    if upload_root not in resolved.parents:
        http_error(404, "RESOURCE_NOT_FOUND", "Attachment file not found.")
    if not resolved.is_file():
        http_error(404, "RESOURCE_NOT_FOUND", "Attachment file not found.")

    safe_name = sanitize_filename(attachment.original_filename)
    return FileResponse(
        resolved,
        media_type=attachment.mime_type,
        filename=safe_name,
        headers={"X-Content-Type-Options": "nosniff"},
        content_disposition_type="attachment",
    )
