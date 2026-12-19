"""Input validators for text length, file size, MIME type, magic bytes, and filename safety."""

from pathlib import Path
import re

from fastapi import HTTPException, UploadFile, status

from app.normalizer import normalize_text

ALLOWED_MIME_TYPES: frozenset[str] = frozenset(
    {
        "image/png",
        "image/jpeg",
        "image/webp",
        "application/pdf",
        "audio/mpeg",
        "audio/wav",
        "audio/webm",
        "audio/ogg",
        "audio/mp4",
    }
)
MIME_ALIASES: dict[str, str] = {
    "audio/mp3": "audio/mpeg",
    "audio/x-wav": "audio/wav",
    "audio/wave": "audio/wav",
    "audio/x-m4a": "audio/mp4",
    "audio/m4a": "audio/mp4",
    "video/mp4": "audio/mp4",
    "video/webm": "audio/webm",
}
GENERIC_FALLBACK_MIMES: frozenset[str] = frozenset(
    {
        "",
        "application/octet-stream",
    }
)

_SUPPORTED_TYPES_MSG = (
    "Unsupported file type. Allowed types: PNG, JPEG, WEBP, PDF, or audio recordings (MP3, WAV, WEBM, OGG, M4A)."
)
_CONTROL_CHARS_RE = re.compile(r"[\x00-\x1f\x7f]+")


def sanitize_filename(raw_name: str | None) -> str:
    """Strip directory paths, control characters, and bound length for safe display/logging."""
    base = Path(raw_name or "uploaded_artifact").name
    cleaned = _CONTROL_CHARS_RE.sub("", base).strip()
    if not cleaned:
        return "uploaded_artifact"
    return cleaned[:100]


def validate_text_input(raw_text: str, max_chars: int) -> str:
    """Normalize and validate user-submitted text input."""
    normalized = normalize_text(raw_text)
    if not normalized:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Text content must not be empty.",
        )
    if len(normalized) > max_chars:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Text content exceeds maximum length of {max_chars} characters.",
        )
    return normalized


def _is_mp3_frame_sync(data: bytes) -> bool:
    """Check for MPEG audio frame sync header (11 set bits + non-reserved version/layer)."""
    if len(data) < 2:
        return False
    return (
        data[0] == 0xFF
        and (data[1] & 0xE0) == 0xE0
        and (data[1] & 0x18) != 0x08
        and (data[1] & 0x06) != 0x00
    )


def detect_magic_mime(data: bytes) -> str | None:
    """Identify supported image, PDF, or audio MIME type strictly from leading magic bytes."""
    if data.startswith(b"\x89PNG\r\n\x1a\n") or data.startswith(b"\x89PNG"):
        return "image/png"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    if data.startswith(b"%PDF"):
        return "application/pdf"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WAVE":
        return "audio/wav"
    if data.startswith(b"ID3") or _is_mp3_frame_sync(data):
        return "audio/mpeg"
    if data.startswith(b"\x1a\x45\xdf\xa3"):
        return "audio/webm"
    if data.startswith(b"OggS"):
        return "audio/ogg"
    if len(data) >= 12 and data[4:8] == b"ftyp":
        return "audio/mp4"
    return None


async def validate_uploaded_file(
    upload: UploadFile,
    max_bytes: int,
) -> tuple[bytes, str, str]:
    """Validate uploaded file size, declared MIME type, and magic bytes."""
    raw_declared = (upload.content_type or "").split(";")[0].strip().lower()
    declared_mime = MIME_ALIASES.get(raw_declared, raw_declared)
    if (
        declared_mime not in ALLOWED_MIME_TYPES
        and declared_mime not in GENERIC_FALLBACK_MIMES
    ):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=_SUPPORTED_TYPES_MSG,
        )

    chunks: list[bytes] = []
    total_read = 0
    chunk_size = 64 * 1024
    while True:
        chunk = await upload.read(chunk_size)
        if not chunk:
            break
        total_read += len(chunk)
        if total_read > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_CONTENT_TOO_LARGE
                if hasattr(status, "HTTP_413_CONTENT_TOO_LARGE")
                else status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File size exceeds maximum limit of {max_bytes // (1024 * 1024)} MB.",
            )
        chunks.append(chunk)

    data = b"".join(chunks)
    if not data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    detected_mime = detect_magic_mime(data)
    if detected_mime is None:
        if declared_mime in GENERIC_FALLBACK_MIMES:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail=_SUPPORTED_TYPES_MSG,
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File header signature does not match a valid image, PDF, or supported audio recording.",
        )
    if (
        declared_mime not in GENERIC_FALLBACK_MIMES
        and detected_mime != declared_mime
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"File header ({detected_mime}) does not match declared Content-Type ({declared_mime})."
            ),
        )

    filename = sanitize_filename(upload.filename)
    return data, detected_mime, filename
