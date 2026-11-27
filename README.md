# UniCh Quiz

A multiplayer quiz app for group play sessions. Supports multiple question types, session design, two-team scoring, and three session mechanics.

## Stack

- **Backend**: Node.js + Express
- **Frontend**: Single-page vanilla JS (`public/index.html`)
- **Storage**: Google Cloud Storage (production) or local JSON files (development)
- **Deploy**: Google Cloud Run

---

## Local development

Question and session data lives in `./data/` and is tracked in git. No GCS credentials needed to run locally.

```bash
npm install
node server.js
# → http://localhost:8080
```

Reads and writes go to `./data/questions.json` and `./data/sessions.json`. Edit questions, design sessions, and commit the changes — the JSON files are the source of truth.

### With live GCS access (optional)

If you want to point directly at the production bucket instead:

```bash
gcloud auth application-default login
BUCKET=unich-data node server.js
```

Reads and writes go straight to GCS — changes are immediately live in production.

### Environment variables

| Variable | Default | Description |
|----------|---------|-------------|
| `BUCKET` | — | GCS bucket name. If unset, uses local `./data/` |
| `DATA_DIR` | `./data` | Local data directory (only used when `BUCKET` is unset) |
| `PLAY_SECRET` | `changeme` | Secret for `/api/config` admin endpoint |
| `PORT` | `8080` | HTTP port |

---

## Deploy

Use the deploy script — it syncs `data/*.json` to GCS first, then builds and deploys:

```bash
./deploy.sh
```

What it does:
1. `gsutil cp data/*.json gs://unich-data/` — uploads the committed JSON data
2. Builds the Docker image via Cloud Build
3. Deploys to Cloud Run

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

Sessions are designed in the **Sessió** tab. Each session has a type selector. Two teams (**Caca** / **Pollastre**) accumulate points across all sessions; scores persist per session in localStorage.

### Normal
Standard play: navigate questions with ← →, reveal answer, then click the team score pill (top-left) to award +1.

### Passapalabra
Circle of numbered tiles — one team at a time:
- Select the active team at the top
- Click a tile → shows the question
- **↻ Passa**: skip it (tile turns amber, can be retried later)
- Submit correct → auto-awards +1, tile turns green
- Submit wrong → tile turns red, no point
- End when all tiles are answered (or manually finish)

### Escollir tema (Choose a theme)
Grid of theme cards, one per question:
- Click a theme card → shows that question
- Reveal answer, award manually via team score buttons (top-left)
- **← Panell**: return to panel (theme card is now greyed out)
- Continue until all themes are picked

### 1 Minut (Amrap)
Timed round — one team answers as many questions as possible in 60 seconds:
- Select the active team, then press **▶ Comença**
- Questions appear one at a time with a large countdown timer
- **✓ Correcte** → auto-awards +1, next question
- **✗ Incorrecte** → next question, no point
- When time is up: shows the team's score
- The other team can then play the same set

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
