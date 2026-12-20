# Deployment Guide — Google Cloud Run

KavachPay AI deploys as a single non-root container image built from the repository root [Dockerfile](../Dockerfile).

---

## Environment Variables

| Variable | Default | Required | Purpose |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | `""` | **Yes** | Server-only Gemini API key (store in Secret Manager) |
| `GEMINI_MODEL` | `gemini-helium` | No | Active Gemini extraction/grounding model ID |
| `GEMINI_TRANSCRIBE_MODEL` | `gemini-transcribe-1` | No | Dedicated Gemini STT model ID (`v1beta`, diarization + verbatim) |
| `GEMINI_TTS_MODEL` | `gemini-3.8-flash-lite-tts` | No | Optional Gemini TTS model ID (`v1beta`) for `/api/v1/tts` |
| `TTS_MAX_CHARS` | `600` | No | Max characters sent to `/api/v1/tts` |
| `MAX_UPLOAD_BYTES` | `5242880` (5 MB) | No | Max screenshot/PDF/audio upload size |
| `MAX_TEXT_CHARS` | `12000` | No | Max text/context length |
| `MAX_AUDIO_DURATION_SECONDS` | `300` | No | Approx max WAV/CBR MP3 duration |
| `MAX_PDF_PAGES` | `20` | No | Max PDF page count |
| `MAX_IMAGE_PIXELS` | `25000000` | No | Max decoded image pixel count |
| `MAX_IMAGE_DIMENSION` | `10000` | No | Max single image width/height (px) |
| `REQUEST_TIMEOUT_SECONDS` | `45` | No | Total timeout per Gemini extraction |
| `GEMINI_MAX_CONCURRENCY` | `8` | No | Bounded worker pool size for Gemini SDK calls |
| `RATE_LIMIT_PER_MINUTE` | `20` | No | Per-IP text/general limit (`0` disables all limits) |
| `UPLOAD_RATE_LIMIT_PER_MINUTE` | `10` | No | Stricter per-IP limit for uploads & `/api/v1/tts` |
| `TRUSTED_PROXY_HOPS` | `1` | No | Rightmost `X-Forwarded-For` hop count (anti-spoofing) |
| `ENABLE_HSTS` | `true` | No | Emit `Strict-Transport-Security` on HTTPS requests |
| `ALLOWED_ORIGINS` | `""` | No | Optional comma-separated CORS origins (not needed for same-origin Cloud Run) |
| `FRONTEND_DIST_DIR` | `/app/frontend_dist` | No | Built React SPA directory inside container |
| `PORT` | `8080` | No | Automatically injected by Cloud Run |

---

## Option 1: Deploy via `gcloud run deploy --source .` (Recommended)

```bash
gcloud run deploy geminisprint \
  --source . \
  --region europe-west1 \
  --port 8080 \
  --allow-unauthenticated \
  --set-env-vars="GEMINI_MODEL=gemini-helium,GEMINI_TRANSCRIBE_MODEL=gemini-transcribe-1" \
  --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest"
```

---

## Option 2: Store `GEMINI_API_KEY` in Secret Manager

Instead of passing `GEMINI_API_KEY` as a plain environment variable:

1. Enable Secret Manager API:
   ```bash
   gcloud services enable secretmanager.googleapis.com --project=<PROJECT_ID>
   ```
2. Create the secret (avoid trailing newlines):
   ```bash
   printf "%s" "YOUR_GEMINI_API_KEY" | gcloud secrets create GEMINI_API_KEY \
     --replication-policy=automatic \
     --data-file=- \
     --project=<PROJECT_ID>
   ```
3. Grant your Cloud Run runtime service account access:
   ```bash
   gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
     --member="serviceAccount:<PROJECT_NUMBER>-compute@developer.gserviceaccount.com" \
     --role="roles/secretmanager.secretAccessor" \
     --project=<PROJECT_ID>
   ```
4. Update the Cloud Run service to swap the plain env var for the secret reference:
   ```bash
   gcloud run services update geminisprint \
     --region europe-west1 \
     --remove-env-vars=GEMINI_API_KEY \
     --set-secrets=GEMINI_API_KEY=GEMINI_API_KEY:latest \
     --project=<PROJECT_ID>
   ```

---

## Option 3: Automated Deploy via GitHub → Cloud Build Trigger

