"""FastAPI application entrypoint, security middleware, rate limiting, and SPA serving."""

from collections import OrderedDict, deque
from collections.abc import AsyncIterator
import json
import threading
import time
from typing import Literal

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response, StreamingResponse
from fastapi.staticfiles import StaticFiles

from app.assistant import (
    build_assistant_prompt,
    build_assistant_response_from_model,
    build_fallback_assistant_response,
    sanitize_chat_messages,
)
from app.config import Settings, get_settings
from app.decision_builder import build_analysis_response
from app.gemini_client import (
    AudioStage2Error,
    GeminiExtractionService,
    synthesize_speech_wav,
)
from app.grounding import verify_with_grounding
from app.i18n import (
    SUPPORTED_LANGUAGES,
    get_fallback_summary,
    get_fallback_uncertainty,
    get_fallback_verification_summary,
    normalize_language,
)
from app.logging_config import logger
from app.normalizer import normalize_text, redact_pii
from app.rules_engine import build_fallback_evidence
from app.schemas import (
    AnalysisResponse,
    AssistantChatRequest,
    AssistantChatResponse,
    ExtractedEvidence,
    TextAnalysisRequest,
    TtsRequest,
    VerificationResult,
)
from app.validators import inspect_pdf_security, validate_text_input, validate_uploaded_file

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

_MAX_RATE_BUCKET_KEYS = 4096
_RATE_BUCKETS: OrderedDict[str, deque[float]] = OrderedDict()
_RATE_LOCK = threading.Lock()
_LAST_EVICTION = 0.0

_CONTENT_SECURITY_POLICY = (
    "default-src 'self'; "
    "script-src 'self'; "
    "style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data: blob:; "
    "media-src 'self' blob:; "
    "connect-src 'self'; "
    "font-src 'self' data:; "
    "object-src 'none'; "
    "base-uri 'self'; "
    "form-action 'self'; "
    "frame-ancestors 'none'"
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    """Attach standard security headers, CSP, HSTS (on HTTPS), and no-store on API payloads."""
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    response.headers.setdefault(
        "Permissions-Policy", "camera=(), microphone=(self), geolocation=()"
    )
    response.headers.setdefault("Cross-Origin-Opener-Policy", "same-origin")
    response.headers.setdefault("Cross-Origin-Resource-Policy", "same-origin")
    response.headers.setdefault("Content-Security-Policy", _CONTENT_SECURITY_POLICY)

    forwarded_proto = request.headers.get("x-forwarded-proto", "").split(",")[0].strip().lower()
    if get_settings().ENABLE_HSTS and (
        request.url.scheme == "https" or forwarded_proto == "https"
    ):
        response.headers.setdefault(
            "Strict-Transport-Security", "max-age=31536000; includeSubDomains"
        )

    if request.url.path.startswith("/api/"):
        response.headers.setdefault("Cache-Control", "no-store, no-cache, must-revalidate")
        response.headers.setdefault("Pragma", "no-cache")
    return response


def _resolve_client_ip(request: Request, trusted_proxy_hops: int) -> str:
    """Resolve client IP from rightmost trusted X-Forwarded-For hop to resist header spoofing."""
    xff = request.headers.get("x-forwarded-for", "")
    if xff and trusted_proxy_hops > 0:
        hops = [part.strip() for part in xff.split(",") if part.strip()]
        if hops:
            idx = max(0, len(hops) - trusted_proxy_hops)
            return hops[idx]
    return request.client.host if request.client else "unknown"


def _evict_stale_buckets(now: float, window_start: float) -> None:
    global _LAST_EVICTION
    if now - _LAST_EVICTION < 30.0 and len(_RATE_BUCKETS) < _MAX_RATE_BUCKET_KEYS:
        return
    _LAST_EVICTION = now
    stale_keys = [
        key for key, dq in _RATE_BUCKETS.items() if not dq or dq[-1] <= window_start
    ]
    for key in stale_keys:
        _RATE_BUCKETS.pop(key, None)
    while len(_RATE_BUCKETS) >= _MAX_RATE_BUCKET_KEYS:
        _RATE_BUCKETS.popitem(last=False)


def _check_rate_limit(
    request: Request,
    settings: Settings,
    *,
    scope: str = "general",
    custom_limit: int | None = None,
) -> None:
    """Bounded per-IP sliding-window rate limiter protecting Gemini quota."""
    if settings.RATE_LIMIT_PER_MINUTE <= 0:
        return
    limit = settings.RATE_LIMIT_PER_MINUTE if custom_limit is None else custom_limit
    if limit <= 0:
        return
    client_ip = _resolve_client_ip(request, settings.TRUSTED_PROXY_HOPS)
    bucket_key = f"{scope}:{client_ip}"
    now = time.monotonic()
    window_start = now - 60.0
    with _RATE_LOCK:
        _evict_stale_buckets(now, window_start)
        bucket = _RATE_BUCKETS.get(bucket_key)
        if bucket is None:
            bucket = deque()
            _RATE_BUCKETS[bucket_key] = bucket
        else:
            _RATE_BUCKETS.move_to_end(bucket_key)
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
    """Backwards-compatible health probe returning model, API-key status, and safe input limits."""
    return {
        "status": "ok",
        "model": settings.GEMINI_MODEL,
        "transcribe_model": settings.GEMINI_TRANSCRIBE_MODEL,
        "api_key_configured": bool(settings.GEMINI_API_KEY.strip()),
        "tts_available": bool(
            settings.GEMINI_API_KEY.strip() and settings.GEMINI_TTS_MODEL.strip()
        ),
        "max_text_chars": settings.MAX_TEXT_CHARS,
        "max_upload_bytes": settings.MAX_UPLOAD_BYTES,
        "max_audio_duration_seconds": settings.MAX_AUDIO_DURATION_SECONDS,
    }


@app.get("/health/live")
async def liveness_probe() -> dict[str, str]:
    """Process liveness probe (does not fail on missing optional runtime config)."""
    return {"status": "alive"}


@app.get("/health/ready")
async def readiness_probe(settings: Settings = Depends(get_settings)) -> JSONResponse:
    """Readiness probe returning 503 if GEMINI_API_KEY is not configured."""
    if not settings.GEMINI_API_KEY.strip():
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"status": "not_ready", "api_key_configured": False},
        )
    return JSONResponse(
        status_code=status.HTTP_200_OK,
        content={
            "status": "ready",
            "model": settings.GEMINI_MODEL,
            "api_key_configured": True,
        },
    )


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
        summary=get_fallback_verification_summary(
            lang,
            "Live web verification skipped while AI extraction is temporarily unavailable.",
        ),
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


