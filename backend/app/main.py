"""FastAPI application entrypoint, security middleware, rate limiting, and SPA serving."""

from collections import defaultdict, deque
from collections.abc import AsyncIterator
import json
from pathlib import Path
import threading
import time
from typing import Literal

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from app.config import Settings, get_settings
from app.decision_builder import build_analysis_response
from app.gemini_client import GeminiExtractionService
from app.grounding import verify_with_grounding
from app.i18n import (
    get_fallback_summary,
    get_fallback_uncertainty,
    normalize_language,
)
from app.logging_config import logger
from app.normalizer import normalize_text
from app.rules_engine import build_fallback_evidence
from app.schemas import AnalysisResponse, ExtractedEvidence, TextAnalysisRequest, VerificationResult
from app.validators import validate_text_input, validate_uploaded_file

app = FastAPI(
    title="KavachPay AI",
    description="UPI, Phishing & Invoice Scam Triage Decision-Support API",
    version="1.0.0",
)

_initial_settings = get_settings()
_cors_origins = _initial_settings.parsed_allowed_origins()
if _cors_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=_cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )

_RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)
_RATE_LOCK = threading.Lock()


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    """Attach standard security headers to every HTTP response."""
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(self), geolocation=()")
    return response


def _check_rate_limit(request: Request, settings: Settings) -> None:
    """Simple per-IP sliding-window rate limiter to protect Gemini quota on Cloud Run."""
    limit = settings.RATE_LIMIT_PER_MINUTE
    if limit <= 0:
        return
    client_ip = (
        request.headers.get("x-forwarded-for", "").split(",")[0].strip()
        or (request.client.host if request.client else "unknown")
    )
    now = time.monotonic()
    window_start = now - 60.0
    with _RATE_LOCK:
        bucket = _RATE_BUCKETS[client_ip]
        while bucket and bucket[0] <= window_start:
            bucket.popleft()
        if len(bucket) >= limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many analysis requests. Please wait a minute and try again.",
            )
        bucket.append(now)


def get_gemini_service(
    settings: Settings = Depends(get_settings),
) -> GeminiExtractionService:
    """Dependency provider for GeminiExtractionService (easy to override in tests)."""
    return GeminiExtractionService(settings)


@app.get("/health")
async def health_check(settings: Settings = Depends(get_settings)) -> dict[str, object]:
    """Readiness/liveness probe returning model and API key configuration status."""
    return {
        "status": "ok",
        "model": settings.GEMINI_MODEL,
        "api_key_configured": bool(settings.GEMINI_API_KEY.strip()),
    }


def _build_text_fallback_response(
    *,
    normalized_text: str,
    settings: Settings,
    reason: str,
    language: str = "en",
) -> AnalysisResponse:
    lang = normalize_language(language)
    evidence = build_fallback_evidence(normalized_text)
    if lang != "en":
        evidence.input_summary = get_fallback_summary(lang, evidence.input_summary)
        evidence.uncertainties = [
            get_fallback_uncertainty(lang, evidence.uncertainties[0])
            if evidence.uncertainties
            else get_fallback_uncertainty(lang, reason)
        ]
    evidence.uncertainties.append(reason)
    verification = VerificationResult(
        performed=False,
        status="unavailable",
        summary="Live web verification skipped while AI extraction is temporarily unavailable.",
        sources=[],
    )
    return build_analysis_response(
        input_description=f"Text input ({len(normalized_text)} chars, deterministic fallback)",
        evidence=evidence,
        raw_text=normalized_text,
        verification=verification,
        settings=settings,
        status="partial_fallback",
        language=lang,
    )


@app.post("/api/v1/analyze/text", response_model=AnalysisResponse)
async def analyze_text(
    request: Request,
    payload: TextAnalysisRequest,
    settings: Settings = Depends(get_settings),
    gemini_service: GeminiExtractionService = Depends(get_gemini_service),
) -> AnalysisResponse:
    """Analyze pasted SMS, WhatsApp text, URL, UPI ID, or invoice text."""
    _check_rate_limit(request, settings)
    lang = normalize_language(payload.language)
    normalized_text = validate_text_input(payload.content, settings.MAX_TEXT_CHARS)
    logger.info(
        f"Analyzing text payload (length={len(normalized_text)}, lang={lang}, verification={payload.verification_requested})"
    )

    try:
        evidence, agent_thinking = await gemini_service.extract_from_text_with_thinking(
            normalized_text, language=lang
        )
    except HTTPException as exc:
        if exc.status_code in (status.HTTP_502_BAD_GATEWAY, status.HTTP_504_GATEWAY_TIMEOUT):
            logger.warning(f"Returning partial_fallback after Gemini HTTP {exc.status_code}")
            return _build_text_fallback_response(
                normalized_text=normalized_text,
                settings=settings,
                reason=str(exc.detail),
                language=lang,
            )
        raise

    verification = await verify_with_grounding(
        verification_requested=payload.verification_requested,
        evidence=evidence,
        settings=settings,
    )
    return build_analysis_response(
        input_description=f"Text input ({len(normalized_text)} chars)",
        evidence=evidence,
        raw_text=normalized_text,
        verification=verification,
        settings=settings,
        agent_thinking=agent_thinking,
        language=lang,
    )


