# API Reference — KavachPay AI

All API endpoints are served from the same HTTPS origin as the frontend (`https://aikavachpay.cloud.run` in production, `http://127.0.0.1:8080` locally).

---

## Endpoints Summary

| Method | Path | Content-Type | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | `application/json` | Backwards-compatible health check with model, API-key status, and safe input limits |
| `GET` | `/health/live` | `application/json` | Process liveness probe |
| `GET` | `/health/ready` | `application/json` | Readiness probe (`503` when `GEMINI_API_KEY` is missing) |
| `POST` | `/api/v1/analyze/text` | `application/json` | Analyze text/SMS/URL/UPI/invoice/transcript and return JSON |
| `POST` | `/api/v1/analyze/text/stream` | `application/json` | Same as above, streaming live Gemini thinking via SSE (`text/event-stream`) |
| `POST` | `/api/v1/analyze/file` | `multipart/form-data` | Analyze screenshot, PDF invoice, or call/WhatsApp audio recording and return JSON |
| `POST` | `/api/v1/analyze/file/stream` | `multipart/form-data` | Same as above, streaming live Gemini thinking via SSE (`text/event-stream`) |
| `POST` | `/api/v1/tts` | `application/json` | Opt-in natural AI voice readout (`audio/wav`, PII-redacted, max `600` chars) via Gemini TTS (`v1beta`) |
| `POST` | `/api/v1/assistant/chat` | `application/json` | Voice-friendly Sahayak guided chat for before/after fraud & complaint drafts (with deterministic fallback) |

---

## Supported Languages (`language`)

Unsupported or omitted values safely normalize to `"en"`.

| Code | Language | Voice Locale | ISO 639-1 (AI Voice) |
| :--- | :--- | :--- | :--- |
| `en` | English (default) | `en-IN` | `en` |
| `hinglish` | Hinglish (Simple Hindi+Eng) | `en-IN` | `hi` |
| `hi` | Hindi (`हिन्दी`) | `hi-IN` | `hi` |
| `mr` | Marathi (`मराठी`) | `mr-IN` | `mr` |
| `ta` | Tamil (`தமிழ்`) | `ta-IN` | `ta` |
| `te` | Telugu (`తెలుగు`) | `te-IN` | `te` |
| `bn` | Bengali (`বাংলা`) | `bn-IN` | `bn` |
| `gu` | Gujarati (`ગુજરાતી`) | `gu-IN` | `gu` |
| `kn` | Kannada (`ಕನ್ನಡ`) | `kn-IN` | `kn` |
| `ml` | Malayalam (`മലയാളം`) | `ml-IN` | `ml` |
| `pa` | Punjabi (`ਪੰਜਾਬੀ`) | `pa-IN` | `pa` |
| `or` | Odia (`ଓଡ଼ିଆ`) | `or-IN` | `or` |
| `as` | Assamese (`অসমীয়া`) | `as-IN` | `as` |
| `ur` | Urdu (`اردو`, RTL) | `ur-IN` | `ur` |

---

## Supported Upload File Types (Max `5 MB`, Magic-Byte Verified)

| Category | Formats | Accepted MIME Types |
| :--- | :--- | :--- |
| Images | PNG, JPEG, WEBP | `image/png`, `image/jpeg`, `image/webp` |
| Documents | PDF | `application/pdf` |
| Call Audio / Voice | MP3, WAV, WEBM, OGG, OPUS, M4A/MP4 (`.amr` returns `415` with conversion guidance) | `audio/mpeg`, `audio/mp3`, `audio/wav`, `audio/x-wav`, `audio/wave`, `audio/webm`, `video/webm`, `audio/ogg`, `audio/opus`, `audio/x-opus+ogg`, `audio/mp4`, `audio/m4a`, `audio/x-m4a`, `video/mp4` (`audio/mp4` normalized to `audio/m4a` for Gemini) |

`application/octet-stream` is accepted **only** when leading magic bytes match one of the supported formats above.

---

## 1. `GET /health`

```bash
curl https://aikavachpay.cloud.run/health
```

