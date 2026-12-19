"""Optional controlled Google Search grounding with TTL cache and shared client."""

import asyncio
from collections import OrderedDict
import threading
import time
from urllib.parse import urlparse

from google.genai import errors as genai_errors
from google.genai import types

from app.config import Settings
from app.gemini_client import get_shared_genai_client
from app.logging_config import logger
from app.rules_engine import is_official_indian_domain
from app.schemas import ExtractedEvidence, GroundedSource, VerificationResult

_CACHE_TTL_SECONDS = 300.0
_CACHE_MAX_SIZE = 128
_GROUNDING_CACHE: OrderedDict[str, tuple[float, tuple[str, list[GroundedSource]]]] = OrderedDict()
_CACHE_LOCK = threading.Lock()


def clear_grounding_cache() -> None:
    """Clear in-memory grounding cache (useful in tests)."""
    with _CACHE_LOCK:
        _GROUNDING_CACHE.clear()


def _cache_get(key: str) -> tuple[str, list[GroundedSource]] | None:
    now = time.monotonic()
    with _CACHE_LOCK:
        entry = _GROUNDING_CACHE.get(key)
        if entry is None:
            return None
        expires_at, value = entry
        if expires_at <= now:
            del _GROUNDING_CACHE[key]
            return None
        _GROUNDING_CACHE.move_to_end(key)
        return value


def _cache_set(key: str, value: tuple[str, list[GroundedSource]]) -> None:
    with _CACHE_LOCK:
        _GROUNDING_CACHE[key] = (time.monotonic() + _CACHE_TTL_SECONDS, value)
        _GROUNDING_CACHE.move_to_end(key)
        while len(_GROUNDING_CACHE) > _CACHE_MAX_SIZE:
            _GROUNDING_CACHE.popitem(last=False)


def _build_search_query(evidence: ExtractedEvidence) -> str | None:
    if evidence.suggested_verification_query and evidence.suggested_verification_query.strip():
        return evidence.suggested_verification_query.strip()
    parts: list[str] = []
    if evidence.claimed_organization:
        parts.append(evidence.claimed_organization.strip())
    if evidence.urls_found:
        parts.append(evidence.urls_found[0].strip())
    if not parts:
        return None
    return f"official domain customer care fraud advisory {' '.join(parts)}"


def _extract_grounding_sources(response: object) -> list[GroundedSource]:
    """Extract and deduplicate URLs strictly from grounding_metadata.grounding_chunks."""
    candidates = getattr(response, "candidates", None) or []
    if not candidates:
        return []
    metadata = getattr(candidates[0], "grounding_metadata", None)
    if metadata is None:
        return []
    chunks = getattr(metadata, "grounding_chunks", None) or []

    sources: list[GroundedSource] = []
    seen_urls: set[str] = set()
    for chunk in chunks:
        web = getattr(chunk, "web", None)
        if web is None:
            continue
        uri = (getattr(web, "uri", None) or "").strip()
        title = (getattr(web, "title", None) or "").strip() or uri
        if not uri or uri in seen_urls:
            continue
        seen_urls.add(uri)
        sources.append(GroundedSource(title=title, url=uri))
    return sources


def _run_search_sync(settings: Settings, query: str) -> tuple[str, list[GroundedSource]]:
    client = get_shared_genai_client(settings.GEMINI_API_KEY)
    prompt = (
        "Check official domain, customer care channels, or published fraud advisories for: "
        f"{query}. Keep answer factual in 2-3 sentences."
    )
    response = client.models.generate_content(
        model=settings.GEMINI_MODEL,
        contents=prompt,
        config=types.GenerateContentConfig(
            tools=[types.Tool(google_search=types.GoogleSearch())],
            thinking_config=types.ThinkingConfig(thinking_level="low"),
        ),
    )
    summary = (getattr(response, "text", None) or "").strip()
    sources = _extract_grounding_sources(response)
    return summary, sources


def _derive_verification_status(
    evidence: ExtractedEvidence,
    sources: list[GroundedSource],
) -> str:
    """Only mark corroborated when an explicit URL claim matches official Indian allowlist."""
    if not sources:
        return "not_independently_confirmed"
    if not evidence.urls_found:
        # Phone/UPI-only claims cannot be corroborated solely by returning generic search chunks
        return "not_independently_confirmed"
    all_official = all(
        is_official_indian_domain(
            (urlparse(u if "://" in u else f"https://{u}").hostname or "").lower()
        )
        for u in evidence.urls_found
    )
    return "corroborated" if all_official else "not_independently_confirmed"


async def verify_with_grounding(
    *,
    verification_requested: bool,
    evidence: ExtractedEvidence,
    settings: Settings,
) -> VerificationResult:
    """Perform optional Google Search grounding without ever crashing the main triage."""
    has_claim = bool(
        evidence.claimed_organization
        or evidence.urls_found
        or evidence.suggested_verification_query
    )
    if not verification_requested or not has_claim:
        return VerificationResult(
            performed=False,
            status="not_requested",
            summary=None,
            sources=[],
        )

    if not settings.GEMINI_API_KEY.strip():
        return VerificationResult(
            performed=True,
            status="unavailable",
            summary="Live search check unavailable right now; verify independently via official website.",
            sources=[],
        )

    query = _build_search_query(evidence)
    if not query:
        return VerificationResult(
            performed=False,
            status="not_requested",
            summary=None,
            sources=[],
        )

    cache_key = f"{settings.GEMINI_MODEL}:{query.lower()}"
    cached = _cache_get(cache_key)
    if cached is not None:
        summary, sources = cached
        return VerificationResult(
            performed=True,
            status=_derive_verification_status(evidence, sources),  # type: ignore[arg-type]
            summary=summary or "Reviewed cached grounded search results.",
            sources=sources,
        )

    last_api_error: genai_errors.APIError | None = None
    for attempt in range(2):
        try:
            summary, sources = await asyncio.wait_for(
                asyncio.to_thread(_run_search_sync, settings, query),
                timeout=min(settings.REQUEST_TIMEOUT_SECONDS, 25),
            )
            if sources:
                _cache_set(cache_key, (summary, sources))
            if not sources:
                return VerificationResult(
                    performed=True,
                    status="not_independently_confirmed",
                    summary=summary
                    or "No independent corroborating web sources were returned; verify via official channels.",
                    sources=[],
                )

            return VerificationResult(
                performed=True,
                status=_derive_verification_status(evidence, sources),  # type: ignore[arg-type]
                summary=summary or "Reviewed grounded search results from official/public sources.",
                sources=sources,
            )
        except genai_errors.APIError as exc:
            last_api_error = exc
            code = getattr(exc, "code", None)
            logger.warning(f"Google Search grounding APIError (code={code}, attempt={attempt + 1})")
            if code in (429, 503) and attempt == 0:
                await asyncio.sleep(1.5)
                continue
            break
        except Exception as exc:
            logger.warning(f"Google Search grounding unavailable: {type(exc).__name__}")
            return VerificationResult(
                performed=True,
                status="unavailable",
                summary="Live search check unavailable right now; verify independently via official website.",
                sources=[],
            )

    code = getattr(last_api_error, "code", None)
    if code == 429:
        reason = "Live search check skipped: Gemini API rate limit or quota exceeded (HTTP 429). Verify independently via official website."
    elif code in (400, 403):
        reason = "Live search grounding is not enabled for this API key/plan; verify independently via official website."
    else:
        reason = "Live search check unavailable right now; verify independently via official website."

    return VerificationResult(
        performed=True,
        status="unavailable",
        summary=reason,
        sources=[],
    )
