"""Input validators for text length, file size, MIME, magic bytes, media safety, and metadata stripping."""

from dataclasses import dataclass, field
from pathlib import Path
import re
import struct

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
        "audio/opus",
        "audio/mp4",
    }
)
MIME_ALIASES: dict[str, str] = {
    "audio/mp3": "audio/mpeg",
    "audio/x-wav": "audio/wav",
    "audio/wave": "audio/wav",
    "audio/x-m4a": "audio/mp4",
    "audio/m4a": "audio/mp4",
    "audio/x-opus+ogg": "audio/ogg",
    "audio/opus": "audio/ogg",
    "video/mp4": "audio/mp4",
    "video/webm": "audio/webm",
}
_UNSUPPORTED_AMR_MIMES: frozenset[str] = frozenset({"audio/amr", "audio/amr-wb", "audio/3gpp"})
_AMR_UNSUPPORTED_MSG = (
    "AMR (.amr) audio is not directly supported by the voice AI engine yet. "
    "Please convert the clip to MP3, WAV, M4A, WEBM, OGG, or OPUS, or use 'Record Call Audio' on speakerphone."
)
GENERIC_FALLBACK_MIMES: frozenset[str] = frozenset(
    {
        "",
        "application/octet-stream",
    }
)

# Allowed ISO BMFF ftyp major brands for M4A / audio MP4 containers (rejects HEIC, AVIF, QuickTime MOV)
_ALLOWED_MP4_AUDIO_BRANDS: frozenset[bytes] = frozenset(
    {b"M4A ", b"M4B ", b"M4P ", b"mp41", b"mp42", b"isom", b"iso2", b"dash", b"3gp4", b"3gp5", b"3gp6"}
)
_REJECTED_FTYP_BRANDS: frozenset[bytes] = frozenset(
    {b"heic", b"heix", b"hevc", b"hevx", b"heim", b"heis", b"mif1", b"msf1", b"avif", b"avis", b"qt  "}
)

_SUPPORTED_TYPES_MSG = (
    "Unsupported file type. Allowed types: PNG, JPEG, WEBP, PDF, or audio recordings (MP3, WAV, WEBM, OGG, OPUS, M4A)."
)


def to_gemini_audio_mime(mime_type: str) -> str:
    """Normalize internal MIME type to a MIME type accepted by Gemini audio models."""
    lower = (mime_type or "").split(";")[0].strip().lower()
    if lower in ("audio/mp4", "audio/x-m4a", "video/mp4"):
        return "audio/m4a"
    if lower == "audio/mp3":
        return "audio/mpeg"
    if lower in ("video/webm",):
        return "audio/webm"
    if lower == "audio/x-opus+ogg":
        return "audio/ogg"
    return lower
_CONTROL_CHARS_RE = re.compile(r"[\x00-\x1f\x7f]+")

# Pure-Python PDF inspection patterns (best-effort; compressed/encrypted streams are skipped safely)
_PDF_PAGE_RE = re.compile(rb"/Type\s*/Page\b(?!s)")
_PDF_URI_PAREN_RE = re.compile(rb"/URI\s*\(([^()\\]*(?:\\.[^()\\]*)*)\)")
_PDF_URI_HEX_RE = re.compile(rb"/URI\s*<([0-9A-Fa-f\s]+)>")
_PDF_SUSPICIOUS_ACTION_RE = re.compile(
    rb"/(?:JavaScript|JS|Launch|OpenAction|EmbeddedFile)\b"
)
_PDF_OCTAL_RE = re.compile(rb"\\([0-7]{1,3})")


@dataclass
class PdfInspectionResult:
    """Best-effort static security inspection result for uploaded PDFs."""

    page_count: int = 0
    extracted_uris: list[str] = field(default_factory=list)
    suspicious_actions: list[str] = field(default_factory=list)


def sanitize_filename(raw_name: str | None) -> str:
    """Strip directory paths (POSIX & Windows), control characters, and bound length."""
    normalized_sep = (raw_name or "uploaded_artifact").replace("\\", "/")
    base = Path(normalized_sep).name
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
    if data.startswith((b"#!AMR\n", b"#!AMR-WB\n")):
        return "audio/amr"
    if len(data) >= 12 and data[4:8] == b"ftyp":
        major_brand = data[8:12]
        if major_brand in _REJECTED_FTYP_BRANDS:
            return None
        if major_brand in _ALLOWED_MP4_AUDIO_BRANDS:
            return "audio/mp4"
        return None
    return None


