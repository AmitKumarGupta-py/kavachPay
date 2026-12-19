"""Structured JSON logging with automatic PII redaction."""

import json
import logging
import sys
from datetime import datetime, timezone
from typing import Any

from app.normalizer import redact_pii


class JsonPiiRedactingFormatter(logging.Formatter):
    """Formats log records as single-line JSON with redacted messages."""

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": redact_pii(record.getMessage()),
        }
        extra_fields = getattr(record, "extra_fields", None)
        if isinstance(extra_fields, dict):
            sanitized_extra = {
                k: redact_pii(v) if isinstance(v, str) else v
                for k, v in extra_fields.items()
            }
            payload.update(sanitized_extra)
        if record.exc_info:
            payload["exception"] = redact_pii(self.formatException(record.exc_info))
        return json.dumps(payload, ensure_ascii=False)


def configure_logging(level: int = logging.INFO) -> logging.Logger:
    """Configure root/app JSON logger writing to stdout."""
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(JsonPiiRedactingFormatter())

    app_logger = logging.getLogger("kavachpay")
    app_logger.handlers.clear()
    app_logger.addHandler(handler)
    app_logger.setLevel(level)
    app_logger.propagate = False
    return app_logger


logger = configure_logging()
