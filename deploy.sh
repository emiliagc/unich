#!/bin/bash
set -e

PROJECT=unich-quiz
BUCKET=unich-data
REGION=europe-west1
IMAGE=europe-west1-docker.pkg.dev/$PROJECT/cloud-run-source-deploy/unich:latest

echo "→ Syncing data/ to GCS..."
gsutil cp data/*.json gs://$BUCKET/

echo "→ Building image..."
gcloud builds submit --tag $IMAGE --project=$PROJECT --quiet

echo "→ Deploying to Cloud Run..."
gcloud run deploy unich --image $IMAGE --region $REGION --project=$PROJECT --quiet

echo "✓ Done"
