#!/usr/bin/env bash
# Deploy the ShipSEO web checker to Cloud Run, set to stay inside the free tier. Run from the repository root:
#
#   PROJECT=your-project-id bash deploy/cloud-run/deploy.sh
#
# Run billing-cap.sh first. Safe to run again for each new version.
set -euo pipefail

PROJECT="${PROJECT:?Set PROJECT to your Google Cloud project id}"
# us-central1: Tier 1 Cloud Run prices, and the only kind of region where Cloud Storage's free tier covers the upload bucket.
REGION="${REGION:-us-central1}"
SERVICE="${SERVICE:-shipseo-check}"
HERE="$(cd "$(dirname "$0")" && pwd)"

gcloud config set project "$PROJECT" >/dev/null
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com

if ! gcloud secrets describe turnstile-secret >/dev/null 2>&1; then
  read -rsp "Cloudflare Turnstile SECRET key (the longer one, not the site key): " TS
  echo
  # A Turnstile site key is about 24 characters and a secret key about 35; refuse the easy mix-up.
  if [ "${#TS}" -lt 30 ]; then echo "That is ${#TS} characters, which looks like the site key. Run again and paste the secret key."; exit 1; fi
  printf '%s' "$TS" | gcloud secrets create turnstile-secret --replication-policy=user-managed --locations="$REGION" --data-file=-
fi

# The checker runs as its own service account with no roles except reading that one secret.
SA="shipseo-check@${PROJECT}.iam.gserviceaccount.com"
gcloud iam service-accounts describe "$SA" >/dev/null 2>&1 || gcloud iam service-accounts create shipseo-check --display-name="ShipSEO web checker"
gcloud secrets add-iam-policy-binding turnstile-secret --member="serviceAccount:${SA}" --role=roles/secretmanager.secretAccessor >/dev/null

# Free-tier settings:
#   --max-instances 1      never more than one container, so cost cannot scale out
#   --min-instances 0      nothing runs (or is billed) between checks
#   --cpu-throttling       request-based billing: CPU is billed only while a request is being handled
#   --no-cpu-boost         no extra start-up CPU
#   --timeout 90           a 45 s check plus margin
# The app caps checks at 50 a day in all, 45 s each: at most about 68,000 of the 180,000 free vCPU-seconds a month.
gcloud run deploy "$SERVICE" --quiet --source . --region "$REGION" --service-account "$SA" --allow-unauthenticated \
  --min-instances 0 --max-instances 1 --concurrency 10 --cpu 1 --memory 512Mi --timeout 90 \
  --cpu-throttling --no-cpu-boost \
  --set-env-vars "SHIPSEO_WEB_GLOBAL_DAY=50,SHIPSEO_WEB_TIME_LIMIT_S=45,SHIPSEO_WEB_MAX_IN_FLIGHT=2" \
  --set-secrets TURNSTILE_SECRET=turnstile-secret:latest

# Keep storage inside the free tiers: only the two newest images, and uploaded source deleted after a day.
gcloud artifacts repositories set-cleanup-policies cloud-run-source-deploy --location "$REGION" \
  --policy "$HERE/cleanup-policy.json" --no-dry-run >/dev/null
gcloud storage buckets update "gs://run-sources-${PROJECT}-${REGION}" --lifecycle-file "$HERE/source-bucket-lifecycle.json" >/dev/null 2>&1 || true

URL="$(gcloud run services describe "$SERVICE" --region "$REGION" --format='value(status.url)')"
echo
echo "Deployed: $URL"
curl -fsS "$URL/health" && echo
echo "Next: put $URL in the shipseo-api meta tag in site/check/index.html, and your Turnstile site key in shipseo-turnstile-sitekey."
