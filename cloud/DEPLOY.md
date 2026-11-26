# Little English — Chirp 3 HD trial

Google Cloud billing and an active project are required. No Google API key is needed in the browser. Use a dedicated project for this trial, set a billing budget alert and review TTS quotas before use. A budget alert is not a spending cap. Cloud Run and builds can incur charges. The server has a per-instance, in-memory 60 requests/minute and 50,000 characters/day guard; restarts reset it. This is not a durable spending cap or multi-user production authorization.

From Google Cloud Shell, select your dedicated billed project first, then paste the following block. It enables the listed APIs, creates a dedicated runtime service account and deploys a single-instance Cloud Run service. It generates a private random family token and stores it in Secret Manager. The deployer must have the necessary permissions (including Cloud Run source deploy and Cloud Build permissions). Do not paste your token into chat or GitHub. The endpoint is public at the infrastructure level, but synthesis requires the private token. Rotate the token if exposed. Do not use an existing unrelated project.

```bash
set -e
PROJECT=$(gcloud config get-value project)
test -n "$PROJECT" && test "$PROJECT" != '(unset)'
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com texttospeech.googleapis.com secretmanager.googleapis.com iam.googleapis.com --project "$PROJECT"
SA="little-english-voice@$PROJECT.iam.gserviceaccount.com"
gcloud iam service-accounts describe "$SA" --project "$PROJECT" >/dev/null 2>&1 || gcloud iam service-accounts create little-english-voice --project "$PROJECT"
gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$SA" --role=roles/serviceusage.serviceUsageConsumer --quiet
if ! gcloud secrets describe little-english-family-token --project "$PROJECT" >/dev/null 2>&1; then
  openssl rand -hex 32 | tr -d '\n' | gcloud secrets create little-english-family-token --data-file=- --project "$PROJECT"
fi
gcloud secrets add-iam-policy-binding little-english-family-token --member="serviceAccount:$SA" --role=roles/secretmanager.secretAccessor --project "$PROJECT" --quiet
WORK=$(mktemp -d)
git clone --depth 1 https://github.com/sayedkomy1-dev/little-english.git "$WORK"
gcloud run deploy little-english-voice --source "$WORK/cloud" --project "$PROJECT" --region us-central1 --service-account "$SA" --allow-unauthenticated --max-instances 1 --min-instances 0 --concurrency 10 --set-secrets FAMILY_TOKEN=little-english-family-token:latest --quiet
printf '\nCloud Run URL:\n'
gcloud run services describe little-english-voice --region us-central1 --project "$PROJECT" --format='value(status.url)'
printf '\nPrivate family token (keep private):\n'
gcloud secrets versions access latest --secret little-english-family-token --project "$PROJECT"
printf '\n'
```

In Little English: Parent settings > Sound and display > Google Chirp 3 HD. Enable cloud, enter the HTTPS Cloud Run URL and family token, choose Leda (default) or another voice, test and save. Only lesson text is transmitted; no child microphone recordings. The token is stored in browser localStorage, not in JSON exports; this is a family trial, not a secure multi-tenant system. GitHub Pages projects on the same origin share web storage access, so use a separate origin before a production launch. Cached audio uses Cache Storage (up to 500 clips), may be evicted by the browser, and works offline if still present. Rate is adjusted by media playback, not Google synthesis; cloud audio has no word-level timestamps. New content is synthesized on first play, not at entry. The server has not been deployed or tested against live Google credentials yet.
