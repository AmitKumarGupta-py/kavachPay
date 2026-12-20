"""Official google-genai client wrapper with client reuse, retry, total timeout, and live thinking."""

import asyncio
import base64
from collections.abc import AsyncIterator
from concurrent.futures import ThreadPoolExecutor
import io
import random
import re
import threading
import time
from typing import Any
import wave

from fastapi import HTTPException, status
from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import ValidationError

from app.config import Settings
from app.logging_config import logger
from app.prompts import build_file_extraction_prompt, build_text_extraction_prompt
from app.schemas import AssistantModelOutput, ExtractedEvidence
from app.validators import to_gemini_audio_mime

_CLIENT_CACHE: dict[tuple[str, int, str], genai.Client] = {}
_CLIENT_LOCK = threading.Lock()
_EXECUTOR_CACHE: dict[int, ThreadPoolExecutor] = {}
_EXECUTOR_LOCK = threading.Lock()
_PCM_RATE_RE = re.compile(r"rate=(\d+)", re.IGNORECASE)
_SPEAKER_LABEL_RE = re.compile(r"^spk[:_\-\s]?(\d+)$", re.IGNORECASE)

_SCAM_CUSTOM_VOCABULARY: list[str] = [
    "UPI",
    "UPI PIN",
    "MPIN",
    "OTP",
    "CVV",
    "KYC",
    "PAN",
    "Aadhaar",
    "TRAI",
    "CBI",
    "RBI",
    "ED",
    "NCB",
    "FedEx",
    "digital arrest",
    "verification account",
    "safe account",
    "AnyDesk",
    "TeamViewer",
    "QuickSupport",
    "RustDesk",
    "screen share",
    "SBI",
    "YONO",
    "HDFC",
    "ICICI",
    "Axis Bank",
    "Kotak",
    "PhonePe",
    "GPay",
    "Google Pay",
    "Paytm",
    "FASTag",
    "challan",
    "NEFT",
    "RTGS",
    "IMPS",
    "IFSC",
    "GSTIN",
    "cybercrime",
    "1930",
    "AutoPay",
    "collect request",
    "QR code",
    "cashback",
    "refund",
    "Telegram",
    "prepaid task",
]


class AudioStage2Error(HTTPException):
    """Raised when Stage 2 structured analysis fails after Stage 1 produced a transcript."""

    def __init__(self, *, status_code: int, detail: object, transcript: str) -> None:
        super().__init__(status_code=status_code, detail=detail)
        self.transcript = transcript


def get_gemini_executor(max_workers: int = 8) -> ThreadPoolExecutor:
    """Return a bounded thread pool dedicated to Gemini SDK calls to avoid starving asyncio."""
    size = max(1, min(max_workers, 32))
    with _EXECUTOR_LOCK:
        pool = _EXECUTOR_CACHE.get(size)
        if pool is None:
            pool = ThreadPoolExecutor(max_workers=size, thread_name_prefix="gemini-worker")
            _EXECUTOR_CACHE[size] = pool
        return pool


def get_shared_genai_client(
    api_key: str,
    timeout_seconds: int = 45,
    api_version: str | None = None,
) -> genai.Client:
    """Reuse a single genai.Client per (API key, timeout, api_version) with no hidden SDK retries."""
    cleaned = api_key.strip()
    if not cleaned:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GEMINI_API_KEY is not configured on the backend.",
        )
    timeout_ms = max(5000, int(timeout_seconds) * 1000)
    ver_key = api_version or "default"
    cache_key = (cleaned, timeout_ms, ver_key)
    with _CLIENT_LOCK:
        client = _CLIENT_CACHE.get(cache_key)
        if client is None:
            http_options = types.HttpOptions(
                timeout=timeout_ms,
                api_version=api_version,
                retry_options=types.HttpRetryOptions(attempts=1),
            )
            client = genai.Client(api_key=cleaned, http_options=http_options)
            _CLIENT_CACHE[cache_key] = client
        return client


def _pcm_to_wav_bytes(pcm_bytes: bytes, sample_rate: int = 24000) -> bytes:
    """Wrap raw 16-bit little-endian mono PCM into a playable WAV container."""
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_bytes)
    return buf.getvalue()