@app.post("/api/v1/analyze/file", response_model=AnalysisResponse)
async def analyze_file(
    request: Request,
    file: UploadFile = File(...),
    verification_requested: bool = Form(False),
    context: str = Form(""),
    language: str = Form("en"),
    settings: Settings = Depends(get_settings),
    gemini_service: GeminiExtractionService = Depends(get_gemini_service),
) -> AnalysisResponse:
    """Analyze uploaded screenshot (PNG/JPEG/WEBP), PDF invoice, or audio call recording."""
    _check_rate_limit(request, settings)
    lang = normalize_language(language)
    file_bytes, detected_mime, filename = await validate_uploaded_file(
        file, settings.MAX_UPLOAD_BYTES
    )
    normalized_context = normalize_text(context)
    if len(normalized_context) > settings.MAX_TEXT_CHARS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Context exceeds maximum length of {settings.MAX_TEXT_CHARS} characters.",
        )

    logger.info(
        f"Analyzing uploaded file (mime={detected_mime}, bytes={len(file_bytes)}, lang={lang}, verification={verification_requested})"
    )

    evidence, agent_thinking = await gemini_service.extract_from_file_with_thinking(
        file_bytes=file_bytes,
        mime_type=detected_mime,
        optional_context=normalized_context,
        language=lang,
    )
    verification = await verify_with_grounding(
        verification_requested=verification_requested,
        evidence=evidence,
        settings=settings,
    )
    raw_evidence_text = "\n".join(
        part
        for part in [
            normalized_context,
            evidence.transcript_excerpt or "",
            *evidence.evidence_spans,
        ]
        if part
    )
    return build_analysis_response(
        input_description=f"Uploaded file '{filename}' ({detected_mime}, {len(file_bytes)} bytes)",
        evidence=evidence,
        raw_text=raw_evidence_text,
        verification=verification,
        settings=settings,
        agent_thinking=agent_thinking,
        language=lang,
    )


def _format_sse(event: str, data: object) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


async def _stream_triage_events(
    *,
    request: Request,
    stream_iter: AsyncIterator[tuple[str, object]],
    input_description: str,
    raw_text_builder: object,
    verification_requested: bool,
    settings: Settings,
    fallback_text: str | None = None,
    language: str = "en",
) -> AsyncIterator[str]:
    yield _format_sse(
        "status",
        {"stage": "extracting", "message": "Analyzing evidence & thinking..."},
    )
    try:
        evidence: ExtractedEvidence | None = None
        agent_thinking: str | None = None
        response_status: Literal["completed", "partial_fallback"] = "completed"

        async for kind, payload in stream_iter:
            if await request.is_disconnected():
                logger.info("Client disconnected during SSE triage stream")
                return
            if kind == "thinking":
                yield _format_sse("thinking", {"delta": payload})
            elif kind == "done":
                evidence, agent_thinking = payload  # type: ignore[misc]

        if evidence is None:
            yield _format_sse(
                "error",
                {"detail": "AI analysis ended without structured output."},
            )
            return

        yield _format_sse(
            "status",
            {
                "stage": "rules_and_grounding",
                "message": "Running deterministic rules & verification...",
            },
        )
        verification = await verify_with_grounding(
            verification_requested=verification_requested,
            evidence=evidence,
            settings=settings,
        )
        raw_text = (
            raw_text_builder(evidence)
            if callable(raw_text_builder)
            else str(raw_text_builder)
        )
        response = build_analysis_response(
            input_description=input_description,
            evidence=evidence,
            raw_text=raw_text,
            verification=verification,
            settings=settings,
            status=response_status,
            agent_thinking=agent_thinking,
            language=language,
        )
        yield _format_sse("result", response.model_dump())
    except HTTPException as exc:
        if (
            fallback_text is not None
            and exc.status_code in (status.HTTP_502_BAD_GATEWAY, status.HTTP_504_GATEWAY_TIMEOUT)
        ):
            logger.warning(f"Streaming partial_fallback after Gemini HTTP {exc.status_code}")
            fallback_response = _build_text_fallback_response(
                normalized_text=fallback_text,
                settings=settings,
                reason=str(exc.detail),
                language=language,
            )
            yield _format_sse("result", fallback_response.model_dump())
            return
        yield _format_sse("error", {"detail": exc.detail})
    except Exception as exc:
        logger.error(f"Unexpected SSE stream error: {type(exc).__name__}")
        yield _format_sse(
            "error",
            {"detail": "AI analysis service failed to process the request safely."},
        )


