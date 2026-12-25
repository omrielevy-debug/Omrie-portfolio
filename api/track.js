// Counts site events for the private stats page in /admin. No cookies, no personal data:
// each browser keeps a random id (localStorage) only so unique visitors can be estimated.
// Visits by the signed-in admin and by bots are not counted.
import { isAuthed } from './_auth.js';
import { store, pipeline, day } from './_store.js';

const EVENTS = new Set(['visit', 'play', 'timeline', 'skip', 'open', 'msg']);
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|whatsapp|telegram|discord|curl|python|node-fetch/i;
const KEEP = 400 * 86400;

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
  }
  if (b.e === 'open' && k) cmds.push(['HINCRBY', 'st:c:' + t, k, 1], ['EXPIRE', 'st:c:' + t, KEEP]);
  if (b.e === 'msg' && (k === 'contact' || k === 'next')) cmds.push(['HINCRBY', D, 'msg_' + k, 1]);
  try { await pipeline(s, cmds); } catch (e) { /* stats are best-effort */ }
  return res.status(204).end();
}
