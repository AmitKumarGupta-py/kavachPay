# Architecture — KavachPay AI

KavachPay AI is engineered around a strict **defense-in-depth** split: **Gemini extracts structured evidence**, while **deterministic Python code makes every risk classification, URL/UPI check, GSTIN validation, and arithmetic audit**.

---

## System Overview

```mermaid
flowchart TB
    subgraph Browser["Browser Client (React 18 + TypeScript + Vite)"]
        UI["3-Tab Input UI\n(Text / Screenshot-PDF / Voice-Call Shield)"]
        PS["Offline Pre-Scan\n(URLs, UPI, GSTIN, Cues)"]
        STT["Web Speech API STT\n& MediaRecorder (up to 90s)"]
        TTS["speechSynthesis TTS\n(Read Aloud Verdict)"]
        REC["Victim Recovery Modal\n& Local UTR Report Builder"]
        HIST["Session History\n(sessionStorage, max 6)"]
        UI --> PS
        STT --> UI
    end

    subgraph CloudRun["Google Cloud Run Single Container (Port 8080)"]
        FA["FastAPI Backend\n(non-root appuser)"]
        SPA["Static SPA Serving\n(/app/frontend_dist)"]
        VAL["Input Validators\n(Length, MIME, Magic Bytes)"]
        NORM["Normalizer\n(Unicode/Zero-Width Strip)"]
        RL["Per-IP Rate Limiter"]
        PROMPT["Anti-Injection Prompts\n(UNTRUSTED_ARTIFACT Tags)"]
        GEM["GeminiExtractionService\n(Shared google-genai Client)"]
        GRD["Google Search Grounding\n(TTL Cache, 300s)"]
        RULE["Deterministic Rules Engine\n(UPI, Vishing, URL, GSTIN, Math)"]
        DEC["Decision Builder + i18n\n(en, hi, mr, ta, te, bn)"]

        FA --> SPA
        FA --> RL --> VAL --> NORM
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

If a buffering proxy drops or breaks the SSE transport (non-HTTP network error), the frontend automatically retries against the equivalent non-streaming endpoint (`/api/v1/analyze/text` or `/api/v1/analyze/file`).

---

## Key Design Decisions

### 1. Single-Container Same-Origin Deployment
- Multi-stage [Dockerfile](../Dockerfile): Node 20 builds the React/Vite bundle into `/frontend/dist`, then Python 3.12 serves both `/api/v1/*` + `/health` and the static SPA from one HTTPS origin.
- Eliminates production CORS complexity and ensures `GEMINI_API_KEY` is never exposed to browsers.

### 2. AI Extraction vs. Deterministic Verdict Boundary
| Concern | Handled By | Why |
| :--- | :--- | :--- |
| Reading messy screenshots, PDFs, call audio, code-switched regional text | Gemini (`gemini-4-hydrogen`) | Multimodal & multilingual understanding across English, Hindi, Hinglish, Marathi, Tamil, Telugu, and Bengali |
| Fraud indicator triggering & severity (`high`/`medium`/`low`) | Python `rules_engine.py` | Reproducible, auditable, testable rules (28 `pytest` cases) |
| Final `risk_category` (`HIGH_RISK`, `VERIFY_INDEPENDENTLY`, `SAFE_LOOKING`) | Python `decision_builder.py` | Prevents LLM hallucination or prompt injection from marking a high-risk scam as safe |
| GSTIN format, state code, mod-36 check digit & invoice arithmetic | Python `Decimal` math | Exact arithmetic (`tolerance > ₹2.00`) and standard Indian GST slab enforcement (`0, 0.25, 3, 5, 12, 18, 28%`) |
| URL & `upi://pay` inspection | Python `urllib.parse.urlparse` | Zero network I/O (no SSRF risk); detects homoglyphs/punycode, suspicious TLDs, raw IPs, shorteners, and deceptive debit notes |
| Live web corroboration | Google Search grounding tool | Links pulled strictly from `grounding_metadata.grounding_chunks`; phone-only claims are never falsely marked `corroborated` |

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
1. **Live Dictate (`Web Speech API`):** Converts spoken English/Hindi/Marathi/Tamil/Telugu/Bengali straight into editable text in the browser before submission.
2. **Record / Upload Audio (`MediaRecorder` / file input):** Captures speakerphone audio (up to 90s, max 5 MB) or accepts MP3/WAV/M4A/WEBM/OGG files, verifies magic bytes on the backend, sends bytes directly to Gemini for verbatim `transcript_excerpt` extraction and `vishing_coercion_detected` flagging, then runs deterministic English/Hinglish/Devanagari vishing regex rules on top.
3. **Spoken Readout (`speechSynthesis`):** Reads the localized headline, summary, top flags, and immediate action aloud using a matching Indian locale voice.

### 5. Multilingual Localization Architecture (`en`, `hi`, `mr`, `ta`, `te`, `bn`)
- **Frontend (`frontend/src/i18n.ts` & `frontend/src/data/recoveryGuide.ts`):** Localizes every UI string, scenario card title/badge, tab, button, checklist label, Victim Recovery Guide modal, report-builder fields, and BCP-47 voice locale (`en-IN`, `hi-IN`, `mr-IN`, `ta-IN`, `te-IN`, `bn-IN`). Persisted in `localStorage` and mirrored to `<html lang>`.
- **Backend (`backend/app/i18n.py`):** Instructs Gemini to write `input_summary` and `uncertainties` in the selected language while keeping verbatim evidence spans, transcripts, URLs, UPI IDs, phone numbers, and GSTINs untouched. Deterministic rule titles/explanations, safe signals, recommended actions, 1930 report draft labels, fallback notices, and disclaimer are translated server-side.

### 6. Client-Only Victim Recovery & Complaint Privacy
- **Always-available Recovery Guide (`RecoveryGuideModal.tsx`):** Reachable from the header, `HIGH_RISK` verdict banner, report draft card, and footer without requiring a prior scan. Guides victims through the **Golden Hour (0–2 hrs)**, all 5 official Indian escalation portals (`1930`, `cybercrime.gov.in`, `npci.org.in`, `Chakshu`, `cms.rbi.org.in`), RBI's 3-working-day zero-liability policy, a 7-item evidence checklist, and recovery-scammer warnings.
- **Zero-upload UTR Builder (`ReportDraftCard.tsx`):** Optional victim transaction fields (12-digit UTR, amount lost in ₹, date/time, bank/UPI app) are formatted strictly in browser memory and merged into the copyable draft — they are **never** transmitted to or logged by the backend.
- **Streamlined Verdict UI:** The verbose `Decision Trace` panel has been removed from the UI in favor of scannable left-accent indicator cards, semantically tinted KPI tiles, and the collapsible live **Agent Think Mode** panel, while `decision_trace` remains in the API JSON payload for programmatic auditability.
