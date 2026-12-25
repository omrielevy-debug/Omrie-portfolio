// Private: totals for the stats tab in /admin. Signed-in admin only.
import { isAuthed } from './_auth.js';
import { store, pipeline, day } from './_store.js';

const pairs = (arr) => { const o = {}; for (let i = 0; arr && i < arr.length; i += 2) o[arr[i]] = Number(arr[i + 1]) || 0; return o; };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!isAuthed(req)) return res.status(401).json({ error: 'not signed in' });
  if (req.method !== 'GET') return res.status(405).end();
  const s = store();
  if (!s) return res.status(200).json({ storage: false });
  const n = Math.max(1, Math.min(365, parseInt(req.query.days, 10) || 30));
  const days = Array.from({ length: n }, (_, i) => day(n - 1 - i));
  const cmds = [];
  for (const t of days) cmds.push(['HGETALL', 'st:d:' + t], ['PFCOUNT', 'st:u:' + t], ['HGETALL', 'st:c:' + t], ['HGETALL', 'st:s:' + t], ['HGETALL', 'st:g:' + t]);
  cmds.push(['PFCOUNT', ...days.map((t) => 'st:u:' + t)]);
  try {
    const out = await pipeline(s, cmds);
    const clips = {}, sources = {}, countries = {};
    const add = (into, from) => { for (const k in from) into[k] = (into[k] || 0) + from[k]; };
    const rows = days.map((t, i) => {
      const d = pairs(out[i * 5]);
      add(clips, pairs(out[i * 5 + 2]));
      add(sources, pairs(out[i * 5 + 3]));
      add(countries, pairs(out[i * 5 + 4]));
      return { day: t, uniq: Number(out[i * 5 + 1]) || 0, ...d };
    });
    return res.status(200).json({ storage: true, days: rows, clips, sources, countries, uniq: Number(out[out.length - 1]) || 0 });
  } catch (e) {
    return res.status(200).json({ storage: true, error: 'storage unavailable' });
  }
}