def _parse_pcm_sample_rate(mime: str, default: int = 24000) -> int:
    match = _PCM_RATE_RE.search(mime or "")
    if match:
        try:
            rate = int(match.group(1))
            if 8000 <= rate <= 48000:
                return rate
        except ValueError:
            pass
    return default


def _normalize_speaker_label(raw_label: str | None, speaker_map: dict[str, str]) -> str | None:
    if not raw_label or not raw_label.strip():
        return None
    cleaned = raw_label.strip()
    if cleaned not in speaker_map:
        if _SPEAKER_LABEL_RE.match(cleaned):
            speaker_map[cleaned] = f"Speaker {len(speaker_map) + 1}"
        else:
            speaker_map[cleaned] = cleaned
    return speaker_map[cleaned]


def format_transcription_response(response: Any) -> tuple[str | None, str | None]:
    """Safely join multi-part gemini-transcribe-1 outputs with speaker turns preserved."""
    candidates = getattr(response, "candidates", None) or []
    parts: list[Any] = []
    if candidates:
        content = getattr(candidates[0], "content", None)
        parts = list(getattr(content, "parts", None) or [])
    if not parts:
        parts = list(getattr(response, "parts", None) or [])

    segments: list[tuple[str | None, str]] = []
    speaker_map: dict[str, str] = {}
    detected_lang: str | None = None

    for part in parts:
        if getattr(part, "thought", False) is True:
            continue
        tr = getattr(part, "audio_transcription", None)
        if tr is not None:
            raw_text = getattr(tr, "text", None)
            if not raw_text:
                raw_text = getattr(part, "text", None)
            text = (raw_text or "").strip()
            if not text:
                continue
            lang = getattr(tr, "language_code", None)
            if lang and not detected_lang:
                detected_lang = str(lang)
            raw_spk = getattr(tr, "speaker_label", None)
            spk = _normalize_speaker_label(raw_spk, speaker_map)
            if segments and segments[-1][0] == spk:
                prev_spk, prev_text = segments[-1]
                segments[-1] = (prev_spk, f"{prev_text} {text}")
            else:
                segments.append((spk, text))
        else:
            text = (getattr(part, "text", None) or "").strip()
            if not text:
                continue
            if segments and segments[-1][0] is None:
                prev_spk, prev_text = segments[-1]
                segments[-1] = (prev_spk, f"{prev_text} {text}")
            else:
                segments.append((None, text))

    if not segments:
        fallback_text = (getattr(response, "text", None) or "").strip()
        return (fallback_text or None), detected_lang

    has_speakers = any(spk is not None for spk, _ in segments)
    if has_speakers:
        lines = [f"{spk}: {txt}" if spk else txt for spk, txt in segments]
        return "\n".join(lines), detected_lang
    return " ".join(txt for _, txt in segments), detected_lang


def _synthesize_tts_sync(settings: Settings, safe_text: str, iso_lang: str) -> bytes:
    """Call Gemini TTS (v1beta required) and return WAV bytes."""
    client = get_shared_genai_client(
        settings.GEMINI_API_KEY,
        timeout_seconds=min(settings.REQUEST_TIMEOUT_SECONDS, 25),
        api_version="v1beta",
    )
    response = client.models.generate_content(
        model=settings.GEMINI_TTS_MODEL,
        contents=safe_text,
        config=types.GenerateContentConfig(
            response_modalities=["AUDIO"],
            speech_config=types.SpeechConfig(
                language_code=iso_lang,
                voice_config=types.VoiceConfig(
                    prebuilt_voice_config=types.PrebuiltVoiceConfig(
                        voice_name="Kore"
                    )
                ),
            ),
        ),
    )
    candidates = getattr(response, "candidates", None) or []
    if not candidates:
        raise ValueError("TTS returned no audio candidates.")
    parts = getattr(getattr(candidates[0], "content", None), "parts", None) or []
    for part in parts:
        inline = getattr(part, "inline_data", None)
        if inline is None or not getattr(inline, "data", None):
            continue
        raw_data = inline.data
        audio_bytes = base64.b64decode(raw_data) if isinstance(raw_data, str) else bytes(raw_data)
        mime = (getattr(inline, "mime_type", None) or "audio/wav").lower()
        if mime.startswith("audio/l16") or mime.startswith("audio/pcm"):
            return _pcm_to_wav_bytes(audio_bytes, sample_rate=_parse_pcm_sample_rate(mime))
        return audio_bytes
    raise ValueError("TTS response contained no inline audio data.")


