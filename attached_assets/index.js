import express from 'express';
const app = express();
const PORT = process.env.PORT || 3000;

// Parse JSON up to ~5MB (adjust if you later add photo uploads via base64)
app.use(express.json({ limit: '5mb' }));

// Serve static files
app.use(express.static('public'));

// Health
app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Proxy endpoint to Google Apps Script (avoids browser CORS)
// Set your URL in Replit Secrets: GOOGLE_APPS_SCRIPT_WEBHOOK= https://script.google.com/macros/s/.../exec
app.post('/api/submit', async (req, res) => {
  try {
    const WEBHOOK = process.env.GOOGLE_APPS_SCRIPT_WEBHOOK;
    if (!WEBHOOK) {
      return res.status(500).json({ ok:false, error: 'Missing GOOGLE_APPS_SCRIPT_WEBHOOK env var' });
    }

    const resp = await fetch(WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body),
    });

    // Apps Script typically returns JSON text; but even if not, just acknowledge
    const text = await resp.text().catch(() => '');
    return res.json({ ok: true, status: resp.status, body: text });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok:false, error: String(e) });
  }
});

app.listen(PORT, () => {
  console.log(`BTB Inspection app running on http://localhost:${PORT}`);
});
