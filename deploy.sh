#!/bin/bash
set -e

PROJECT=unich-quiz
BUCKET=unich-data
REGION=europe-west1
IMAGE=europe-west1-docker.pkg.dev/$PROJECT/cloud-run-source-deploy/unich:latest

echo "→ Pulling sessions.json from GCS (preserving web-created sessions)..."
gsutil cp gs://$BUCKET/sessions.json data/sessions.json 2>/dev/null || echo "  (no sessions.json in bucket yet)"

echo "→ Pushing questions.json to GCS..."
gsutil cp data/questions.json gs://$BUCKET/questions.json

echo "→ Building image..."
gcloud builds submit --tag $IMAGE --project=$PROJECT --quiet

echo "→ Deploying to Cloud Run..."
gcloud run deploy unich --image $IMAGE --region $REGION --project=$PROJECT --quiet

echo "✓ Done"