async def synthesize_speech_wav(
    *,
    text: str,
    iso_lang: str,
    settings: Settings,
) -> bytes:
    """Generate natural AI voice WAV audio via Gemini TTS (strictly opt-in)."""
    if not settings.GEMINI_API_KEY.strip():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="GEMINI_API_KEY is not configured on the backend.",
        )
    if not settings.GEMINI_TTS_MODEL.strip():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Server TTS model is not configured.",
        )
    loop = asyncio.get_running_loop()
    executor = get_gemini_executor(settings.GEMINI_MAX_CONCURRENCY)
    try:
        return await asyncio.wait_for(
            loop.run_in_executor(executor, _synthesize_tts_sync, settings, text, iso_lang),
            timeout=min(settings.REQUEST_TIMEOUT_SECONDS, 25),
        )
    except asyncio.TimeoutError:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Voice synthesis timed out. Please try again.",
        )
    except genai_errors.APIError as exc:
        logger.warning(f"Gemini TTS APIError (status={getattr(exc, 'code', None)})")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Natural AI voice service is temporarily unavailable.",
        )
    except Exception as exc:
        logger.warning(f"Gemini TTS failed: {type(exc).__name__}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Natural AI voice service could not synthesize audio.",
        )


def is_quota_exhausted_error(exc: genai_errors.APIError) -> bool:
    """Return True when HTTP 429 indicates exhausted quota (do not blindly retry and burn quota)."""
    code = getattr(exc, "code", None)
    if code != 429:
        return False
    msg = str(exc).upper()
    return "RESOURCE_EXHAUSTED" in msg or "QUOTA" in msg


def _log_usage_metadata(response: Any, mode: str) -> None:
    """Log token counts safely without logging user content or secrets."""
    usage = getattr(response, "usage_metadata", None)
    if usage is None:
        return
    prompt_tokens = getattr(usage, "prompt_token_count", None)
    output_tokens = getattr(usage, "candidates_token_count", None)
    thoughts_tokens = getattr(usage, "thoughts_token_count", None)
    logger.info(
        f"Gemini usage ({mode}): prompt={prompt_tokens}, output={output_tokens}, thoughts={thoughts_tokens}"
    )