def _get_png_dimensions(data: bytes) -> tuple[int, int] | None:
    if len(data) >= 24 and data[12:16] == b"IHDR":
        width, height = struct.unpack(">II", data[16:24])
        return width, height
    return None


def _get_jpeg_dimensions(data: bytes) -> tuple[int, int] | None:
    idx = 2
    n = len(data)
    while idx < n:
        if data[idx] != 0xFF:
            idx += 1
            continue
        while idx < n and data[idx] == 0xFF:
            idx += 1
        if idx >= n:
            break
        marker = data[idx]
        idx += 1
        if marker in (0xD8, 0xD9, 0x01) or (0xD0 <= marker <= 0xD7):
            continue
        if idx + 2 > n:
            break
        seg_len = struct.unpack(">H", data[idx : idx + 2])[0]
        if seg_len < 2 or idx + seg_len > n:
            break
        if marker in (0xC0, 0xC1, 0xC2, 0xC3) and seg_len >= 7:
            height, width = struct.unpack(">HH", data[idx + 3 : idx + 7])
            return width, height
        idx += seg_len
    return None


def _get_webp_dimensions(data: bytes) -> tuple[int, int] | None:
    if len(data) < 30:
        return None
    chunk_type = data[12:16]
    if chunk_type == b"VP8X" and len(data) >= 30:
        width = 1 + int.from_bytes(data[24:27], "little")
        height = 1 + int.from_bytes(data[27:30], "little")
        return width, height
    if chunk_type == b"VP8 " and len(data) >= 30 and data[23:26] == b"\x9d\x01\x2a":
        width = struct.unpack("<H", data[26:28])[0] & 0x3FFF
        height = struct.unpack("<H", data[28:30])[0] & 0x3FFF
        return width, height
    if chunk_type == b"VP8L" and len(data) >= 25 and data[20] == 0x2F:
        bits = struct.unpack("<I", data[21:25])[0]
        width = (bits & 0x3FFF) + 1
        height = ((bits >> 14) & 0x3FFF) + 1
        return width, height
    return None


def validate_image_dimensions(
    data: bytes,
    mime_type: str,
    max_dimension: int = 10000,
    max_pixels: int = 25_000_000,
) -> None:
    """Reject overly large images to protect against decompression-bomb memory abuse."""
    dims: tuple[int, int] | None = None
    if mime_type == "image/png":
        dims = _get_png_dimensions(data)
    elif mime_type == "image/jpeg":
        dims = _get_jpeg_dimensions(data)
    elif mime_type == "image/webp":
        dims = _get_webp_dimensions(data)
    if dims is None:
        return
    width, height = dims
    if width <= 0 or height <= 0:
        return
    if width > max_dimension or height > max_dimension or (width * height) > max_pixels:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Image resolution ({width}x{height}) exceeds safe processing limits. "
                "Please crop or resize the screenshot and retry."
            ),
        )


