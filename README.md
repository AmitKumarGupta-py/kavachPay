# KavachPay AI — UPI, Phishing, Voice & Invoice Scam Shield

[![Live Demo](https://img.shields.io/badge/Live%20Demo-aikavachpay.cloud.run-0f172a?style=flat-square&logo=googlecloud)](https://aikavachpay.cloud.run)
[![Gemini](https://img.shields.io/badge/Powered%20by-Gemini%20(gemini--4--hydrogen)-4285F4?style=flat-square&logo=googlegemini)](https://ai.google.dev/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI%20%2B%20Python%203.12-009688?style=flat-square&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript%20%2B%20Vite-61DAFB?style=flat-square&logo=react)](https://react.dev/)
[![Languages](https://img.shields.io/badge/Languages-14%20Indian%20Modes-6366f1?style=flat-square)](#multilingual-support-14-indian-modes)
[![Tests](https://img.shields.io/badge/pytest-44%20passed-16a34a?style=flat-square)](#3-run-backend-tests)
[![PWA](https://img.shields.io/badge/PWA-Installable%20%2B%20Offline%20Guide-0ea5e9?style=flat-square)](#key-features)

**KavachPay AI** is a full-stack, multilingual, voice-interactive Indian financial fraud and risk triage web application. It combines **Gemini (`gemini-helium`)**, dedicated **`gemini-transcribe-1`** speech-to-text with speaker diarization (`v1beta`), and **`gemini-3.8-flash-lite-tts`** (`v1beta`) via the official `google-genai` SDK with a **deterministic Python fraud & GSTIN/invoice arithmetic audit engine**, optional **Google Search grounding**, and a single-container React + FastAPI deployment on **Google Cloud Run**.

**Live App:** [https://aikavachpay.cloud.run](https://aikavachpay.cloud.run)

> **Safety Boundary:** KavachPay AI is a heuristic fraud-triage decision-support tool — **not** a calibrated fraud probability or legal determination. It never initiates, blocks, or reverses payments, never fetches user-submitted URLs on the backend, and keeps `GEMINI_API_KEY` strictly server-side.

---

## Screenshots

### Home Overview & 1-Click Indian Scam Scenarios
![KavachPay AI home overview with live AI Shield Online status, 1930 helpline button, and 5 scenario cards](docs/screenshots/01-home-overview.jpg)

### Screenshot & PDF Upload Triage
![Uploading a suspicious SMS screenshot with live preview and quick context chips](docs/screenshots/02-screenshot-upload.png)

### Interactive Verdict Cockpit (HIGH_RISK)
![HIGH_RISK verdict cockpit with Read Aloud, Family Alert copy, 1930 quick-dial, signal breakdown, recent scans, and severity filters](docs/screenshots/03-high-risk-verdict.png)

### Voice / Call Shield (Vishing Detection)
![Voice / Call Shield tab supporting live recording, call audio uploads, and voice-phishing context chips](docs/screenshots/04-voice-call-shield.png)

### Ready-to-Use 1930 Incident Reporting Draft
![Structured Incident Reporting Draft for National Cybercrime Helpline 1930, cybercrime.gov.in, and Chakshu](docs/screenshots/05-incident-report-draft.png)

### Victim Recovery Guide (India) Modal
![Multilingual Victim Recovery Guide modal showing Golden Hour 0-2 hour steps, Call 1930 Now, and all 5 official Indian reporting portals](docs/screenshots/06-victim-recovery-guide.png)

---

## Key Features

- **Multimodal Scam Triage (3 Input Tabs + Window Drag-and-Drop)**
  - **Text / URL / UPI:** Paste suspicious SMS, WhatsApp forwards, phishing links, `upi://pay` / `collect` / `mandate` deep links, or invoice text — with instant offline client-side pre-scanning (URLs, UPI handles, GSTINs, regional/English scam cues) and **input script auto-detection** (*"Switch to हिन्दी?"* pill).
  - **Screenshot / PDF:** Drag-and-drop (anywhere on the window), click, or `Ctrl+V` clipboard paste for PNG, JPEG, WEBP, and PDF files (up to 5 MB, magic-byte verified, image dimensions checked, pure-Python EXIF/metadata stripping, PDF page-count/JavaScript/hidden `/URI` inspection). Includes **universal offline QR code decoding** (`BarcodeDetector` + `jsQR` fallback for Firefox/Safari), a **Safe Camera QR Inspector** (never opens or pays links), and a visual **UPI Payment / AutoPay Mandate Preview Card**.
  - **Voice / Call Shield (Vishing):** Live microphone dictation (`Web Speech API` with auto-restart across pauses, duplicate guard, and 1-click fallback to audio recording), live recording (`MediaRecorder`, up to 90s) with a **live mic volume meter**, **Stop & Analyze**, constraint/MIME fallbacks, and **Speakerphone Call vs. Speaking Myself** preset, or call/WhatsApp audio upload (`MP3`, `WAV`, `M4A`, `WEBM`, `OGG`, **`OPUS`**, up to 5 MB; `.amr` returns a clear 415 conversion hint). Stage 1 uses **`gemini-transcribe-1`** (`v1beta`, `VERBATIM` + diarization + Indian scam custom vocabulary) with Stage 2 **`gemini-helium`** triage and deterministic **`partial_fallback`** if Stage 2 fails. Labels **`Caller:` / `Victim:` / `Speaker 1:` / `Speaker 2:`** turns in `transcript_excerpt`, which you can **edit & re-check** inline.
- **Voice-Interactive Readout (Browser + Optional Gemini AI Voice)**
  - One-click **Read Aloud / Stop Voice** (`speechSynthesis`), missing-voice warning when a browser lacks a regional voice, plus an opt-in **AI Voice** button (`POST /api/v1/tts` via `gemini-3.8-flash-lite-tts` on `v1beta`, PII-redacted, max 600 chars) and optional **Speak verdict aloud** toggle with public/call privacy caution.
- **Explicit Manual Trigger**
  - Clicking a scenario card (with localized previews for `hinglish`, `hi`, `mr`, `ta`, `te`, and `bn`) only loads the sample input — analysis **never** auto-runs until you explicitly press **Analyze Risk** (or `Ctrl+Enter` inside the text area).
- **Deterministic Rules + GSTIN / IFSC / Invoice Audit Engine**
  - Python independently verifies UPI PIN-to-receive traps, OTP/CVV/password prompts (ignoring legitimate bank security warnings), remote-access apps (`AnyDesk`, `TeamViewer`, `QuickSupport`, `RustDesk`), unofficial `.apk` & lure attachments (`.pdf.apk`, `.zip`, `.html`, `.vcf`, `.exe`), `upi://pay`/`collect`/`mandate` (AutoPay) deep links, ASCII typosquatting & homoglyph/lookalike domains, RBI **`.bank.in`** official domain allowlist, TRAI DLT promo (`-P`) headers & personal 10-digit numbers sending bank/KYC alerts, vendor bank-account-change (BEC) requests, fake payment screenshot reminders, investment/prepaid task scams, PDF active scripts, 11-char IFSC format, 15-char GSTIN state code + mod-36 check digit, GST slab validity, and `Decimal` invoice arithmetic (tolerance `> ₹2.00`).
- **Streaming Triage Pipeline (SSE)**
  - Runs Server-Sent Events (`/api/v1/analyze/*/stream`) with live stage progress, non-streaming fallback only before stream progress starts (avoiding duplicate quota burn), animated pipeline stepper, cancel button, and elapsed timer. (The API still optionally returns `agent_thinking` / SSE `thinking` events for programmatic consumers; the frontend no longer shows the Agent Think Mode box to keep the UI calm and uncluttered.)
- **Controlled Google Search Grounding**
  - Optional live verification via `google-genai` Google Search tool with sanitized queries; citation links are extracted strictly from `grounding_metadata.grounding_chunks`, validated for safe `http(s)` URLs, shown with their **real hostname + Official/External badge**, cached with TTL (300s), and never falsely mark official URL + unverified phone/UPI/scam cues as `corroborated`.
- **Interactive Verdict Cockpit, Elder Mode & Reporting**
  - Clean scannable layout with KPI tiles, left-accent severity cards, clickable **"Why"** trigger chips, **inline highlighted evidence** (message + editable call transcript), **one-click copyable extracted identifiers** (defanged URLs, UPI IDs, phones, GSTINs, IFSCs, SMS headers), severity filters (`All`, `High`, `Medium`, `Low`), **Interactive Safety Checklist** (`X/Y done`), **Recent Scans** strip (`sessionStorage`, up to 6 scans) with **Private Mode (No History)** toggle and digit redaction.
  - **Simple / Elder Mode (Full Overhaul):** Applies real root-level scaling (`html.elder-mode` at `112.5%` font size), higher-contrast slate/ink colors, `48px` minimum tap targets, and `3px` focus outlines. Declutters the screen (hides `SampleBar`, `Quick Check`, `Recent Scans`, `Pre-Scan` badges, optional context fields, and advanced toggles), adds a **local-only Trusted Family Contact** (`Call <Name>` / `Warn on WhatsApp`, stored solely in `localStorage`), requests plain-language jargon-free summaries via backend `simple_mode=true`, renders a **Traffic-Light Verdict + 3-Icon "Do NOT Do This" strip + slower `0.85x` Voice Readout**, and keeps all technical cards behind a single **"Show technical details"** toggle.
  - **Family Warning & Exports:** **Copy Family Alert** & native mobile **Share Alert** (defanged URLs), **Alert Poster PNG** (Canvas-generated shareable card for WhatsApp groups), **Print / Save PDF Evidence Packet**, and enriched **Export `.txt`**.
  - **Multi-Transaction 1930 Complaint Builder:** Inside the Incident Reporting Draft card, expand **"Add Transaction Details"** to add up to 10 UTR/amount/date/bank rows with automatic **Total Reported Loss** sum strictly inside your browser (never sent to any server), a **Defang links** toggle (default ON), and direct links to **`cybercrime.gov.in`**, **NPCI UPI Dispute (`npci.org.in`)**, **Chakshu (`sancharsaathi.gov.in/sfc/`)**, **RBI Ombudsman (`cms.rbi.org.in`)**, and **Verify GSTIN (`services.gst.gov.in/services/searchtp`)**.
- **Built-In "Already Scammed?" Victim Recovery Guide, Sahayak Voice Chatbot & Offline Quick Check**
  - **KavachPay Sahayak (Voice-Enabled Multilingual Assistant):** Floating bottom-right drawer (`Ask Sahayak`) with **1-tap language pills (`English`, `हिन्दी`, `मराठी`, `தமிழ்`, `తెలుగు`, `ਪੰਜਾਬੀ`)** plus Hinglish & all 14 app modes, helping non-tech users **before paying** or **after fraud** using **tap-to-speak voice input** (synced to each language's `en-IN`/`hi-IN`/`mr-IN`/`ta-IN`/`te-IN`/`pa-IN` locale, auto-restarting across pauses), **auto-preferring server `AI Voice` (`gemini-3.8-flash-lite-tts`)** when the browser lacks a regional OS voice, localized action buttons, copyable `1930` / `cybercrime.gov.in` complaint drafts, and offline/outage native-language playbooks (`POST /api/v1/assistant/chat`).
  - Accessible anytime (even offline via PWA app-shell cache) from the header, `HIGH_RISK` verdict banner, report draft card, and footer.
  - Covers **Golden Hour (0–2 hrs)** immediate actions + 1-click `Call 1930 Now`, **5 official reporting portals**, a **searchable directory of 14 verified Indian banks' 24×7 toll-free fraud helplines** (`.bank.in` links) + **NPCI DigiSaathi (`14431 / 1800-891-3333`)** & PhonePe/Paytm/GPay dispute links, **RBI 3-working-day Zero-Liability** guidance, a persisted **7-item evidence checklist** (`X/7 ready`), focus-trapped modal accessibility, and a **Beware of Recovery Scammers** warning.
  - **Offline Quick Check Wizard & 60s Scam Flashcards:** 4-question instant red-flag check plus 5 bite-sized Indian scam flashcards with zero network dependency.
- **Installable PWA + Android Share Target**
  - Web app manifest (`manifest.json`), service worker (`sw.js`) caching only the static shell (never `/api/*` or `/health`), and Android `share_target` prefill (still requiring an explicit **Analyze Risk** click).
- **Graceful Partial Fallback**
  - If Gemini is temporarily unavailable or rate-limited (`HTTP 429` / `RESOURCE_EXHAUSTED`), text analysis automatically degrades to `status: "partial_fallback"` using deterministic rules, URL/UPI parser, and GSTIN/IFSC checks.

---

## Multilingual Support (14 Indian Modes)

A persistent header language switcher (stored in `localStorage` and mirrored to `<html lang>` and `<html dir>`) updates UI copy, Gemini summaries/uncertainties, deterministic rule titles/explanations, safe signals, recommended actions, 1930 report draft labels, speech-to-text dictation, and TTS readout — while keeping quoted evidence spans, transcripts, URLs, UPI IDs, phone numbers, GSTINs, and IFSC codes **verbatim**.

| Code | Language | Native Name | Voice Locale (STT / TTS) | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `en` | English (India) | English | `en-IN` | Default |
| `hinglish` | Hinglish (Simple) | Hinglish | `en-IN` (AI Voice: `hi`) | Friendly Hindi in Latin script |
| `hi` | Hindi | हिन्दी | `hi-IN` | Full UI + regex fallback + sample previews |
| `mr` | Marathi | मराठी | `mr-IN` | Full UI + regex fallback + sample previews |
| `ta` | Tamil | தமிழ் | `ta-IN` | Full UI + regex fallback + sample previews |
| `te` | Telugu | తెలుగు | `te-IN` | Full UI + regex fallback + sample previews |
| `bn` | Bengali | বাংলা | `bn-IN` | Full UI + regex fallback + sample previews |
| `gu` | Gujarati | ગુજરાતી | `gu-IN` | Verdict/disclaimer + script detect + regex fallback* |
| `kn` | Kannada | ಕನ್ನಡ | `kn-IN` | Verdict/disclaimer + script detect + regex fallback* |
| `ml` | Malayalam | മലയാളം | `ml-IN` | Verdict/disclaimer + script detect + regex fallback* |
| `pa` | Punjabi | ਪੰਜਾਬੀ | `pa-IN` | Verdict/disclaimer + script detect + regex fallback* |
| `or` | Odia | ଓଡ଼ିଆ | `or-IN` | Verdict/disclaimer + script detect + regex fallback* |
| `as` | Assamese | অসমীয়া | `as-IN` | Verdict/disclaimer + script detect + regex fallback* |
| `ur` | Urdu | اردو | `ur-IN` | **RTL layout (`dir="rtl"`)** + verdict/disclaimer + regex fallback* |

*\*Secondary UI labels cleanly fall back to English via proxy lookup while Gemini summaries, verdict labels, disclaimers, script detection, and fallback regexes operate in the selected language. Deterministic rules also detect Romanized regional phrasing (Hinglish, Manglish/Marathi, Tanglish, Tenglish, Benglish).*

---

## Architecture Overview

```mermaid
flowchart LR
    U["Browser PWA (React 18 + Vite + TS)"] -->|"HTTPS Same-Origin\n/api/v1/* & /health*"| F["FastAPI (Python 3.12)\nCloud Run Container"]
    U -.->|"Offline Tools\njsQR, Pre-Scan, Quick Check"| U
    F --> V["Input & Media Validators\nMagic Bytes, EXIF Strip, PDF Audit"]
    V --> G["Gemini Extraction & TTS\n(google-genai, SSE Thinking, v1beta TTS)"]
    G --> R["Deterministic Python Rules\nUPI/Mandate, URL, DLT, BEC, GSTIN/IFSC"]
    G --> S["Optional Google Search\nGrounding (TTL Cache)"]
    R --> D["Decision Builder + i18n\n(14 Indian Language Modes)"]
    S --> D
    D --> U
```

For full architecture diagrams, security controls, and pipeline details, see **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

---

## Documentation

| Document | Contents |
| :--- | :--- |
| **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** | System diagrams, AI vs. deterministic boundary, SSE flow, voice pipeline, multilingual design, and security controls |
| **[docs/API.md](docs/API.md)** | Full REST & SSE endpoint reference, request/response schemas, supported languages & file types, `curl` examples |
| **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)** | Cloud Run Dockerfile build, `.dockerignore`/`.gitignore` pitfalls, Artifact Registry attestation note, Secret Manager setup, and Git trigger guide |
| **[docs/VICTIM_RECOVERY_GUIDE.md](docs/VICTIM_RECOVERY_GUIDE.md)** | Golden Hour steps, `1930`/`cybercrime.gov.in`/`npci.org.in`/`cms.rbi.org.in`/`Chakshu`, RBI 3-day policy, evidence checklist, and recovery-scam warning |

---

## Project Structure

```text
GeminiSprint/
├── .github/workflows/ci.yml    # GitHub Actions CI (backend pytest + frontend build)
├── Dockerfile                  # Multi-stage Node 20 + Python 3.12 non-root container (copies public/)
├── .dockerignore               # Recursive ignores (excludes node_modules, .venv, docs, .env*)
├── .gitignore                  # Excludes dependencies, build outputs, caches, secrets
├── README.md
├── docs/
│   ├── ARCHITECTURE.md
│   ├── API.md
│   ├── DEPLOYMENT.md
│   ├── VICTIM_RECOVERY_GUIDE.md
│   └── screenshots/            # Live UI screenshots embedded in README
├── backend/
│   ├── requirements.txt
│   ├── requirements-dev.txt
│   ├── app/
│   │   ├── main.py             # FastAPI routes, /api/v1/tts, SSE, CSP/HSTS, bounded rate limiter, SPA
│   │   ├── config.py           # Pydantic settings (models, media limits, proxy hops, HSTS)
│   │   ├── schemas.py          # Strict Pydantic v2 I/O, ExtractedArtifacts, TtsRequest
│   │   ├── validators.py       # Magic bytes, ftyp brands, EXIF strip, WAV/MP3 duration, PDF audit
│   │   ├── normalizer.py       # Unicode/zero-width normalization & PII redaction helpers
│   │   ├── prompts.py          # Anti-injection prompts + Caller/Victim diarization & BEC/screenshot cues
│   │   ├── gemini_client.py    # Shared client, HttpOptions timeout, bounded pool, SSE, v1beta TTS
│   │   ├── grounding.py        # Sanitized Google Search grounding with URI validation & TTL cache
│   │   ├── rules_engine.py     # Fraud, vishing, UPI/mandate, .bank.in, DLT, BEC, GSTIN/IFSC, 14-lang regex
│   │   ├── decision_builder.py # Category derivation, merged artifacts, detected_language, 1930 draft
│   │   ├── i18n.py             # Backend localization for 14 Indian language modes
│   │   └── logging_config.py   # Structured JSON logging with automatic PII redaction
│   └── tests/
│       ├── test_api.py         # Endpoint, SSE, Opus/AMR 415, two-stage audio, TTS, CSP/HSTS, XFF tests
│       └── test_rules_engine.py # Rules, .bank.in, typosquats, BEC, DLT, IFSC, 14-lang & media tests
└── frontend/
    ├── package.json            # React 18, Vite, Tailwind, lucide-react, jsqr
    ├── vite.config.ts          # Dev proxy targeting http://127.0.0.1:8080
    ├── tailwind.config.js
    ├── public/
    │   ├── manifest.json       # PWA manifest + Android share_target
    │   ├── sw.js               # App-shell offline service worker (never caches /api/*)
    │   └── icon.svg            # App icon
    └── src/
        ├── main.tsx            # ErrorBoundary wrapper + service worker registration
        ├── App.tsx             # State, Elder Mode, Privacy Mode, global drag-drop, share_target, RTL dir
        ├── api.ts              # Fetch, SSE stream client (no mid-stream double-bill), /api/v1/tts
        ├── i18n.ts             # 14 language modes & fallback proxy lookup
        ├── types.ts
        ├── utils/
        │   ├── urlSafety.ts        # Safe URL parser, .bank.in check, defang helpers, history redaction
        │   ├── qrDecoder.ts        # BarcodeDetector + jsQR universal offline QR decoder
        │   ├── upiParser.ts        # upi://pay, collect & mandate parser
        │   ├── languageDetect.ts   # Unicode-block Indian script detector
        │   ├── trustedContact.ts   # Local-only family Call/WhatsApp contact helper (Simple Mode)
        │   └── alertPoster.ts      # Canvas PNG Family Scam-Alert poster generator
        ├── data/
        │   ├── samples.ts          # 5 scenarios with localized previews (hinglish, hi, mr, ta, te, bn)
        │   ├── recoveryGuide.ts    # Multilingual Victim Recovery Guide & portal copy
        │   ├── bankHelplines.ts    # 14 verified bank fraud helplines + DigiSaathi/UPI app disputes
        │   └── scamFlashcards.ts   # 5 bite-sized Indian scam awareness flashcards
        └── components/
            ├── HeaderBanner.tsx        # Midnight teal-navy header, /health status, 14-lang selector, Simple Mode, 1930
            ├── SampleBar.tsx           # 5 localized scenario loader cards (manual analyze trigger; hidden in Simple Mode)
            ├── InputPanel.tsx          # Text/File/Voice tabs, QR preview, resilient mic/dictation, Opus, lang detect
            ├── ResultDashboard.tsx     # Standard + Simple Mode traffic-light verdict, TTS + AI Voice, Poster PNG, transcript
            ├── ReportDraftCard.tsx     # Multi-UTR 1930 builder, defang toggle, GSTIN verify & portal links
            ├── RecoveryGuideModal.tsx  # Focus-trapped guide, searchable 14 banks, persisted 7-item checklist
            ├── QuickWizardModal.tsx    # Offline 4-question check + 60s scam flashcards
            ├── CameraQrModal.tsx       # Safe live camera QR inspector (jsQR)
            ├── VoiceAssistantDrawer.tsx # Voice-enabled Sahayak before/after-fraud & complaint chatbot
            └── ErrorBoundary.tsx       # Crash fallback preserving 1930 & cybercrime.gov.in access
```

---

## Local Development

### 1. Backend (FastAPI on port `8080`)

**Windows PowerShell:**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:GEMINI_API_KEY="your_api_key_here"
uvicorn app.main:app --host 127.0.0.1 --port 8080 --reload
```

**macOS / Linux:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
GEMINI_API_KEY=your_api_key_here uvicorn app.main:app --host 127.0.0.1 --port 8080 --reload
```

### 2. Frontend (Vite on port `5173`)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api` and `/health` requests to `http://127.0.0.1:8080`. (If the backend is not running on port `8080`, Vite will log `ECONNREFUSED` proxy errors and the header badge will display **Backend Offline**.)

### 3. Run Backend Tests
```bash
cd backend
pip install -r requirements-dev.txt
pytest -v
```
All **51 unit and API tests** run with mocked Gemini calls (zero live API quota used).

### 4. Production Frontend Build Check
```bash
cd frontend
npm run build
```

---

## Deploy to Google Cloud Run

Full step-by-step instructions (including Git triggers, Secret Manager, and Artifact Registry attestation troubleshooting) are in **[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)**.

Quick deploy with Secret Manager:
```bash
gcloud run deploy geminisprint \
  --source . \
  --region europe-west1 \
  --port 8080 \
  --allow-unauthenticated \
  --set-env-vars="GEMINI_MODEL=gemini-helium,GEMINI_TRANSCRIBE_MODEL=gemini-transcribe-1" \
  --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest"
```

Verify deployment:
```bash
curl https://<your-cloud-run-url>/health
# {"status":"ok","model":"gemini-helium","transcribe_model":"gemini-transcribe-1","api_key_configured":true,"tts_available":true,"max_text_chars":12000,"max_upload_bytes":5242880,"max_audio_duration_seconds":300}
```