```json
{
  "status": "ok",
  "model": "gemini-helium",
  "transcribe_model": "gemini-transcribe-1",
  "api_key_configured": true,
  "tts_available": true,
  "max_text_chars": 12000,
  "max_upload_bytes": 5242880,
  "max_audio_duration_seconds": 300
}
```

Additional probes: `GET /health/live` (process liveness) and `GET /health/ready` (`503` if `GEMINI_API_KEY` is missing).

---

## 2. `POST /api/v1/analyze/text` (and `/text/stream`)

**Request Body:**
```json
{
  "content": "URGENT: Dear SBI customer your YONO KYC expires in 2 hours! Update PAN at http://sbi-kyc-verify88.xyz/update",
  "verification_requested": true,
  "language": "en",
  "simple_mode": false
}
```

| Field | Type | Required | Constraints |
| :--- | :--- | :--- | :--- |
| `content` | `string` | Yes | Non-empty after normalization, max `12,000` chars |
| `verification_requested` | `boolean` | No | Default `false` |
| `language` | `string` | No | Default `"en"`; any of the 14 supported codes above |
| `simple_mode` | `boolean` | No | Default `false`; when `true`, instructs Gemini to write calm, jargon-free 1–2 sentence summaries for seniors/families |

**Example:**
```bash
curl -X POST https://aikavachpay.cloud.run/api/v1/analyze/text \
  -H "Content-Type: application/json" \
  -d '{"content":"आप डिजिटल अरेस्ट में हैं, फोन मत काटना","verification_requested":false,"language":"hi"}'
```

---

## 3. `POST /api/v1/analyze/file` (and `/file/stream`)

**Multipart Form Fields:**

| Field | Type | Required | Constraints |
| :--- | :--- | :--- | :--- |
| `file` | `UploadFile` | Yes | Supported image/PDF/audio, non-empty, max `5 MB`, magic-byte verified |
| `verification_requested` | `boolean` | No | Default `false` |
| `context` | `string` | No | Optional untrusted context, max `12,000` chars |
| `language` | `string` | No | Default `"en"`; any of the 14 supported codes above |
| `simple_mode` | `boolean` | No | Default `false`; when `true`, instructs Gemini to write calm, jargon-free 1–2 sentence summaries |

**Example (Audio Vishing Analysis):**
```bash
curl -X POST https://aikavachpay.cloud.run/api/v1/analyze/file \
  -F "file=@call-recording.wav" \
  -F "verification_requested=false" \
  -F "context=Unknown caller claiming Mumbai Police" \
  -F "language=en"
```

---

## 4. `POST /api/v1/assistant/chat`

Voice-friendly guided assistant (**KavachPay Sahayak**) helping users stay safe before paying or follow step-by-step recovery & complaint procedures (`1930`, `cybercrime.gov.in`, bank helplines, Chakshu, RBI Ombudsman). User turns and optional `case_context` are PII-redacted and delimiter-neutralized before calling Gemini (`GEMINI_MODEL`). All returned `actions` (`tel:` / `https://`) come strictly from a server-side allowlist — never generated freely by the LLM. If `GEMINI_API_KEY` is missing or Gemini fails, returns a deterministic multilingual playbook (`fallback_used: true`).

**Request Body:**
```json
{
  "messages": [{"role": "user", "content": "I already sent money to a fake caller"}],
  "language": "en",
  "simple_mode": true,
  "stage": "auto",
  "case_context": null
}
```

**Response Fields:** `reply`, `stage_detected` (`"before" | "after" | "general"`), `quick_replies`, `actions`, `complaint_draft` (optional), `fallback_used`, `language`.

---

## 5. `POST /api/v1/tts`

Opt-in natural Indian-language speech synthesis powered by `GEMINI_TTS_MODEL` (default `gemini-3.8-flash-lite-tts` on `v1beta`). Input text is normalized, PII-redacted via `redact_pii`, and capped at `TTS_MAX_CHARS` (`600` chars). Uses the stricter upload rate-limit bucket and returns `audio/wav` with `Cache-Control: no-store`.

**Request Body:**
```json
{
  "text": "Stop, likely scam. Do not enter your UPI PIN or share OTP.",
  "language": "hinglish"
}
```

**Response:** Binary `audio/wav` (`200 OK`), or `502`/`503`/`504` if TTS is unavailable or unconfigured.

