import os
import re
import zipfile
from io import BytesIO


ALLOWED_TYPES = {
    ".pdf": "application/pdf",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".txt": "text/plain",
}


def sanitize_filename(filename: str) -> str:
    name = filename.replace("\\", "/")
    name = os.path.basename(name)
    name = name.replace("\r", "").replace("\n", "")
    name = re.sub(r'[^\w.\- ]', "_", name, flags=re.UNICODE)
    name = name.strip(". ")
    if not name:
        raise ValueError("Invalid filename.")
    return name[:255]


def validate_upload(
    filename: str,
    declared_type: str,
    content: bytes,
    max_bytes: int,
) -> tuple[str, str]:
    if not content:
        raise ValueError("VALIDATION_ERROR")
    if len(content) > max_bytes:
        raise ValueError("FILE_TOO_LARGE")

    safe_name = sanitize_filename(filename)
    extension = os.path.splitext(safe_name)[1].lower()
    expected_type = ALLOWED_TYPES.get(extension)
    if expected_type is None:
        raise ValueError("INVALID_FILE_TYPE")
    if declared_type and declared_type.lower().strip() != expected_type:
        raise ValueError("INVALID_FILE_TYPE")

    if extension == ".pdf":
        valid = content.startswith(b"%PDF-")
    elif extension == ".png":
        valid = content.startswith(b"\x89PNG\r\n\x1a\n")
    elif extension in {".jpg", ".jpeg"}:
        valid = content.startswith(b"\xff\xd8\xff")
    elif extension == ".docx":
        valid = content.startswith(b"PK\x03\x04")
        if valid:
            try:
                with zipfile.ZipFile(BytesIO(content)) as archive:
                    valid = "[Content_Types].xml" in archive.namelist()
                    valid = valid and "word/document.xml" in archive.namelist()
            except (zipfile.BadZipFile, KeyError, OSError):
                valid = False
    else:
        valid = b"\x00" not in content
        if valid:
            try:
                content.decode("utf-8")
            except UnicodeDecodeError:
                valid = False

    if not valid:
        raise ValueError("INVALID_FILE_TYPE")
    return safe_name, expected_type