In **Google Cloud Console → Cloud Run → Your Service → Edit Continuous Deployment**:
- **Repository:** `devstar4832-cpu/GeminiSprint` (`main` branch)
- **Build type:** `Dockerfile` (`/Dockerfile`)
- **Container port:** `8080`
- **Authentication:** Allow unauthenticated invocations (for public web access)
- **Variables & Secrets:** `GEMINI_API_KEY` (Secret Manager reference recommended), optional `GEMINI_MODEL=gemini-helium`, `GEMINI_TRANSCRIBE_MODEL=gemini-transcribe-1`

> **Note:** Check **Cloud Build → Triggers** to ensure you do not have duplicate triggers watching the same branch and deploying unintended services.

---

## Post-Deploy Verification Checklist

1. **Health endpoints:**
   ```bash
   curl https://aikavachpay.cloud.run/health
   # Expected: {"status":"ok","model":"gemini-helium","transcribe_model":"gemini-transcribe-1","api_key_configured":true,"tts_available":true,...}
   curl https://aikavachpay.cloud.run/health/ready
   ```
2. **UI & PWA check:** Header badge shows green **AI Shield Online**, `manifest.json` and `sw.js` load cleanly (`200 OK`) for installable offline support.
3. **Scenario & QR smoke test:** Click a scenario card → confirm it **loads without auto-running** → press **Analyze Risk**. Test uploading a QR image to confirm offline `BarcodeDetector`/`jsQR` preview renders.
4. **Voice / Call Shield & TTS test:** Open **Voice / Call Shield** on HTTPS, confirm microphone prompt, live volume meter, Speakerphone toggle, `.opus`/`.wav` upload, **Read Aloud**, and opt-in **AI Voice** (`/api/v1/tts`).
5. **Multilingual & RTL test:** Switch language to `हिन्दी`, `Hinglish`, and `اردو (Urdu)` (`dir="rtl"`) and confirm UI, verdict labels, recovery guide modal, and localized sample previews update together.
6. **Victim Recovery Guide & Multi-UTR Builder test:** Click **Already Scammed?** in the header to verify search across all 14 verified banks, DigiSaathi/UPI links, and persisted checklist. Expand **Add Transaction Details** inside a `HIGH_RISK` draft to test multi-row UTRs, loss totaling, defang toggle, **Alert Poster PNG**, and **Print / PDF**.
7. **Security headers check:** Confirm `Content-Security-Policy`, `Strict-Transport-Security`, `Cross-Origin-Opener-Policy`, and `Cache-Control: no-store` (on `/api/*`).

---

## Common Deployment Troubleshooting

### 1. `sh: 1: tsc: Permission denied` (exit code 127)
**Cause:** Windows `frontend/node_modules` committed to Git combined with a non-recursive `node_modules` rule in `.dockerignore` overwrote Linux container binaries installed by `RUN npm ci`.
**Fix (already applied in this repo):**
- `.gitignore` excludes `**/node_modules/`, `**/.venv/`, `frontend/dist/`, `__pycache__/`, and `.env*`.
- `.dockerignore` uses recursive globs (`**/node_modules`, `frontend/node_modules`, `**/.venv`, `backend/.venv`, `docs`).
- `Dockerfile` explicitly copies config files, `frontend/public`, and `frontend/src` after `RUN npm ci`.

### 2. `ToRiptideContainer: got 1 Manifest.Layers vs 0 ConfigFile.RootFS.DiffIDs`
**Cause:** Cloud Run was pointed at an untagged **OCI provenance/attestation artifact** (`application/vnd.in-toto.provenance+dsse`, ~14 KB, empty `{}` config hash `sha256:44136fa3...`) instead of the actual runnable `linux/amd64` container image (~69 MB, `application/vnd.docker.distribution.manifest.v2+json`).
**Fix:** In **Artifact Registry**, select the **tagged** `linux/amd64` container image (not the untagged ~14 KB attestation digest) and deploy it, or rebuild with `gcloud builds submit --region=europe-west1 --tag=... .`.

### 3. Local Dev `[vite] http proxy error: ECONNREFUSED`
**Cause:** Vite is running on port `5173`, but FastAPI is not listening on `127.0.0.1:8080`.
**Fix:** Start the backend in a separate terminal (see [README.md](../README.md#local-development)). This never affects Cloud Run, where FastAPI serves both the SPA and API on port `8080`.