---

## `AnalysisResponse` Schema

```json
{
  "analysis_id": "8d8e1987-...",
  "status": "completed",
  "language": "en",
  "detected_language": null,
  "risk_category": "HIGH_RISK",
  "heuristic_level_label": "High Risk Indicators Detected",
  "summary": "...",
  "indicators": [
    {
      "code": "suspicious_or_lookalike_url",
      "title": "Suspicious or Lookalike Verification URL",
      "severity": "high",
      "evidence": "https://thisfakebd.com",
      "explanation": "..."
    }
  ],
  "safe_signals": ["No OTP, PIN, or secret credential request detected"],
  "invoice_audit": {
    "gstin_valid_format": false,
    "math_checked": true,
    "discrepancies": ["..."]
  },
  "verification": {
    "performed": true,
    "status": "not_independently_confirmed",
    "summary": "...",
    "sources": [{ "title": "...", "url": "https://..." }]
  },
  "uncertainties": [],
  "recommended_actions": ["..."],
  "report_draft": {
    "helpline": "1930 / cybercrime.gov.in",
    "subject": "Suspected Financial Scam / Phishing Triage Report (...)",
    "body": "..."
  },
  "extracted_artifacts": {
    "urls": ["http://sbi-kyc-verify88.xyz/update"],
    "upi_ids": ["rahul99@okaxis"],
    "phone_numbers": ["9876543210"],
    "gstins": ["27ABCDE1234F1Z0"],
    "ifsc_codes": ["HDFC0001234"],
    "sms_headers": ["VM-HDFCBK-S"]
  },
  "transcript_excerpt": null,
  "agent_thinking": "...",
  "decision_trace": ["1. ...", "2. ...", "3. ...", "4. ...", "5. ..."],
  "disclaimer": "..."
}
```

> **Note:** `decision_trace` continues to be returned by the API for programmatic auditability and automated testing, even though it is no longer rendered as a separate box in the web UI. Victim transaction details added via the UI's **Add Transaction Details** builder (UTR, amount, date/time, bank/UPI app) stay purely client-side and are never sent to the API.

### `risk_category` Values
- `HIGH_RISK`: `>= 1` high-severity rule OR `>= 2` medium-severity rules triggered.
- `VERIFY_INDEPENDENTLY`: `1` medium-severity rule OR unresolved uncertainties accompany an external organization/URL/UPI claim.
- `SAFE_LOOKING`: `0` rules triggered (absence of indicators does not guarantee safety).

### `status` Values
- `completed`: Full Gemini extraction + deterministic rules completed.
- `partial_fallback`: Gemini failed/timed out on text analysis; deterministic rules, URL parser, and GSTIN checks still ran.

---

## SSE Stream Events (`/*/stream`)

Responses use `Content-Type: text/event-stream`:

| Event | Payload | Purpose |
| :--- | :--- | :--- |
| `status` | `{"stage": "extracting" \| "rules_and_grounding", "message": "..."}` | Advances the UI progress stepper |
| `thinking` | `{"delta": "..."}` | Incremental Gemini thought-summary text chunk |
| `result` | Full `AnalysisResponse` object | Final triage result |
| `error` | `{"detail": "..."}` | Non-fallback failure message |

---

## HTTP Error Codes

| Code | Meaning |
| :--- | :--- |
| `400` | Empty/oversized text, empty file, spoofed magic bytes / MIME mismatch, oversized image dimensions, excessive WAV/MP3 duration, or PDF > `MAX_PDF_PAGES` |
| `413` | Uploaded file exceeds `MAX_UPLOAD_BYTES` (`5 MB`) |
| `415` | Unsupported file format / MIME type (including rejected `ftyp` brands like `heic`/`avif`/`qt`) |
| `429` | Per-IP rate limit exceeded (`RATE_LIMIT_PER_MINUTE` default `20/min`; upload/TTS default `10/min`) |
| `502` / `504` | Upstream Gemini failure/timeout (file/stream/TTS routes; text falls back to `partial_fallback`) |
| `503` | `GEMINI_API_KEY` (or `GEMINI_TTS_MODEL` on `/api/v1/tts`) is not configured on the backend |
