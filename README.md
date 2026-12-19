# KavachPay AI — UPI, Phishing, Voice & Invoice Scam Shield

[![Live Demo](https://img.shields.io/badge/Live%20Demo-aikavachpay.cloud.run-0f172a?style=flat-square&logo=googlecloud)](https://aikavachpay.cloud.run)
[![Gemini](https://img.shields.io/badge/Powered%20by-Gemini%20(gemini--4--hydrogen)-4285F4?style=flat-square&logo=googlegemini)](https://ai.google.dev/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI%20%2B%20Python%203.12-009688?style=flat-square&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript%20%2B%20Vite-61DAFB?style=flat-square&logo=react)](https://react.dev/)
[![Languages](https://img.shields.io/badge/Languages-6%20Indian%20Languages-6366f1?style=flat-square)](#multilingual-support-6-indian-languages)
[![Tests](https://img.shields.io/badge/pytest-38%20passed-16a34a?style=flat-square)](#3-run-backend-tests)

**KavachPay AI** is a full-stack, multilingual, voice-interactive Indian financial fraud and risk triage web application. It combines **Gemini (`gemini-4-hydrogen`)** via the official `google-genai` SDK with a **deterministic Python fraud & GSTIN/invoice arithmetic audit engine**, optional **Google Search grounding**, and a single-container React + FastAPI deployment on **Google Cloud Run**.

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

- **Multimodal Scam Triage (3 Input Tabs)**
  - **Text / URL / UPI:** Paste suspicious SMS, WhatsApp forwards, phishing links, `upi://pay` deep links, or invoice text — with instant offline client-side pre-scanning (URLs, UPI handles, GSTINs, urgency/PIN/OTP cues).
  - **Screenshot / PDF:** Drag-and-drop, click, or `Ctrl+V` clipboard paste for PNG, JPEG, WEBP, and PDF files (up to 5 MB, magic-byte verified, image dimensions checked, EXIF/metadata stripped, PDF page count/JavaScript/hidden URI annotations audited, and browser-side offline QR code decoding where supported).
  - **Voice / Call Shield (Vishing):** Live microphone dictation (`Web Speech API`), live speakerphone recording (`MediaRecorder`, up to 90s), or call-audio file upload (`MP3`, `WAV`, `M4A`, `WEBM`, `OGG`, up to 5 MB). Detects Indian voice-phishing scripts such as *"Digital Arrest"*, CBI/ED/Mumbai Police/Customs/TRAI impersonation, *"do not disconnect / don't tell family"*, IVR *"Press 1"* threats, and *"transfer to safe/RBI account"* traps.
- **Voice-Interactive Readout**
  - One-click **Read Aloud / Stop Voice** (`speechSynthesis`) plus an optional **Speak verdict aloud** toggle for hands-free and elder-friendly triage, automatically matching the active language voice.
- **Explicit Manual Trigger**
  - Clicking a scenario card only loads the sample input — analysis **never** auto-runs until you explicitly press **Analyze Risk** (or `Ctrl+Enter` inside the text area).
- **Deterministic Rules + GSTIN / Invoice Audit Engine**
  - Python independently verifies UPI PIN-to-receive traps, OTP/CVV/password prompts (ignoring legitimate bank security warnings), remote-access apps (`AnyDesk`, `TeamViewer`, `QuickSupport`, `RustDesk`), unofficial `.apk` links, `upi://pay`/`collect`/`mandate` (AutoPay) deep links, ASCII typosquatting & homoglyph/lookalike domains, RBI `.bank.in` official domain allowlist, investment/task scams, PDF active scripts, 15-character GSTIN state code + mod-36 check digit, GST slab validity, and `Decimal` invoice arithmetic (tolerance `> ₹2.00`).
- **Live Gemini Thinking Stream (SSE)**
  - Streams Gemini thought summaries in real time via Server-Sent Events (`/api/v1/analyze/*/stream`) with a non-streaming fallback if a proxy buffers SSE, paired with an animated pipeline stepper, cancel button, and elapsed timer.
- **Controlled Google Search Grounding**
  - Optional live verification via `google-genai` Google Search tool; citation links are extracted strictly from `grounding_metadata.grounding_chunks`, cached with TTL, and never falsify corroboration for phone-only claims.
- **Interactive Verdict Cockpit & Reporting**
  - Clean, scannable layout with semantically tinted KPI breakdown tiles, left-accent severity indicator cards (`border-l-4`), clickable **"Why"** trigger chips, and **inline highlighted evidence** (in both submitted text and extracted call audio transcripts) that scroll directly to the matching rule card.
  - Severity filter pills (`All`, `High`, `Medium`, `Low`), **Interactive Safety Checklist** (`X/Y done`), **Recent Scans** strip (`sessionStorage`, up to 6 scans), **Copy Family Alert**, and **Export `.txt`**.
  - **Submission-Ready 1930 Complaint Builder:** Inside the Incident Reporting Draft card, expand **"Add Transaction Details"** to merge your **12-digit UTR / Ref No.**, **Amount Lost (₹)**, **Date & Time**, and **Your Bank / UPI App** strictly inside your browser (never sent to any server), with direct links to **`cybercrime.gov.in`**, **NPCI UPI Dispute (`npci.org.in`)**, **Chakshu (`sancharsaathi.gov.in/sfc/`)**, and **RBI Ombudsman (`cms.rbi.org.in`)**.
- **Built-In "Already Scammed?" Victim Recovery Guide (India)**
  - Accessible anytime (even before running a scan) from the header, `HIGH_RISK` verdict banner, report draft card, and footer — localized in all 6 languages.
  - Covers **Golden Hour (0–2 hrs)** immediate actions + 1-click `Call 1930 Now`, all 5 official reporting/escalation portals, **RBI 3-working-day Zero-Liability** guidance (including OTP/PIN nuance & Cyber Cell release orders), an interactive **7-item evidence checklist** (`X/7 ready`), and a **Beware of Recovery Scammers** warning.
- **Graceful Partial Fallback**
  - If Gemini is temporarily unavailable or rate-limited (`HTTP 429`), text analysis automatically returns `status: "partial_fallback"` using the deterministic rules, URL parser, and GSTIN checks.

---

## Multilingual Support (6 Indian Languages)

A persistent header language switcher (stored in `localStorage` and mirrored to `<html lang>`) updates UI copy, Gemini summaries/uncertainties, deterministic rule titles/explanations, safe signals, recommended actions, 1930 report draft labels, speech-to-text dictation, and spoken TTS readout — while keeping quoted evidence spans, transcripts, URLs, UPI IDs, phone numbers, and GSTINs **verbatim**.

| Code | Language | Native Name | Voice Locale (STT / TTS) |
| :--- | :--- | :--- | :--- |
| `en` | English (India) | English | `en-IN` |
| `hi` | Hindi | हिन्दी | `hi-IN` |
| `mr` | Marathi | मराठी | `mr-IN` |
| `ta` | Tamil | தமிழ் | `ta-IN` |
| `te` | Telugu | తెలుగు | `te-IN` |
| `bn` | Bengali | বাংলা | `bn-IN` |

The backend also includes Devanagari (`hi`/`mr`) deterministic fallback regex patterns for PIN-to-receive traps, OTP prompts, account-block urgency, and *Digital Arrest* vishing phrases.

---

## Architecture Overview

```mermaid
flowchart LR
    U["Browser (React 18 + Vite + TS)"] -->|"HTTPS Same-Origin\n/api/v1/* & /health"| F["FastAPI (Python 3.12)\nCloud Run Container"]
    U -.->|"Local Voice APIs\nSTT / MediaRecorder / TTS"| U
    F --> V["Input Validators\nSize, MIME & Magic Bytes"]
    V --> G["Gemini Extraction\n(google-genai, SSE Thinking)"]
    G --> R["Deterministic Python\nRules, URL/UPI & GSTIN Audit"]
    G --> S["Optional Google Search\nGrounding (TTL Cache)"]
    R --> D["Decision Builder + i18n\n(en, hi, mr, ta, te, bn)"]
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
├── Dockerfile                  # Multi-stage Node 20 + Python 3.12 non-root container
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
│   │   ├── main.py             # FastAPI routes, SSE streaming, security headers, SPA serving
│   │   ├── config.py           # Pydantic settings (GEMINI_API_KEY, GEMINI_MODEL, limits)
│   │   ├── schemas.py          # Strict Pydantic v2 I/O and extraction schemas
│   │   ├── validators.py       # Text length, file size, MIME & magic-byte validation
│   │   ├── normalizer.py       # Unicode/zero-width normalization & PII redaction helpers
│   │   ├── prompts.py          # Anti-injection <UNTRUSTED_*> extraction prompts
│   │   ├── gemini_client.py    # Shared google-genai client, retries, timeout & live thinking
│   │   ├── grounding.py        # Controlled Google Search grounding with TTL cache
│   │   ├── rules_engine.py     # Deterministic fraud, vishing, URL/UPI & GSTIN/math rules
│   │   ├── decision_builder.py # Category derivation, actions, 1930 draft & trace builder
│   │   ├── i18n.py             # Backend translations for en, hi, mr, ta, te, bn
│   │   └── logging_config.py   # Structured logging without user secrets
│   └── tests/
│       ├── test_api.py         # Endpoint, SSE, audio upload, grounding & i18n tests
│       └── test_rules_engine.py # Rules, GSTIN checksum, vishing & Devanagari tests
└── frontend/
    ├── package.json
    ├── vite.config.ts          # Dev proxy targeting http://127.0.0.1:8080
    ├── tailwind.config.js
    └── src/
        ├── App.tsx             # State, SSE flow, session scan history, stepper, language
        ├── api.ts              # Fetch & SSE stream client with fallback
        ├── i18n.ts             # Frontend translations & BCP-47 locale map (6 languages)
        ├── types.ts
        ├── data/
        │   ├── samples.ts          # 5 curated Indian scam, vishing & safe control scenarios
        │   └── recoveryGuide.ts    # Multilingual Victim Recovery Guide & portal data
        └── components/
            ├── HeaderBanner.tsx        # Live /health status, language dropdown, Already Scammed? & 1930 buttons
            ├── SampleBar.tsx           # 5 scenario loader cards (manual analyze trigger)
            ├── InputPanel.tsx          # Text, Screenshot/PDF & Voice/Call Shield tabs
            ├── ResultDashboard.tsx     # Verdict hero, TTS, highlights, KPI tiles, filters, checklist
            ├── ReportDraftCard.tsx     # 1930 draft + local UTR/amount/date/bank builder & portal links
            ├── RecoveryGuideModal.tsx  # Multilingual Golden Hour, RBI rules & evidence checklist modal
            └── ThinkingPanel.tsx       # Live Gemini reasoning viewer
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
All **38 unit and API tests** run with mocked Gemini calls (zero live API quota used).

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
  --set-env-vars="GEMINI_MODEL=gemini-4-hydrogen" \
  --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest"
```

Verify deployment:
```bash
curl https://<your-cloud-run-url>/health
# {"status":"ok","model":"gemini-4-hydrogen","api_key_configured":true}
```
