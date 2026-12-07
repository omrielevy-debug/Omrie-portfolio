import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';

// In `npm run dev` only: a stand-in for the Vercel /api functions, so the
// admin panel can be tried locally. It reads and writes src/content.json.
function devApi() {
  return {
    name: 'dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url.startsWith('/api/')) return next();
        const send = (code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); };
        let body = '';
        for await (const chunk of req) body += chunk;
        if (req.url.startsWith('/api/login')) return send(200, { authed: true, ok: true });
        if (req.url.startsWith('/api/content')) {
          if (req.method === 'GET') return send(200, { content: JSON.parse(fs.readFileSync('src/content.json', 'utf8')), sha: 'dev' });
          const { content } = JSON.parse(body || '{}');
          fs.writeFileSync('src/content.json', JSON.stringify(content, null, 2) + '\n');
          return send(200, { ok: true, sha: 'dev' });
        }
        return send(404, { error: 'not in dev' });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), devApi()],
});
