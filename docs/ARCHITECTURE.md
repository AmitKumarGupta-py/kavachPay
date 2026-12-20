# Architecture — KavachPay AI

KavachPay AI is engineered around a strict **defense-in-depth** split: **Gemini extracts structured evidence**, while **deterministic Python code makes every risk classification, URL/UPI check, GSTIN validation, and arithmetic audit**.

---

## System Overview

```mermaid
flowchart TB
    subgraph Browser["Browser Client / PWA (React 18 + TypeScript + Vite)"]
        UI["3-Tab Input UI + Global Drop\n(Text / Screenshot-PDF / Voice-Call Shield)"]
        QR["Universal Offline QR\n(BarcodeDetector + jsQR + Camera)"]
        PS["Offline Pre-Scan & Script Detect\n(URLs, UPI, GSTIN, Regional Cues)"]
        STT["Web Speech API STT\n& MediaRecorder (Mic Meter, 90s)"]
        TTS["speechSynthesis TTS\n+ Opt-In AI Voice (/api/v1/tts)"]
        REC["Recovery Guide (14 Banks),\nQuick Wizard & Multi-UTR Builder"]
        HIST["Session History\n(sessionStorage, Private Mode)"]
        UI --> QR
        UI --> PS
        STT --> UI
    end

    subgraph CloudRun["Google Cloud Run Single Container (Port 8080)"]
        FA["FastAPI Backend\n(non-root appuser)"]
        SPA["Static SPA + PWA Shell\n(/app/frontend_dist)"]
        VAL["Media & PDF Validators\n(ftyp, EXIF Strip, Duration, PDF URI/JS)"]
        NORM["Normalizer & PII Redaction"]
        RL["Bounded LRU Rate Limiter\n(Rightmost XFF Hop)"]
        PROMPT["Anti-Injection Prompts\n(UNTRUSTED_ARTIFACT Tags)"]
        GEM["GeminiExtractionService\n(Bounded Pool, HttpOptions Timeout)"]
        TTSAPI["Gemini TTS (v1beta)\n(gemini-3.8-flash-lite-tts, 600 chars)"]
        GRD["Google Search Grounding\n(Sanitized Query, TTL Cache 300s)"]
        RULE["Deterministic Rules Engine\n(UPI/Mandate, .bank.in, DLT, BEC, GSTIN/IFSC)"]
        DEC["Decision Builder + i18n\n(14 Indian Language Modes)"]

        FA --> SPA
        FA --> RL --> VAL --> NORM
        FA --> TTSAPI
        NORM --> PROMPT --> GEM
        GEM --> GRD
        GEM --> RULE
        GRD --> DEC
        RULE --> DEC
    end

    Browser -->|"HTTPS Same-Origin\nREST / SSE"| FA
    DEC -->|"AnalysisResponse JSON\nor SSE Events"| Browser
    DEC -.-> TTS
    DEC -.-> HIST
```

---

## Request Lifecycle (SSE Streaming with Non-Streaming Fallback)

```mermaid
sequenceDiagram
    actor User
    participant FE as React Frontend
    participant API as FastAPI Backend
    participant GM as Gemini API (google-genai)
    participant GS as Google Search Grounding
    participant RE as Python Rules Engine

    User->>FE: Load scenario / paste / record audio & click "Analyze Risk"
    FE->>API: POST /api/v1/analyze/{text|file}/stream (with language)
    API-->>FE: event: status (stage="extracting")
    API->>GM: generate_content_stream (response_schema=ExtractedEvidence, include_thoughts=True)
    loop Live Thought Chunks
        GM-->>API: thought part delta
        API-->>FE: event: thinking (delta)
    end
    GM-->>API: Structured ExtractedEvidence JSON
    API-->>FE: event: status (stage="rules_and_grounding")
    API->>GS: Optional live verification (TTL-cached, never crashes triage)
    GS-->>API: GroundedSource[] from grounding_chunks
    API->>RE: evaluate_rules(evidence, raw_text)
    RE-->>API: RuleIndicator[], safe_signals, InvoiceAuditResult
    API-->>FE: event: result (localized AnalysisResponse)
    FE-->>User: Verdict Cockpit, highlighted evidence, checklist & optional TTS
```

If a buffering proxy fails before streaming progress begins (non-HTTP network error before any `status`/`thinking` delta), the frontend automatically falls back to the equivalent non-streaming endpoint (`/api/v1/analyze/text` or `/api/v1/analyze/file`) without double-charging mid-stream.

---

## Key Design Decisions

### 1. Single-Container Same-Origin Deployment
- Multi-stage [Dockerfile](../Dockerfile): Node 20 builds the React/Vite bundle into `/frontend/dist`, then Python 3.12 serves both `/api/v1/*` + `/health` and the static SPA from one HTTPS origin.
- Eliminates production CORS complexity and ensures `GEMINI_API_KEY` is never exposed to browsers.

