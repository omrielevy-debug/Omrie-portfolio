// Counts site events for the private stats page in /admin. No cookies, no personal data:
// each browser keeps a random id (localStorage) only so unique visitors can be estimated.
// Visits by the signed-in admin and by bots are not counted.
import { isAuthed } from './_auth.js';
import { store, pipeline, day } from './_store.js';

const EVENTS = new Set(['visit', 'play', 'timeline', 'skip', 'open', 'msg']);
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|whatsapp|telegram|discord|curl|python|node-fetch/i;
const KEEP = 400 * 86400;

// Where a visit came from: a tagged link (?from= / ?utm_source=) wins, then the referring site.
const SOURCES = [
  ['chatgpt', /(^|\.)(chatgpt\.com|openai\.com)$|^chatgpt/], ['claude', /(^|\.)claude\.ai$|^claude/], ['perplexity', /perplexity/],
  ['gemini', /^gemini\.google\.com$|^gemini/], ['copilot', /copilot/], ['google', /(^|\.)google\.[a-z.]+$|^google|android-app:\/\/com\.google\.android\.googlequicksearchbox/],
  ['bing', /(^|\.)bing\.com$|^bing/], ['duckduckgo', /duckduckgo/], ['instagram', /instagram|^ig$/], ['linkedin', /linkedin|^lnkd\.in$/],
  ['facebook', /facebook|^fb(\.me)?$|^m\.me$/], ['x', /(^|\.)(x\.com|twitter\.com|t\.co)$|^(x|twitter)$/], ['whatsapp', /whatsapp|^wa\.me$|^wa$/],
  ['youtube', /youtube|youtu\.be/], ['github', /github/], ['email', /^e?mail|gmail|outlook|com\.google\.android\.gm/],
];
function sourceOf(from, ref) {
  const f = typeof from === 'string' ? from.toLowerCase().slice(0, 60) : '';
  const r = typeof ref === 'string' ? ref.toLowerCase().replace(/^www\./, '').slice(0, 80) : '';
  for (const x of [f, r]) {
    if (!x) continue;
    for (const [name, re] of SOURCES) if (re.test(x)) return name;
  }
  if (f && /^[a-z0-9-]{2,30}$/.test(f)) return 'tag-' + f;
  if (r && /^[a-z0-9.-]{3,60}$/.test(r) && !/(^|\.)omrielevy\.com$|vercel\.app$/.test(r)) return 'site-' + r.replace(/\./g, '_');
  return 'direct';
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  const s = store();
  if (!s || isAuthed(req) || BOT.test(req.headers['user-agent'] || '')) return res.status(204).end();
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  if (!b || typeof b !== 'object' || !EVENTS.has(b.e)) return res.status(400).end();
  const dev = b.d === 'm' ? 'm' : 'd';
  const k = typeof b.k === 'string' && /^[a-z0-9-]{1,60}$/.test(b.k) ? b.k : '';
  const v = typeof b.v === 'string' && /^[a-z0-9]{6,40}$/.test(b.v) ? b.v : '';
  const t = day();
  const D = 'st:d:' + t;
  const cmds = [['HINCRBY', D, b.e, 1], ['EXPIRE', D, KEEP]];
  if (b.e === 'visit') {
    cmds.push(['HINCRBY', D, 'visit_' + dev, 1]);
    if (v) cmds.push(['PFADD', 'st:u:' + t, v], ['EXPIRE', 'st:u:' + t, KEEP]);
    cmds.push(['HINCRBY', 'st:s:' + t, sourceOf(b.f, b.r), 1], ['EXPIRE', 'st:s:' + t, KEEP]);
    const cc = String(req.headers['x-vercel-ip-country'] || '').toUpperCase();
    cmds.push(['HINCRBY', 'st:g:' + t, /^[A-Z]{2}$/.test(cc) ? cc : 'XX', 1], ['EXPIRE', 'st:g:' + t, KEEP]);
  }
  if (b.e === 'open' && k) cmds.push(['HINCRBY', 'st:c:' + t, k, 1], ['EXPIRE', 'st:c:' + t, KEEP]);
  if (b.e === 'msg' && (k === 'contact' || k === 'next')) cmds.push(['HINCRBY', D, 'msg_' + k, 1]);
  try { await pipeline(s, cmds); } catch (e) { /* stats are best-effort */ }
  return res.status(204).end();
}
