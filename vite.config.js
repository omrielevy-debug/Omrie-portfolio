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


// Builds what search and AI engines read (they don't run the app's JavaScript):
// title, description, share tags, structured data, a text version of the site inside #root
// (React replaces it on load; it stays visually hidden meanwhile), and /llms.txt.
// Everything comes from src/content.json, so admin edits flow through on the next build.
const SITE = 'https://omrielevy.com';
const TRACK_LABELS = { BUILD: 'Build — Products', V2: 'Design', V1: 'Video / AI', A1: 'About' };
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const clean = (t) => String(t || '').replace(/\[[^\]]*\]/g, '').replace(/[ \t]+\n/g, '\n').trim();
const isPlaceholder = (t) => /^\s*\[.*\]\s*$/.test(String(t || ''));
// Same rule as workSlug() in the boards, so /work/<slug> opens the matching clip.
const slugOf = (k) => String(k.slug || k.name || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const imageOf = (k) => { const v = (k.videos || [])[0] || {}; const im = k.image || v.image || ((v.set || [])[0] || {}).image || ''; return im ? (im.startsWith('/') ? SITE + im : im) : ''; };
const short = (t, n = 158) => { const x = String(t || '').replace(/\s+/g, ' ').trim(); return x.length <= n ? x : x.slice(0, x.lastIndexOf(' ', n - 1)).replace(/[,;:\s]+$/, '') + '…'; };

function seoData() {
  const c = JSON.parse(fs.readFileSync('src/content.json', 'utf8'));
  const s = c.site || {};
  const name = [s.first, s.last].filter(Boolean).map((w) => w[0] + w.slice(1).toLowerCase()).join(' ');
  const roles = clean((s.tagline || '').replace(/\s*·\s*$/, '')).toLowerCase().replace(/(^|\s|·\s)(\w)/g, (m, a, b) => a + b.toUpperCase()).replace(/\bAi\b/g, 'AI');
  const sameAs = [s.linkedin, s.instagram].filter(Boolean);
  const work = [];
  let about = '';
  for (const tr of c.tracks || []) {
    for (const k of tr.clips || []) {
      if (k.kind === 'next' || k.blank || isPlaceholder(k.name)) continue;
      if (k.kind === 'about') { about = clean(k.body); continue; }
      if (k.kind === 'contact') continue;
      const desc = clean(k.seo || k.body);
      const parts = (k.videos || []).map((v) => v && v.name).filter((n) => n && !isPlaceholder(n));
      work.push({ track: TRACK_LABELS[tr.id] || tr.id, name: k.name, desc, parts, slug: slugOf(k), image: imageOf(k) });
    }
  }
  return { name, roles, subtitle: clean(s.subtitle), about, work, sameAs, services: s.services || null, seo: s.seo || {} };
}

function seoPlugin() {
  return {
    name: 'seo-layer',
    transformIndexHtml(html) {
      const d = seoData();
      // the other spellings people search for go into the title Google shows: Omrie Levy (Omri Levy · עמרי לוי)
      const title = d.seo.titleAlt ? `${d.name} (${d.seo.titleAlt}) — ${d.roles.split(' · ')[0]}` : `${d.name} — ${d.roles}`;
      const descAll = d.seo.descHe ? `${d.subtitle} ${d.seo.descHe}` : d.subtitle;
      const og = SITE + '/og.jpg';
      const ld = { '@context': 'https://schema.org', '@graph': [
        { '@type': 'Person', '@id': SITE + '/#person', name: d.name, ...(d.seo.alternateName ? { alternateName: d.seo.alternateName } : {}), jobTitle: d.roles.split(' · ')[0], description: d.subtitle, url: SITE + '/', image: og, sameAs: d.sameAs,
          ...(d.seo.email ? { email: 'mailto:' + d.seo.email } : {}),
          ...(d.seo.city ? { address: { '@type': 'PostalAddress', addressLocality: d.seo.city, addressCountry: d.seo.country || '' }, homeLocation: { '@type': 'Place', name: d.seo.city + ', Israel' } } : {}),
          ...(d.seo.school ? { affiliation: { '@type': 'CollegeOrUniversity', name: d.seo.school } } : {}),
          ...(d.seo.knowsAbout ? { knowsAbout: d.seo.knowsAbout } : {}),
          ...(d.services && d.services.en ? { makesOffer: d.services.en.items.map((n) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: n, provider: { '@id': SITE + '/#person' }, areaServed: 'Israel' } })) } : {}) },
        { '@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: `${d.name} — Portfolio`, author: { '@id': SITE + '/#person' }, inLanguage: 'en' },
        { '@type': 'ItemList', name: 'Selected work', itemListElement: d.work.map((w, i) => ({ '@type': 'ListItem', position: i + 1,
          item: { '@type': 'CreativeWork', name: w.name, url: `${SITE}/work/${w.slug}`, genre: w.track, ...(w.desc ? { description: w.desc } : {}), ...(w.parts.length ? { hasPart: w.parts.map((n) => ({ '@type': 'CreativeWork', name: n })) } : {}), creator: { '@id': SITE + '/#person' } } })) },
      ] };
      const head = [
        `<title>${esc(title)}</title>`,
        `<meta name="description" content="${esc(descAll)}">`,
        `<link rel="canonical" href="${SITE}/">`,
        `<meta property="og:type" content="website">`,
        `<meta property="og:site_name" content="${esc(d.name)}">`,
        `<meta property="og:title" content="${esc(title)}">`,
        `<meta property="og:description" content="${esc(d.subtitle)}">`,
        `<meta property="og:url" content="${SITE}/">`,
        `<meta property="og:image" content="${og}">`,
        `<meta property="og:image:width" content="1200">`,
        `<meta property="og:image:height" content="630">`,
        `<meta name="twitter:card" content="summary_large_image">`,
        `<meta name="twitter:title" content="${esc(title)}">`,
        `<meta name="twitter:description" content="${esc(d.subtitle)}">`,
        `<meta name="twitter:image" content="${og}">`,
        `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
      ].join('\n');
      const groups = {};
      d.work.forEach((w) => { (groups[w.track] = groups[w.track] || []).push(w); });
      const para = (t) => t.split(/\n\s*\n/).map((p) => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');
      const svcBlock = (v, lang) => v ? `<section${lang ? ` lang="${lang}" dir="rtl"` : ''}><h2>${esc(v.title)}</h2><p>${esc(v.intro)}</p><ul>${v.items.map((n) => `<li>${esc(n)}</li>`).join('')}</ul><p>${esc(v.contact)}</p></section>` : '';
      const svcHtml = d.services ? svcBlock(d.services.en) + svcBlock(d.services.he, 'he') : '';
      const body = `<main class="seo-text">
<h1>${esc(d.name)}</h1>
${(d.seo.alternateName || []).length ? `<p>Also written: ${esc([].concat(d.seo.alternateName).join(' · '))}</p>` : ''}
<p>${esc(d.roles)}</p>
<p>${esc(d.subtitle)}</p>
${d.about ? `<section><h2>About</h2>${para(d.about)}</section>` : ''}
<section><h2>Work</h2>
${Object.entries(groups).map(([g, list]) => `<h3>${esc(g)}</h3>\n${list.map((w) => `<article><h4><a href="/work/${esc(w.slug)}">${esc(w.name)}</a></h4>${w.desc ? para(w.desc) : ''}${w.parts.length ? `<ul>${w.parts.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</article>`).join('\n')}`).join('\n')}
</section>
${svcHtml}
<section><h2>Elsewhere</h2><ul>${d.sameAs.map((u) => `<li><a href="${esc(u)}">${esc(u.includes('linkedin') ? 'LinkedIn' : u.includes('instagram') ? 'Instagram' : u)}</a></li>`).join('')}</ul></section>
</main>`;
      return html
        .replace(/<title>[\s\S]*?<\/title>\s*/, '')
        .replace(/<meta name="description"[^>]*>\s*/, '')
        .replace('</head>', head + '\n<style>.seo-text{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}</style>\n</head>')
        .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
    },
    generateBundle() {
      const d = seoData();
      const alt = [].concat(d.seo.alternateName || []);
      const lines = [`# ${d.name}`, '', `> ${d.roles}. ${d.subtitle}`, '', ...(alt.length ? [`Also written: ${alt.join(', ')}`, ''] : []), `Portfolio: ${SITE}/`, ...d.sameAs.map((u) => `- ${u}`), ''];
      if (d.about) lines.push('## About', '', d.about, '');
      const svcLines = (v) => { if (v) lines.push(`## ${v.title}`, '', v.intro, '', ...v.items.map((n) => `- ${n}`), '', v.contact, ''); };
      if (d.services) svcLines(d.services.en);
      lines.push('## Work', '');
      let g = null;
      for (const w of d.work) {
        if (w.track !== g) { if (g) lines.push(''); g = w.track; lines.push(`### ${g}`, ''); }
        lines.push(`- **[${w.name}](${SITE}/work/${w.slug})**${w.desc ? ': ' + w.desc.replace(/\s*\n+\s*/g, ' ') : ''}${w.parts.length ? ' (' + w.parts.join(', ') + ')' : ''}`);
      }
      lines.push('');
      if (d.services) svcLines(d.services.he);
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: lines.join('\n') });
      const urls = [SITE + '/', ...d.work.map((w) => `${SITE}/work/${w.slug}`)];
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n` });
    },
    // One page per work at /work/<slug>: the built index.html with that work's title, description,
    // share tags, structured data and text. The app reads the address and opens that clip.
    closeBundle() {
      if (!fs.existsSync('dist/index.html')) return;
      const d = seoData();
      const base = fs.readFileSync('dist/index.html', 'utf8');
      const para = (t) => t.split(/\n\s*\n/).map((p) => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');
      for (const w of d.work) {
        if (!w.slug) continue;
        const url = `${SITE}/work/${w.slug}`;
        const title = `${w.name} — ${d.name}`;
        const desc = short(w.desc || `${w.name} by ${d.name}.`);
        const img = w.image || SITE + '/og.jpg';
        const ld = { '@context': 'https://schema.org', '@graph': [
          { '@type': 'CreativeWork', '@id': url + '#work', name: w.name, url, genre: w.track, ...(w.desc ? { description: w.desc } : {}), image: img,
            ...(w.parts.length ? { hasPart: w.parts.map((n) => ({ '@type': 'CreativeWork', name: n })) } : {}),
            creator: { '@type': 'Person', '@id': SITE + '/#person', name: d.name, ...(d.seo.alternateName ? { alternateName: d.seo.alternateName } : {}), url: SITE + '/' } },
          { '@type': 'BreadcrumbList', itemListElement: [
            { '@type': 'ListItem', position: 1, name: d.name, item: SITE + '/' },
            { '@type': 'ListItem', position: 2, name: w.name, item: url } ] },
        ] };
        const others = d.work.filter((o) => o.slug && o.slug !== w.slug);
        const body = `<main class="seo-text">
<p><a href="/">${esc(d.name)}</a> · ${esc(w.track)}</p>
<h1>${esc(w.name)}</h1>
${w.desc ? para(w.desc) : ''}${w.parts.length ? `<ul>${w.parts.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
<section><h2>More work by ${esc(d.name)}</h2><ul>${others.map((o) => `<li><a href="/work/${esc(o.slug)}">${esc(o.name)}</a></li>`).join('')}</ul></section>
</main>`;
        let h = base
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
          .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(desc)}">`)
          .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`)
          .replace(/<meta property="og:type" content="[^"]*">/, '<meta property="og:type" content="article">')
          .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`)
          .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(desc)}">`)
          .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${url}">`)
          .replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${esc(img)}">`)
          .replace(/<meta property="og:image:width"[^>]*>\s*<meta property="og:image:height"[^>]*>\s*/, w.image ? '' : '$&')
          .replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${esc(title)}">`)
          .replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${esc(desc)}">`)
          .replace(/<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="${esc(img)}">`)
          .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`)
          .replace(/<div id="root">[\s\S]*?<\/main><\/div>/, `<div id="root">${body}</div>`);
        fs.mkdirSync(`dist/work/${w.slug}`, { recursive: true });
        fs.writeFileSync(`dist/work/${w.slug}/index.html`, h);
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), devApi(), seoPlugin()],
});
