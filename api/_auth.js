import crypto from 'node:crypto';

const COOKIE = 'adm';
const WEEK = 7 * 24 * 3600;

function secret() {
  const s = process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD;
  if (!s) throw new Error('ADMIN_PASSWORD is not set');
  return s;
}

function sign(payload) {
  return crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
}

export function makeToken() {
  const exp = Math.floor(Date.now() / 1000) + WEEK;
  const payload = 'admin.' + exp;
  return payload + '.' + sign(payload);
}

export function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return '';
}

export function isAuthed(req) {
  try {
    const t = readCookie(req, COOKIE);
    const [who, exp, sig] = t.split('.');
    if (who !== 'admin' || !exp || !sig) return false;
    if (Number(exp) < Date.now() / 1000) return false;
    const good = sign(who + '.' + exp);
    return good.length === sig.length && crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig));
  } catch (e) {
    return false;
  }
}

export function setSession(res, token) {
  const v = token
    ? `${COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${WEEK}`
    : `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
  res.setHeader('Set-Cookie', v);
}

export function passwordOk(given) {
  const want = process.env.ADMIN_PASSWORD || '';
  if (!want || typeof given !== 'string') return false;
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(want).digest();
  return crypto.timingSafeEqual(a, b);
}
