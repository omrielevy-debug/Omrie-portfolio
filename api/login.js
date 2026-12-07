import { makeToken, passwordOk, setSession, isAuthed } from './_auth.js';

export default async function handler(req, res) {
  if (req.method === 'GET') return res.status(200).json({ authed: isAuthed(req) });
  if (req.method === 'DELETE') { setSession(res, ''); return res.status(200).json({ ok: true }); }
  if (req.method !== 'POST') return res.status(405).end();
  // small delay against guessing
  await new Promise((r) => setTimeout(r, 400));
  const pw = req.body && req.body.password;
  if (!process.env.ADMIN_PASSWORD) return res.status(500).json({ error: 'ADMIN_PASSWORD is not set on Vercel' });
  if (!passwordOk(pw)) return res.status(401).json({ error: 'wrong password' });
  setSession(res, makeToken());
  return res.status(200).json({ ok: true });
}