class GeminiExtractionService:
    """Handles structured extraction via google-genai with timeout, retry, and streaming."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def _build_client(self) -> genai.Client:
        return get_shared_genai_client(
            self.settings.GEMINI_API_KEY,
            timeout_seconds=self.settings.REQUEST_TIMEOUT_SECONDS,
        )

    @staticmethod
    def _extract_thought_summary(response: Any) -> str | None:
        """Extract model thought parts when include_thoughts=True is supported."""
        candidates = getattr(response, "candidates", None) or []
        if not candidates:
            return None
        content = getattr(candidates[0], "content", None)
        parts = getattr(content, "parts", None) or []
        thoughts: list[str] = []
        for part in parts:
            is_thought = getattr(part, "thought", None)
            part_text = getattr(part, "text", None)
            if isinstance(is_thought, bool) and is_thought and isinstance(part_text, str):
                cleaned = part_text.strip()
                if cleaned:
                    thoughts.append(cleaned)
        return "\n\n".join(thoughts) if thoughts else None

    def _generate_structured(self, contents: Any) -> tuple[ExtractedEvidence, str | None]:
        client = self._build_client()
        config = types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=ExtractedEvidence,
            thinking_config=types.ThinkingConfig(
                thinking_level="medium",
                include_thoughts=True,
            ),
        )
        response = client.models.generate_content(
            model=self.settings.GEMINI_MODEL,
            contents=contents,
            config=config,
        )
        _log_usage_metadata(response, "sync")
        raw_json = response.text or ""
        if not raw_json.strip():
            raise ValueError("Gemini returned an empty structured response.")
        evidence = ExtractedEvidence.model_validate_json(raw_json)
        thought_summary = self._extract_thought_summary(response)
        return evidence, thought_summary

    @staticmethod
    def _map_api_error(exc: genai_errors.APIError) -> HTTPException:
        code = getattr(exc, "code", None)
        if code == 429:
            return HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Gemini API rate limit or quota exceeded (HTTP 429). Showing deterministic fallback checks where available.",
            )
        return HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI analysis service failed to process the request safely.",
        )

    async def _run_with_retry(self, contents: Any) -> tuple[ExtractedEvidence, str | None]:
        if not self.settings.GEMINI_API_KEY.strip():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="GEMINI_API_KEY is not configured on the backend.",
            )

        last_error: Exception | None = None
        loop = asyncio.get_running_loop()
        executor = get_gemini_executor(self.settings.GEMINI_MAX_CONCURRENCY)
        for attempt in range(2):
            try:
                return await asyncio.wait_for(
                    loop.run_in_executor(executor, self._generate_structured, contents),
                    timeout=self.settings.REQUEST_TIMEOUT_SECONDS,
                )
            except asyncio.TimeoutError as exc:
                last_error = exc
                logger.warning(
                    "Gemini extraction timed out",
                    extra={"extra_fields": {"attempt": attempt + 1}},
                )
                break
            except genai_errors.APIError as exc:
                last_error = exc
                status_code = getattr(exc, "code", None)
                logger.warning(
                    f"Gemini API error during extraction (status={status_code}, attempt={attempt + 1})",
                )
                if is_quota_exhausted_error(exc):
                    break
                if status_code not in (429, 500, 502, 503, 504):
                    break
                if attempt == 0:
                    await asyncio.sleep(0.8 + random.uniform(0.1, 0.5))
            except (ValidationError, ValueError) as exc:
                last_error = exc
                logger.warning("Gemini returned invalid schema payload")
                break
            except HTTPException:
                raise
            except Exception as exc:
                last_error = exc
                logger.error(f"Unexpected Gemini extraction error: {type(exc).__name__}")
                break

        if isinstance(last_error, asyncio.TimeoutError):
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="AI analysis timed out. Please retry in a moment.",
            )
        if isinstance(last_error, genai_errors.APIError):
            raise self._map_api_error(last_error)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI analysis service failed to process the request safely.",
        )

    async def extract_from_text_with_thinking(
        self, normalized_text: str, language: str = "en", simple_mode: bool = False
    ) -> tuple[ExtractedEvidence, str | None]:
        """Extract structured evidence and Gemini thinking summary from text."""
        prompt = build_text_extraction_prompt(
            normalized_text, language=language, simple_mode=simple_mode
        )
        return await self._run_with_retry(prompt)

    async def extract_from_text(
        self, normalized_text: str, language: str = "en", simple_mode: bool = False
    ) -> ExtractedEvidence:
        """Extract structured fraud-triage evidence from normalized text."""
        evidence, _ = await self.extract_from_text_with_thinking(
            normalized_text, language=language, simple_mode=simple_mode
        )
        return evidence

    def _transcribe_audio_sync(
        self, file_bytes: bytes, gemini_mime: str
    ) -> tuple[str | None, str | None]:
        """Run dedicated gemini-transcribe-1 STT on v1beta with diarization & scam vocabulary."""
        client = get_shared_genai_client(
            self.settings.GEMINI_API_KEY,
            timeout_seconds=min(self.settings.REQUEST_TIMEOUT_SECONDS, 25),
            api_version="v1beta",
        )
        config = types.GenerateContentConfig(
            audio_transcription_config=types.AudioTranscriptionConfig(
                mode="VERBATIM",
                diarization=True,
                custom_vocabulary=_SCAM_CUSTOM_VOCABULARY,
            )
        )
        response = client.models.generate_content(
            model=self.settings.GEMINI_TRANSCRIBE_MODEL,
            contents=[types.Part.from_bytes(data=file_bytes, mime_type=gemini_mime)],
            config=config,
        )
        _log_usage_metadata(response, "transcribe")
        return format_transcription_response(response)

    async def transcribe_audio_with_diarization(
        self, file_bytes: bytes, mime_type: str, language: str = "en"
    ) -> tuple[str | None, str | None]:
        """Best-effort Stage 1 speech-to-text via gemini-transcribe-1; returns (None, None) on fallback."""
        _ = language  # Omit language_codes so auto-detection & Hinglish/code-switching work across 93 languages.
        model_name = (self.settings.GEMINI_TRANSCRIBE_MODEL or "").strip()
        if not self.settings.GEMINI_API_KEY.strip() or not model_name:
            return None, None
        gemini_mime = to_gemini_audio_mime(mime_type)
        loop = asyncio.get_running_loop()
        executor = get_gemini_executor(self.settings.GEMINI_MAX_CONCURRENCY)
        try:
            return await asyncio.wait_for(
                loop.run_in_executor(
                    executor, self._transcribe_audio_sync, file_bytes, gemini_mime
                ),
                timeout=min(self.settings.REQUEST_TIMEOUT_SECONDS, 25),
            )
        except asyncio.TimeoutError:
            logger.warning("Dedicated audio transcription timed out; falling back to direct audio analysis")
            return None, None
        except genai_errors.APIError as exc:
            logger.warning(
                f"Dedicated audio transcription API error (status={getattr(exc, 'code', None)}); falling back to direct audio analysis"
            )
            return None, None
        except Exception as exc:
            logger.warning(
                f"Dedicated audio transcription failed ({type(exc).__name__}); falling back to direct audio analysis"
            )
            return None, None

    async def extract_from_file_with_thinking(
        self,
        file_bytes: bytes,
        mime_type: str,
        optional_context: str = "",
        language: str = "en",
        simple_mode: bool = False,
    ) -> tuple[ExtractedEvidence, str | None]:
        """Extract structured evidence and Gemini thinking summary from image, PDF, or audio."""
        is_audio = mime_type.startswith("audio/")
        effective_mime = to_gemini_audio_mime(mime_type) if is_audio else mime_type
        transcript_hint: str | None = None
        if is_audio:
            transcript_hint, _ = await self.transcribe_audio_with_diarization(
                file_bytes=file_bytes,
                mime_type=effective_mime,
                language=language,
            )
        prompt = build_file_extraction_prompt(
            optional_context=optional_context,
            language=language,
            transcript_hint=transcript_hint or "",
            simple_mode=simple_mode,
        )
        contents = [
            types.Part.from_bytes(data=file_bytes, mime_type=effective_mime),
            prompt,
        ]
        try:
            evidence, thought = await self._run_with_retry(contents)
        except HTTPException as exc:
            if (
                transcript_hint
                and exc.status_code in (status.HTTP_502_BAD_GATEWAY, status.HTTP_504_GATEWAY_TIMEOUT)
            ):
                raise AudioStage2Error(
                    status_code=exc.status_code,
                    detail=exc.detail,
                    transcript=transcript_hint,
                ) from exc
            raise
        if transcript_hint and not (evidence.transcript_excerpt or "").strip():
            evidence.transcript_excerpt = transcript_hint
        return evidence, thought

    async def extract_from_file(
        self,
        file_bytes: bytes,
        mime_type: str,
        optional_context: str = "",
        language: str = "en",
        simple_mode: bool = False,
    ) -> ExtractedEvidence:
        """Extract structured fraud-triage evidence from image, PDF, or audio bytes."""
        evidence, _ = await self.extract_from_file_with_thinking(
            file_bytes=file_bytes,
            mime_type=mime_type,
            optional_context=optional_context,
            language=language,
            simple_mode=simple_mode,
        )
        return evidence

    async def _stream_structured(
        self, contents: Any
    ) -> AsyncIterator[tuple[str, Any]]:
        """Yield ('thinking', delta) live chunks followed by ('done', (evidence, full_thinking))."""
        if not self.settings.GEMINI_API_KEY.strip():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="GEMINI_API_KEY is not configured on the backend.",
            )

        loop = asyncio.get_running_loop()
        queue: asyncio.Queue[tuple[str, Any]] = asyncio.Queue()
        cancel_event = threading.Event()
        deadline = time.monotonic() + self.settings.REQUEST_TIMEOUT_SECONDS

        def _worker() -> None:
            thought_parts: list[str] = []
            json_parts: list[str] = []
            emitted_any_thought = False
            last_chunk: Any = None
            try:
                client = self._build_client()
                config = types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=ExtractedEvidence,
                    thinking_config=types.ThinkingConfig(
                        thinking_level="medium",
                        include_thoughts=True,
                    ),
                )
                for attempt in range(2):
                    if cancel_event.is_set():
                        return
                    try:
                        stream = client.models.generate_content_stream(
                            model=self.settings.GEMINI_MODEL,
                            contents=contents,
                            config=config,
                        )
                        for chunk in stream:
                            if cancel_event.is_set() or time.monotonic() > deadline:
                                return
                            last_chunk = chunk
                            candidates = getattr(chunk, "candidates", None) or []
                            if not candidates:
                                continue
                            content = getattr(candidates[0], "content", None)
                            parts = getattr(content, "parts", None) or []
                            for part in parts:
                                part_text = getattr(part, "text", None)
                                if not isinstance(part_text, str) or not part_text:
                                    continue
                                is_thought = getattr(part, "thought", None)
                                if isinstance(is_thought, bool) and is_thought:
                                    emitted_any_thought = True
                                    thought_parts.append(part_text)
                                    loop.call_soon_threadsafe(
                                        queue.put_nowait, ("thinking", part_text)
                                    )
                                else:
                                    json_parts.append(part_text)
                        break
                    except genai_errors.APIError as api_exc:
                        status_code = getattr(api_exc, "code", None)
                        logger.warning(
                            f"Gemini API error during streaming extraction (status={status_code}, attempt={attempt + 1})"
                        )
                        if (
                            not emitted_any_thought
                            and not json_parts
                            and not is_quota_exhausted_error(api_exc)
                            and status_code in (429, 503, 504)
                            and attempt == 0
                            and time.monotonic() + 1.5 < deadline
                        ):
                            time.sleep(0.8 + random.uniform(0.1, 0.5))
                            continue
                        raise

                if last_chunk is not None:
                    _log_usage_metadata(last_chunk, "stream")

                raw_json = "".join(json_parts)
                if not raw_json.strip():
                    raise ValueError("Gemini returned an empty structured response.")
                evidence = ExtractedEvidence.model_validate_json(raw_json)
                full_thinking = "".join(thought_parts).strip() or None
                loop.call_soon_threadsafe(
                    queue.put_nowait, ("done", (evidence, full_thinking))
                )
            except Exception as exc:
                loop.call_soon_threadsafe(queue.put_nowait, ("error", exc))

        executor = get_gemini_executor(self.settings.GEMINI_MAX_CONCURRENCY)
        worker_future = loop.run_in_executor(executor, _worker)
        try:
            while True:
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    raise asyncio.TimeoutError()
                kind, payload = await asyncio.wait_for(
                    queue.get(),
                    timeout=remaining,
                )
                if kind == "thinking":
                    yield ("thinking", payload)
                elif kind == "done":
                    yield ("done", payload)
                    break
                elif kind == "error":
                    exc = payload
                    if isinstance(exc, HTTPException):
                        raise exc
                    if isinstance(exc, genai_errors.APIError):
                        raise self._map_api_error(exc)
                    if isinstance(exc, (ValidationError, ValueError)):
                        logger.warning("Gemini returned invalid schema payload in stream")
                        raise HTTPException(
                            status_code=status.HTTP_502_BAD_GATEWAY,
                            detail="AI analysis service returned an invalid structured payload.",
                        )
                    logger.error(
                        f"Unexpected Gemini streaming error: {type(exc).__name__}"
                    )
                    raise HTTPException(
                        status_code=status.HTTP_502_BAD_GATEWAY,
                        detail="AI analysis service failed to process the request safely.",
                    )
        except asyncio.TimeoutError:
            cancel_event.set()
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="AI analysis timed out. Please retry in a moment.",
            )
        finally:
            cancel_event.set()
            _ = worker_future

    async def stream_from_text(
        self, normalized_text: str, language: str = "en", simple_mode: bool = False
    ) -> AsyncIterator[tuple[str, Any]]:
        """Stream live Gemini thoughts and final ExtractedEvidence for text input."""
        prompt = build_text_extraction_prompt(
            normalized_text, language=language, simple_mode=simple_mode
        )
        async for item in self._stream_structured(prompt):
            yield item

    def _generate_assistant_sync(self, prompt: str) -> AssistantModelOutput:
        client = self._build_client()
        config = types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=AssistantModelOutput,
            thinking_config=types.ThinkingConfig(
                thinking_level="low",
                include_thoughts=False,
            ),
        )
        response = client.models.generate_content(
            model=self.settings.GEMINI_MODEL,
            contents=prompt,
            config=config,
        )
        _log_usage_metadata(response, "assistant")
        raw_json = response.text or ""
        if not raw_json.strip():
            raise ValueError("Assistant returned an empty response.")
        return AssistantModelOutput.model_validate_json(raw_json)

    async def generate_assistant_reply(self, prompt: str) -> AssistantModelOutput:
        """Generate a fast, structured Sahayak guidance reply via Gemini."""
        if not self.settings.GEMINI_API_KEY.strip():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="GEMINI_API_KEY is not configured on the backend.",
            )
        loop = asyncio.get_running_loop()
        executor = get_gemini_executor(self.settings.GEMINI_MAX_CONCURRENCY)
        try:
            return await asyncio.wait_for(
                loop.run_in_executor(executor, self._generate_assistant_sync, prompt),
                timeout=min(self.settings.REQUEST_TIMEOUT_SECONDS, 25),
            )
        except asyncio.TimeoutError as exc:
            logger.warning("Assistant chat timed out")
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Assistant response timed out.",
            ) from exc
        except genai_errors.APIError as exc:
            logger.warning(f"Assistant chat API error (status={getattr(exc, 'code', None)})")
            raise self._map_api_error(exc) from exc
        except (ValidationError, ValueError) as exc:
            logger.warning("Assistant chat returned invalid structured payload")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Assistant returned an invalid response.",
            ) from exc

    async def stream_from_file(
        self,
        file_bytes: bytes,
        mime_type: str,
        optional_context: str = "",
        language: str = "en",
        simple_mode: bool = False,
    ) -> AsyncIterator[tuple[str, Any]]:
        """Stream live Gemini thoughts and final ExtractedEvidence for uploaded files."""
        is_audio = mime_type.startswith("audio/")
        effective_mime = to_gemini_audio_mime(mime_type) if is_audio else mime_type
        transcript_hint: str | None = None
        if is_audio:
            transcript_hint, _ = await self.transcribe_audio_with_diarization(
                file_bytes=file_bytes,
                mime_type=effective_mime,
                language=language,
            )
            if transcript_hint:
                yield ("transcript", transcript_hint)
        prompt = build_file_extraction_prompt(
            optional_context=optional_context,
            language=language,
            transcript_hint=transcript_hint or "",
            simple_mode=simple_mode,
        )
        contents = [
            types.Part.from_bytes(data=file_bytes, mime_type=effective_mime),
            prompt,
        ]
        try:
            async for kind, payload in self._stream_structured(contents):
                if kind == "done" and transcript_hint:
                    evidence, full_thinking = payload
                    if not (evidence.transcript_excerpt or "").strip():
                        evidence.transcript_excerpt = transcript_hint
                    yield ("done", (evidence, full_thinking))
                else:
                    yield (kind, payload)
        except HTTPException as exc:
            if (
                transcript_hint
                and exc.status_code in (status.HTTP_502_BAD_GATEWAY, status.HTTP_504_GATEWAY_TIMEOUT)
            ):
                raise AudioStage2Error(
                    status_code=exc.status_code,
                    detail=exc.detail,
                    transcript=transcript_hint,
                ) from exc
            raise