### 2. AI Extraction vs. Deterministic Verdict Boundary
| Concern | Handled By | Why |
| :--- | :--- | :--- |
| Reading messy screenshots, PDFs, call audio, code-switched regional text | Gemini (`gemini-helium`) + `gemini-transcribe-1` (`v1beta`) | Dedicated diarized STT (`VERBATIM` + Indian scam vocabulary) with Stage 2 multimodal triage and multilingual understanding across 14 Indian language modes |
| Fraud indicator triggering & severity (`high`/`medium`/`low`) | Python `rules_engine.py` | Reproducible, auditable, testable rules (51 `pytest` cases) |
| Final `risk_category` (`HIGH_RISK`, `VERIFY_INDEPENDENTLY`, `SAFE_LOOKING`) | Python `decision_builder.py` | Prevents LLM hallucination or prompt injection from marking a high-risk scam as safe |
| GSTIN format, state code, mod-36 check digit, IFSC & invoice arithmetic | Python `Decimal` math | Exact arithmetic (`tolerance > ₹2.00`), 11-char IFSC check, and standard Indian GST slab enforcement (`0, 0.25, 3, 5, 12, 18, 28%`) |
| URL, `.bank.in`, typosquatting & `upi://pay|collect|mandate` inspection | Python `urllib.parse.urlparse` | Zero network I/O (no SSRF risk); catches homoglyphs/punycode, ASCII lookalikes, `.bank.in` allowlist, shorteners, suspicious TLDs, and AutoPay mandates |
| Live web corroboration | Google Search grounding tool | Sanitized queries; safe `http(s)` links pulled strictly from `grounding_metadata.grounding_chunks`; official URL + unverified phone/UPI/scam cues are never falsely marked `corroborated` |
| QR decoding on screenshots & live camera | Browser `BarcodeDetector` + `jsQR` | Pure client-side decoding across Chrome/Edge/Android/Firefox/Safari before sending decoded payloads to backend rules |

