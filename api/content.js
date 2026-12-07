import { isAuthed } from './_auth.js';

const PATH = 'src/content.json';

function gh(path, init = {}) {
  const repo = process.env.GITHUB_REPO;
  const token = process.env.GITHUB_TOKEN;
  if (!repo || !token) throw new Error('GITHUB_REPO / GITHUB_TOKEN are not set on Vercel');
  return fetch(`https://api.github.com/repos/${repo}/${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'omrie-portfolio-admin',
      ...(init.headers || {}),
    },
  });
}

function valid(c) {
  return c && typeof c === 'object' && c.site && Array.isArray(c.tracks) && c.tracks.length === 4 &&
    c.tracks.every((t) => Array.isArray(t.clips)) && c.tower && c.tower.en && c.tower.he;
}

export default async function handler(req, res) {
  if (!isAuthed(req)) return res.status(401).json({ error: 'not signed in' });
  const branch = process.env.GITHUB_BRANCH || 'main';
  try {
    if (req.method === 'GET') {
      const r = await gh(`contents/${PATH}?ref=${branch}`);
      if (!r.ok) return res.status(502).json({ error: 'GitHub read failed: ' + r.status });
      const j = await r.json();
      const content = JSON.parse(Buffer.from(j.content, 'base64').toString('utf8'));
      return res.status(200).json({ content, sha: j.sha });
    }
    if (req.method === 'POST') {
      const { content, sha, message } = req.body || {};
      if (!valid(content)) return res.status(400).json({ error: 'content looks broken, not saved' });
      const body = {
        message: message || 'Update site content from the admin panel',
        content: Buffer.from(JSON.stringify(content, null, 2) + '\n', 'utf8').toString('base64'),
        sha,
        branch,
      };
      const r = await gh(`contents/${PATH}`, { method: 'PUT', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });
      if (r.status === 409) return res.status(409).json({ error: 'The content changed since you opened it. Reload and try again.' });
      if (!r.ok) return res.status(502).json({ error: 'GitHub save failed: ' + r.status });
      const j = await r.json();
      return res.status(200).json({ ok: true, sha: j.content.sha, commit: j.commit && j.commit.html_url });
    }
    return res.status(405).end();
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
}