@app.post("/api/v1/analyze/text/stream")
async def analyze_text_stream(
    request: Request,
    payload: TextAnalysisRequest,
    settings: Settings = Depends(get_settings),
    gemini_service: GeminiExtractionService = Depends(get_gemini_service),
) -> StreamingResponse:
    """Stream live Gemini thinking chunks followed by final AnalysisResponse via SSE."""
    _check_rate_limit(request, settings)
    lang = normalize_language(payload.language)
    normalized_text = validate_text_input(payload.content, settings.MAX_TEXT_CHARS)
    if not settings.GEMINI_API_KEY.strip():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GEMINI_API_KEY is not configured on the backend.",
        )

    logger.info(
        f"Streaming text analysis (length={len(normalized_text)}, lang={lang}, verification={payload.verification_requested})"
    )
    return StreamingResponse(
        _stream_triage_events(
            request=request,
            stream_iter=gemini_service.stream_from_text(normalized_text, language=lang),
            input_description=f"Text input ({len(normalized_text)} chars)",
            raw_text_builder=normalized_text,
            verification_requested=payload.verification_requested,
            settings=settings,
            fallback_text=normalized_text,
            language=lang,
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/api/v1/analyze/file/stream")
async def analyze_file_stream(
    request: Request,
    file: UploadFile = File(...),
    verification_requested: bool = Form(False),
    context: str = Form(""),
    language: str = Form("en"),
    settings: Settings = Depends(get_settings),
    gemini_service: GeminiExtractionService = Depends(get_gemini_service),
) -> StreamingResponse:
    """Stream live Gemini thinking chunks followed by final AnalysisResponse for file/audio uploads."""
    _check_rate_limit(request, settings)
    lang = normalize_language(language)
    file_bytes, detected_mime, filename = await validate_uploaded_file(
        file, settings.MAX_UPLOAD_BYTES
    )
    normalized_context = normalize_text(context)
    if len(normalized_context) > settings.MAX_TEXT_CHARS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Context exceeds maximum length of {settings.MAX_TEXT_CHARS} characters.",
        )
    if not settings.GEMINI_API_KEY.strip():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GEMINI_API_KEY is not configured on the backend.",
        )

    logger.info(
        f"Streaming file analysis (mime={detected_mime}, bytes={len(file_bytes)}, lang={lang}, verification={verification_requested})"
    )
    return StreamingResponse(
        _stream_triage_events(
            request=request,
            stream_iter=gemini_service.stream_from_file(
                file_bytes=file_bytes,
                mime_type=detected_mime,
                optional_context=normalized_context,
                language=lang,
            ),
            input_description=f"Uploaded file '{filename}' ({detected_mime}, {len(file_bytes)} bytes)",
            raw_text_builder=lambda ev: "\n".join(
                part
                for part in [
                    normalized_context,
                    ev.transcript_excerpt or "",
                    *ev.evidence_spans,
                ]
                if part
            ),
            verification_requested=verification_requested,
            settings=settings,
            language=lang,
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


def _mount_frontend(application: FastAPI, settings: Settings) -> None:
    dist_dir = settings.resolve_frontend_dist_dir()
    if dist_dir is None:
        return

    assets_dir = dist_dir / "assets"
    if assets_dir.is_dir():
        application.mount(
            "/assets",
            StaticFiles(directory=str(assets_dir)),
            name="frontend-assets",
        )

    index_file = dist_dir / "index.html"

    @application.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str) -> FileResponse:
        if full_path.startswith("api/") or full_path == "api" or full_path == "health":
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not Found")
        candidate = (dist_dir / full_path).resolve()
        if (
            full_path
            and candidate.is_file()
            and dist_dir.resolve() in candidate.parents
        ):
            return FileResponse(str(candidate))
        return FileResponse(str(index_file))


_mount_frontend(app, _initial_settings)