### 3. Security Controls
- **Prompt-injection isolation:** All user text and context are wrapped in `<UNTRUSTED_ARTIFACT>` / `<UNTRUSTED_CONTEXT>` tags; literal closing tags inside input are escaped (`_neutralize_delimiters`).
- **No SSRF:** Submitted URLs are parsed locally and never fetched by the backend.
- **Upload hardening:** Streaming read capped at `MAX_UPLOAD_BYTES` (5 MB), strict MIME allowlist + `ftyp` major-brand checks (rejects `heic`/`avif`/`qt`), **magic-byte header verification**, image decompression-bomb dimension checks + pure-Python EXIF/metadata stripping, WAV/CBR MP3 duration check, and PDF page-count/JavaScript/hidden-URI inspection.
- **Browser security headers:**
  - `Content-Security-Policy` (`default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`)
  - `Strict-Transport-Security` (HTTPS / `X-Forwarded-Proto: https`)
  - `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-origin`
  - `Cache-Control: no-store` on `/api/*` responses
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: no-referrer`
  - `Permissions-Policy: camera=(), microphone=(self), geolocation=()` (enables same-origin voice dictation & recording while blocking camera and geolocation)
- **Rate limiting:** Bounded LRU sliding-window per-IP limiter (`RATE_LIMIT_PER_MINUTE`, default `20`; `UPLOAD_RATE_LIMIT_PER_MINUTE`, default `10`), resolving the rightmost trusted `X-Forwarded-For` hop (`TRUSTED_PROXY_HOPS`, default `1`).
- **Non-root container:** Runs as dedicated `appuser` with `exec uvicorn ... --proxy-headers --forwarded-allow-ips='*'`.
- **Safe logging:** Logs token counts and metadata only — never user payloads, audio, or API keys.

### 4. Voice Phishing (Vishing) & Multimodal Audio Flow
1. **Live Dictate (`Web Speech API`):** Converts spoken Indian languages straight into editable text in the browser before submission.
2. **Record / Upload Audio (`MediaRecorder` / file input):** Captures live audio (up to 90s, max 5 MB) with a **live mic volume meter** (`AudioContext` auto-resumed + `AnalyserNode`), **Stop & Analyze** one-tap submit, MIME/constraint/track-interrupt fallbacks, and **Speakerphone Call vs. Speaking Myself** echo/noise-suppression preset. Accepts **MP3, WAV, M4A, WEBM, OGG, and WhatsApp `.opus`** (normalizes `audio/mp4` → `audio/m4a` for Gemini; returns a clear `415` conversion hint for `.amr`), verifies magic bytes & duration bounds on the backend, runs Stage 1 **`gemini-transcribe-1`** (`v1beta`, `VERBATIM` + diarization + Indian scam custom vocabulary) with Stage 2 **`gemini-helium`** triage (falling back to direct multimodal audio if Stage 1 is unavailable, or deterministic **`partial_fallback`** on the transcript if Stage 2 fails), lets users **edit & re-check** transcripts inline, and runs multilingual + Romanized vishing regex rules on top.
3. **Spoken Readout (`speechSynthesis` + opt-in Gemini TTS):** Reads localized verdict summaries aloud in the matching Indian locale voice, warns if the OS lacks an installed regional voice, and provides an opt-in **AI Voice** button (`POST /api/v1/tts` using `gemini-3.8-flash-lite-tts` on `v1beta`, PII-redacted and capped at `600` chars, returning `audio/wav`).

### 5. Multilingual Localization Architecture (14 Indian Language Modes)
- **Supported modes:** `en`, `hinglish`, `hi`, `mr`, `ta`, `te`, `bn`, `gu`, `kn`, `ml`, `pa`, `or`, `as`, and `ur` (with `dir="rtl"` mirrored onto `<html>`).
- **Frontend (`frontend/src/i18n.ts`, `recoveryGuide.ts`, `utils/languageDetect.ts`):** Full UI translations for `en`, `hinglish`, `hi`, `mr`, `ta`, `te`, and `bn` with a safe English fallback proxy for secondary UI labels on the additional 7 modes. Includes offline Unicode-block script auto-detection (`Switch to हिन्दी?` pill) and localized scenario previews.
- **Backend (`backend/app/i18n.py` & `rules_engine.py`):** Instructs Gemini to respond in the chosen language (plain everyday words) while keeping evidence spans, transcripts, URLs, UPI IDs, phones, GSTINs, and IFSCs verbatim. Includes native-script fallback regexes across all supported scripts plus Romanized Tanglish/Tenglish/Manglish/Benglish/Hinglish phrases.

### 6. PWA, Victim Recovery & Complaint Privacy
- **Installable PWA (`public/manifest.json`, `public/sw.js`):** Caches the static app shell for offline access to the **Recovery Guide**, **14 Verified Bank Helplines**, and **4-Question Quick Check Wizard**. Never caches `/api/*` or `/health`. Registers Android `share_target` prefill (manual Analyze trigger required).
- **Always-available Recovery Guide (`RecoveryGuideModal.tsx`):** Focus-trapped, accessible modal covering the **Golden Hour (0–2 hrs)**, all 5 official Indian escalation portals, **searchable 14 verified banks** + **NPCI DigiSaathi (`14431`)** & UPI app dispute links, RBI's 3-working-day zero-liability policy, a `localStorage`-persisted 7-item boolean evidence checklist, and recovery-scammer warnings.
- **Zero-upload Multi-UTR Builder (`ReportDraftCard.tsx`):** Supports up to 10 local transaction rows (UTR, amount, date/time, bank/UPI app) with automatic loss sum, 12-digit UTR format hints, link defanging toggle (default ON), and optional **Verify GSTIN** link — never transmitted to or logged by the backend.
- **Privacy Mode (`App.tsx`):** Optional **Private Mode (No History)** disables `sessionStorage` scan history; stored history labels redact long digit sequences and UPI IDs.
- **Client-side Alerts & Exports:** Defanged **Copy / Share Family Alert**, Canvas-generated **Alert Poster PNG**, `@media print` **Print / Save PDF**, enriched `.txt` export, and **one-click copyable extracted identifier chips**.
- **Unified Fintech-Shield Theme & Accessible Simple Mode:** Built around a Midnight Teal-Navy (`#061826` → `#0D4B5E`), Ocean Teal (`#084D62` → `#0E7490`), and Royal Sapphire (`#1E40AF` → `#2563EB`) design system with distinct Crimson/Amber/Jade risk semantics. Toggling **Simple Mode** adds `elder-mode` directly on `<html>` (`112.5%` root font scaling, high-contrast muted colors, `48px` tap targets, `3px` focus outlines), declutters the UI, adds a local-only **Trusted Family Contact** (`localStorage`), passes `simple_mode=true` to Gemini for jargon-free 1–2 sentence summaries, and renders a Traffic-Light verdict + slower `0.85x` TTS readout with technical cards tucked behind **"Show technical details"**.
- **Voice-Enabled Sahayak Chatbot (`backend/app/assistant.py`, `VoiceAssistantDrawer.tsx`):** Floating drawer guiding low-tech users before/after fraud and through `1930` / `cybercrime.gov.in` complaint filing using tap-to-speak voice input + spoken replies (`speechSynthesis` + opt-in `gemini-3.8-flash-lite-tts`), strict PII redaction & delimiter escaping, server-allowlisted action buttons (zero hallucinated URLs/numbers), in-memory chat only, and deterministic offline/outage fallback playbooks.
- **Streamlined Verdict UI:** Both the verbose `Decision Trace` panel and the `Agent Think Mode` box (`ThinkingPanel`) have been removed from the UI (both `decision_trace` and `agent_thinking` remain optional API response fields for programmatic auditability and automated testing), keeping focus on scannable KPI tiles, left-accent cards, and immediate safety actions.
