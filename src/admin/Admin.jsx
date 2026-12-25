import { useEffect, useMemo, useRef, useState } from 'react';
import './admin.css';

const KINDS = [
  ['product', 'מוצר (BUILD)'],
  ['design', 'עיצוב'],
  ['video', 'וידאו'],
  ['about', 'אודות'],
  ['contact', 'יצירת קשר'],
  ['next', 'הפרויקט הבא שלך'],
];
const DEFAULT_KIND = ['product', 'design', 'video', 'about'];
const TOTAL = 300;
const MIN_LEN = 3;

const BC_LABELS = {
  pre: 'לפני ההמראה',
  go: 'המראה (GO)',
  first: 'תפיסה ראשונה',
  build: 'תפיסת BUILD',
  design: 'תפיסת DESIGN',
  video: 'תפיסת VIDEO',
  miss: 'פספוס קליפ',
  zoom: 'רגע הזום על הטייס',
  idle: 'רגעים ריקים בטיסה',
  land: 'תחילת הנחיתה',
};
const UI_LABELS = {
  you: 'תווית המבקר',
  tower: 'שם המגדל',
  open: 'כותרת החלון',
  talk: 'רמז במחשב (מעבר עכבר)',
  talkKey: 'רמז במקלדת',
  tap: 'רמז בפלאפון',
  ask: 'כותרת השאלות',
  close: 'כפתור סגירה',
  done: 'שורה כשכל השאלות נענו',
};

const clone = (x) => JSON.parse(JSON.stringify(x));

