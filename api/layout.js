// Shared timeline layout: any visitor can move or trim clips, and everyone sees the result.
// The layout resets every day at midnight (Israel time).
// Storage: an Upstash Redis database connected to this Vercel project (Storage tab).
// Until it is connected (and SHARED_LAYOUT=1), GET returns an empty layout and POST is ignored, so the site works as before.

const KEY = 'timeline-layout';
const MAX_KEYS = 200;

function store() {
  // Off unless SHARED_LAYOUT=1 is set on Vercel: the Upstash database is used for site stats too.
  if (process.env.SHARED_LAYOUT !== '1') return null;
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

function today() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

async function redis(s, cmd) {
  const r = await fetch(s.url, { method: 'POST', headers: { Authorization: `Bearer ${s.token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error('storage ' + r.status);
  return (await r.json()).result;
}

// keys look like "<track>:<index>:<name>", values [start, len] in seconds on a 0–300 timeline
function clean(layout) {
  if (!layout || typeof layout !== 'object' || Array.isArray(layout)) return null;
  const entries = Object.entries(layout);
  if (!entries.length || entries.length > MAX_KEYS) return null;
  const byTrack = {};
  const out = {};
  for (const [k, v] of entries) {
    const m = /^([0-3]):(\d{1,3}):(.{1,120})$/s.exec(k);
    if (!m || !Array.isArray(v) || v.length !== 2) return null;
    const s = Number(v[0]), l = Number(v[1]);
    if (!Number.isFinite(s) || !Number.isFinite(l) || s < 0 || l < 5 || s + l > 300.01) return null;
    out[k] = [Math.round(s * 25) / 25, Math.round(l * 25) / 25];
    (byTrack[m[1]] = byTrack[m[1]] || []).push(out[k]);
  }
  for (const list of Object.values(byTrack)) {
    list.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < list.length; i++) if (list[i][0] < list[i - 1][0] + list[i - 1][1] - 0.01) return null;
  }
  return out;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const s = store();
  try {
    if (req.method === 'GET') {
      if (!s) return res.status(200).json({ layout: {}, storage: false });
      const raw = await redis(s, ['GET', KEY]);
      const saved = raw ? JSON.parse(raw) : null;
      return res.status(200).json({ layout: saved && saved.day === today() ? saved.layout : {}, storage: true });
    }
    if (req.method === 'POST') {
      if (!s) return res.status(200).json({ ok: false, storage: false });
      const layout = clean(req.body && req.body.layout);
      if (!layout) return res.status(400).json({ error: 'layout rejected' });
      await redis(s, ['SET', KEY, JSON.stringify({ day: today(), layout }), 'EX', 26 * 3600]);
      return res.status(200).json({ ok: true });
    }
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    return res.status(200).json({ layout: {}, error: 'storage unavailable' });
  }
}
