const express = require('express');
const { Storage } = require('@google-cloud/storage');
const path = require('path');
const fs = require('fs').promises;
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

const app = express();
const BUCKET = process.env.BUCKET;
const PLAY_SECRET = process.env.PLAY_SECRET || 'changeme';
const PORT = parseInt(process.env.PORT || '8080');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');

const USERS = ['Emilia','Jordina','Maria','Roc','Tere','Anna','Mikel','Pascal','Adrià','Uri','Mercè','Ramon'];

const gcs = BUCKET ? new Storage() : null;

async function readJSON(file, fallback) {
  if (gcs) {
    try {
      const [buf] = await gcs.bucket(BUCKET).file(file).download();
      return JSON.parse(buf.toString());
    } catch { return fallback; }
  }
  // Local file fallback
  try {
    const buf = await fs.readFile(path.join(DATA_DIR, file), 'utf8');
    return JSON.parse(buf);
  } catch { return fallback; }
}

async function writeJSON(file, data) {
  if (gcs) {
    await gcs.bucket(BUCKET).file(file).save(JSON.stringify(data), {
      contentType: 'application/json',
      metadata: { cacheControl: 'no-cache' }
    });
    return;
  }
  // Local file fallback
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(path.join(DATA_DIR, file), JSON.stringify(data, null, 2));
}

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/questions', async (_req, res) => {
  try {
    res.json(await readJSON('questions.json', []));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/questions', async (req, res) => {
  const q = req.body;
  if (!q || !q.id) return res.status(400).json({ error: 'Missing id' });
  try {
    let qs = await readJSON('questions.json', []);
    const idx = qs.findIndex(x => String(x.id) === String(q.id));
    if (idx >= 0) qs[idx] = q; else qs.push(q);
    await writeJSON('questions.json', qs);
    res.json({ ok: true, total: qs.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/questions/:id', async (req, res) => {
  try {
    let qs = await readJSON('questions.json', []);
    qs = qs.filter(q => String(q.id) !== req.params.id);
    await writeJSON('questions.json', qs);
    res.json({ ok: true, total: qs.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/config', async (_req, res) => {
  try {
    const cfg = await readJSON('config.json', { playEnabled: false });
    res.json({ ...cfg, users: USERS });
  } catch (e) {
    res.json({ playEnabled: false, users: USERS });
  }
});

app.post('/api/config', async (req, res) => {
  if (req.query.secret !== PLAY_SECRET) return res.status(403).json({ error: 'Forbidden' });
  try {
    const current = await readJSON('config.json', { playEnabled: false });
    const next = { ...current, ...req.body };
    await writeJSON('config.json', next);
    res.json({ ok: true, config: next });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/upload', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });
  if (!storage) return res.status(503).json({ error: 'No bucket configured' });
  const ext = path.extname(req.file.originalname).toLowerCase() || '.bin';
  const name = `uploads/${Date.now()}-${Math.random().toString(36).slice(2,8)}${ext}`;
  try {
    await storage.bucket(BUCKET).file(name).save(req.file.buffer, {
      contentType: req.file.mimetype,
      metadata: { cacheControl: 'public, max-age=86400' }
    });
    res.json({ url: `https://storage.googleapis.com/${BUCKET}/${name}` });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/sessions', async (_req, res) => {
  try { res.json(await readJSON('sessions.json', [])); }
  catch (e) { res.status(500).json({ error: e.message }); }
});
app.post('/api/sessions', async (req, res) => {
  try { await writeJSON('sessions.json', req.body); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});
app.patch('/api/sessions/:id', async (req, res) => {
  try {
    let ss = await readJSON('sessions.json', []);
    const idx = ss.findIndex(s => s.id === req.params.id);
    if (idx < 0) return res.status(404).json({ error: 'Not found' });
    ss[idx] = { ...ss[idx], ...req.body };
    await writeJSON('sessions.json', ss);
    res.json({ ok: true, session: ss[idx] });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/session', async (_req, res) => {
  try { res.json(await readJSON('session.json', null)); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/session', async (req, res) => {
  try { await writeJSON('session.json', req.body); res.json({ ok: true }); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

app.patch('/api/questions/batch', async (req, res) => {
  const updates = req.body;
  if (!Array.isArray(updates)) return res.status(400).json({ error: 'Expected array' });
  try {
    let qs = await readJSON('questions.json', []);
    updates.forEach(u => {
      const idx = qs.findIndex(q => String(q.id) === String(u.id));
      if (idx >= 0) {
        if (u.seq !== undefined) qs[idx].seq = u.seq;
        if (u.grp !== undefined) { if (u.grp) qs[idx].grp = u.grp; else delete qs[idx].grp; }
        if (u.points !== undefined) qs[idx].points = u.points;
      }
    });
    await writeJSON('questions.json', qs);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.listen(PORT, () => console.log(`UniCh on :${PORT}`));
