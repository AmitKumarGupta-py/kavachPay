# Deployment Guide — Google Cloud Run

KavachPay AI deploys as a single non-root container image built from the repository root [Dockerfile](../Dockerfile).

---

## Environment Variables

| Variable | Default | Required | Purpose |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | `""` | **Yes** | Server-only Gemini API key (store in Secret Manager) |
| `GEMINI_MODEL` | `gemini-4-hydrogen` | No | Active Gemini model ID |
| `MAX_UPLOAD_BYTES` | `5242880` (5 MB) | No | Max screenshot/PDF/audio upload size |
| `MAX_TEXT_CHARS` | `12000` | No | Max text/context length |
| `REQUEST_TIMEOUT_SECONDS` | `45` | No | Total timeout per Gemini extraction |
| `RATE_LIMIT_PER_MINUTE` | `20` | No | Per-IP sliding-window limit (`0` disables) |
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
  --set-env-vars="GEMINI_MODEL=gemini-4-hydrogen" \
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
- **Variables & Secrets:** `GEMINI_API_KEY` (Secret Manager reference recommended), optional `GEMINI_MODEL=gemini-4-hydrogen`

> **Note:** Check **Cloud Build → Triggers** to ensure you do not have duplicate triggers watching the same branch and deploying unintended services.

---

## Post-Deploy Verification Checklist

1. **Health endpoint:**
   ```bash
   curl https://aikavachpay.cloud.run/health
   # Expected: {"status":"ok","model":"gemini-4-hydrogen","api_key_configured":true}
   ```
2. **UI loads cleanly:** Header badge shows green **AI Shield Online**.
3. **Scenario smoke test:** Click a scenario card → confirm it **loads without auto-running** → press **Analyze Risk**.
4. **Voice / Call Shield test:** Open **Voice / Call Shield** on HTTPS, confirm microphone prompt works (enabled via `Permissions-Policy: microphone=(self)`), and test **Read Aloud**.
5. **Multilingual test:** Switch header language to `हिन्दी (Hindi)` or another Indian language and confirm UI, verdict labels, recovery guide modal, and voice locale update together.
6. **Victim Recovery Guide & Report Builder test:** Click **Already Scammed?** in the header to verify the modal (`1930`, `cybercrime.gov.in`, `npci.org.in`, `Chakshu`, `cms.rbi.org.in`) and interactive checklist, then expand **Add Transaction Details** inside a `HIGH_RISK` report draft to confirm UTR/amount/date/bank merge cleanly into the copied complaint.

---

## Common Deployment Troubleshooting

### 1. `sh: 1: tsc: Permission denied` (exit code 127)
**Cause:** Windows `frontend/node_modules` committed to Git combined with a non-recursive `node_modules` rule in `.dockerignore` overwrote Linux container binaries installed by `RUN npm ci`.
**Fix (already applied in this repo):**
- `.gitignore` excludes `**/node_modules/`, `**/.venv/`, `frontend/dist/`, `__pycache__/`, and `.env*`.
- `.dockerignore` uses recursive globs (`**/node_modules`, `frontend/node_modules`, `**/.venv`, `backend/.venv`, `docs`).
- `Dockerfile` explicitly copies only config files and `frontend/src` after `RUN npm ci`.

### 2. `ToRiptideContainer: got 1 Manifest.Layers vs 0 ConfigFile.RootFS.DiffIDs`
**Cause:** Cloud Run was pointed at an untagged **OCI provenance/attestation artifact** (`application/vnd.in-toto.provenance+dsse`, ~14 KB, empty `{}` config hash `sha256:44136fa3...`) instead of the actual runnable `linux/amd64` container image (~69 MB, `application/vnd.docker.distribution.manifest.v2+json`).
**Fix:** In **Artifact Registry**, select the **tagged** `linux/amd64` container image (not the untagged ~14 KB attestation digest) and deploy it, or rebuild with `gcloud builds submit --region=europe-west1 --tag=... .`.

### 3. Local Dev `[vite] http proxy error: ECONNREFUSED`
**Cause:** Vite is running on port `5173`, but FastAPI is not listening on `127.0.0.1:8080`.
**Fix:** Start the backend in a separate terminal (see [README.md](../README.md#local-development)). This never affects Cloud Run, where FastAPI serves both the SPA and API on port `8080`.