def strip_image_metadata(data: bytes, mime_type: str) -> bytes:
    """Strip EXIF/GPS/XMP/IPTC/comment metadata chunks from PNG, JPEG, and WEBP bytes."""
    try:
        if mime_type == "image/png" and data.startswith(b"\x89PNG\r\n\x1a\n"):
            drop_types = {b"eXIf", b"tEXt", b"zTXt", b"iTXt", b"tIME"}
            out = bytearray(data[:8])
            idx = 8
            n = len(data)
            while idx + 12 <= n:
                chunk_len = struct.unpack(">I", data[idx : idx + 4])[0]
                chunk_type = data[idx + 4 : idx + 8]
                total_len = 12 + chunk_len
                if idx + total_len > n:
                    return data
                if chunk_type not in drop_types:
                    out.extend(data[idx : idx + total_len])
                idx += total_len
                if chunk_type == b"IEND":
                    break
            return bytes(out)

        if mime_type == "image/jpeg" and data.startswith(b"\xff\xd8"):
            out = bytearray(data[:2])
            idx = 2
            n = len(data)
            while idx < n:
                if data[idx] != 0xFF:
                    return data
                marker_start = idx
                while idx < n and data[idx] == 0xFF:
                    idx += 1
                if idx >= n:
                    break
                marker = data[idx]
                idx += 1
                if marker == 0xDA:  # Start of Scan — copy remaining entropy stream verbatim
                    out.extend(data[marker_start:])
                    return bytes(out)
                if marker in (0xD8, 0xD9, 0x01) or (0xD0 <= marker <= 0xD7):
                    out.extend(data[marker_start:idx])
                    continue
                if idx + 2 > n:
                    return data
                seg_len = struct.unpack(">H", data[idx : idx + 2])[0]
                seg_end = idx + seg_len
                if seg_len < 2 or seg_end > n:
                    return data
                # Drop APP1 (EXIF/XMP), APP13 (IPTC/Photoshop), and COM (comments)
                if marker not in (0xE1, 0xED, 0xFE):
                    out.extend(data[marker_start:seg_end])
                idx = seg_end
            return bytes(out)

        if mime_type == "image/webp" and len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
            body = bytearray()
            idx = 12
            n = len(data)
            while idx + 8 <= n:
                chunk_id = data[idx : idx + 4]
                chunk_size = struct.unpack("<I", data[idx + 4 : idx + 8])[0]
                padded = chunk_size + (chunk_size & 1)
                chunk_end = idx + 8 + padded
                if chunk_end > n:
                    return data
                if chunk_id in (b"EXIF", b"XMP "):
                    idx = chunk_end
                    continue
                chunk_bytes = bytearray(data[idx:chunk_end])
                if chunk_id == b"VP8X" and chunk_size >= 1:
                    # Clear EXIF (bit 3) and XMP (bit 2) metadata flags
                    chunk_bytes[8] &= ~0x0C
                body.extend(chunk_bytes)
                idx = chunk_end
            riff_size = 4 + len(body)
            return b"RIFF" + struct.pack("<I", riff_size) + b"WEBP" + bytes(body)
    except Exception:
        return data
    return data


def _estimate_wav_duration_seconds(data: bytes) -> float | None:
    if len(data) < 44 or data[:4] != b"RIFF" or data[8:12] != b"WAVE":
        return None
    byte_rate: int | None = None
    data_size: int | None = None
    idx = 12
    n = len(data)
    while idx + 8 <= n:
        chunk_id = data[idx : idx + 4]
        chunk_size = struct.unpack("<I", data[idx + 4 : idx + 8])[0]
        payload_start = idx + 8
        payload_end = payload_start + chunk_size
        if chunk_id == b"fmt " and chunk_size >= 12 and payload_start + 12 <= n:
            byte_rate = struct.unpack("<I", data[payload_start + 8 : payload_start + 12])[0]
        elif chunk_id == b"data":
            data_size = min(chunk_size, max(0, n - payload_start))
        idx = payload_end + (chunk_size & 1)
    if byte_rate and byte_rate > 0 and data_size is not None:
        return data_size / float(byte_rate)
    return None


def _estimate_mp3_duration_seconds(data: bytes) -> float | None:
    """Rough duration estimate using first valid MPEG audio frame header (best-effort)."""
    idx = 0
    if data.startswith(b"ID3") and len(data) >= 10:
        # Synchsafe 28-bit ID3v2 size
        id3_size = (
            ((data[6] & 0x7F) << 21)
            | ((data[7] & 0x7F) << 14)
            | ((data[8] & 0x7F) << 7)
            | (data[9] & 0x7F)
        )
        idx = 10 + id3_size
    if idx + 4 > len(data):
        return None

    bitrates_v1_l3 = (0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0)
    bitrates_v2_l3 = (0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0)
    scan_limit = min(len(data) - 4, idx + 4096)
    while idx < scan_limit:
        if data[idx] == 0xFF and (data[idx + 1] & 0xE0) == 0xE0:
            version_bits = (data[idx + 1] >> 3) & 0x03
            layer_bits = (data[idx + 1] >> 1) & 0x03
            br_idx = (data[idx + 2] >> 4) & 0x0F
            if version_bits != 1 and layer_bits == 1 and 1 <= br_idx <= 14:
                kbps = bitrates_v1_l3[br_idx] if version_bits == 3 else bitrates_v2_l3[br_idx]
                if kbps > 0:
                    audio_bytes = max(0, len(data) - idx)
                    return (audio_bytes * 8.0) / (kbps * 1000.0)
        idx += 1
    return None


