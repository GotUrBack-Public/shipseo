#!/usr/bin/env bash
# Run this BEFORE deploy.sh. It makes the project switch its own billing off the moment it costs anything.
#
#   PROJECT=your-project-id bash deploy/cloud-run/billing-cap.sh
#
# What it sets up, all inside the free tier:
#   - a budget on this project only, counting cost after credits (so free-tier use counts as 0)
#   - a Pub/Sub topic the budget reports to, several times a day
#   - a small function (billing-cap/main.py) that unlinks billing once the cost reaches COST_CAP (default 0.01)
#   - a service account for it that can only manage this project's billing link
# Budget reports run a few hours behind, so in the worst case a few pence can build up before the switch trips.
set -euo pipefail

PROJECT="${PROJECT:?Set PROJECT to your Google Cloud project id}"
REGION="${REGION:-us-central1}"
COST_CAP="${COST_CAP:-0.01}"
TOPIC=billing-cap
SA_NAME=billing-cap
SA="${SA_NAME}@${PROJECT}.iam.gserviceaccount.com"
HERE="$(cd "$(dirname "$0")" && pwd)"

gcloud config set project "$PROJECT" >/dev/null
BILLING_ACCOUNT="$(gcloud billing projects describe "$PROJECT" --format='value(billingAccountName)' | sed 's#^billingAccounts/##')"
[ -n "$BILLING_ACCOUNT" ] || { echo "Link a billing account to $PROJECT first (Billing > Account management)."; exit 1; }
CURRENCY="$(gcloud billing accounts describe "$BILLING_ACCOUNT" --format='value(currencyCode)')"
echo "Project $PROJECT, billing account $BILLING_ACCOUNT ($CURRENCY), region $REGION, cap $COST_CAP $CURRENCY"

gcloud services enable cloudbilling.googleapis.com billingbudgets.googleapis.com pubsub.googleapis.com \
  cloudfunctions.googleapis.com run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com eventarc.googleapis.com

gcloud pubsub topics describe "$TOPIC" >/dev/null 2>&1 || gcloud pubsub topics create "$TOPIC"

if ! gcloud billing budgets list --billing-account="$BILLING_ACCOUNT" --format='value(displayName)' | grep -qx "shipseo zero-cost cap"; then
  gcloud billing budgets create --billing-account="$BILLING_ACCOUNT" \
    --display-name="shipseo zero-cost cap" \
    --budget-amount="1${CURRENCY}" \
    --filter-projects="projects/${PROJECT}" \
    --credit-types-treatment=include-all-credits \
    --calendar-period=month \
    --threshold-rule=percent=0.01 \
    --threshold-rule=percent=0.5 \
    --threshold-rule=percent=1.0 \
    --notifications-rule-pubsub-topic="projects/${PROJECT}/topics/${TOPIC}"
fi

gcloud iam service-accounts describe "$SA" >/dev/null 2>&1 || gcloud iam service-accounts create "$SA_NAME" --display-name="Turns billing off when the checker costs money"
# Project Billing Manager on this project is enough to unlink it from billing. It cannot touch the billing account.
# Browser lets it read whether billing is on. Nothing else.
gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:${SA}" --role=roles/billing.projectManager --condition=None >/dev/null
gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:${SA}" --role=roles/browser --condition=None >/dev/null

# Deploy in dry-run mode first and prove the wiring with a fake over-budget message.
gcloud functions deploy billing-cap --gen2 --region="$REGION" --runtime=python313 \
  --source="$HERE/billing-cap" --entry-point=stop_billing --trigger-topic="$TOPIC" \
  --run-service-account="$SA" --trigger-service-account="$SA" \
  --max-instances=1 --memory=256Mi --no-allow-unauthenticated \
  --set-env-vars="PROJECT_ID=${PROJECT},COST_CAP=${COST_CAP},DRY_RUN=1"
# The Pub/Sub trigger calls the function as this service account.
gcloud run services add-iam-policy-binding billing-cap --region="$REGION" --member="serviceAccount:${SA}" --role=roles/run.invoker >/dev/null

echo "Waiting two minutes for the new permissions to take effect..."
sleep 120
echo "Testing with a fake over-budget message (dry run, nothing is switched off)..."
gcloud pubsub topics publish "$TOPIC" --message="{\"costAmount\": 5, \"budgetAmount\": 1, \"currencyCode\": \"${CURRENCY}\"}" >/dev/null
sleep 60
if gcloud functions logs read billing-cap --gen2 --region="$REGION" --limit=40 2>/dev/null | grep -q "DRY_RUN: cost"; then
  echo "Test passed: the function saw the message and would have turned billing off."
else
  echo "Could not see the test in the logs yet. Check with:"
  echo "  gcloud functions logs read billing-cap --gen2 --region=$REGION --limit=20"
  echo "and look for 'DRY_RUN: cost'. The switch is still in dry-run mode; nothing is armed."
  exit 1
fi

# Keep the function's build images inside Artifact Registry's free 0.5 GB.
gcloud artifacts repositories set-cleanup-policies gcf-artifacts --location "$REGION" --policy "$HERE/cleanup-policy.json" --no-dry-run >/dev/null 2>&1 || true

# Arm it.
gcloud run services update billing-cap --region="$REGION" --remove-env-vars=DRY_RUN >/dev/null
echo "Billing cap armed: once this project costs ${COST_CAP} ${CURRENCY} after free-tier credits, billing is turned off."