def _build_audio_fallback_response(
    *,
    filename: str,
    detected_mime: str,
    file_bytes_len: int,
    transcript: str,
    optional_context: str,
    settings: Settings,
    reason: str,
    language: str = "en",
) -> AnalysisResponse:
    lang = normalize_language(language)
    combined_text = "\n".join(p for p in [optional_context, transcript] if p)
    evidence = build_fallback_evidence(combined_text)
    evidence.transcript_excerpt = transcript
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
        summary=get_fallback_verification_summary(
            lang,
            "Live web verification skipped while AI extraction is temporarily unavailable.",
        ),
        sources=[],
    )
    return build_analysis_response(
        input_description=f"Uploaded audio '{filename}' ({detected_mime}, {file_bytes_len} bytes, transcript + deterministic fallback)",
        evidence=evidence,
        raw_text=combined_text,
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
            normalized_text, language=lang, simple_mode=payload.simple_mode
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
    simple_mode: bool = Form(False),
    settings: Settings = Depends(get_settings),
    gemini_service: GeminiExtractionService = Depends(get_gemini_service),
) -> AnalysisResponse:
    """Analyze uploaded screenshot (PNG/JPEG/WEBP), PDF invoice, or audio call recording."""
    _check_rate_limit(
        request,
        settings,
        scope="upload",
        custom_limit=settings.UPLOAD_RATE_LIMIT_PER_MINUTE,
    )
    lang = normalize_language(language)
    file_bytes, detected_mime, filename = await validate_uploaded_file(
        file,
        settings.MAX_UPLOAD_BYTES,
        max_image_dimension=settings.MAX_IMAGE_DIMENSION,
        max_image_pixels=settings.MAX_IMAGE_PIXELS,
        max_audio_duration_seconds=settings.MAX_AUDIO_DURATION_SECONDS,
    )
    pdf_inspection = (
        inspect_pdf_security(file_bytes, max_pages=settings.MAX_PDF_PAGES)
        if detected_mime == "application/pdf"
        else None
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

    try:
        evidence, agent_thinking = await gemini_service.extract_from_file_with_thinking(
            file_bytes=file_bytes,
            mime_type=detected_mime,
            optional_context=normalized_context,
            language=lang,
            simple_mode=simple_mode,
        )
    except AudioStage2Error as exc:
        logger.warning(
            f"Returning audio partial_fallback after Stage 2 HTTP {exc.status_code}"
        )
        return _build_audio_fallback_response(
            filename=filename,
            detected_mime=detected_mime,
            file_bytes_len=len(file_bytes),
            transcript=exc.transcript,
            optional_context=normalized_context,
            settings=settings,
            reason=str(exc.detail),
            language=lang,
        )
    verification = await verify_with_grounding(
        verification_requested=verification_requested,
        evidence=evidence,
        settings=settings,
    )
    pdf_uris = pdf_inspection.extracted_uris if pdf_inspection else []
    pdf_actions = pdf_inspection.suspicious_actions if pdf_inspection else []
    raw_evidence_text = "\n".join(
        part
        for part in [
            normalized_context,
            evidence.transcript_excerpt or "",
            *evidence.evidence_spans,
            *pdf_uris,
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
        extra_urls=pdf_uris,
        pdf_suspicious_actions=pdf_actions,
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
    audio_fallback_meta: tuple[str, str, int, str] | None = None,
    language: str = "en",
    extra_urls: list[str] | None = None,
    pdf_suspicious_actions: list[str] | None = None,
) -> AsyncIterator[str]:
    yield _format_sse(
        "status",
        {"stage": "extracting", "message": "Analyzing evidence & thinking..."},
    )
    captured_transcript: str | None = None
    try:
        evidence: ExtractedEvidence | None = None
        agent_thinking: str | None = None
        response_status: Literal["completed", "partial_fallback"] = "completed"

        async for kind, payload in stream_iter:
            if await request.is_disconnected():
                logger.info("Client disconnected during SSE triage stream")
                return
            if kind == "transcript":
                captured_transcript = str(payload or "").strip() or None
                if captured_transcript:
                    yield _format_sse(
                        "status",
                        {
                            "stage": "extracting",
                            "message": "Call transcript captured — checking scam patterns...",
                        },
                    )
            elif kind == "thinking":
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
            extra_urls=extra_urls or (),
            pdf_suspicious_actions=pdf_suspicious_actions or (),
        )
        yield _format_sse("result", response.model_dump())
    except HTTPException as exc:
        transcript_for_fallback = (
            exc.transcript if isinstance(exc, AudioStage2Error) else captured_transcript
        )
        if (
            audio_fallback_meta is not None
            and transcript_for_fallback
            and exc.status_code in (status.HTTP_502_BAD_GATEWAY, status.HTTP_504_GATEWAY_TIMEOUT)
        ):
            fname, dmime, fsize, opt_ctx = audio_fallback_meta
            logger.warning(
                f"Streaming audio partial_fallback after Stage 2 HTTP {exc.status_code}"
            )
            fallback_response = _build_audio_fallback_response(
                filename=fname,
                detected_mime=dmime,
                file_bytes_len=fsize,
                transcript=transcript_for_fallback,
                optional_context=opt_ctx,
                settings=settings,
                reason=str(exc.detail),
                language=language,
            )
            yield _format_sse("result", fallback_response.model_dump())
            return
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
            stream_iter=gemini_service.stream_from_text(
                normalized_text, language=lang, simple_mode=payload.simple_mode
            ),
            input_description=f"Text input ({len(normalized_text)} chars)",
            raw_text_builder=normalized_text,
            verification_requested=payload.verification_requested,
            settings=settings,
            fallback_text=normalized_text,
            language=lang,
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-store, no-cache",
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
    simple_mode: bool = Form(False),
    settings: Settings = Depends(get_settings),
    gemini_service: GeminiExtractionService = Depends(get_gemini_service),
) -> StreamingResponse:
    """Stream live Gemini thinking chunks followed by final AnalysisResponse for file/audio uploads."""
    _check_rate_limit(
        request,
        settings,
        scope="upload",
        custom_limit=settings.UPLOAD_RATE_LIMIT_PER_MINUTE,
    )
    lang = normalize_language(language)
    file_bytes, detected_mime, filename = await validate_uploaded_file(
        file,
        settings.MAX_UPLOAD_BYTES,
        max_image_dimension=settings.MAX_IMAGE_DIMENSION,
        max_image_pixels=settings.MAX_IMAGE_PIXELS,
        max_audio_duration_seconds=settings.MAX_AUDIO_DURATION_SECONDS,
    )
    pdf_inspection = (
        inspect_pdf_security(file_bytes, max_pages=settings.MAX_PDF_PAGES)
        if detected_mime == "application/pdf"
        else None
    )
    pdf_uris = pdf_inspection.extracted_uris if pdf_inspection else []
    pdf_actions = pdf_inspection.suspicious_actions if pdf_inspection else []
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
                simple_mode=simple_mode,
            ),
            input_description=f"Uploaded file '{filename}' ({detected_mime}, {len(file_bytes)} bytes)",
            raw_text_builder=lambda ev: "\n".join(
                part
                for part in [
                    normalized_context,
                    ev.transcript_excerpt or "",
                    *ev.evidence_spans,
                    *pdf_uris,
                ]
                if part
            ),
            verification_requested=verification_requested,
            settings=settings,
            audio_fallback_meta=(
                (filename, detected_mime, len(file_bytes), normalized_context)
                if detected_mime.startswith("audio/")
                else None
            ),
            language=lang,
            extra_urls=pdf_uris,
            pdf_suspicious_actions=pdf_actions,
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-store, no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/api/v1/tts")
async def synthesize_tts(
    request: Request,
    payload: TtsRequest,
    settings: Settings = Depends(get_settings),
) -> Response:
    """Opt-in natural Indian-language AI voice synthesis (PII-redacted before sending to TTS)."""
    _check_rate_limit(
        request,
        settings,
        scope="tts",
        custom_limit=settings.UPLOAD_RATE_LIMIT_PER_MINUTE,
    )
    lang = normalize_language(payload.language)
    cleaned = redact_pii(normalize_text(payload.text))
    if not cleaned:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Text for speech synthesis must not be empty.",
        )
    bounded = cleaned[: settings.TTS_MAX_CHARS]
    iso_lang = SUPPORTED_LANGUAGES[lang].get("iso639", "en")
    wav_bytes = await synthesize_speech_wav(
        text=bounded,
        iso_lang=iso_lang,
        settings=settings,
    )
    return Response(
        content=wav_bytes,
        media_type="audio/wav",
        headers={"Cache-Control": "no-store, no-cache"},
    )