def validate_audio_duration(
    data: bytes,
    mime_type: str,
    max_duration_seconds: int = 300,
) -> None:
    """Enforce approximate audio duration limit for WAV and CBR MP3 files."""
    if max_duration_seconds <= 0:
        return
    duration: float | None = None
    if mime_type == "audio/wav":
        duration = _estimate_wav_duration_seconds(data)
    elif mime_type == "audio/mpeg":
        duration = _estimate_mp3_duration_seconds(data)
    if duration is not None and duration > max_duration_seconds:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Audio clip appears longer than the {max_duration_seconds // 60}-minute limit "
                "(estimated duration exceeded). Please trim to the suspicious excerpt."
            ),
        )


def _decode_pdf_literal_uri(raw: bytes) -> str:
    def _unescape_octal(match: re.Match[bytes]) -> bytes:
        return bytes([int(match.group(1), 8) & 0xFF])

    decoded = _PDF_OCTAL_RE.sub(_unescape_octal, raw)
    decoded = (
        decoded.replace(rb"\(", b"(")
        .replace(rb"\)", b")")
        .replace(rb"\\", b"\\")
    )
    return decoded.decode("utf-8", errors="ignore").strip()


def inspect_pdf_security(data: bytes, max_pages: int = 20) -> PdfInspectionResult:
    """Best-effort static inspection for PDF page count, hidden URI links, and active scripts."""
    result = PdfInspectionResult()
    if not data.startswith(b"%PDF"):
        return result

    pages = len(_PDF_PAGE_RE.findall(data))
    result.page_count = pages
    if max_pages > 0 and pages > max_pages:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"PDF has {pages} pages, exceeding the {max_pages}-page limit. Please upload only the relevant pages.",
        )

    seen_uris: set[str] = set()
    for match in _PDF_URI_PAREN_RE.findall(data):
        uri = _decode_pdf_literal_uri(match)
        if uri and uri not in seen_uris and len(seen_uris) < 15:
            seen_uris.add(uri)
            result.extracted_uris.append(uri)

    for hex_match in _PDF_URI_HEX_RE.findall(data):
        compact = re.sub(rb"\s+", b"", hex_match)
        try:
            uri = bytes.fromhex(compact.decode("ascii")).decode("utf-8", errors="ignore").strip()
        except ValueError:
            continue
        if uri and uri not in seen_uris and len(seen_uris) < 15:
            seen_uris.add(uri)
            result.extracted_uris.append(uri)

    actions = sorted(
        {m.decode("ascii", errors="ignore").lstrip("/") for m in _PDF_SUSPICIOUS_ACTION_RE.findall(data)}
    )
    result.suspicious_actions = actions
    return result


async def validate_uploaded_file(
    upload: UploadFile,
    max_bytes: int,
    *,
    max_image_dimension: int = 10000,
    max_image_pixels: int = 25_000_000,
    max_audio_duration_seconds: int = 300,
) -> tuple[bytes, str, str]:
    """Validate uploaded file size, declared MIME, magic bytes, media bounds, and strip metadata."""
    raw_declared = (upload.content_type or "").split(";")[0].strip().lower()
    if raw_declared in _UNSUPPORTED_AMR_MIMES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=_AMR_UNSUPPORTED_MSG,
        )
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
    if detected_mime == "audio/amr":
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=_AMR_UNSUPPORTED_MSG,
        )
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

    if detected_mime.startswith("image/"):
        validate_image_dimensions(
            data,
            detected_mime,
            max_dimension=max_image_dimension,
            max_pixels=max_image_pixels,
        )
        data = strip_image_metadata(data, detected_mime)
    elif detected_mime.startswith("audio/"):
        validate_audio_duration(
            data,
            detected_mime,
            max_duration_seconds=max_audio_duration_seconds,
        )

    filename = sanitize_filename(upload.filename)
    return data, detected_mime, filename
