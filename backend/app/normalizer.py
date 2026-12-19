"""Input sanitization, Unicode hardening, and safe PII redaction helpers for logs."""

import re
import unicodedata

# Zero-width, bidirectional override, and BOM characters commonly used to evade filters
_INVISIBLE_CHARS_PATTERN = re.compile(r"[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]")

_PHONE_PATTERN = re.compile(
    r"(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)"
)
_UPI_PATTERN = re.compile(r"\b([a-zA-Z0-9._-]{2,64})@([a-zA-Z0-9]{2,32})\b")
_AADHAAR_PATTERN = re.compile(r"(?<!\d)[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}(?!\d)")
_PAN_PATTERN = re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b")
_CARD_PATTERN = re.compile(r"(?<!\d)(?:\d{4}[\s-]?){3}\d{1,7}(?!\d)")
_SECRET_DIGITS_PATTERN = re.compile(
    r"(?i)\b(otp|pin|cvv|mpin|acct|a/c|account)\b([^0-9\n]{0,12})(\d{4,16})"
)


def normalize_text(text: str) -> str:
    """Normalize Unicode (NFKC), strip null/zero-width chars, and collapse excess whitespace."""
    cleaned = unicodedata.normalize("NFKC", text)
    cleaned = cleaned.replace("\x00", "")
    cleaned = _INVISIBLE_CHARS_PATTERN.sub("", cleaned)
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in cleaned.splitlines()]
    normalized = "\n".join(lines).strip()
    return re.sub(r"\n{3,}", "\n\n", normalized)


def redact_pii(text: str) -> str:
    """Mask phone numbers, UPI handles, emails, Aadhaar, PAN, cards, and OTP/account digits."""
    if not text:
        return ""
    masked = _CARD_PATTERN.sub("[REDACTED_CARD]", text)
    masked = _AADHAAR_PATTERN.sub("[REDACTED_AADHAAR]", masked)
    masked = _PAN_PATTERN.sub("[REDACTED_PAN]", masked)
    masked = _PHONE_PATTERN.sub("[REDACTED_PHONE]", masked)
    masked = _UPI_PATTERN.sub(
        lambda m: f"{m.group(1)[:2]}***@{m.group(2)}",
        masked,
    )
    masked = _SECRET_DIGITS_PATTERN.sub(
        lambda m: f"{m.group(1)}{m.group(2)}[REDACTED_DIGITS]",
        masked,
    )
    return masked