@app.post("/api/v1/assistant/chat", response_model=AssistantChatResponse)
async def assistant_chat(
    request: Request,
    payload: AssistantChatRequest,
    settings: Settings = Depends(get_settings),
    gemini_service: GeminiExtractionService = Depends(get_gemini_service),
) -> AssistantChatResponse:
    """Voice-friendly KavachPay Sahayak guide for before/after fraud & complaint filing."""
    _check_rate_limit(request, settings, scope="assistant")
    lang = normalize_language(payload.language)
    safe_messages = sanitize_chat_messages(payload.messages)

    if not settings.GEMINI_API_KEY.strip():
        return build_fallback_assistant_response(
            messages=safe_messages,
            language=lang,
            requested_stage=payload.stage,
        )

    prompt = build_assistant_prompt(
        messages=safe_messages,
        language=lang,
        simple_mode=payload.simple_mode,
        stage=payload.stage,
        case_context=payload.case_context,
    )
    try:
        model_out = await gemini_service.generate_assistant_reply(prompt)
        return build_assistant_response_from_model(model_out, language=lang)
    except HTTPException as exc:
        if exc.status_code in (
            status.HTTP_502_BAD_GATEWAY,
            status.HTTP_503_SERVICE_UNAVAILABLE,
            status.HTTP_504_GATEWAY_TIMEOUT,
        ):
            logger.warning(
                f"Returning deterministic Sahayak playbook fallback after HTTP {exc.status_code}"
            )
            return build_fallback_assistant_response(
                messages=safe_messages,
                language=lang,
                requested_stage=payload.stage,
            )
        raise
    except Exception as exc:
        logger.warning(
            f"Returning deterministic Sahayak playbook fallback after {type(exc).__name__}"
        )
        return build_fallback_assistant_response(
            messages=safe_messages,
            language=lang,
            requested_stage=payload.stage,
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