async function api(path, opts = {}) {
  const r = await fetch(path, {
    credentials: 'same-origin',
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  let j = {};
  try { j = await r.json(); } catch (e) { /* empty */ }
  if (!r.ok) throw new Error(j.error || 'שגיאה ' + r.status);
  return j;
}

function fmt(sec) {
  const s = Math.max(0, Math.round(sec));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

/* ---------------------------------------------------------------- login */
function Login({ onDone }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await api('/api/login', { method: 'POST', body: JSON.stringify({ password: pw }) });
      onDone();
    } catch (e2) {
      setErr(e2.message === 'wrong password' ? 'סיסמה שגויה' : e2.message);
    }
    setBusy(false);
  };
  return (
    <div className="adm-login">
      <form onSubmit={submit} className="adm-card">
        <div className="adm-kicker">CONTROL PANEL</div>
        <h1>OMRIE LEVY</h1>
        <label>סיסמה
          <input type="password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
        </label>
        {err && <div className="adm-err">{err}</div>}
        <button className="adm-btn primary" disabled={busy || !pw}>{busy ? 'נכנס…' : 'כניסה'}</button>
      </form>
    </div>
  );
}

/* --------------------------------------------------------------- upload */
function UploadField({ label, value, onChange, accept }) {
  const [state, setState] = useState('');
  const inp = useRef(null);
  const pick = async (file) => {
    if (!file) return;
    setState('מעלה… 0%');
    try {
      const { upload } = await import('@vercel/blob/client');
      const blob = await upload('media/' + file.name, file, {
        access: 'public',
        handleUploadUrl: '/api/upload',
        onUploadProgress: (p) => setState('מעלה… ' + Math.round(p.percentage) + '%'),
      });
      onChange(blob.url);
      setState('הועלה ✓');
    } catch (e) {
      setState('ההעלאה נכשלה: ' + (e.message || e));
    }
  };
  const isVideo = accept.startsWith('video');
  return (
    <div className="adm-field">
      <span className="adm-label">{label}</span>
      <div className="adm-row">
        <input dir="ltr" placeholder="https://…" value={value || ''} onChange={(e) => onChange(e.target.value)} />
        <button type="button" className="adm-btn" onClick={() => inp.current && inp.current.click()}>העלאה</button>
        {value ? <button type="button" className="adm-btn ghost" onClick={() => onChange('')}>הסרה</button> : null}
        <input ref={inp} type="file" accept={accept} hidden onChange={(e) => pick(e.target.files[0])} />
      </div>
      {state && <div className="adm-hint">{state}</div>}
      {value ? (isVideo
        ? <video className="adm-preview" src={value} controls muted playsInline />
        : <img className="adm-preview" src={value} alt="" />) : null}
    </div>
  );
}

/* ------------------------------------------------------------- timeline */
function Timeline({ tracks, sel, onSelect, onChangeClip, onAdd, zoom }) {
  const drag = useRef(null);
  const bounds = (ti, ci) => {
    const clips = tracks[ti].clips;
    const c = clips[ci];
    let lo = 0, hi = TOTAL;
    clips.forEach((k, i) => {
      if (i === ci) return;
      if (k.start + k.len <= c.start + 0.001) lo = Math.max(lo, k.start + k.len);
      else if (k.start >= c.start + c.len - 0.001) hi = Math.min(hi, k.start);
    });
    return { lo, hi };
  };
  const down = (e, ti, ci, mode) => {
    e.stopPropagation();
    e.preventDefault();
    onSelect({ ti, ci });
    const c = tracks[ti].clips[ci];
    drag.current = { ti, ci, mode, x0: e.clientX, s0: c.start, l0: c.len, ...bounds(ti, ci) };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    const du = Math.round((e.clientX - d.x0) / zoom);
    let start = d.s0, len = d.l0;
    if (d.mode === 'move') start = Math.max(d.lo, Math.min(d.hi - d.l0, d.s0 + du));
    else if (d.mode === 'l') { start = Math.max(d.lo, Math.min(d.s0 + d.l0 - MIN_LEN, d.s0 + du)); len = d.s0 + d.l0 - start; }
    else { len = Math.max(MIN_LEN, Math.min(d.hi - d.s0, d.l0 + du)); }
    onChangeClip(d.ti, d.ci, { start, len });
  };
  const up = () => { drag.current = null; };
  const ticks = [];
  for (let t = 0; t <= TOTAL; t += 10) ticks.push(t);
  return (
    <div className="adm-tl" dir="ltr">
      <div className="adm-tl-heads">
        <div className="adm-tl-rulerhead">00:00</div>
        {tracks.map((tr, ti) => (
          <div key={ti} className="adm-tl-head" style={{ color: tr.color }}>
            <b>{tr.id}</b><span>{tr.sub}</span>
            <button type="button" className="adm-add" onClick={() => onAdd(ti)} title="הוסף קליפ">+ קליפ</button>
          </div>
        ))}
      </div>
      <div className="adm-tl-scroll">
        <div className="adm-tl-inner" style={{ width: TOTAL * zoom + 40 }}>
          <div className="adm-tl-ruler">
            {ticks.map((t) => (
              <div key={t} className={'adm-tick' + (t % 30 === 0 ? ' major' : '')} style={{ left: t * zoom }}>{t % 30 === 0 ? fmt(t) : ''}</div>
            ))}
          </div>
          {tracks.map((tr, ti) => (
            <div key={ti} className="adm-tl-row">
              {tr.clips.map((c, ci) => {
                const on = sel && sel.ti === ti && sel.ci === ci;
                const next = c.kind === 'next';
                return (
                  <div
                    key={ci}
                    className={'adm-clip' + (on ? ' on' : '') + (next ? ' next' : '')}
                    style={{ left: c.start * zoom, width: c.len * zoom, background: next ? 'transparent' : tr.bg, borderColor: on ? '#FF6B2C' : tr.color }}
                    onPointerDown={(e) => down(e, ti, ci, 'move')}
                    onPointerMove={move}
                    onPointerUp={up}
                    onPointerCancel={up}
                    title={c.name}
                  >
                    {c.image ? <div className="adm-clip-thumb" style={{ backgroundImage: `url(${c.image})` }} /> : null}
                    <span className="adm-clip-name">{c.name}</span>
                    <span className="adm-clip-len">{Math.round(c.len)}s</span>
                    <div className="adm-edge l" onPointerDown={(e) => down(e, ti, ci, 'l')} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
                    <div className="adm-edge r" onPointerDown={(e) => down(e, ti, ci, 'r')} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ clip form */
function ClipForm({ track, clip, onChange, onDelete, limits }) {
  if (!clip) return <div className="adm-side empty">בחר קליפ בטיימליין כדי לערוך אותו, או גרור אותו כדי להזיז ולקצר.</div>;
  const set = (k, v) => onChange({ [k]: v });
  const setMeta = (k, v) => onChange({ meta: { ...(clip.meta || {}), [k]: v } });
  const num = (k, v) => {
    let n = Math.round(Number(v) || 0);
    if (k === 'start') n = Math.max(limits.lo, Math.min(limits.hi - clip.len, n));
    if (k === 'len') n = Math.max(MIN_LEN, Math.min(limits.hi - clip.start, n));
    set(k, n);
  };
  return (
    <div className="adm-side">
      <div className="adm-side-head" style={{ color: track.color }}>{track.id} · {track.sub}</div>
      <label className="adm-field"><span className="adm-label">שם הקליפ</span>
        <input value={clip.name || ''} onChange={(e) => set('name', e.target.value)} />
      </label>
      <label className="adm-field"><span className="adm-label">סוג</span>
        <select value={clip.kind || 'product'} onChange={(e) => set('kind', e.target.value)}>
          {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </label>
      <div className="adm-row2">
        <label className="adm-field"><span className="adm-label">התחלה (שניות)</span>
          <input type="number" dir="ltr" value={Math.round(clip.start)} onChange={(e) => num('start', e.target.value)} />
        </label>
        <label className="adm-field"><span className="adm-label">אורך (שניות)</span>
          <input type="number" dir="ltr" value={Math.round(clip.len)} onChange={(e) => num('len', e.target.value)} />
        </label>
      </div>
      <label className="adm-field"><span className="adm-label">תיאור</span>
        <textarea rows={4} dir="auto" value={clip.body || ''} onChange={(e) => set('body', e.target.value)} />
      </label>
      <UploadField label="וידאו" accept="video/*" value={clip.video} onChange={(v) => set('video', v)} />
      <UploadField label="תמונה (גם תמונה ממוזערת בטיימליין)" accept="image/*" value={clip.image} onChange={(v) => set('image', v)} />
      <label className="adm-field"><span className="adm-label">טקסט במקום המדיה (כשאין וידאו או תמונה)</span>
        <input dir="auto" value={clip.media || ''} onChange={(e) => set('media', e.target.value)} />
      </label>
      {clip.kind === 'product' && (
        <div className="adm-row2">
          <label className="adm-field"><span className="adm-label">מה זה</span>
            <input dir="auto" value={(clip.meta && clip.meta.what) || ''} onChange={(e) => setMeta('what', e.target.value)} />
          </label>
          <label className="adm-field"><span className="adm-label">נבנה עם</span>
            <input dir="auto" value={(clip.meta && clip.meta.built) || ''} onChange={(e) => setMeta('built', e.target.value)} />
          </label>
        </div>
      )}
      {clip.kind === 'product' && (
        <label className="adm-check"><input type="checkbox" checked={!!clip.caseStudy} onChange={(e) => set('caseStudy', e.target.checked)} /> להציג Case study</label>
      )}
      {clip.kind === 'about' && (
        <label className="adm-check"><input type="checkbox" checked={!!clip.audio} onChange={(e) => set('audio', e.target.checked)} /> קליפ קול (צורת גל)</label>
      )}
      <button type="button" className="adm-btn danger" onClick={onDelete}>מחיקת הקליפ</button>
    </div>
  );
}

/* ---------------------------------------------------------------- tower */
function TowerTab({ tower, onChange }) {
  const [lang, setLang] = useState('he');
  const T = tower[lang];
  const upd = (fn) => { const t = clone(tower); fn(t[lang]); onChange(t); };
  return (
    <div className="adm-page">
      <div className="adm-langs">
        <button type="button" className={'adm-btn' + (lang === 'he' ? ' primary' : '')} onClick={() => setLang('he')}>עברית</button>
        <button type="button" className={'adm-btn' + (lang === 'en' ? ' primary' : '')} onClick={() => setLang('en')}>English</button>
      </div>
      <section className="adm-sec">
        <h2>שידורים בטיסה</h2>
        <p className="adm-hint">כל שורה היא הודעה נפרדת. כשיש כמה שורות, המגדל בוחר ביניהן לפי התור.</p>
        {Object.keys(BC_LABELS).map((k) => (
          <label key={k} className="adm-field"><span className="adm-label">{BC_LABELS[k]}</span>
            <textarea rows={Math.max(1, (T.bc[k] || []).length)} dir="auto" value={(T.bc[k] || []).join('\n')}
              onChange={(e) => upd((t) => { t.bc[k] = e.target.value.split('\n'); })}
              onBlur={(e) => upd((t) => { t.bc[k] = e.target.value.split('\n').map((s) => s.trim()).filter(Boolean); if (!t.bc[k].length) t.bc[k] = ['']; })} />
          </label>
        ))}
      </section>
      <section className="adm-sec">
        <h2>שיחה אחרי הנחיתה</h2>
        <label className="adm-field"><span className="adm-label">ברכת פתיחה</span>
          <textarea rows={2} dir="auto" value={T.greet} onChange={(e) => upd((t) => { t.greet = e.target.value; })} />
        </label>
        {T.qa.map((q, i) => (
          <div key={i} className="adm-qa">
            <div className="adm-qa-n">{i + 1}</div>
            <div className="adm-qa-body">
              <input dir="auto" placeholder="שאלה" value={q[0]} onChange={(e) => upd((t) => { t.qa[i][0] = e.target.value; })} />
              <textarea dir="auto" rows={2} placeholder="תשובה" value={q[1]} onChange={(e) => upd((t) => { t.qa[i][1] = e.target.value; })} />
            </div>
            <div className="adm-qa-ops">
              <button type="button" className="adm-btn ghost" disabled={i === 0} onClick={() => upd((t) => { const a = t.qa[i - 1]; t.qa[i - 1] = t.qa[i]; t.qa[i] = a; })}>▲</button>
              <button type="button" className="adm-btn ghost" disabled={i === T.qa.length - 1} onClick={() => upd((t) => { const a = t.qa[i + 1]; t.qa[i + 1] = t.qa[i]; t.qa[i] = a; })}>▼</button>
              <button type="button" className="adm-btn ghost" onClick={() => upd((t) => { t.qa.splice(i, 1); })}>✕</button>
            </div>
          </div>
        ))}
        <button type="button" className="adm-btn" onClick={() => {
          const t = clone(tower);
          ['en', 'he'].forEach((l) => t[l].qa.push(['', '']));
          onChange(t);
        }}>+ שאלה (בשתי השפות)</button>
        <p className="adm-hint">שאלה שנוספת כאן נוספת גם בשפה השנייה, כדי שהרשימות יישארו באותו אורך.</p>
      </section>
      <section className="adm-sec">
        <h2>תוויות בממשק המגדל</h2>
        {Object.keys(UI_LABELS).map((k) => (
          <label key={k} className="adm-field"><span className="adm-label">{UI_LABELS[k]}</span>
            <input dir="auto" value={T.ui[k] || ''} onChange={(e) => upd((t) => { t.ui[k] = e.target.value; })} />
          </label>
        ))}
      </section>
    </div>
  );
}

/* -------------------------------------------------------------- general */
function GeneralTab({ site, onChange }) {
  const set = (k, v) => onChange({ ...site, [k]: v });
  return (
    <div className="adm-page">
      <section className="adm-sec">
        <h2>מסך הפתיחה</h2>
        <div className="adm-hero" dir="ltr">
          <div className="k">{site.kicker}</div>
          <div className="n">{site.first}<br />{site.last}</div>
          <div className="t">{site.tagline}</div>
          {site.subtitle ? <div className="s">{site.subtitle}</div> : null}
        </div>
        <label className="adm-field"><span className="adm-label">שורה מעל השם</span><input dir="auto" value={site.kicker} onChange={(e) => set('kicker', e.target.value)} /></label>
        <div className="adm-row2">
          <label className="adm-field"><span className="adm-label">שם פרטי</span><input dir="auto" value={site.first} onChange={(e) => set('first', e.target.value)} /></label>
          <label className="adm-field"><span className="adm-label">שם משפחה</span><input dir="auto" value={site.last} onChange={(e) => set('last', e.target.value)} /></label>
        </div>
        <label className="adm-field"><span className="adm-label">שורת תיאור</span><input dir="auto" value={site.tagline} onChange={(e) => set('tagline', e.target.value)} /></label>
        <label className="adm-field"><span className="adm-label">קישור לאינסטגרם</span><input dir="ltr" value={site.instagram || ''} onChange={(e) => set('instagram', e.target.value)} /></label>
        <label className="adm-field"><span className="adm-label">משפט הסבר מתחת לכותרת</span><textarea dir="auto" rows={2} value={site.subtitle || ''} onChange={(e) => set('subtitle', e.target.value)} /></label>
        <p className="adm-hint">פרטי יצירת הקשר נמצאים בתיאור של קליפי CONTACT בטיימליין.</p>
      </section>
    </div>
  );
}


/* ----------------------------------------------------------------- stats */
// Same rule as workSlug() in the site, to show work names next to their counts.
const slugOf = (k) => String(k.slug || k.name || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const SPECIAL = { about: 'The Pilot Introduces Himself (About)', contact: 'CONTACT', next: '+ YOUR NEXT PROJECT', blank: 'קליפים בלי עבודה (ברכט)' };
const SOURCE_NAMES = { chatgpt: 'ChatGPT', claude: 'Claude', perplexity: 'Perplexity', gemini: 'Gemini', copilot: 'Copilot', google: 'גוגל (חיפוש)', bing: 'Bing (חיפוש)', duckduckgo: 'DuckDuckGo', instagram: 'אינסטגרם', linkedin: 'לינקדאין', facebook: 'פייסבוק', x: 'X (טוויטר)', whatsapp: 'וואטסאפ', youtube: 'יוטיוב', github: 'GitHub', email: 'מייל', direct: 'ישיר / לא ידוע' };
const AI_SOURCES = ['chatgpt', 'claude', 'perplexity', 'gemini', 'copilot'];
const sourceName = (k) => SOURCE_NAMES[k] || (k.startsWith('tag-') ? 'קישור מסומן: ' + k.slice(4) : k.startsWith('site-') ? k.slice(5).replace(/_/g, '.') : k);
let regionNames = null;
try { regionNames = new Intl.DisplayNames(['he'], { type: 'region' }); } catch (e) { /* old browser */ }
const countryName = (cc) => (cc === 'XX' ? 'לא ידוע' : (regionNames && regionNames.of(cc)) || cc);
const pct = (a, b) => (b ? Math.round((a / b) * 100) + '%' : '—');
const shortDay = (d) => { const [, m, dd] = d.split('-'); return `${+dd}.${+m}`; };

function StatsTab({ tracks }) {
  const [range, setRange] = useState(30);
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [hover, setHover] = useState(null);
  const load = (n) => { setErr(''); setData(null); api('/api/stats?days=' + n).then(setData).catch((e) => setErr(e.message)); };
  useEffect(() => { load(range); }, [range]);

  const names = useMemo(() => { const m = {}; (tracks || []).forEach((t) => t.clips.forEach((k) => { m[slugOf(k)] = k.name; })); return m; }, [tracks]);

  const head = (
    <div className="adm-st-head">
      <div>
        <div className="adm-kicker">PRIVATE · רק אתה רואה את זה</div>
        <h2>נתוני האתר</h2>
      </div>
      <div className="adm-st-range">
        {[[1, 'היום'], [7, '7 ימים'], [30, '30 יום'], [90, '90 יום']].map(([n, l]) => (
          <button key={n} type="button" className={'adm-btn' + (range === n ? ' primary' : ' ghost')} onClick={() => setRange(n)}>{l}</button>
        ))}
        <button type="button" className="adm-btn ghost" onClick={() => load(range)}>רענון</button>
      </div>
    </div>
  );
  if (err) return <div className="adm-st">{head}<div className="adm-st-note">הטעינה נכשלה: {err}</div></div>;
  if (!data) return <div className="adm-st">{head}<div className="adm-st-note">טוען…</div></div>;
  if (!data.storage) return <div className="adm-st">{head}<div className="adm-st-note">מאגר הנתונים (Upstash) עוד לא מחובר לפרויקט ב-Vercel, ולכן עדיין לא נאספים נתונים. אחרי החיבור והפרסום הבא הספירה מתחילה מאפס.</div></div>;
  if (data.error) return <div className="adm-st">{head}<div className="adm-st-note">המאגר לא זמין כרגע. נסה שוב עוד רגע.</div></div>;

  const days = data.days || [];
  const sum = (f) => days.reduce((a, d) => a + (Number(d[f]) || 0), 0);
  const visit = sum('visit'), play = sum('play'), tl = sum('timeline'), skip = sum('skip');
  const mob = sum('visit_m'), desk = sum('visit_d'), mc = sum('msg_contact'), mn = sum('msg_next');
  const max = Math.max(1, ...days.map((d) => Number(d.visit) || 0));
  const clips = Object.entries(data.clips || {}).sort((a, b) => b[1] - a[1]);
  const cmax = Math.max(1, ...clips.map((c) => c[1]));
  const sources = Object.entries(data.sources || {}).sort((a, b) => b[1] - a[1]);
  const smax = Math.max(1, ...sources.map((c) => c[1]));
  const aiTotal = sources.filter(([k]) => AI_SOURCES.includes(k)).reduce((a, [, v]) => a + v, 0);
  const countries = Object.entries(data.countries || {}).sort((a, b) => b[1] - a[1]);
  const gmax = Math.max(1, ...countries.map((c) => c[1]));
  const funnel = [['נכנסו לאתר', visit], ['התחילו לשחק (START ENGINE)', play], ['הגיעו לטיימליין', tl]];

  return (
    <div className="adm-st">
      {head}
      <div className="adm-st-tiles">
        <div className="adm-st-tile"><span>כניסות</span><b>{visit}</b><i>{data.uniq} מבקרים שונים</i></div>
        <div className="adm-st-tile"><span>התחילו לשחק</span><b>{play}</b><i>{pct(play, visit)} מהכניסות</i></div>
        <div className="adm-st-tile"><span>דילגו לעבודות</span><b>{skip}</b><i>{pct(skip, visit)} לחצו VIEW MY WORK</i></div>
        <div className="adm-st-tile"><span>הגיעו לטיימליין</span><b>{tl}</b><i>{pct(tl, visit)} מהכניסות</i></div>
        <div className="adm-st-tile"><span>הודעות</span><b>{mc + mn}</b><i>{mc} מ-<bdi>CONTACT</bdi></i><i>{mn} מ-<bdi>YOUR NEXT PROJECT</bdi></i></div>
      </div>

      <div className="adm-st-grid">
        <section className="adm-st-box">
          <h3>המסלול</h3>
          {funnel.map(([l, v]) => (
            <div key={l} className="adm-st-row">
              <div className="adm-st-label"><span>{l}</span><b>{v}</b></div>
              <div className="adm-st-bar"><div style={{ width: (visit ? (v / visit) * 100 : 0) + '%' }} /></div>
            </div>
          ))}
          <h3 style={{ marginTop: 22 }}>מכשירים</h3>
          {[['מחשב', desk], ['טלפון', mob]].map(([l, v]) => (
            <div key={l} className="adm-st-row">
              <div className="adm-st-label"><span>{l}</span><b>{v} · {pct(v, desk + mob)}</b></div>
              <div className="adm-st-bar"><div style={{ width: (desk + mob ? (v / (desk + mob)) * 100 : 0) + '%' }} /></div>
            </div>
          ))}
        </section>

        <section className="adm-st-box">
          <h3>אילו עבודות נפתחו</h3>
          {!clips.length && <div className="adm-st-note small">עוד לא נפתחה אף עבודה בטווח הזה.</div>}
          {clips.map(([k, v]) => (
            <div key={k} className="adm-st-row">
              <div className="adm-st-label"><span dir="auto">{names[k] || SPECIAL[k] || k}</span><b>{v}</b></div>
              <div className="adm-st-bar"><div style={{ width: (v / cmax) * 100 + '%' }} /></div>
            </div>
          ))}
        </section>
      </div>

      <div className="adm-st-grid">
        <section className="adm-st-box">
          <h3>מאיפה הגיעו</h3>
          {!!aiTotal && <div className="adm-st-note small" style={{ marginBottom: 10 }}>{aiTotal} כניסות ממנועי AI ({pct(aiTotal, visit)})</div>}
          {!sources.length && <div className="adm-st-note small">עוד אין נתונים בטווח הזה.</div>}
          {sources.map(([k, v]) => (
            <div key={k} className="adm-st-row">
              <div className="adm-st-label"><span dir="auto">{sourceName(k)}</span><b>{v} · {pct(v, visit)}</b></div>
              <div className="adm-st-bar"><div style={{ width: (v / smax) * 100 + '%' }} /></div>
            </div>
          ))}
        </section>
        <section className="adm-st-box">
          <h3>מדינות</h3>
          {!countries.length && <div className="adm-st-note small">עוד אין נתונים בטווח הזה.</div>}
          {countries.slice(0, 12).map(([k, v]) => (
            <div key={k} className="adm-st-row">
              <div className="adm-st-label"><span>{countryName(k)}</span><b>{v} · {pct(v, visit)}</b></div>
              <div className="adm-st-bar"><div style={{ width: (v / gmax) * 100 + '%' }} /></div>
            </div>
          ))}
        </section>
      </div>

      {days.length > 1 && (
        <section className="adm-st-box">
          <h3>כניסות לפי יום</h3>
          <div className="adm-st-chart" onMouseLeave={() => setHover(null)}>
            {days.map((d, i) => (
              <div key={d.day} className="adm-st-col" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0}
                aria-label={`${shortDay(d.day)}: ${Number(d.visit) || 0} כניסות`}>
                <div className="adm-st-colbar" style={{ height: ((Number(d.visit) || 0) / max) * 100 + '%', opacity: hover === null || hover === i ? 1 : 0.45 }} />
              </div>
            ))}
            {hover !== null && days[hover] && (
              <div className="adm-st-tip" style={{ left: `calc(${((hover + 0.5) / days.length) * 100}% )` }}>
                <b>{shortDay(days[hover].day)}</b>
                <span>{Number(days[hover].visit) || 0} כניסות · {Number(days[hover].play) || 0} שיחקו · {Number(days[hover].timeline) || 0} בטיימליין</span>
              </div>
            )}
          </div>
          <div className="adm-st-axis"><span>{shortDay(days[0].day)}</span><span dir="rtl">מקסימום {max} ביום</span><span>{shortDay(days[days.length - 1].day)}</span></div>
          <details className="adm-st-table">
            <summary>טבלה</summary>
            <table>
              <thead><tr><th>יום</th><th>כניסות</th><th>מבקרים שונים</th><th>שיחקו</th><th>דילגו</th><th>טיימליין</th><th>הודעות</th></tr></thead>
              <tbody>{days.slice().reverse().map((d) => (
                <tr key={d.day}><td>{shortDay(d.day)}</td><td>{d.visit || 0}</td><td>{d.uniq || 0}</td><td>{d.play || 0}</td><td>{d.skip || 0}</td><td>{d.timeline || 0}</td><td>{(Number(d.msg_contact) || 0) + (Number(d.msg_next) || 0)}</td></tr>
              ))}</tbody>
            </table>
          </details>
        </section>
      )}
      <div className="adm-st-note small">הכניסות שלך כשאתה מחובר לפאנל לא נספרות, וגם לא רובוטים. "מבקרים שונים" זו הערכה לפי דפדפן.</div>
    </div>
  );
}

/* ----------------------------------------------------------------- main */
export default function Admin() {
  const [authed, setAuthed] = useState(null);
  const [content, setContent] = useState(null);
  const [saved, setSaved] = useState(null);
  const [sha, setSha] = useState('');
  const [tab, setTab] = useState('clips');
  const [sel, setSel] = useState(null);
  const [zoom, setZoom] = useState(6);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const dirty = useMemo(() => content && saved && JSON.stringify(content) !== JSON.stringify(saved), [content, saved]);

  const load = async () => {
    setMsg('טוען…');
    try {
      const j = await api('/api/content');
      setContent(j.content); setSaved(clone(j.content)); setSha(j.sha); setMsg('');
    } catch (e) { setMsg('הטעינה נכשלה: ' + e.message); }
  };
  useEffect(() => {
    document.title = 'Control panel — OMRIE LEVY';
    document.documentElement.style.overflow = 'auto';
    document.body.style.overflow = 'auto';
    api('/api/login').then((j) => { setAuthed(!!j.authed); if (j.authed) load(); }).catch(() => setAuthed(false));
  }, []);
  useEffect(() => {
    const h = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  if (authed === null) return <div className="adm-root"><div className="adm-center">טוען…</div></div>;
  if (!authed) return <div className="adm-root"><Login onDone={() => { setAuthed(true); load(); }} /></div>;
  if (!content) return <div className="adm-root"><div className="adm-center">{msg || 'טוען…'}</div></div>;

  const save = async () => {
    setBusy(true); setMsg('שומר…');
    try {
      const j = await api('/api/content', { method: 'POST', body: JSON.stringify({ content, sha }) });
      setSha(j.sha); setSaved(clone(content));
      setMsg('נשמר ✓ האתר יתעדכן בעוד כדקה');
    } catch (e) { setMsg('השמירה נכשלה: ' + e.message); }
    setBusy(false);
  };
  const logout = async () => { await api('/api/login', { method: 'DELETE' }).catch(() => {}); setAuthed(false); setContent(null); };

  const setTracks = (fn) => { const c = clone(content); fn(c.tracks); setContent(c); };
  const changeClip = (ti, ci, patch) => setTracks((t) => { Object.assign(t[ti].clips[ci], patch); });
  const addClip = (ti) => setTracks((t) => {
    const clips = t[ti].clips.slice().sort((a, b) => a.start - b.start);
    let s = 0, at = -1;
    for (const k of clips) { if (k.start - s >= 20) { at = s; break; } s = Math.max(s, k.start + k.len); }
    if (at < 0 && TOTAL - s >= 10) at = s;
    if (at < 0) { setMsg('אין מקום פנוי בערוץ הזה. קצר או מחק קליפ קודם.'); return; }
    t[ti].clips.push({ name: '[NEW CLIP]', start: at, len: Math.min(20, TOTAL - at), kind: DEFAULT_KIND[ti], body: '' });
    setSel({ ti, ci: t[ti].clips.length - 1 });
  });
  const delClip = () => {
    if (!sel) return;
    if (!window.confirm('למחוק את הקליפ "' + content.tracks[sel.ti].clips[sel.ci].name + '"?')) return;
    setTracks((t) => { t[sel.ti].clips.splice(sel.ci, 1); });
    setSel(null);
  };
  const limits = (() => {
    if (!sel) return { lo: 0, hi: TOTAL };
    const clips = content.tracks[sel.ti].clips; const c = clips[sel.ci];
    let lo = 0, hi = TOTAL;
    clips.forEach((k, i) => { if (i === sel.ci) return; if (k.start + k.len <= c.start + 0.001) lo = Math.max(lo, k.start + k.len); else if (k.start >= c.start + c.len - 0.001) hi = Math.min(hi, k.start); });
    return { lo, hi };
  })();
  const selClip = sel && content.tracks[sel.ti] ? content.tracks[sel.ti].clips[sel.ci] : null;

  return (
    <div className="adm-root" dir="rtl">
      <header className="adm-top">
        <div className="adm-brand">OMRIE LEVY <span>· פאנל ניהול</span></div>
        <nav className="adm-tabs">
          {[['clips', 'טיימליין'], ['tower', 'מגדל הפיקוח'], ['general', 'טקסטים כלליים'], ['stats', 'נתונים']].map(([k, l]) => (
            <button key={k} type="button" className={'adm-tab' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{l}</button>
          ))}
        </nav>
        <div className="adm-actions">
          <span className="adm-msg">{dirty && !busy ? 'יש שינויים שלא נשמרו' : msg}</span>
          <button type="button" className="adm-btn ghost" disabled={!dirty || busy} onClick={() => { setContent(clone(saved)); setSel(null); }}>ביטול שינויים</button>
          <button type="button" className="adm-btn primary" disabled={!dirty || busy} onClick={save}>שמירה ופרסום</button>
          <a className="adm-btn ghost" href="/" target="_blank" rel="noreferrer">צפייה באתר ↗</a>
          <button type="button" className="adm-btn ghost" onClick={logout}>יציאה</button>
        </div>
      </header>
      {tab === 'clips' && (
        <div className="adm-clips">
          <div className="adm-tl-wrap">
            <div className="adm-tl-tools">
              <span>גוררים קליפ כדי להזיז אותו, ואת הקצוות שלו כדי לקצר או להאריך. לחיצה על קליפ פותחת את הפרטים שלו.</span>
              <label>זום <input type="range" min="3" max="14" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} /></label>
            </div>
            <Timeline tracks={content.tracks} sel={sel} onSelect={setSel} onChangeClip={changeClip} onAdd={addClip} zoom={zoom} />
          </div>
          <ClipForm track={sel ? content.tracks[sel.ti] : null} clip={selClip} limits={limits}
            onChange={(patch) => changeClip(sel.ti, sel.ci, patch)} onDelete={delClip} />
        </div>
      )}
      {tab === 'tower' && <TowerTab tower={content.tower} onChange={(tower) => setContent({ ...content, tower })} />}
      {tab === 'stats' && <StatsTab tracks={content.tracks} />}
      {tab === 'general' && <GeneralTab site={content.site} onChange={(site) => setContent({ ...content, site })} />}
    </div>
  );
}
