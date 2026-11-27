# UniCh Quiz

A multiplayer quiz app for group play sessions. Supports multiple question types, session design, two-team scoring, and three session mechanics.

## Stack

- **Backend**: Node.js + Express
- **Frontend**: Single-page vanilla JS (`public/index.html`)
- **Storage**: Google Cloud Storage (production) or local JSON files (development)
- **Deploy**: Google Cloud Run

---

## Local development

### Without GCS credentials

The server falls back to local JSON files in `./data/` when no bucket is configured:

```bash
npm install
node server.js
# → http://localhost:8080
```

Data is read from and written to `./data/*.json`. The directory is created automatically on first write.

**Seed from production** (optional, requires `gsutil`):
```bash
mkdir -p data
gsutil cp "gs://unich-data/*.json" data/
```

**Sync local changes back to GCS** before deploying:
```bash
gsutil cp data/*.json gs://unich-data/
```

### With GCS credentials

```bash
gcloud auth application-default login
BUCKET=unich-data node server.js
```

This hits the same bucket as production — reads and writes are live.

### Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `BUCKET` | — | GCS bucket name. If unset, uses local `./data/` |
| `DATA_DIR` | `./data` | Local data directory (only used when `BUCKET` is unset) |
| `PLAY_SECRET` | `changeme` | Secret for `/api/config` admin endpoint |
| `PORT` | `8080` | HTTP port |

---

## Deploy

```bash
# Build and push image
gcloud builds submit \
  --tag europe-west1-docker.pkg.dev/unich-quiz/cloud-run-source-deploy/unich:latest \
  --project=unich-quiz --quiet

# Deploy to Cloud Run
gcloud run deploy unich \
  --image europe-west1-docker.pkg.dev/unich-quiz/cloud-run-source-deploy/unich:latest \
  --region europe-west1 --project=unich-quiz --quiet
```

Production URL: https://unich-1064694242317.europe-west1.run.app

---

## Question types

| Type | Description |
|------|-------------|
| `mcq` | Multiple choice |
| `true_false` | True / false |
| `picture` | Image with options |
| `audio` | Audio clip with options |
| `ordering` | Drag/reorder items |
| `connections` | Group items by category |
| `odd_one_out` | Find the odd item |
| `matching` | Match pairs |
| `quote` | Identify source of a quote |
| `diagram` | Label a diagram |
| `fill_blank` | Fill in the blanks |
| `bonus` | Free-form bonus question |

---

## Session types

Sessions are designed in the **Sessió** tab. Each session has a type selector:

### Normal
Standard play: navigate questions with ← →, reveal answer, award points manually to either team.

### Passapalabra
Circle of numbered tiles — one team plays:
- Click a tile → shows the question
- **↻ Passa**: skip it, tile stays amber and can be retried later
- Submit correct answer → auto-awards +1 to the active team, tile turns green
- Submit wrong answer → tile turns red, no point
- Active team is selected at the top; tap a team button to switch

### Escollir tema (Choose a theme)
Grid of theme cards, one per question:
- Click a theme → shows the question
- **← Panell**: return to panel (theme is now shadowed/disabled)
- Award points manually after revealing the answer
- Continue until all themes are picked

---

## Data files (GCS bucket `unich-data`)

| File | Contents |
|------|----------|
| `questions.json` | All questions |
| `sessions.json` | Published sessions |
| `config.json` | App config (`playEnabled`, etc.) |
| `uploads/` | Uploaded images and audio files |

---

## Authors

Emilia, Jordina, Maria, Roc, Tere, Anna, Mikel, Pascal, Adrià, Uri, Mercè, Ramon
