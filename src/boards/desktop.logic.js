/* Generated from the Claude Design prototype. */

export default function make(DCLogic, CONTENT) {
return class Component extends DCLogic {
constructor(props) {
super(props);
this.state = { lang: 'en', phase: 'intro', touched: false, step: 0, sx: 0, sy: 0, view: 0, ti: 2, x: 6, mode: 'key', mx: 0, my: 0, face: 1, moved: false, open: null, drag: null, smooth: true };
this.stage = null;
this.timers = [];
}
onVis() { const vids = [this.monVid, this.voiceEl, this.pinVid].concat(Object.values(this.gridEls || {})); if (document.hidden) { this.hidPlay = vids.filter((v) => v && !v.paused); this.hidPlay.forEach((v) => { try { v.pause(); } catch (err) {} }); this.acWas = !!(this.ac && this.ac.state === 'running'); if (this.acWas) { try { this.ac.suspend(); } catch (err) {} } } else { if (this.ac && this.acWas) { try { this.ac.resume(); } catch (err) {} } (this.hidPlay || []).forEach((v) => { if (v && v.isConnected && (this.state.phase === 'page' || v === this.pinVid)) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } }); this.hidPlay = []; } }
adminCheck() { try { fetch('/api/login', { cache: 'no-store', credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.authed) this.setState({ isAdmin: true }); }).catch(() => {}); } catch (err) {} }
saveDefault() { if (this.state.saveSt === 'saving') return; this.setState({ saveSt: 'saving' }); const D = this.data(); const fail = (m) => { this.setState({ saveSt: 'error', saveMsg: m }); clearTimeout(this.saveT); this.saveT = setTimeout(() => this.setState({ saveSt: null }), 6000); };
fetch('/api/content', { cache: 'no-store', credentials: 'same-origin' }).then((r) => r.json().then((j) => ({ ok: r.ok, j: j }))).then(({ ok, j }) => { if (!ok || !j.content) throw new Error((j && j.error) || 'not signed in'); const c = j.content; let n = 0; (c.tracks || []).forEach((tr, ti) => (tr.clips || []).forEach((k, ci) => { const m = D[ti] && D[ti].clips[ci]; if (m && m.name === k.name) { k.start = Math.round(m.start * 25) / 25; k.len = Math.round(m.len * 25) / 25; n++; } })); if (!n) throw new Error('nothing matched'); return fetch('/api/content', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: c, sha: j.sha, message: 'Arrange the timeline from the site' }) }); }).then((r) => r.json().then((j) => ({ ok: r.ok, j: j }))).then(({ ok, j }) => { if (!ok) throw new Error((j && j.error) || 'save failed'); this.setState({ saveSt: 'done' }); clearTimeout(this.saveT); this.saveT = setTimeout(() => this.setState({ saveSt: null }), 8000); }).catch((e) => fail(String((e && e.message) || e))); }
componentDidMount() { this.layoutLoad(); this.adminCheck(); this.track('visit'); this.deepLink(); this.hintArm(); this.visH = () => this.onVis(); document.addEventListener('visibilitychange', this.visH);
this.wheelH = (e) => {
const ph = this.state.phase;
if (ph !== 'timeline' && ph !== 'page') return;
if (ph === 'page' && this.pos(e).my >= 268) return;
e.preventDefault();
const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
const st = this.state;
if (ph === 'timeline') { this.panBy(d, false); return; }
const v = Math.max(0, Math.min(this.vmax(), st.view + d / this.pz()));
const upd = { view: v, moved: true, smooth: false };
this.setState(upd);
};
this.keyH = (e) => this.handleKey(e);
this.keys = {}; this.svx = 0; this.svy = 0;
this.keyUpH = (e) => { if (this.keys) delete this.keys[e.key]; };
this.blurH = () => { this.keys = {}; };
if (this.stage) { this.stage.addEventListener('wheel', this.wheelH, { passive: false }); this.stage.focus({ preventScroll: true }); }
window.addEventListener('keydown', this.keyH); window.addEventListener('keyup', this.keyUpH); window.addEventListener('blur', this.blurH);
this.journey(false);
}
componentWillUnmount() { if (this.visH) document.removeEventListener('visibilitychange', this.visH); if (this.twIv) clearInterval(this.twIv); this.clearT(); this.clearDemo(); if (this.raf) cancelAnimationFrame(this.raf); if (this.stage && this.wheelH) { this.stage.removeEventListener('wheel', this.wheelH); } window.removeEventListener('keydown', this.keyH); window.removeEventListener('keyup', this.keyUpH); window.removeEventListener('blur', this.blurH); }
pageVals(o, tracks) {
const st = this.state;
const kind = o ? o.kind : '';
const media = (kind === 'video' || kind === 'design' || kind === 'product') && !(o && o.blank);
const m = (o && o.meta) || {};
const rv = (o && o.reel && o.videos && o.videos.length) ? o.videos[Math.min(st.vi || 0, o.videos.length - 1)] : null;
const rm = (rv && rv.meta) || null;
const metaRows = rm ? [{ k: 'ROLE', v: rm.role || '[ROLE]' }, { k: 'CLIENT', v: rm.client || '[CLIENT]' }, { k: 'TOOLS', v: rm.tools || '[TOOLS]' }, { k: 'YEAR', v: rm.year || '[YEAR]' }] : (rv && kind !== 'design' && kind !== 'product') ? [{ k: 'FILM', v: rv.name || '[FILM NAME]' }, { k: 'BRAND', v: rv.brand || '[BRAND]' }] : kind === 'product'
  ? [{ k: 'WHAT', v: m.what || '[WHAT IT IS]' }, { k: 'STATUS', v: m.status || '[STATUS]' }, { k: 'BUILT WITH', v: m.built || '[TOOLS]' }, { k: 'YEAR', v: m.year || '[YEAR]' }]
  : [{ k: 'ROLE', v: m.role || '[ROLE]' }, { k: 'CLIENT', v: m.client || '[CLIENT]' }, { k: 'TOOLS', v: m.tools || '[TOOLS]' }, { k: 'YEAR', v: m.year || '[YEAR]' }];
let prev = null, next = null;
if (o) {
  const list = this.navList(o.ti);
  const i = list.findIndex((k) => k.start === o.start && k.name === o.name);
  if (i > 0) prev = list[i - 1];
  if (i >= 0 && i < list.length - 1) next = list[i + 1];
}
const img = st.img || 1;
const demo = st.demo || 0;
const plan = [['00:00', 'Hook: drone over the city', 'V1'], ['00:04', 'Title card', 'V2'], ['00:07', 'Interview, the best line', 'V1'], ['00:00', 'Music bed, full length', 'A1'], ['00:14', 'B-roll montage', 'V1'], ['00:22', 'Logo and music out', 'V2']];
const span = [[0, 4], [4, 7], [7, 14], [0, 30], [14, 22], [22, 30]];
const shortN = ['Drone', 'Title', 'Interview', 'Music bed', 'B-roll', 'Logo'];
const pxs = 13;
const trackDefs = [{ id: 'V2', color: '#A996D9', bg: '#5E4E86' }, { id: 'V1', color: '#6FA8C9', bg: '#2F5E7A' }, { id: 'A1', color: '#E7B98F', bg: '#4A3A2E' }];
const demoTracks = trackDefs.map((t) => ({ id: t.id, color: t.color, bg: t.bg, clips: plan.map((p, i) => ({ p: p, i: i })).filter((q) => q.p[2] === t.id).map((q) => ({ left: span[q.i][0] * pxs, w: (span[q.i][1] - span[q.i][0]) * pxs - 2, name: shortN[q.i], op: demo > q.i ? 1 : 0, sc: demo > q.i ? 1 : 0.6 })) }));
const chat = st.chat || [];
const replies = [
  ['Issue a receipt for ₪1,200', 'Receipt #0042 for ₪1,200 is issued ✓ I sent the PDF to your client.'],
  ['When is my next VAT report?', "Your next report is due on [DATE]. I'll remind you three days before."],
  ['Remind me about open invoices', "Done ✓ Every Sunday at 10:00 I'll send you the list of unpaid invoices."]
];
const used = chat.filter((x) => x.mine).map((x) => x.text);
const msgs = [{ mine: false, text: "Hi! I'm your tax assistant. What do you need?" }].concat(chat);
if (st.typing) msgs.push({ mine: false, text: '…' });
return {
  setPanel: (el) => { this.panel = el; }, setMonVid: (el) => { this.monVid = el; },
  isMedia: media, notMedia: !!o && !media,
  isVideo: kind === 'video' || kind === 'product', isDesign: kind === 'design', isProduct: false, showMonitor: media,
  isContact: kind === 'contact', svcOn: (kind === 'about' || kind === 'contact') && !!((this.siteTexts() || {}).services || {}).en, svcTitle: ((((this.siteTexts() || {}).services || {}).en || {}).title || '').toUpperCase(), svcIntro: (((this.siteTexts() || {}).services || {}).en || {}).intro || '', svcItems: ((((this.siteTexts() || {}).services || {}).en || {}).items || []).map((t) => ({ t: t })), svcContact: (((this.siteTexts() || {}).services || {}).en || {}).contact || '', svcWheel: (e) => { if (e && e.stopPropagation) e.stopPropagation(); },
  monTag: (o && o.monLabel) || (kind === 'design' ? 'STILLS' : 'PLAYBACK'), designGal: kind === 'design' && !(o && (o.embed || o.reel)), monTagFull: (kind === 'design' && o && (o.embed || o.reel) && !o.monLabel) ? '' : '● ' + ((o && o.monLabel) || (kind === 'design' ? 'STILLS' : 'PLAYBACK')),
  monVideo: (rv && rv.set) ? (rv.set[Math.min(st.wi || 0, rv.set.length - 1)].video || '') : (rv && rv.grid) ? '' : (o && o.videos && o.videos.length ? (o.videos[Math.min(st.vi || 0, o.videos.length - 1)].video || '') : ((o && o.video) || '')), monColW: (st.monVert && o && !o.embed && st.monVert === (rv ? rv.video : o.video)) ? 266 : 760, monHdrFs: (st.monVert && o && !o.embed && st.monVert === (rv ? rv.video : o.video)) ? 10 : 11, monHdrLs: (st.monVert && o && !o.embed && st.monVert === (rv ? rv.video : o.video)) ? '0.02em' : '0.08em', monHt: (st.monVert && o && !o.embed && st.monVert === (rv ? rv.video : o.video)) ? 470 : 428, monMeta: (e) => { const v = e && e.currentTarget; if (!v || !v.videoWidth) return; const src = v.getAttribute('src'); const vert = v.videoHeight > v.videoWidth; if (vert && this.state.monVert !== src) this.setState({ monVert: src }); else if (!vert && this.state.monVert === src) this.setState({ monVert: null }); }, monImage: o && !o.video && !(o.videos && o.videos.length) && o.image ? o.image : '', monPoster: (rv && rv.set) ? (rv.set[Math.min(st.wi || 0, rv.set.length - 1)].image || '') : (o && o.videos && o.videos.length ? (o.videos[Math.min(st.vi || 0, o.videos.length - 1)].image || o.image || '') : ((o && o.image) || '')), hasSamples: !!(o && o.videos && o.videos.length > 1 && !o.reel), isVideoPlain: (kind === 'video' || kind === 'product') && !(o && (o.video || o.embed || (o.videos && o.videos.length))), monFootDisp: ((kind === 'design' && !(o && (o.embed || o.reel))) || !!(o && o.videos && o.videos.length > 1 && !o.reel) || ((kind === 'video' || kind === 'product') && !(o && (o.video || o.embed || (o.videos && o.videos.length))))) ? 'flex' : 'none', isReel: !!(o && o.reel && o.videos && o.videos.length >= 1), reelGrid: !!(rv && rv.grid), monBoxDisp: (rv && rv.grid) ? 'none' : 'block', setOn: !!(rv && rv.set), setBtns: ((rv && rv.set) ? rv.set : []).map((x, i) => { const on = i === Math.min(st.wi || 0, rv.set.length - 1); return { img: 'url(' + x.image + ') center/cover no-repeat', bd: on ? '#FF6B2C' : '#2B415A', op: on ? 1 : 0.7, n: String(i + 1).padStart(2, '0'), lbl: 'Animation ' + (i + 1), stop: (e) => { if (e && e.stopPropagation) e.stopPropagation(); }, pick: () => { this.setState({ wi: i }); setTimeout(() => this.reelPlay(), 80); } }; }), gridTiles: (rv && rv.grid ? rv.grid : []).map((g, i, arr) => { const W = 677, G = 8; const ar = (x) => x.ar || 1.7778; let w, h; if (arr.length >= 3 && i < 2) { h = Math.floor((W - G) / (ar(arr[0]) + ar(arr[1]))); w = Math.round(h * ar(g)); } else { w = W; h = Math.round(W / ar(g)); } const on = st.gsnd === i; return { w: w, h: h, src: g.video, poster: g.image || '', ref: this.gRef(i), tog: () => this.gTog(i), snd: on ? '♪ SOUND ON' : '♪ TAP FOR SOUND', bd: on ? tracks[o.ti].color : '#3A506A' }; }), reelTabs: (o && o.reel && o.videos ? o.videos : []).map((v, i) => { const on = i === Math.min(st.vi || 0, o.videos.length - 1); const col = tracks[o.ti].color; return { n: String(i + 1).padStart(2, '0'), name: v.name || ('FILM ' + (i + 1)), fg: on ? '#F4F1EA' : '#7F93A8', nc: on ? col : '#3A506A', bd: on ? col : 'transparent', bg: on ? 'rgba(255,255,255,0.04)' : 'transparent', pick: () => { if (i === Math.min(this.state.vi || 0, o.videos.length - 1)) { this.setState({ reelMan: true }); return; } this.sfx('tick'); this.setState({ vi: i, wi: 0, reelMan: true, gsnd: -1 }); setTimeout(() => this.reelPlay(), 80); } }; }), monEnded: () => { if (rv && rv.set) { if (this.state.phase !== 'page') return; this.setState({ wi: ((this.state.wi || 0) + 1) % rv.set.length }); setTimeout(() => this.reelPlay(), 80); return; } if (!o || !o.reel || !o.videos || o.videos.length < 2 || this.state.reelMan || this.state.phase !== 'page') return; this.setState({ vi: ((this.state.vi || 0) + 1) % o.videos.length, gsnd: -1 }); setTimeout(() => this.reelPlay(), 80); }, reelTS: (e) => { const t = e.touches && e.touches[0]; this.rsx = t ? t.clientX : null; this.rsy = t ? t.clientY : null; }, reelTE: (e) => { const t = e.changedTouches && e.changedTouches[0]; if (!t || this.rsx == null || !o || !o.reel || !o.videos) return; const dx = t.clientX - this.rsx, dy = t.clientY - this.rsy; this.rsx = null; if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return; const n = o.videos.length; this.sfx('tick'); this.setState({ vi: ((this.state.vi || 0) + (dx < 0 ? 1 : -1) + n) % n, reelMan: true, gsnd: -1 }); setTimeout(() => this.reelPlay(), 80); }, samples: (o && o.videos ? o.videos : []).map((v, i) => { const on = i === Math.min(st.vi || 0, o.videos.length - 1); const col = tracks[o.ti].color; return { n: i + 1, bg: on ? col : 'transparent', fg: on ? '#0E1B2C' : '#F4F1EA', bd: on ? col : '#3A506A', pick: () => { this.sfx('tick'); this.setState({ vi: i }); } }; }),
monMedia: (o && (o.embed || o.reel)) ? '' : (kind === 'design' ? '[PROJECT IMAGE ' + img + ']' : ((o && o.media) || '[PROJECT VIDEO]')), monEmbed: (st.phase === 'page' && (rv ? rv.embed : (o && o.embed))) || '',
  tcEnd: '[DURATION]',
  imgN: img,
  imgDots: [1, 2, 3, 4, 5, 6].map((n) => ({ bg: n === img ? (o ? tracks[o.ti].color : '#FF6B2C') : '#22344A' })),
  imgPrev: () => this.setState({ img: img > 1 ? img - 1 : 6 }),
  imgNext: () => this.setState({ img: img < 6 ? img + 1 : 1 }),
  metaRows: (o && o.blank) ? [] : (o && (o.video || o.image || o.embed || (o.videos && o.videos.length))) ? metaRows.filter((r) => !/^\[.*\]$/.test(r.v)) : metaRows, pageLink: (rv && rv.link) || (o && o.link) || '', pageLinkLbl: (rv && rv.link && rv.linkLabel) || (o && o.linkLabel) || 'WATCH THE FULL FILM',
  hasCase: !!(o && o.caseStudy),
  caseCols: [{ k: 'THE BRIEF', v: (o && o.brief) || '[What was asked, by whom, and why it mattered.]' }, { k: 'THE PROCESS', v: (o && o.process) || '[The key decisions, what you tried, what changed along the way.]' }, { k: 'THE RESULT', v: (o && o.result) || '[What shipped, and how people reacted: numbers, quotes, screenings.]' }],
  caseStills: [{ label: '[PROCESS STILL 1]' }, { label: '[PROCESS STILL 2]' }, { label: '[PROCESS STILL 3]' }],
  hasPrev: !!prev, hasNext: !!next, prevName: prev ? prev.name : '', nextName: next ? next.name : '',
  goPrev: () => { if (prev) this.openClip(prev, o.ti); },
  goNext: () => { if (next) this.openClip(next, o.ti); },
  hasLoupe: !!(o && o.demo === 'loupe'), hasChat: !!(o && o.demo === 'chat'), hasEmbed: kind === 'product' && !(o && o.demo),
  planLines: plan.map((p, i) => ({ tc: p[0], text: p[1], color: demo > i ? '#F4F1EA' : '#9FB3C8' })),
  demoTicks: [0, 10, 20].map((t) => ({ left: t * pxs, label: '00:' + String(t).padStart(2, '0') })),
  demoTracks: demoTracks,
  demoBtn: demo === 0 ? 'BUILD TIMELINE ▶' : (demo < 6 ? 'BUILDING…' : 'REBUILD ↺'),
  demoStatus: demo === 0 ? 'Write the plan, press build. The plugin places every clip on the right track.' : (demo < 6 ? 'Placing clip ' + demo + ' of 6…' : 'Timeline ready: 6 clips on 3 tracks.'),
  buildDemo: () => { if (demo > 0 && demo < 6) return; this.clearDemo(); this.setState({ demo: 0 }); for (let i = 1; i <= 6; i++) this.demoLater(() => this.setState({ demo: i }), 250 + i * 380); },
  chatSub: st.typing ? 'typing…' : 'online',
  chatMsgs: msgs.map((x) => ({ text: x.text, align: x.mine ? 'flex-end' : 'flex-start', bg: x.mine ? '#005C4B' : '#1F2C34' })),
  chatOpts: replies.map((r) => ({ text: r[0], op: used.indexOf(r[0]) >= 0 ? 0.35 : 1, border: o ? tracks[o.ti].color : '#D9B54A', pick: () => {
    if (this.state.typing || used.indexOf(r[0]) >= 0) return;
    this.setState({ chat: (this.state.chat || []).concat([{ mine: true, text: r[0] }]), typing: true });
    this.demoLater(() => this.setState({ chat: (this.state.chat || []).concat([{ mine: false, text: r[1] }]), typing: false }), 900);
  } }))
};
}
clearDemo() { (this.demoTimers || []).forEach((t) => clearTimeout(t)); this.demoTimers = []; }
demoLater(fn, ms) { if (!this.demoTimers) this.demoTimers = []; this.demoTimers.push(setTimeout(fn, ms)); }
navList(ti) { return this.data()[ti].clips.filter((k) => k.kind !== 'next').slice().sort((a, b) => a.start - b.start); }
clearT() { (this.timers || []).forEach((t) => clearTimeout(t)); this.timers = []; }
later(fn, ms) { this.timers.push(setTimeout(fn, ms)); }
airSet() {
if (this._air) return this._air;
const D = this.data();
const pools = [0, 1, 2].map((ti) => D[ti].clips.map((c, ci) => ({ ti: ti, ci: ci, kind: c.kind })).filter((x) => x.kind !== 'next'));
const lanes = [140, 250, 360, 470, 570];
// a new order of clips on every flight
let seed = (Math.random() * 2147483647) | 0;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let q = Math.imul(seed ^ seed >>> 15, 1 | seed); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
const shuf = (arr) => { const r = arr.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const tmp = r[i]; r[i] = r[j]; r[j] = tmp; } return r; };
const queues = pools.map((pl) => shuf(pl)); const qi = [0, 0, 0];
const out = [];
let k = 0;
let bag = [];
for (let w = 0; w < 17; w++) {
const r0 = rnd(); const n = r0 < 0.15 ? 1 : (r0 < 0.55 ? 2 : 3);
const ls = shuf(lanes).slice(0, n);
const tw = 600 + w * 1500 + Math.round((rnd() - 0.5) * 500);
let off = 0;
for (let m = 0; m < n; m++) {
if (!bag.length) bag = shuf([0, 1, 2]);
const ti = bag.pop();
const q = queues[ti]; const pick = q[qi[ti]++ % q.length];
const t = tw + off; off += 300 + Math.round(rnd() * 350);
const clash = (yy) => out.some((o2) => Math.abs(o2.d - t * 0.36) < 185 && Math.abs(o2.y - yy) < 52);
let y = ls[m] + Math.round((rnd() - 0.5) * 44);
if (clash(y)) { const alt = shuf(lanes).find((ln) => !clash(ln)); if (alt !== undefined) y = alt; }
out.push({ key: 'a' + k++, ck: pick.ti + '-' + pick.ci, ti: pick.ti, ci: pick.ci, t: t, d: t * 0.36, y: y });
}
}
this._air = out;
return this._air;
}
loop() {
if (this.raf) cancelAnimationFrame(this.raf);
let last = Date.now();
const step = () => {
const st = this.state;
const ph = st.phase;
if (ph !== 'intro' && ph !== 'cruise' && ph !== 'approach') { this.sndEngine(false, 0, 0); this.raf = null; return; }
const tnow = Date.now(); const dt = Math.min(64, tnow - last); last = tnow;
// while the eyes view is on screen the side view underneath stays still: no re-render every frame
if (ph === 'cruise' && st.shot === 4) { this.sndEngine(true, (st.v || 0) / 0.36, 0); this.raf = requestAnimationFrame(step); return; }
const base = 0.36;
const got = Object.assign({}, st.got || {});
const caught = Object.keys(got).length;
let target = base * 0.6;
if (ph === 'cruise') {
const el = tnow - (this.cruiseT || tnow);
const fast = base * Math.min(1.8, 1 + 0.1 * caught);
const rel = (st.w || 0) - (this.w0 || 0);
if (!this.povPrepT && !this.povDone && !st.shot && !this.approaching && el > 3600) setTimeout(() => this.povPrep(), 0);
if (!this.povDone && !st.shot && !this.approaching && el > 6000) { this.povDone = true; this.czDone = true; setTimeout(() => this.povStart(), 0); }
const lastD = this.airSet().reduce((m, a) => Math.max(m, a.d), 0);
target = rel < lastD + 1450 + this.extX() ? fast : base * 0.6;
if (!this.czDone && rel > lastD * 0.5) { this.czDone = true; setTimeout(() => this.crossZoom(), 0); }
if (rel > lastD + 1450 + this.extX() || el > 50000) setTimeout(() => this.towerShot(), 0);
}
if (ph === 'approach') { target = base * 0.6; }
const v = (st.v || 0) + (target - (st.v || 0)) * Math.min(1, dt / (target < (st.v || 0) ? 1400 : 350));
const w = (st.w || 0) + v * dt;
const now = tnow - (this.cruiseT || tnow);
let changed = false; const newly = [];
if (ph === 'cruise' && !st.shot) {
const W = 300; const H = W * 180 / 340; const px = 160 + st.sx, py = 280 + st.sy;
const w0 = this.w0 || 0;
this.airSet().forEach((a) => {
if (got[a.key] || (this.povGone && this.povGone[a.key])) return;
const E0 = 1500 + this.extX(); const x = E0 - (w - w0 - a.d);
if (x > -200 && x < E0 && x < px + W * 0.95 && x + 170 > px + W * 0.15 && a.y < py + H * 0.85 && a.y + 40 > py + H * 0.15) { got[a.key] = now; changed = true; newly.push(a); }
});
}
const upd = { now: now, v: v, w: w };
this.sndEngine(st.shot !== 2, v / 0.36, st.pitch || 0);
if (changed) upd.got = got;
if (newly.length) { this.sfx('catch'); const first = caught === 0; setTimeout(() => this.bc(first ? 'first' : ['build', 'design', 'video'][newly[0].ti], first), 0); }
if (ph === 'cruise' && tnow - (this.bcLast || tnow) > 9000) setTimeout(() => this.bc('idle'), 0);
if ((ph === 'intro' || ph === 'cruise') && st.steered) {
const kk = this.keys || {};
const ax = (kk.ArrowRight ? 1 : 0) - (kk.ArrowLeft ? 1 : 0), ay = (kk.ArrowDown ? 1 : 0) - (kk.ArrowUp ? 1 : 0);

const ex = Math.min(1, dt / (ax ? 150 : 220)), ey = Math.min(1, dt / (ay ? 150 : 220));
this.svx += (ax * 0.7 - this.svx) * ex; this.svy += (ay * 0.5 - this.svy) * ey;
let nsx = st.sx + this.svx * dt, nsy = st.sy + this.svy * dt;
if (nsx < -560 || nsx > 900) { nsx = Math.max(-560, Math.min(900, nsx)); this.svx = 0; }
if (nsy < -200 || nsy > 300) { nsy = Math.max(-200, Math.min(300, nsy)); this.svy = 0; }
const pt = Math.max(-12, Math.min(12, this.svy * 22));
upd.sx = nsx; upd.sy = nsy; upd.pitch = (st.pitch || 0) + (pt - (st.pitch || 0)) * Math.min(1, dt / 120);
}
if (ph === 'cruise' && st.shot === 3 && (st.wb || 0) >= 1) {
const g = this.wideGeo(st); const tgt = Math.atan2(g.pcy - g.oy, g.pcx - g.ox) * 180 / Math.PI;
if (st.wb >= 3) { upd.bA = tgt; } else {
const nrm = (x) => { while (x > 180) x -= 360; while (x < -180) x += 360; return x; };
const tc = (tnow - (this.chaseT || tnow)) / 1000;
if (this.bC == null) this.bC = tgt + 30;
const dc = nrm(tgt - this.bC); const om = 20 + 10 * tc; const stp = om * dt / 1000; this.bC += Math.max(-stp, Math.min(stp, dc));
const amp = 24 * Math.max(0, 1 - tc / 1.7); this.bA = this.bC + amp * Math.sin(tc * 2 * Math.PI / 0.95); upd.bA = this.bA;
if (tc > 1.2 && Math.abs(nrm(tgt - this.bA)) < 1.4) this.onT = (this.onT || 0) + dt; else this.onT = 0;
if (this.onT > 200 || tc > 4) setTimeout(() => this.wideLock(), 0);
}
}
this.setState(upd);
this.raf = requestAnimationFrame(step);
};
this.raf = requestAnimationFrame(step);
}
playGreet() { if (this.greeted || !this.ac || this.state.mute) return; this.greeted = true; const ac = this.ac; [['/media/tower/greet/david.mp3', 0.1], ['/media/tower/greet/jasmine.mp3', 0.95], ['/media/tower/greet/greg.mp3', 1.4]].forEach((g) => this.loadVoice(g[0], (buf) => { if (this.state.mute) return; const sn = ac.createBufferSource(); sn.buffer = buf; const gn = ac.createGain(); gn.gain.value = 0.5; sn.connect(gn); gn.connect(this.master); sn.start(ac.currentTime + g[1]); })); }
wideGeo(st) { const K0 = 0.4; const cl = (v, a, b) => Math.max(a, Math.min(b, v)); const twX = Math.round(760 + (1264 - 60) * K0), twW = Math.round(233 * K0), twY = Math.round(602 + (215 - 330) * K0), twH = Math.round(660 * K0); const s0 = this.w3s || { sx: st.sx || 0, sy: st.sy || 0 }; const rcx0 = 160 + s0.sx + 150, rcy0 = 280 + s0.sy + 80; const p0x = cl(rcx0, 60, 520), p0y = cl(rcy0, 110, 540); const drift = 16 * Math.max(0, Date.now() - (this.shotT || Date.now())) / 1000; return { ox: twX + twW * 0.507, oy: twY + twH * 0.153, pcx: cl(p0x + ((st.sx || 0) - s0.sx) * K0 + drift, 60, 520), pcy: cl(p0y + ((st.sy || 0) - s0.sy) * K0, 110, 540), rcx0: rcx0, rcy0: rcy0, p0x: p0x, p0y: p0y }; }
wideLock() { if (this.locked3 || this.state.shot !== 3) return; this.locked3 = true; this.setState({ wb: 3 }); this.sfx('lock');
this.later(() => { this.shotT2 = Date.now(); this.setState({ shot: 2, w3: 0, wb: 0, bA: null }); this.sfx('cut'); this.sfx('rec'); }, 1100);
this.later(() => this.playGreet(), 1200);
this.later(() => { this.setState({ shot: 0 }); this.sfx('cut'); this.startApproach(); this.later(() => this.bc('land', true), 500); }, 3300); }
towerShot() {
if (this.shotDone || this.approaching || this.state.shot === 4 || this.state.cz) return;
this.shotDone = true; this.shotT = Date.now(); this.locked3 = false; this.bA = null; this.onT = 0;
this.w3s = { sx: this.state.sx || 0, sy: this.state.sy || 0 };
this.setState({ shot: 3, w3: 0, wb: 0, bA: null }); this.sfx('whoosh', 1); this.later(() => this.setState({ w3: 1 }), 60);
this.later(() => { this.chaseT = Date.now(); this.bA = null; this.bC = null; this.onT = 0; this.setState({ wb: 1 }); this.sfx('beam'); }, 1700);
this.later(() => { if (!this.locked3) this.wideLock(); }, 7700);
}
startApproach() {
if (this.approaching) return;
this.approaching = true;
this.approachT = Date.now();
this.setState({ phase: 'approach', ti: 2, x: 4, view: 0, face: 1, shot: 0 }); if (!this.shotDone) this.bc('land', true);
this.later(() => { this.setState({ phase: 'timeline', touched: true, mode: 'key', bc: null }); this.sfx('land'); this.startBox(); }, 4000);
this.later(() => this.setState({ touched: false }), 4800);
}
journey(fromAir) {
this.clearT();
this._air = null;
this.setState({ got: {}, now: 0, v: 0.2, w: 0 });
this.keys = {}; this.svx = 0; this.svy = 0;
const reset = { steered: false, pitch: 0, step: 0, sx: 0, sy: 0, view: 0, ti: 2, x: 4, mode: 'key', moved: false, drag: null, smooth: true, face: 1, touched: false };
let t0 = 0;
if (fromAir) { this.setState(Object.assign({ phase: 'cruise' }, reset)); this.cruiseT = Date.now(); this.w0 = 0; this.loop(); }
else { this.setState(Object.assign({ phase: 'intro', cd: null }, reset)); this.cruiseT = Date.now(); this.loop();
this.launch = () => { this.launch = null; if (this.state.phase !== 'intro') return; this.track('play'); import('../pov/pov.js').catch(() => {}); ['/media/pov/cockpit.webp', '/assets/754d966fc6a5.webp', '/assets/dea211f72779.webp'].forEach((u) => { (new Image()).src = u; }); this.setState({ needStart: false }); this.later(() => this.bc('pre', true), 300); this.later(() => { this.setState({ cd: 3 }); this.sfx('beep'); }, 1500); this.later(() => { this.setState({ cd: 2 }); this.sfx('beep'); }, 2100); this.later(() => { this.setState({ cd: 1 }); this.sfx('beep'); }, 2700);
this.later(() => { this.keys = {}; this.svx = 0; this.svy = 0; this.setState({ phase: 'cruise', cd: 'GO', sx: 0, sy: 0, pitch: 0, steered: false, face: 1 }); this.cruiseT = Date.now(); this.w0 = this.state.w || 0; this.bc('go', true); this.sfx('go'); }, 3300);
this.later(() => this.setState({ cd: null }), 3900); };
if (this.ac) this.launch(); else this.setState({ needStart: true }); t0 = 8200; }
this.approaching = false;
this.czDone = false; this.shotDone = false; this.povDone = false; this.povGone = {}; this.povStop(); this.missT = {}; this.bcN = {}; this.bcLast = 0; this.setState({ cz: 0, bc: null, twOpen: false, pan: 0, shot: 0 });
}
sndInit() {
if (this.launch && this.state.phase === 'intro') setTimeout(() => { if (this.launch) this.launch(); }, 0);
if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null; if (!AC) return;
let ac; try { ac = new AC(); } catch (err) { return; }
this.ac = ac;
const m = ac.createGain(); m.gain.value = this.state.mute ? 0 : 0.55; m.connect(ac.destination); this.master = m; setTimeout(() => this.preloadVoices(), 0);
const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.noiseBuf = b;
const eg = ac.createGain(); eg.gain.value = 0;
const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = 2;
const o1 = ac.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 62;
const o2 = ac.createOscillator(); o2.type = 'square'; o2.frequency.value = 124.5;
const g2 = ac.createGain(); g2.gain.value = 0.35;
const am = ac.createGain(); am.gain.value = 0.6;
const lfo = ac.createOscillator(); lfo.frequency.value = 24; const lfoG = ac.createGain(); lfoG.gain.value = 0.4; lfo.connect(lfoG); lfoG.connect(am.gain);
o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(am); am.connect(eg); eg.connect(m);
o1.start(); o2.start(); lfo.start();
this.eng = { g: eg, lp: lp, o1: o1, o2: o2, lfo: lfo };
}
sndEngine(on, speed, climb) {
const e = this.eng; if (!e) return; const t = this.ac.currentTime;
const f = 55 + speed * 45 - climb * 0.9;
e.o1.frequency.setTargetAtTime(f, t, 0.15); e.o2.frequency.setTargetAtTime(f * 2.01, t, 0.15); e.lfo.frequency.setTargetAtTime(14 + speed * 30, t, 0.2);
e.lp.frequency.setTargetAtTime(Math.max(200, 350 + speed * 900 - climb * 12), t, 0.2);
e.g.gain.setTargetAtTime(on ? 0.016 : 0, t, on ? 0.4 : 0.5);
}
tone(f0, f1, dur, type, vol, delay) {
const ac = this.ac; if (!ac || this.state.mute) return; const t = ac.currentTime + (delay || 0);
const o = ac.createOscillator(); o.type = type || 'sine'; const g = ac.createGain();
o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
}
noise(dur, type, f0, f1, vol, delay, q) {
const ac = this.ac; if (!ac || this.state.mute) return; const t = ac.currentTime + (delay || 0);
const s = ac.createBufferSource(); s.buffer = this.noiseBuf; const fl = ac.createBiquadFilter(); fl.type = type || 'bandpass'; fl.Q.value = q || 1.2;
fl.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + Math.min(0.03, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
s.connect(fl); fl.connect(g); g.connect(this.master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}
sfx(k, a) {
if (!this.ac || this.state.mute) return;
try {
if (k === 'catch') { this.tone(880, 1320, 0.12, 'triangle', 0.18); this.tone(1320, 1760, 0.14, 'sine', 0.12, 0.07); }
else if (k === 'miss') this.tone(320, 140, 0.32, 'triangle', 0.12);
else if (k === 'beep') this.tone(620, 620, 0.14, 'square', 0.07);
else if (k === 'go') this.tone(940, 940, 0.3, 'square', 0.08);
else if (k === 'whoosh') this.noise(0.7, 'bandpass', a ? 2200 : 300, a ? 300 : 2400, 0.25, 0, 0.8);
else if (k === 'radio') { this.noise(0.18, 'bandpass', 1800, 1800, 0.12, 0, 3); this.tone(1400, 1400, 0.05, 'sine', 0.05, 0.02); }
else if (k === 'roger') this.tone(1250, 1250, 0.09, 'sine', 0.08, a || 0);
else if (k === 'beam') { this.noise(0.05, 'highpass', 3000, 3000, 0.15); this.tone(180, 360, 1.1, 'sine', 0.06, 0.05); }
else if (k === 'cut') this.noise(0.04, 'highpass', 2500, 2500, 0.22);
else if (k === 'rec') { this.tone(1000, 1000, 0.07, 'sine', 0.08, 0.05); this.tone(1000, 1000, 0.07, 'sine', 0.08, 0.2); }
else if (k === 'land') { this.tone(110, 45, 0.35, 'sine', 0.3); this.noise(0.25, 'lowpass', 600, 200, 0.18); }
else if (k === 'tick') this.noise(0.03, 'highpass', 3500, 3500, 0.08);
else if (k === 'lock') { let d = 0, iv = 0.2; while (d < 1.1) { this.tone(1600, 1600, 0.045, 'square', 0.05, d); d += iv; iv = Math.max(0.045, iv * 0.72); } this.tone(1600, 1600, 0.4, 'square', 0.05, 1.12); }
else if (k === 'door') { this.noise(0.55, 'bandpass', 260, 900, 0.1, 0, 6); this.tone(90, 70, 0.2, 'triangle', 0.08, 0.5); }
else if (k === 'thunk') { this.tone(120, 60, 0.18, 'triangle', 0.16); this.noise(0.08, 'lowpass', 800, 300, 0.12); }
else if (k === 'open') this.noise(0.35, 'bandpass', 500, 2500, 0.14, 0, 0.9);
} catch (err) {}
}
toggleMute() { const m = !this.state.mute; this.setState({ mute: m }); if (m && this.vSrc) { try { this.vSrc.stop(); } catch (err) {} this.vSrc = null; } if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ac.currentTime, 0.05); }
twVidURL() { return '/assets/tower-band-6dc58b42a4.mp4'; }
prepVid(el) { el.muted = true; el.defaultMuted = true; el.playsInline = true; el.setAttribute('playsinline', ''); el.setAttribute('muted', ''); el.preload = 'auto'; if (!el.getAttribute('src')) el.src = this.twVidURL(); }
twVidSync(want) { this.twWant = want; const el = this.twVid; if (!el) return; if (want && el.paused) { if (el.ended || (el.duration && el.currentTime >= el.duration - 0.05)) el.currentTime = 0; const p = el.play(); if (p && p.catch) p.catch(() => {}); } }
twT() { return CONTENT.tower; }
towerVals(ph) {
const st = this.state;
const lang = st.lang || 'en';
const T = this.twT()[lang];
const now = Date.now();
const air = ph === 'intro' || ph === 'cruise' || ph === 'approach';
let bcOn = false, bcText = '';
if (air && st.bc) { const full = T.bc[st.bc.kind][st.bc.i] || ''; const el = now - st.bc.t0; bcOn = el < Math.max(full.length * 28 + 3400, (st.bc.d || 0) * 1000 + 1600); bcText = st.shot === 4 ? full : full.slice(0, Math.max(0, Math.floor(el / 28))); }
const hot = ph === 'timeline' && !st.twOpen && (st.twHover || (st.pan || 0) >= 300 || (this.vmax() - st.view) * this.pz() <= 120);
const log = (st.twLog || []).filter((m) => now >= m.t0).map((m) => {
const full = this.twText(m); const v = m.who === 'v';
const n = v ? full.length : Math.max(0, Math.floor((now - m.t0) / 28));
return { align: v ? 'flex-end' : 'flex-start', bg: v ? 'rgba(255,107,44,.12)' : '#0B111A', bd: v ? '#FF6B2C' : '#22344A', color: '#F4F1EA', lc: v ? '#FF6B2C' : '#6FA8C9', who: v ? T.ui.you : T.ui.tower + ' ▸', text: full.slice(0, n), typing: !v && n < full.length };
}).reverse();
const busy = (st.twLog || []).some((m) => m.who === 't' && now - m.t0 < this.twText(m).length * 28);
const asked = st.twAsked || [];
return {
bcOn: bcOn, bcText: bcText, twDir: lang === 'he' ? 'rtl' : 'ltr', twTowerLbl: T.ui.tower, langBtn: lang === 'he' ? 'EN' : 'עב',
toggleLang: () => this.setState({ lang: (this.state.lang || 'en') === 'he' ? 'en' : 'he' }),
towerOp: ph === 'timeline' && ((this.vmax() - st.view) * this.pz() <= 120 || (st.pan || 0) > 0) ? 1 : 0, towerPE: ph === 'timeline' && ((this.vmax() - st.view) * this.pz() <= 120 || (st.pan || 0) > 0) ? 'auto' : 'none', towerHot: hot ? 'hot' : '',
towerLabel: hot ? T.ui.talk : '',
...this.shotVals(ph, st, now),
panX: -Math.round(ph === 'timeline' ? (st.pan || 0) : 0), panXPlane: ph === 'timeline' && st.mode !== 'free' ? -Math.round(st.pan || 0) : 0, panBg: -Math.round((ph === 'timeline' ? (st.pan || 0) : 0) * 0.6), panDur: st.smooth === false ? '0s' : '.6s cubic-bezier(.3,.7,.25,1)',
openTower: () => this.openTower(), towerIn: () => this.setState({ twHover: true }), towerOut: () => this.setState({ twHover: false }),
twOpen: ph === 'timeline' && !!st.twOpen, twOpenLbl: T.ui.open, twCloseLbl: T.ui.close, twAskLbl: T.ui.ask,
closeTower: () => this.setState({ twOpen: false }),
twZ: 5, twLog: log, twQOp: busy ? 0.45 : 1, twRot: st.twRot || 0, twDialCls: 'twdial' + (st.twPress ? ' press' : ''), twBtnCls: (!asked.length && !st.twSpin) ? 'twpulse' : '', twTipCls: 'twtip' + (st.twSpin ? ' blur' : ''), twTipA: st.twSpin ? (st.twFlick || '') : (asked.length >= T.qa.length ? 'ALL QUESTIONS ANSWERED' : 'PRESS THE SILVER BUTTON'), twTipB: st.twSpin || asked.length >= T.qa.length ? '' : ' TO DRAW A QUESTION · ' + (T.qa.length - asked.length) + ' LEFT', twSpinGo: () => this.twSpinGo(),
twQMax: asked.length ? '220px' : 'none', twQs: T.qa.map((q, i) => ({ text: q[0], i: i, ask: () => this.twAsk(i) })).filter((q) => asked.indexOf(q.i) < 0)
};
}
dbgOn() { if (this._dbgOn === undefined) { try { this._dbgOn = typeof window !== 'undefined' && /[?&]debug=1/.test(window.location.search); } catch (err) { this._dbgOn = false; } } return this._dbgOn; }
dbgSet(k, v) { if (!this.dbg) this.dbg = {}; this.dbg[k] = v; if (this.dbgOn()) this.setState({ dbgT: Date.now() }); }
dbgTxt() { if (!this.dbgOn()) return ''; const d = this.dbg || {}; return 'AUDIO ' + (this.ac ? this.ac.state : 'none') + ' · VOICES ' + (d.loaded || 0) + '/' + (d.total || 0) + ' · LAST ' + (d.last || '-') + ' · ' + (d.play || '-') + (d.err ? ' · ERR ' + d.err : '') + (this.state.mute ? ' · MUTED' : ''); }
pinIcons(tr, k, rh) { const ps = tr.pins || []; const cs = tr.clips || []; const out = []; ps.forEach((pp) => { const ab = cs.find((c) => c.name === pp.after); if (!ab) return; const a = ab.start + ab.len; let b = 1e9; cs.forEach((c) => { if (c !== ab && c.start >= a - 0.01 && c.start < b) b = c.start; }); if (b > 300) b = Math.min(300, a + 20); const h = Math.max(22, rh - 14), w = Math.round(h * 9 / 16) + 4; if ((b - a) * k < w + 10) return; const stop = (e) => { if (e && e.stopPropagation) e.stopPropagation(); }; out.push({ left: Math.round((a + b) / 2 * k), w: w, h: h, hw: Math.round(w / 2), hh: Math.round(h / 2), img: 'url(' + pp.image + ') center/cover no-repeat', name: pp.name, stop: stop, open: (e) => { stop(e); this.pinLock(pp, e); }, enter: (e) => this.pinHover(pp, e), leave: () => this.pinLeave() }); }); return out; }
pinPlace(e) { const W = 168; if (false) return Math.round((390 - W) / 2); const mx = e ? this.pos(e).mx : 720; return Math.round(Math.max(70, Math.min(1440 - W - 20, mx - W / 2))); }
pinHover(pp, e) { const st = this.state; if (st.phase !== 'timeline' || st.pinLk) return; this.pinVid = null; this.setState({ pin: pp, pinLk: false, pinL: this.pinPlace(e) }); }
pinLeave() { if (!this.state.pinLk) this.pinClose(); }
pinLock(pp, e) { const st = this.state; if (st.phase !== 'timeline') return; if (st.pin === pp && st.pinLk) { this.pinClose(); return; } this.sfx('open'); if (st.pin !== pp) { this.pinVid = null; this.setState({ pin: pp, pinL: this.pinPlace(e) }); } this.setState({ pinLk: true }); const v = this.pinVid; if (v) { v.muted = false; const q = v.play(); if (q && q.catch) q.catch(() => {}); } }
pinClose() { const v = this.pinVid; if (v) { try { v.pause(); } catch (err) {} } this.pinVid = null; if (this.state.pin) this.setState({ pin: null, pinLk: false }); }
pinRef(el) { if (!el || el === this.pinVid) return; this.pinVid = el; el.muted = !this.state.pinLk; const p = el.play(); if (p && p.catch) p.catch(() => { el.muted = true; const q = el.play(); if (q && q.catch) q.catch(() => {}); }); }
nxSend(ideaId, emailId, track) {
if (this.state.nxBusy) return;
const g = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
const idea = g(ideaId), email = g(emailId);
if (!idea) return this.setState({ nxMsg: 'PLEASE DESCRIBE YOUR IDEA.' });
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return this.setState({ nxMsg: 'PLEASE CHECK YOUR EMAIL.' });
this.setState({ nxBusy: true, nxMsg: '' });
fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: '11a3ce53-ad3d-4994-8de3-9e41b3905247', subject: 'New project idea from omrielevy.com' + (track ? ' (' + track + ')' : ''), from_name: 'omrielevy.com', email: email, track: track, idea: idea }) })
.then((r) => r.json()).then((j) => { const ok = j && (j.success === true || j.success === 'true'); if (ok) this.track('msg', 'next'); this.setState(ok ? { nxBusy: false, sent: true, nxMsg: '' } : { nxBusy: false, nxMsg: 'NOT SENT. PLEASE TRY AGAIN, OR EMAIL ME DIRECTLY.' }); })
.catch(() => this.setState({ nxBusy: false, nxMsg: 'NOT SENT. PLEASE TRY AGAIN, OR EMAIL ME DIRECTLY.' }));
}
ctSend() {
if (this.state.ctBusy) return;
const g = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
const name = g('ct-name'), email = g('ct-email'), phone = g('ct-phone'), msg = g('ct-msg');
if (!name) return this.setState({ ctOk: false, ctMsg: 'PLEASE WRITE YOUR NAME.' });
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return this.setState({ ctOk: false, ctMsg: 'PLEASE CHECK YOUR EMAIL.' });
if (!msg) return this.setState({ ctOk: false, ctMsg: 'PLEASE WRITE A MESSAGE.' });
this.setState({ ctBusy: true, ctMsg: '' });
fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: '11a3ce53-ad3d-4994-8de3-9e41b3905247', subject: 'New message from omrielevy.com', from_name: 'omrielevy.com', name: name, email: email, phone: phone, message: msg }) })
.then((r) => r.json()).then((j) => { const ok = j && (j.success === true || j.success === 'true'); if (ok) { this.track('msg', 'contact'); ['ct-name', 'ct-email', 'ct-phone', 'ct-msg'].forEach((id) => { const el = document.getElementById(id); if (el) el.value = ''; }); } this.setState({ ctBusy: false, ctOk: ok, ctMsg: ok ? 'MESSAGE RECEIVED. THE PILOT WILL GET BACK TO YOU.' : 'NOT SENT. PLEASE TRY AGAIN, OR EMAIL ME DIRECTLY.' }); })
.catch(() => this.setState({ ctBusy: false, ctOk: false, ctMsg: 'NOT SENT. PLEASE TRY AGAIN, OR EMAIL ME DIRECTLY.' }));
}
workSlug(c) {
if (!c || c.kind === 'next' || c.kind === 'about' || c.kind === 'contact' || c.blank || /^\s*\[.*\]\s*$/.test(String(c.name || ''))) return '';
return String(c.slug || c.name || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
deepLink() {
const m = location.pathname.match(/^\/work\/([a-z0-9-]+)\/?$/);
if (!m) { this.urlReady = true; return; }
// After mount the intro starts (journey); open the clip right after it so the page wins.
setTimeout(() => { const D = this.data(); for (let i = 0; i < D.length; i++) { const c = D[i].clips.find((k) => this.workSlug(k) === m[1]); if (c) { this.openClip(c, i); break; } } this.urlReady = true; }, 0);
}
urlSync() {
if (!this.urlReady || typeof history === 'undefined' || !history.replaceState) return;
const st = this.state;
const slug = st.phase === 'page' && st.open ? this.workSlug(st.open) : '';
if (st.phase === 'timeline' || st.phase === 'page') this.track('timeline');
const want = slug ? '/work/' + slug : '/';
if (location.pathname !== want) { try { history.replaceState(history.state, '', want + location.search + location.hash); } catch (err) {} }
}
track(e, k) {
// Private stats for /admin (see api/track.js). Once per page load for the funnel steps.
try {
if (navigator.webdriver) return;
this._tr = this._tr || {};
if (e !== 'open' && e !== 'msg') { if (this._tr[e]) return; this._tr[e] = 1; }
let v = '';
try { v = localStorage.getItem('omr-vid') || ''; if (!/^[a-z0-9]{6,40}$/.test(v)) { v = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem('omr-vid', v); } } catch (err) {}
let f = '', r = '';
if (e === 'visit') {
// Source: a tagged link (?from=instagram, ChatGPT adds ?utm_source=chatgpt.com) or the referring site.
try { const q = new URLSearchParams(location.search); f = q.get('from') || q.get('utm_source') || q.get('ref') || ''; if (f) { ['from', 'ref', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach((x) => q.delete(x)); const qs = q.toString(); history.replaceState(history.state, '', location.pathname + (qs ? '?' + qs : '') + location.hash); } } catch (err) {}
try { if (document.referrer) { const u = new URL(document.referrer); r = u.protocol === 'android-app:' ? document.referrer : u.hostname; } } catch (err) {}
}
const body = JSON.stringify({ e: e, k: k || '', f: f, r: r, d: 'd', v: v });
if (navigator.sendBeacon) navigator.sendBeacon('/api/track', new Blob([body], { type: 'text/plain' }));
else fetch('/api/track', { method: 'POST', body: body, keepalive: true }).catch(() => {});
} catch (err) {}
}
hintArm() {
const go = () => { if (document.visibilityState !== 'visible') return; document.removeEventListener('visibilitychange', go); clearTimeout(this.hintT); this.hintT = setTimeout(() => this.skipHint(), 1400); };
if (document.visibilityState === 'visible') go(); else document.addEventListener('visibilitychange', go);
}
skipHint() {
const force = /[?&]hint(=|&|$)/.test(location.search);
try { if (!force && localStorage.getItem('omr-skiphint')) return; } catch (err) {}
if (this.state.phase !== 'intro') return;
if (document.visibilityState !== 'visible') { this.hintArm(); return; }
const btn = [...document.querySelectorAll('button[aria-label="VIEW MY WORK"]')].find((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
if (!btn) return;
if (!force) { try { localStorage.setItem('omr-skiphint', '1'); } catch (err) {} }
const r = btn.getBoundingClientRect(), pad = 6;
const spot = document.createElement('div');
spot.style.cssText = 'position:fixed;left:' + (r.left - pad) + 'px;top:' + (r.top - pad) + 'px;width:' + (r.width + pad * 2) + 'px;height:' + (r.height + pad * 2) + 'px;border-radius:10px;box-shadow:0 0 0 2px #FF6B2C,0 0 18px 4px rgba(255,107,44,.55),0 0 0 200vmax rgba(2,5,10,.55);pointer-events:none;z-index:2147483000;opacity:0;transition:opacity .35s ease';
const tip = document.createElement('div');
tip.textContent = 'Skip to the work.';
const right = Math.max(8, window.innerWidth - r.right - 4);
tip.style.cssText = 'position:fixed;top:' + (r.bottom + pad + 12) + 'px;right:' + right + 'px;background:#0B111A;color:#F4F1EA;border:1px solid #FF6B2C;border-radius:5px;padding:10px 16px;font-family:JetBrains Mono,ui-monospace,monospace;font-size:17px;letter-spacing:.04em;white-space:nowrap;pointer-events:none;z-index:2147483001;opacity:0;transform:translateY(-4px);transition:opacity .35s ease,transform .35s ease';
document.body.appendChild(spot); document.body.appendChild(tip);
requestAnimationFrame(() => { spot.style.opacity = '1'; tip.style.opacity = '1'; tip.style.transform = 'translateY(0)'; });
const done = () => { spot.style.opacity = '0'; tip.style.opacity = '0'; setTimeout(() => { spot.remove(); tip.remove(); }, 400); };
setTimeout(done, 2350);
}
welcomeLine() {
if (this._wl) return this._wl;
const L = ['WELCOME. THIS IS NOT A REAL AIRPLANE. PLEASE PRETEND ANYWAY.', 'WELCOME. THE FOLLOWING FLIGHT WAS DIRECTED, EDITED AND PILOTED BY THE SAME MAN.', 'WELCOME. NOTHING HERE IS SPONTANEOUS. EXCEPT YOU.'];
let i = Math.floor(Math.random() * L.length);
try { const last = parseInt(localStorage.getItem('omr-wl'), 10); if (!isNaN(last)) i = (last + 1) % L.length; localStorage.setItem('omr-wl', String(i)); } catch (err) {}
this._wl = L[i]; return this._wl;
}
igIcons(tr, k, rh, href) { if (!href) return []; const cs = tr.clips || []; const ab = cs.find((c) => c.kind === 'about'); if (!ab) return []; const a = ab.start + ab.len; let b = 1e9; cs.forEach((c) => { if (c !== ab && c.start >= a - 0.01 && c.start < b) b = c.start; }); if (b > 300) b = Math.min(300, a + 20); const s = Math.max(16, Math.min(36, rh - 10)); if ((b - a) * k < s + 6) return []; return [{ left: Math.round((a + b) / 2 * k), s: s, h: s / 2, href: href, stop: (e) => { if (e && e.stopPropagation) e.stopPropagation(); } }]; }
voiceFor(kind, i, T) { const V = (T.voice && T.voice[kind]); return V && V[i] && V[i].src ? V[i] : null; }
loadVoice(src, cb) { if (!this.ac) return; if (!this.vBuf) this.vBuf = {}; if (!this.vLoad) this.vLoad = {}; if (this.vBuf[src]) { if (cb) cb(this.vBuf[src]); return; } if (this.vLoad[src]) { if (cb) this.vLoad[src].push(cb); return; } this.vLoad[src] = cb ? [cb] : []; fetch(src).then((r) => r.arrayBuffer()).then((ab) => new Promise((res, rej) => this.ac.decodeAudioData(ab, res, rej))).then((buf) => { this.vBuf[src] = buf; this.dbgSet('loaded', Object.keys(this.vBuf).length); const q = this.vLoad[src] || []; this.vLoad[src] = null; q.forEach((fn) => fn(buf)); }).catch((err) => { this.vLoad[src] = null; this.dbgSet('err', (src.split('/').pop()) + ': ' + (err && err.message ? err.message : String(err))); }); }
preloadVoices() { const all = this.twT() || {}; let tot = 0; Object.keys(all).forEach((lg) => { const T = all[lg] || {}; [T.voice].forEach((V) => { if (V) Object.keys(V).forEach((k) => (V[k] || []).forEach((v) => { if (v && v.src) tot++; })); }); }); this.dbgSet('total', tot); Object.keys(all).forEach((lg) => { const T = all[lg] || {}; [T.voice, null].forEach((V) => { if (!V) return; Object.keys(V).forEach((k) => (V[k] || []).forEach((v) => { if (v && v.src) this.loadVoice(v.src); })); }); }); }
playVoice(src, delay, tok) { const ac = this.ac; this.dbgSet('last', src.split('/').pop()); if (!ac) { this.dbgSet('play', 'no audio context'); return; } if (this.state.mute) { this.dbgSet('play', 'muted'); return; } this.dbgSet('play', 'loading'); if (this.vSrc) { try { this.vSrc.stop(); } catch (err) {} this.vSrc = null; } this.loadVoice(src, (buf) => { if (this.state.mute) { this.dbgSet('play', 'muted'); return; } if (this.bcTok !== tok && (!this.state.bc || this.state.bc.t0 !== tok)) { this.dbgSet('play', 'skipped (newer broadcast)'); return; } if (this.vSrc) { try { this.vSrc.stop(); } catch (err) {} } const sn = ac.createBufferSource(); sn.buffer = buf; if (!this.vBus) { const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.knee.value = 6; cp.ratio.value = 4; cp.attack.value = 0.003; cp.release.value = 0.15; const vg = ac.createGain(); vg.gain.value = 2.6; cp.connect(vg); vg.connect(this.master); this.vBus = cp; } sn.connect(this.vBus); sn.onended = () => this.dbgSet('play', 'ended'); sn.start(ac.currentTime + (delay || 0)); this.vSrc = sn; this.dbgSet('play', 'started ' + Math.round(buf.duration * 10) / 10 + 's'); }); }
bc(kind, force) {
const now = Date.now();
const ph = this.state.phase;
if (ph !== 'intro' && ph !== 'cruise' && ph !== 'approach') return;
const cur = this.state.bc;
const T = this.twT()[this.state.lang || 'en'];
if (force && cur && cur.kind === 'pre' && kind !== 'pre') { const left = (cur.d || 0) * 1000 + 300 - (now - cur.t0); if (left > 0) { const w = { kind: kind }; this.bcWait = w; this.later(() => { if (this.bcWait !== w) return; this.bcWait = null; this.bc(kind, true); }, left); return; } }
if (!force && cur) { const L = (T.bc[cur.kind][cur.i] || '').length; if (now - cur.t0 < Math.max(L * 28 + 1800, (cur.d || 0) * 1000 + 600)) return; }
if (!force && this.bcLast && now - this.bcLast < 3200) return;
if (!this.bcN) this.bcN = {};
const n = this.bcN[kind] || 0; this.bcN[kind] = n + 1;
this.bcLast = now;
const bi = n % T.bc[kind].length; const vv = this.voiceFor(kind, bi, T);
this.bcTok = now; this.setState({ bc: { kind: kind, i: bi, t0: now, d: vv ? vv.d : 0 } });
this.sfx('radio'); if (vv) this.playVoice(vv.src, 0.16, now); this.sfx('roger', vv ? vv.d + 0.3 : (T.bc[kind][bi] || '').length * 0.028 + 0.25);
}
panBy(d, smooth) {
const st = this.state;
const Z = this.pz(), VM = this.vmax() * Z;
const tot = Math.max(0, Math.min(VM + 740, st.view * Z + (st.pan || 0) + d));
const v = Math.min(this.vmax(), tot / Z); const pan = Math.max(0, tot - VM);
const upd = { view: v, pan: pan, moved: true, smooth: !!smooth };
if (pan > 0) upd.mode = st.mode === 'key' ? 'key' : 'free';
else if (st.mode === 'mouse' || st.mode === 'free') { upd.mode = 'mouse'; upd.x = Math.max(0, Math.min(300, v + (st.mx - 180) / Z)); }
if (pan < 500 && st.twOpen) upd.twOpen = false;
this.setState(upd);
}
shotVals(ph, st, now) {
const out = { shotBeam: false, shotCam: false, lkOn: false, shotWide: false };
if (ph !== 'cruise' || !st.shot || st.shot === 4) return out;
if (st.shot === 3) {
  const K0 = 0.4;
  const PZ = this.pz(), TLH = 40 + 4 * 104, TKB = 30, HEAD = 60, RW = 300, RH = 159, BH = 60, SD = 200;
  out.wTlX = 760; out.wTlY = 602; out.wTwW = Math.round(233 * K0); out.wTwH = Math.round(660 * K0); out.wTwX = Math.round(760 + (1264 - 60) * K0); out.wTwY = Math.round(602 + (215 - 330) * K0);
  const g3 = this.wideGeo(st); const pcx = g3.pcx, pcy = g3.pcy, p0x = g3.p0x, p0y = g3.p0y; const rcx = g3.rcx0, rcy = g3.rcy0;

  const K = 0.4, S = 1 / K;
  const D = this.data();
  out.wTracks = D.map((tr) => ({ id: tr.id, sub: tr.sub, color: tr.color, clips: tr.clips.map((c) => { const isNext = c.kind === 'next'; return { name: c.name, left: c.start * PZ, w: c.len * PZ, bg: isNext ? 'transparent' : tr.bg, fg: isNext ? tr.color : '#F4F1EA', outline: isNext ? '2px dashed ' + tr.color : '0 solid transparent', audio: false, video: !c.audio && !isNext, thumb: c.image ? 'url(' + c.image + ') center/cover no-repeat' : tr.thumb }; }) }));
  out.wTicks = Array.from({ length: 16 }, (_, i) => i * 5).map((t) => ({ left: t * PZ, h: t % 20 === 0 ? TKB : (t % 10 === 0 ? 12 : 6), label: t % 20 === 0 ? '0' + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') : '' }));
  out.wK = K; out.wTlH = TLH; out.wHead = HEAD;
  const pw = Math.round(RW * K0), ph2 = Math.round(RH * K0);
  const ox = out.wTwX + out.wTwW * 0.507, oy = out.wTwY + out.wTwH * 0.153;
  out.shotWide = true;
  out.wT = st.w3 ? 'translate(0px, 0px) scale(1)' : 'translate(' + (rcx - S * p0x).toFixed(1) + 'px, ' + (rcy - S * p0y).toFixed(1) + 'px) scale(' + S.toFixed(3) + ')';
  out.wTr = st.w3 ? 'transform 2.3s cubic-bezier(.55,0,.25,1)' : 'none';
  out.wPw = pw; out.wPh = ph2; out.wPl = Math.round(pcx - pw / 2); out.wPt = Math.round(pcy - ph2 / 2);
  const la = Math.atan2(pcy - oy, pcx - ox) * 180 / Math.PI; const wb = st.wb || 0;
  out.wBx = ox; out.wBy = oy; const bd = Math.hypot(pcx - ox, pcy - oy), BX = 1.9; out.wBl = Math.round(bd * BX); const bp = 100 / BX; out.wBg = 'linear-gradient(90deg, rgba(255,246,215,.6), rgba(255,246,215,.3) ' + (bp * 0.8).toFixed(1) + '%, rgba(255,246,215,.24) ' + bp.toFixed(1) + '%, rgba(255,246,215,.07) ' + (bp + (100 - bp) * 0.55).toFixed(1) + '%, rgba(255,246,215,0))'; out.wBa = (st.bA != null ? st.bA : la + 34).toFixed(2); out.wBeamOp = wb >= 1 ? 1 : 0; out.wBeamTr = 'none'; out.wLkOp = wb >= 3 ? 1 : 0; out.wBh = Math.round(BH * BX); out.wBhh = Math.round(BH * BX / 2);
  out.wSx = pcx; out.wSy = pcy; out.wSd = SD; out.wSm = -SD / 2;
  return out;
}

if (st.shot === 2) { const e = Math.max(0, now - (this.shotT2 || now)); const fr = Math.floor(e / 40); const ss = 12 + Math.floor(fr / 25); out.shotCam = true; out.camTC = '00:04:' + String(ss).padStart(2, '0') + ':' + String(fr % 25).padStart(2, '0'); return out; }
const e = now - (this.shotT || now);
const ox = 1237, oy = 690;
const tx = 160 + (st.sx || 0) + 150, ty = 280 + (st.sy || 0) + 80;
const W = 300, H = 159; const bx = 160 + (st.sx || 0), by = 280 + (st.sy || 0);
const tgt = Math.atan2(ty - oy, tx - ox) * 180 / Math.PI;
const k = Math.max(0, Math.min(1, (e - 300) / 750)); const ek = 1 - Math.pow(1 - k, 3);
const a = tgt + 38 * (1 - ek);
out.shotBeam = true; out.bmX = ox; out.bmY = oy; out.bmA = a.toFixed(2); out.bmOp = Math.max(0, Math.min(1, (e - 180) / 250)).toFixed(2);
out.spX = tx; out.spY = ty; out.spOp = Math.max(0, Math.min(1, (e - 950) / 200)).toFixed(2);
const lk = (e - 1100) / 420;
if (lk > 0) { const kk = Math.min(1, lk); const sc = 1 + 1.4 * Math.pow(1 - kk, 3); const lw = W * 0.92 * sc, lh = H * 1.05 * sc; const cx = bx + W * 0.5, cy = by + H * 0.5;
out.lkOn = true; out.lkL = Math.round(cx - lw / 2); out.lkT = Math.round(cy - lh / 2); out.lkW = Math.round(lw); out.lkH = Math.round(lh); out.lkOp = Math.min(1, lk * 2.5).toFixed(2); out.lkDone = kk >= 1;
out.lkX = Math.round(cx); out.lkY = Math.round(cy); out.lkRx = Math.round(W * 0.95); out.lkRy = Math.round(H * 1.25); out.lkDark = Math.max(0, Math.min(1, (e - 1100) / 300)).toFixed(2); }
else out.lkOn = false;
return out;
}
trimStart(c, ti, edge, mx) {
const tr = this.data()[ti];
const others = tr.clips.filter((k) => k !== c);
const prevEnd = others.filter((k) => k.start < c.start).reduce((m, k) => Math.max(m, k.start + k.len), 0);
const nextStart = others.filter((k) => k.start > c.start).reduce((m, k) => Math.min(m, k.start), 300);
this.trim = { c: c, ti: ti, edge: edge, x0: mx, s0: c.start, l0: c.len, lo: prevEnd, hi: nextStart };
this.setState({ trimK: ti + ':' + tr.clips.indexOf(c) });
}
doTrim(mx, pxs) {
const t = this.trim; if (!t) return;
if (t.x0 == null) t.x0 = mx;
const du = Math.round((mx - t.x0) / pxs * 25) / 25; const MIN = 5;
if (t.edge === 'M') { t.c.start = Math.max(0, Math.min(300 - t.l0, t.s0 + du)); }
else if (t.edge === 'L') { const ns = Math.max(t.lo, Math.min(t.s0 + t.l0 - MIN, t.s0 + du)); t.c.start = ns; t.c.len = t.s0 + t.l0 - ns; }
else { const ne = Math.max(t.s0 + MIN, Math.min(t.hi, t.s0 + t.l0 + du)); t.c.len = ne - t.s0; }
const sec = Math.round(t.edge === 'M' ? t.c.start : t.c.len); if (sec !== t.lastS) { t.lastS = sec; this.sfx('tick'); }
this.setState({ trimTick: (this.state.trimTick || 0) + 1 });
}
layoutKeyed() { const D = this.data(); const out = {}; D.forEach((tr, ti) => tr.clips.forEach((c, ci) => { out[ti + ':' + ci + ':' + c.name] = [Math.round(c.start * 25) / 25, Math.round(c.len * 25) / 25]; })); return out; }
layoutLoad() { try { fetch('/api/layout', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (!j || !j.layout || this.trim) return; const D = this.data(); let n = 0; Object.keys(j.layout).forEach((k) => { const p = k.split(':'); const ti = +p[0], ci = +p[1], nm = p.slice(2).join(':'); const v = j.layout[k]; const c = D[ti] && D[ti].clips[ci]; if (!c || c.name !== nm || !Array.isArray(v)) return; if (c.start !== v[0] || c.len !== v[1]) { c.start = v[0]; c.len = v[1]; n++; } }); if (n) this.setState({ layoutV: (this.state.layoutV || 0) + 1 }); }).catch(() => {}); } catch (err) {} }
layoutSave() { try { fetch('/api/layout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ layout: this.layoutKeyed() }) }).catch(() => {}); } catch (err) {} }
swapDrop(t) { const tr = this.data()[t.ti]; const c = t.c; const others = tr.clips.filter((k) => k !== c); const mid = c.start + c.len / 2; const target = others.find((k) => k.kind !== 'next' && mid >= k.start && mid <= k.start + k.len);
if (target) { const list = tr.clips.filter((k) => k.kind !== 'next'); const before = new Map(tr.clips.map((k) => [k, k === c ? t.s0 : k.start])); const orig = list.map((k) => ({ k: k, s: before.get(k) })).sort((a, b) => a.s - b.s); const order = orig.map((o) => o.k); const i = order.indexOf(c), j = order.indexOf(target); order[i] = target; order[j] = c; let ok = true; order.forEach((k, n) => { let s = orig[n].s; if (n > 0) { const pv = order[n - 1]; s = Math.max(s, pv.start + pv.len + 1); } k.start = s; if (s + k.len > 300) ok = false; }); const nexts = tr.clips.filter((k) => k.kind === 'next'); if (ok && nexts.some((x) => order.some((k) => k.start < x.start + x.len && k.start + k.len > x.start))) ok = false; if (!ok) { tr.clips.forEach((k) => { k.start = before.get(k); }); } else { this.sfx('tick'); } return; }
if (others.some((k) => c.start < k.start + k.len && c.start + c.len > k.start)) c.start = t.s0; }
trimDone() { const t = this.trim; if (t && t.edge === 'M') this.swapDrop(t); this.trim = null; this.trimEnd = Date.now(); this.setState({ trimK: null }); if (t && (t.c.start !== t.s0 || t.c.len !== t.l0)) this.layoutSave(); }
trimVals(pxs, g) {
const t = this.trim;
if (!t || !this.state.trimK) return { ttOn: false };
const L = t.edge === 'M' ? t.c.start : t.c.len; const fr = Math.round(L * 25); const ss = Math.floor(fr / 25);
const tc = '00:' + String(Math.floor(ss / 60)).padStart(2, '0') + ':' + String(ss % 60).padStart(2, '0') + ':' + String(fr % 25).padStart(2, '0');
const x = (t.edge === 'L' || t.edge === 'M' ? t.c.start : t.c.start + t.c.len) * pxs;
return { ttOn: true, ttX: Math.round(x), ttY: g.ruler + t.ti * g.rh + 2, ttText: tc };
}
openTower() {
this.sfx('radio');
if (this.state.phase !== 'timeline') return;
const now = Date.now();
if (!this.state.twOpen) this.setState({ twOpen: true, twLog: this.state.twLog && this.state.twLog.length ? this.state.twLog : [{ who: 't', k: 'greet', t0: now }], pan: 740, mode: this.state.mode === 'key' ? 'key' : 'free', smooth: true, moved: true });
}
twRadio(D) {
if (!this.ac || this.state.mute) return;
try {
const a = this.ac, t = a.currentTime;
const len = Math.ceil(a.sampleRate * (D + 0.2)), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
const n = a.createBufferSource(); n.buffer = buf;
const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 300;
const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4;
const ng = a.createGain(); const amN = a.createGain(); amN.gain.value = 0.65;
const wh = a.createOscillator(); wh.type = 'sine'; const wg = a.createGain();
const am = a.createOscillator(); am.frequency.value = 9; const amg = a.createGain(); amg.gain.value = 0.35;
const out = a.createGain(); out.gain.value = 0.3;
n.connect(hp); hp.connect(bp); bp.connect(ng); ng.connect(amN); amN.connect(out); wh.connect(wg); wg.connect(out); am.connect(amg); amg.connect(amN.gain); out.connect(this.master);
bp.frequency.setValueAtTime(900, t); wh.frequency.setValueAtTime(1800, t);
for (let k = 1; k <= 14; k++) { const x = k / 14, tt = t + D * (1 - Math.pow(1 - x, 2)); bp.frequency.linearRampToValueAtTime(600 + Math.random() * 2600, tt); wh.frequency.exponentialRampToValueAtTime(300 + Math.random() * 2400, tt); }
ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(0.55, t + 0.05); ng.gain.setValueAtTime(0.5, t + D * 0.75); ng.gain.linearRampToValueAtTime(0.0001, t + D);
wg.gain.setValueAtTime(0, t); wg.gain.linearRampToValueAtTime(0.05, t + 0.1); wg.gain.linearRampToValueAtTime(0.02, t + D * 0.8); wg.gain.linearRampToValueAtTime(0, t + D);
const bl = a.createOscillator(), bg = a.createGain(); bl.type = 'square'; bl.frequency.value = 1250; bl.connect(bg); bg.connect(out); bg.gain.setValueAtTime(0, t); bg.gain.setValueAtTime(0, t + D); bg.gain.linearRampToValueAtTime(0.03, t + D + 0.01); bg.gain.setValueAtTime(0.03, t + D + 0.07); bg.gain.linearRampToValueAtTime(0, t + D + 0.09);
[n, wh, am, bl].forEach((o) => { o.start(t); o.stop(t + D + 0.2); });
} catch (err) {}
}
twSpinGo() {
const st = this.state; if (st.twSpin) return;
const log = st.twLog || []; const last = log[log.length - 1]; if (last && last.who === 't' && this.twTyping(last)) return;
const qa = this.twT().en.qa; const asked = st.twAsked || []; const pool = qa.map((q, i) => i).filter((i) => asked.indexOf(i) < 0); if (!pool.length) return;
const pick = pool[Math.floor(Math.random() * pool.length)]; const T = this.twT()[st.lang || 'en'];
this.twRadio(2.4); this.setState({ twSpin: true, twPress: true, twRot: (st.twRot || 0) + 1080, twFlick: T.qa[pool[0]][0] });
setTimeout(() => this.setState({ twPress: false }), 160);
const t0 = Date.now(); let lastF = 0;
const fl = () => { if (!this.state.twSpin) return; const k = (Date.now() - t0) / 2400; if (k >= 1) return; if (Date.now() - lastF > 50 + 250 * k * k * k) { lastF = Date.now(); this.setState({ twFlick: T.qa[Math.floor(Math.random() * T.qa.length)][0] }); } requestAnimationFrame(fl); };
requestAnimationFrame(fl);
clearTimeout(this.twSpinT); this.twSpinT = setTimeout(() => { this.setState({ twSpin: false }); this.twAsk(pick); }, 2400);
}
twAsk(i) {
const log = (this.state.twLog || []).slice();
const last = log[log.length - 1];
if (last && last.who === 't' && this.twTyping(last)) return;
const now = Date.now();
log.push({ who: 'v', q: i, t0: now }); this.sfx('radio'); log.push({ who: 't', a: i, t0: now + 450 });
if ((this.state.twAsked || []).length + 1 >= this.twT().en.qa.length && !/^\[/.test((this.twT()[this.state.lang || 'en'].ui || {}).done || '[')) log.push({ who: 't', k: 'done', t0: now + 450 + this.twText({ who: 't', a: i }).length * 28 + 700 });
this.setState({ twLog: log, twAsked: (this.state.twAsked || []).concat([i]) });
this.twTick();
}
twText(m) {
const T = this.twT()[this.state.lang || 'en'];
if (m.who === 'v') return T.qa[m.q][0];
if (m.k === 'greet') return T.greet;
if (m.k === 'done') return T.ui.done;
return T.qa[m.a][1];
}
twTyping(m) { return m.who === 't' && Date.now() - m.t0 < this.twText(m).length * 28; }
twTick() {
if (this.twIv) return;
this.twIv = setInterval(() => {
const log = this.state.twLog || [];
const busy = log.some((m) => m.who === 't' && Date.now() - m.t0 < this.twText(m).length * 28 + 60);
this.setState({ twk: (this.state.twk || 0) + 1 });
if (!busy || !this.state.twOpen) { clearInterval(this.twIv); this.twIv = null; }
}, 50);
}
povPrep() {
// build the 3D eyes view hidden, a few seconds before the cut, so the cut itself is instant
if (this.povPrepT || this.pov || !this.povHost || this.state.phase !== 'cruise') return;
const st = this.state; const D = this.data(); const got = st.got || {};
const w = st.w || 0, w0 = this.w0 || 0;
const list = this.airSet().filter((a) => !got[a.key] && (1500 + this.extX() - (w - w0 - a.d)) > 560).sort((a, b) => a.d - b.d).slice(0, 26);
if (!list.length) return;
this.povList = list; this.povPrepT = Date.now();
const lbl = ['BUILD', 'DESIGN', 'VIDEO'];
const clips = list.map((a) => { const tr = D[a.ti]; const c = tr.clips[a.ci]; return { key: a.key, ti: a.ti, label: lbl[a.ti], name: c.name, color: tr.color, bg: tr.bg }; });
const ck = new Image(); ck.src = '/media/pov/cockpit.webp';
const ready = new Promise((res) => { if (ck.complete) res(); else { ck.onload = res; ck.onerror = res; setTimeout(res, 1500); } });
this.povReady = Promise.all([import('../pov/pov.js'), ready]).then(([M]) => {
if (this.pov || !this.povHost || this.state.phase !== 'cruise' || !this.povPrepT) return false;
this.povT = M.startTransition; this.pov = M.startPov({ host: this.povHost, hidden: true, mobile: false, clips: clips, tracks: D, cockpitSrc: '/media/pov/cockpit.webp', towerSrc: '/assets/0aee11802c10.webp', moonSrc: '/assets/3e8e475db63c.jpg', faceSrc: '/assets/754d966fc6a5.webp', smileSrc: '/assets/dea211f72779.webp', onHit: () => this.sfx('catch'), onCatch: (k) => this.povCatch(k), onEnd: (ps) => this.povEnd(ps) });
return true;
}).catch(() => false);
}
povStart() {
if (!this.povPrepT) this.povPrep();
if (!this.povReady) return;
this.povReady.then((ok) => {
if (!ok || !this.pov || this.state.phase !== 'cruise' || this.state.shot) return;
// clips caught in the side view while the eyes view was being prepared don't fly again
const got = this.state.got || {}; this.pov.drop(Object.keys(got));
this.setState({ shot: 4 }); this.sfx('cut'); this.pov.reveal();
});
}
povCatch(k) { const run = () => { const st = this.state; const got = Object.assign({}, st.got || {}); if (got[k]) return; const first = Object.keys(got).length === 0; got[k] = (Date.now() - (this.cruiseT || Date.now())) || 1; this.setState({ got: got }); const a = this.airSet().find((x) => x.key === k); this.bc(first ? 'first' : ['build', 'design', 'video'][a ? a.ti : 0], first); }; if (this.povT) this.povT(run); else run(); }
extX() { const W = window.innerWidth || 1440, H = window.innerHeight || 900; const sc = Math.min(W / 1440, H / 900); return Math.max(0, Math.round((W / sc - 1440) / 2)); }
povStop(later) { this.povPrepT = 0; this.povReady = null; if (this.pov) { try { this.pov.stop(later); } catch (err) {} this.pov = null; } }
povEnd(passed) { if (this.state.shot !== 4) { this.povStop(); return; }
const list = this.povList || []; const w0 = this.w0 || 0; const got = this.state.got || {}; const P = {}; (passed || []).forEach((k) => { P[k] = true; });
const dMin = list.length ? Math.min.apply(null, list.map((a) => a.d)) : 0;
// clips the pilot already flew past (in the eyes view, or before it) don't come back in the side view
this.povGone = this.povGone || {}; this.airSet().forEach((a) => { if (!got[a.key] && (P[a.key] || a.d < dMin)) this.povGone[a.key] = true; });
// the clips still ahead keep coming: place the next one just ahead of the plane
const next = this.airSet().filter((a) => !got[a.key] && !this.povGone[a.key]).sort((a, b) => a.d - b.d)[0];
const w = next ? w0 + next.d - (1500 + this.extX() - 1250) : (this.state.w || 0);
// straight back to the wide side view. It is drawn underneath first, then the eyes view is lifted off it two frames later
this.setState({ shot: 0, w: w }); requestAnimationFrame(() => requestAnimationFrame(() => { this.povStop(true); this.sfx('cut'); })); }
crossZoom(cut) {
this.bc('zoom', true); if (!cut) this.sfx('whoosh', 0);
this.czCut = !!cut; this.czT = Date.now(); this.camT0 = null; this.setState({ cz: 1 });
const hold = cut ? 2600 : 3700;
this.later(() => { this.czT = Date.now(); this.setState({ cz: 2 }); }, hold);
this.later(() => { this.czCut = false; this.setState({ cz: 0 }); this.sfx('whoosh', 1); }, hold + 1250);
}
skip() { this.track('skip'); this.clearT(); this.povStop(); this.bcTok = null; this.setState({ bc: null, pan: 0, shot: 0 }); this.keys = {}; this.svx = 0; this.svy = 0; this.approaching = true; this.setState({ cd: null }); this.setState({ phase: 'timeline', mode: 'key', view: 0, ti: 2, x: 4, touched: false }); }
steer(dx, dy) {
const s = this.state;
this.setState({ steered: true, sx: Math.max(-560, Math.min(900, s.sx + dx)), sy: Math.max(-200, Math.min(300, s.sy + dy)), face: dx < 0 ? -1 : (dx > 0 ? 1 : s.face) });
}
data() {
if (this._d) return this._d;
this._d = JSON.parse(JSON.stringify(CONTENT.tracks));
return this._d;
}
pz() { return this.state.zoom || 12; }
vmax() { return Math.max(0, 300 - 1200 / this.pz()); }
follow(x) {
let v = this.state.view; const Z = this.pz(), m = 216 / Z, vis = 1200 / Z;
if (x > v + vis - m) v = Math.min(this.vmax(), x - (vis - m));
if (x < v + m) v = Math.max(0, x - m);
return Math.min(v, this.vmax());
}
zoomBy(dir) {
const L = [4, 6, 8, 12, 18, 24, 36]; const s = this.state; const z0 = this.pz();
let i = L.indexOf(z0); if (i < 0) i = 3; const j = Math.max(0, Math.min(L.length - 1, i + dir)); if (j === i) return;
const z1 = L[j]; const vm = Math.max(0, 300 - 1200 / z1);
const v = Math.max(0, Math.min(vm, s.x - (s.x - s.view) * z0 / z1));
this.setState({ zoom: z1, view: v, smooth: true, moved: true }); this.sfx('tick');
}
geom(ph) {
const p = ph || this.state.phase;
if (p === 'page') return { top: 72, ruler: 22, rh: 34 };
return { top: 330, ruler: 40, rh: 104 };
}
find(ti, x) {
const tr = this.data()[ti];
return tr ? (tr.clips.find((c) => x >= c.start && x <= c.start + c.len) || null) : null;
}
pos(e) {
if (!this.stage) return { mx: 0, my: 0 };
const r = this.stage.getBoundingClientRect();
const s = r.width / 1440 || 1;
return { mx: (e.clientX - r.left) / s, my: (e.clientY - r.top) / s };
}
autoPlay() { const v = this.monVid; if (!v || this.state.phase !== 'page' || !v.isConnected || !v.getAttribute('src')) return; if (!v.paused) return; if (v.ended) v.currentTime = 0; const p = v.play(); if (p && p.catch) p.catch(() => { v.muted = true; const q = v.play(); if (q && q.catch) q.catch(() => {}); }); }
gRef(i) { this._gr = this._gr || {}; if (!this._gr[i]) this._gr[i] = (el) => { this.gridEls = this.gridEls || {}; if (!el) { delete this.gridEls[i]; return; } if (this.gridEls[i] === el) return; this.gridEls[i] = el; el.muted = true; el.loop = true; const p = el.play(); if (p && p.catch) p.catch(() => {}); }; return this._gr[i]; }
gTog(i) { const els = this.gridEls || {}; const on = this.state.gsnd !== i; Object.keys(els).forEach((k) => { els[k].muted = !(on && +k === i); }); if (on && els[i]) { const p = els[i].play(); if (p && p.catch) p.catch(() => {}); } this.setState({ gsnd: on ? i : -1 }); }
reelPlay() { const v = this.monVid; if (!v || this.state.phase !== 'page') return; const p = v.play(); if (p && p.catch) p.catch(() => { v.muted = true; const q = v.play(); if (q && q.catch) q.catch(() => {}); }); }
setBoxSpr(el) { this.boxSpr = el; }
startBox() { if (this.boxRun) return; this.boxRun = true; clearTimeout(this.boxT); cancelAnimationFrame(this.boxRaf); const M = { n: 73, cols: 10, fps: 12 };
if (this.boxSpr) this.boxSpr.style.backgroundPosition = '0px 0px';
this.setState({ boxSeq: true, boxBlink: true, boxAnim: false });
this.boxT = setTimeout(() => { this.setState({ boxBlink: false, boxAnim: true }); const t0 = performance.now();
const step = (now) => { const i = Math.min(M.n - 1, Math.floor((now - t0) / 1000 * M.fps)); const el = this.boxSpr; if (el) el.style.backgroundPosition = (-(i % M.cols) * el.offsetWidth) + 'px ' + (-Math.floor(i / M.cols) * el.offsetHeight) + 'px';
if (i < M.n - 1) { this.boxRaf = requestAnimationFrame(step); } else { this.boxRun = false; this.setState({ boxSeq: false, boxAnim: false }); } };
this.boxRaf = requestAnimationFrame(step); }, 1500); }
closePage() { clearTimeout(this.autoT); this.voiceStop(); [this.monVid].concat(Object.values(this.gridEls || {})).forEach((v) => { if (v && v.pause) { try { v.pause(); } catch (err) {} } }); this.setState({ phase: 'timeline', mode: 'key' }); }
isOpenClip(c, ti) { const o = this.state.open; return !!(o && this.state.phase === 'page' && o.ti === ti && o.start === c.start && o.name === c.name); }
voiceToggle() { if (!this.voiceEl) { const a = new Audio('/media/about/voice.mp3'); a.preload = 'auto'; a.addEventListener('timeupdate', () => this.setState({ voiceT: a.currentTime })); a.addEventListener('ended', () => this.setState({ voiceOn: false, voiceT: 0 })); this.voiceEl = a; } const a = this.voiceEl; if (a.paused) { const p = a.play(); if (p && p.catch) p.catch(() => {}); this.setState({ voiceOn: true }); } else { a.pause(); this.setState({ voiceOn: false }); } }
voiceStop() { if (this.voiceEl) { try { this.voiceEl.pause(); this.voiceEl.currentTime = 0; } catch (err) {} } if (this.state.voiceOn || this.state.voiceT) this.setState({ voiceOn: false, voiceT: 0 }); }
openClip(c, ti) { this.voiceStop(); this.pinClose(); if (c && c.kind === 'about') this.voiceToggle();
if (!c) return;
this.track('open', this.workSlug(c) || (c.blank ? 'blank' : c.kind));
clearTimeout(this.autoT); this.autoT = setTimeout(() => this.autoPlay(), 1300);
this.sfx('open');
this.clearDemo();
this.setState({ sent: false, demo: 0, chat: [], typing: false, img: 1, vi: 0, wi: 0, reelMan: false, gsnd: -1 });
if (this.panel) this.panel.scrollTop = 0;
const cx = c.start + c.len / 2;
this.setState({ pan: 0, twOpen: false, phase: 'page', open: Object.assign({ ti: ti }, c), drag: null, moved: true, ti: ti, x: cx, view: this.follow(cx), mode: 'key', smooth: true });
}
handleKey(e) {
this.sndInit();
const tg = e.target && e.target.tagName;
if (tg === 'TEXTAREA' || tg === 'INPUT') return;
const k = e.key;
if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter', 'Escape', 't', 'T', '-', '_', '=', '+'].indexOf(k) < 0) return;
e.preventDefault();
const s = this.state;
if (s.pin) { if (k === 'Escape') this.pinClose(); else if (k === ' ' && this.pinVid) { const v = this.pinVid; if (v.paused) { const q = v.play(); if (q && q.catch) q.catch(() => {}); } else v.pause(); } return; }
if (k === 't' || k === 'T') { this.journey(false); return; }
if (s.phase === 'intro' || s.phase === 'cruise') {
if (k.indexOf('Arrow') === 0) { this.keys[k] = true; const upd = { steered: true }; if (k === 'ArrowLeft') upd.face = -1; if (k === 'ArrowRight') upd.face = 1; if (!s.steered || upd.face !== undefined) this.setState(upd); }
if (k === 'Enter') this.skip();
return;
}
if (s.phase === 'approach') { if (k === 'Enter') this.skip(); return; }
if ((k === '-' || k === '_' || k === '=' || k === '+') && (s.phase === 'timeline' || s.phase === 'page')) { this.zoomBy(k === '-' || k === '_' ? -1 : 1); return; }
if (s.twOpen) { if (k === 'Escape') this.setState({ twOpen: false }); return; }
if (k === 'Escape') { this.closePage(); return; }
if (s.phase === 'timeline' && s.pan > 0) { if (k === 'ArrowLeft') this.setState({ pan: 0, twOpen: false, smooth: true }); if (k === 'ArrowRight') this.setState({ pan: 740, smooth: true }); if (k === 'Enter' || k === ' ') this.openTower(); return; }
if (k === 'ArrowRight' && s.phase === 'timeline' && s.x >= 299) { this.setState({ view: this.vmax(), pan: 740, mode: 'key', smooth: true, moved: true }); return; }
if (k === 'ArrowLeft') { const nx = Math.max(0, s.x - 3); this.setState({ x: nx, view: this.follow(nx), face: -1, mode: 'key', moved: true, smooth: true }); }
if (k === 'ArrowRight') { const nx = Math.min(300, s.x + 3); this.setState({ x: nx, view: this.follow(nx), face: 1, mode: 'key', moved: true, smooth: true }); }
if (k === 'ArrowUp') this.setState({ ti: Math.max(0, s.ti - 1), mode: 'key', moved: true });
if (k === 'ArrowDown') this.setState({ ti: Math.min(3, s.ti + 1), mode: 'key', moved: true });
if (k === 'Enter' || k === ' ') this.openClip(this.find(s.ti, s.x), s.ti);
}
tapAt(mx, my) {
const st = this.state;
if (st.phase !== 'timeline' && st.phase !== 'page') return;
if (st.pan > 0) return;
const g = this.geom();
const laneTop = g.top + g.ruler;
if (mx < 180 || mx > 1380 || my < laneTop || my >= laneTop + 4 * g.rh) return;
const ti = Math.floor((my - laneTop) / g.rh);
const xu = st.view + (mx - 180) / this.pz();
const c = this.find(ti, xu);
if (!c) { this.setState({ ti: ti, x: xu, mode: 'key', moved: true }); return; }
if (st.phase === 'page' || (this.find(st.ti, st.x) === c && st.ti === ti)) { this.openClip(c, ti); return; }
const cx = c.start + c.len / 2;
this.setState({ ti: ti, x: cx, view: this.follow(cx), mode: 'key', moved: true, smooth: true, face: cx < st.x ? -1 : 1 });
}
skimRef(el) {
if (!el || el === this.skimEl) return; this.skimEl = el;
el.muted = true; el.defaultMuted = true; el.playsInline = true; el.setAttribute('playsinline', ''); el.setAttribute('muted', '');
el.addEventListener('seeked', () => { if (this.skimWant != null) this.skimSeek(); });
el.addEventListener('loadedmetadata', () => this.skimSeek());
}
skimSeek() {
const el = this.skimEl; if (!el || this.skimWant == null || !(el.duration > 0) || el.seeking) return;
const t = Math.max(0, Math.min(el.duration - 0.05, this.skimWant * el.duration));
if (Math.abs(el.currentTime - t) > 0.03) { try { el.currentTime = t; } catch (e) {} }
}
skimTo(f) { this.skimWant = f; this.skimSeek(); }
scrubVals(ph, st, g, tracks, cur) {
const on = ph === 'timeline' && st.mode === 'mouse' && !!cur && cur.kind !== 'next' && cur.kind !== 'about' && cur.kind !== 'contact' && !cur.blank;
if (!on) return { scrubOn: false, svLeft: 0, svTop: 0, svColor: '', svTrack: '', svTC: '', svBg: 'none', svName: '', svFrame: '', svPct: 0, svVid: '', skimRef: (el) => this.skimRef(el) };
const tr = tracks[st.ti];
const f = Math.max(0, Math.min(0.999, (st.x - cur.start) / cur.len));
const k = Math.floor(f * 6);
const sec = f * cur.len;
const tc = '00:00:' + String(Math.floor(sec)).padStart(2, '0') + ':' + String(Math.floor((sec % 1) * 25)).padStart(2, '0');
const ang = 110 + k * 38;
const bg = cur.thumbs && cur.thumbs[k] ? 'url(' + cur.thumbs[k] + ')' : cur.image ? 'url(' + cur.image + ') center/cover no-repeat' : 'linear-gradient(' + ang + 'deg, ' + tr.color + '55 0%, #0E1B2C ' + (45 + k * 6) + '%, ' + tr.color + '22 100%)';
const laneTop = g.top + g.ruler + st.ti * g.rh;
return { scrubOn: true, svLeft: Math.round(Math.max(70, Math.min(1440 - 294, (st.mx || 0) - 112))), svTop: Math.round(g.top - 168), svColor: tr.color, svTrack: tr.id + ' · ' + (tr.sub || '').toUpperCase(), svTC: tc, svBg: bg, svName: (cur.image || cur.preview || cur.video) ? '' : cur.name, svFrame: (cur.image || cur.preview || cur.video) ? '' : '[THUMBNAIL ' + (k + 1) + '/6]', svPct: Math.round(f * 100), svSeq: !!cur.previewSeq, svEnded: () => { if (cur.previewSeq) this.setState({ seqI: ((this.state.seqI || 0) + 1) % cur.previewSeq.length }); }, svVid: cur.previewSeq ? (() => { this.skimWant = null; if (this._seqFor !== cur) { this._seqFor = cur; if (st.seqI) setTimeout(() => this.setState({ seqI: 0 }), 0); return cur.previewSeq[0]; } return cur.previewSeq[(st.seqI || 0) % cur.previewSeq.length]; })() : (() => { const v = cur.preview || cur.video || ''; if (v) this.skimTo(f); return v; })(), skimRef: (el) => this.skimRef(el) };
}
camVals(ph, st, px, py, W, H) {
const on = ph === 'cruise' && st.cz;
const ox = px + W * 0.40, oy = py + H * 0.35;
const hx = 720 / 2.2, hy = 450 / 2.2;
const cx = Math.max(hx, Math.min(1440 - hx, ox)), cy = Math.max(hy + 20, Math.min(900 - hy + 20, oy));
const tX = Math.round(2.2 * (720 - cx)), tY = Math.round(2.2 * (470 - cy));
const EASE = 'transform 1.2s cubic-bezier(.65,0,.35,1)';
let camT = 'none', camTr = 'transform 0s';
if (on && st.cz === 1) {
  const el = Date.now() - (this.czT || 0);
  if (el < 1250) { if (!this.camT0) this.camT0 = [tX, tY]; camT = 'translate(' + this.camT0[0] + 'px,' + this.camT0[1] + 'px) scale(2.2)'; camTr = this.czCut ? 'transform 0s' : EASE; }
  else { camT = 'translate(' + tX + 'px,' + tY + 'px) scale(2.2)'; camTr = 'transform .5s ease-out'; }
} else if (on) { camT = 'none'; camTr = EASE; this.camT0 = null; }
else { this.camT0 = null; }
return { camClass: on ? (st.cz === 1 ? 'czh1' : 'czh2') : '', camT: camT, camTr: camTr };
}
planeVals(ph, st) {
let n;
if (ph === 'cruise' || ph === 'approach') { n = (Object.keys(st.got || {}).length + (st.poke || 0)) % 3; this.airN = n; }
else if (ph === 'intro') { n = (Math.floor(Date.now() / 2500) + (st.poke || 0)) % 3; this.tlKey = undefined; this.airN = 0; }
else { const c = this.find(st.ti, st.x); const key = c ? st.ti + ':' + c.start : null;
if (this.tlKey === undefined) { this.tlN = this.airN || 0; this.tlKey = key; }
else if (key && key !== this.tlKey) { this.tlN = ((this.tlN || 0) + 1) % 3; this.tlKey = key; this.sfx('tick'); }
n = this.tlN || 0; }
if (st.shot && ph === 'cruise') n = 2;
const f = ph === 'approach' ? 1 : st.face;
if (this.lastFace !== undefined && f !== this.lastFace) this.turned = true;
this.lastFace = f;
const pk = (ph === 'intro' || ph === 'cruise');
return { pokeClass: st.poke ? (st.poke % 2 ? 'pokeA' : 'pokeB') : '', pokePE: pk ? 'auto' : 'none', pokeCur: pk ? 'pointer' : 'default', faceN: n, hW: n === 0 ? 1 : 0, hL: n === 1 ? 1 : 0, hO: n === 2 ? 1 : 0, bankClass: this.turned ? (f > 0 ? 'bankR' : 'bankL') : '' };
}
siteTexts() { return CONTENT.site; }
renderVals() {
const st = this.state;
this.urlSync();
const ph = st.phase;
const g = this.geom();
const gt = this.geom('timeline');
const big = ph !== 'page';
const tracks = this.data();
const cur = this.find(st.ti, st.x);
const keyPos = (gg, W, H) => ({ x: 180 + (st.x - st.view) * this.pz() - W / 2, y: gg.top + gg.ruler + st.ti * gg.rh + gg.rh / 2 - H * 0.95 });
const W = ph === 'intro' ? 380 : (ph === 'cruise' ? 300 : (ph === 'page' ? 64 : 130));
const H = Math.round(W * 180 / 340);
let px, py, ptr;
if (ph === 'intro') { px = 423 + st.sx; py = 301 + st.sy; ptr = 'none'; }
else if (ph === 'cruise') { px = 160 + st.sx; py = 280 + st.sy; ptr = st.steered ? 'width 1.6s ease, height 1.6s ease' : 'left 2.4s ease-in-out, top 2.4s ease-in-out, width 1.6s ease, height 1.6s ease'; }
else if (ph === 'approach') { const k = keyPos(gt, W, H); px = k.x; py = k.y; ptr = 'left 4s cubic-bezier(.45,.05,.35,1), top 4s cubic-bezier(.5,0,.3,1), width 3.6s ease, height 3.6s ease'; }
else if (ph === 'page') { const k = keyPos(g, W, H); px = k.x; py = k.y; ptr = 'left .9s cubic-bezier(.65,0,.35,1), top .9s cubic-bezier(.65,0,.35,1), width .9s ease, height .9s ease'; }
else if (st.mode === 'free' && ph === 'timeline') { px = st.mx - W / 2; py = st.my - H * 0.75; ptr = 'none'; }
else if (st.mode === 'mouse') { px = st.mx - W / 2; py = st.my - H * 0.75; ptr = 'none'; }
else { const k = keyPos(g, W, H); px = k.x; py = k.y; ptr = 'left .25s ease-out, top .25s ease-out, width .9s ease, height .9s ease'; }
const air = ph === 'intro' || ph === 'cruise';
let pTop = g.top, pLeft = 60, pOp = 1, pTrans = 'top .9s cubic-bezier(.65,0,.35,1), height .9s cubic-bezier(.65,0,.35,1), left .6s ease, opacity .5s ease';
if (air) { pTop = gt.top; pLeft = 1560 + this.extX(); pTrans = 'none'; }
if (ph === 'approach') { pTop = gt.top; pLeft = 60; pTrans = 'left 4s cubic-bezier(.25,.6,.3,1)'; }
const gotMap = st.got || {};
const airKeys = {}; const caughtCk = {};
this.airSet().forEach((a) => { airKeys[a.ck] = true; if (gotMap[a.key]) caughtCk[a.ck] = true; });
const trackLabel = ['BUILD', 'DESIGN', 'VIDEO'];
const airClips = (ph === 'cruise' || ph === 'approach') ? this.airSet().map((a) => {
const tr = tracks[a.ti]; const c = tr.clips[a.ci];
const t = st.now || 0;
if (this.povGone && this.povGone[a.key]) return { left: -400, top: 0, bg: tr.bg, color: tr.color, track: '', name: '', op: 0, scale: 1, trans: 'none' };
const g2 = gotMap[a.key];
if (g2) {
const age = t - g2;
if (age > 1000) return { left: -400, top: 0, bg: tr.bg, color: tr.color, track: '', name: '', op: 0, scale: 1, trans: 'none' };
const cx = 517 + a.ti * 138 + 65, cy = 105;
return { left: cx - 85, top: cy - 20, bg: tr.color, color: tr.color, track: trackLabel[a.ti], name: c.name, op: 0, scale: 0.35, trans: 'left .7s cubic-bezier(.5,0,.3,1), top .7s cubic-bezier(.5,0,.3,1), transform .7s cubic-bezier(.5,0,.3,1), opacity .15s ease .7s' };
}
const E0 = 1500 + this.extX(); const x = E0 - ((st.w || 0) - (this.w0 || 0) - a.d);
if (!this.missT) this.missT = {};
if (!this.missT[a.key] && x + 170 < (ph === 'cruise' ? px + W * 0.15 : 420)) { this.missT[a.key] = t || 1; if (ph === 'cruise' && st.shot !== 4) setTimeout(() => { this.sfx('miss'); this.bc('miss'); }, 0); }
if (this.missT[a.key]) {
if (t - this.missT[a.key] > 800 || x < -220) return { left: -400, top: 0, bg: tr.bg, color: tr.color, track: '', name: '', op: 0, scale: 1, trans: 'none' };
return { left: Math.round(x), top: a.y + 22, bg: tr.bg, color: tr.color, track: trackLabel[a.ti], name: c.name, op: 0, scale: 0.82, trans: 'top .7s ease-in, transform .7s ease-in, opacity .7s ease-in' };
}
if (x < -220 - this.extX() || x > E0) return { left: -400, top: 0, bg: tr.bg, color: tr.color, track: '', name: '', op: 0, scale: 1, trans: 'none' };
return { left: Math.round(x), top: a.y, bg: tr.bg, color: tr.color, track: trackLabel[a.ti], name: c.name, op: 1, scale: 1, trans: 'none' };
}) : [];
const counters = [0, 1, 2].map((ti) => { const items = this.airSet().filter((a) => a.ti === ti); const t = st.now || 0; const flash = items.some((a) => gotMap[a.key] && t - gotMap[a.key] > 650 && t - gotMap[a.key] < 1100); return { label: trackLabel[ti], color: tracks[ti].color, total: items.length, got: items.filter((a) => gotMap[a.key] && t - gotMap[a.key] > 700).length, bg: flash ? tracks[ti].color + '55' : 'rgba(0,0,0,0.6)', scale: flash ? 1.15 : 1 }; });
const pages = { video: 'V1 · VIDEO / AI', design: 'V2 · DESIGN', product: 'BUILD · PRODUCT', about: 'A1 · ABOUT', contact: 'A1 · CONTACT', next: 'NEXT ON THE TIMELINE' };
const ctas = { video: '▶ PLAY', design: 'VIEW PROJECT →', product: 'TRY IT →', about: '▶ HEAR MY VOICE', contact: "LET'S TALK →", next: '' };
const o = st.open;
const d = st.drag;
const huds = { intro: 'HDG 090° · SPD 120 KT · ALT 3,200 FT', cruise: 'CRUISING · ALT 2,400 FT · SPD ' + Math.round(((st.v || 0.36) / 0.36) * 140) + ' KT', approach: 'FINAL APPROACH · ALT 300 FT · GEAR DOWN', timeline: 'LANDED · ALT 0 FT', page: 'PARKED · ALT 0 FT' };
return {
setStage: (el) => { this.stage = el; },
poke: () => { const ph3 = this.state.phase; if (ph3 !== 'intro' && ph3 !== 'cruise') return; this.setState({ poke: (this.state.poke || 0) + 1 }); },
onEnter: () => { if (this.stage) this.stage.focus({ preventScroll: true }); },
grabFocus: (e) => { if (this.state.pin && this.state.pinLk) this.pinClose(); this.sndInit(); const tg = e && e.target && e.target.tagName; if (tg === 'TEXTAREA' || tg === 'INPUT') return; if (this.stage && document.activeElement !== this.stage) this.stage.focus({ preventScroll: true }); },
onFocusIn: () => this.setState({ focused: true }),
onFocusOut: () => this.setState({ focused: false }),
onMove: (e) => {
if (this.lastTouch && Date.now() - this.lastTouch < 900) return;
if (this.trim) { this.doTrim(this.pos(e).mx, this.pz()); return; }
if (this.state.drag && this.state.drag.x0 != null) { const d0 = this.state.drag; const p0 = this.pos(e); const ddx = p0.mx - d0.x0, ddy = p0.my - d0.y0; if (Math.abs(ddx) > 6 && Math.abs(ddx) > Math.abs(ddy) && d0.clip.kind !== 'next') { this.setState({ drag: null }); this.trimStart(d0.clip, d0.ti, 'M', d0.x0); this.doTrim(p0.mx, 12); return; } }
const ph2 = this.state.phase;
if (ph2 !== 'timeline' && ph2 !== 'page') return;
const p = this.pos(e);
const upd = {};
if (ph2 === 'timeline' && this.state.pan > 0) { const dx = p.mx - (this.state.mx || p.mx); this.setState({ mode: 'free', mx: p.mx, my: p.my, face: dx < -1 ? -1 : (dx > 1 ? 1 : this.state.face) }); return; }
if (ph2 === 'timeline') {
const gg = this.geom();
upd.mode = 'mouse'; upd.mx = p.mx; upd.my = p.my;
const laneTop = gg.top + gg.ruler;
if (p.mx >= 180 && p.mx <= 1380 && p.my >= laneTop && p.my < laneTop + 4 * gg.rh) {
upd.ti = Math.floor((p.my - laneTop) / gg.rh);
const nx = this.state.view + (p.mx - 180) / this.pz();
upd.face = nx < this.state.x ? -1 : 1;
upd.x = nx;
}
}
if (this.scrub) { upd.x = Math.max(0, Math.min(300, this.state.view + (p.mx - 180) / this.pz())); }
if (this.thumb) { upd.view = Math.max(0, Math.min(this.vmax(), this.thumb.v0 + (p.mx - this.thumb.mx0) / 900 * 300)); upd.smooth = false; }
if (this.state.drag) { upd.drag = Object.assign({}, this.state.drag, { dy: p.my - this.state.drag.y0 }); upd.mx = p.mx; upd.my = p.my; }
this.setState(upd);
},
onUp: () => {
if (this.trim) { this.trimDone(); return; }
this.scrub = false;
if (this.thumb) { this.thumb = null; this.lastThumb = Date.now(); }
const dd = this.state.drag;
if (dd && dd.dy > 60) this.openClip(dd.clip, dd.ti); else if (dd) this.setState({ drag: null });
},
onTouchStart: (e) => { this.sndInit(); this.lastTouch = Date.now(); const t = e.touches[0]; const p = this.pos(t); this.sw = { x: p.mx, y: p.my, sx: t.clientX, v: this.state.view, moved: false }; },
onTouchMove: (e) => { this.lastTouch = Date.now(); const ph2 = this.state.phase; if (!this.sw || (ph2 !== 'timeline' && ph2 !== 'page')) return; const t = e.touches[0]; if (Math.abs(t.clientX - this.sw.sx) > 10) this.sw.moved = true; if (this.sw.moved) { const p = this.pos(t); if (ph2 === 'timeline') { this.panBy((this.sw.lx == null ? this.sw.x : this.sw.lx) - p.mx, false); this.sw.lx = p.mx; return; } this.setState({ view: Math.max(0, Math.min(200, this.sw.v - (p.mx - this.sw.x) / 12)), moved: true, smooth: false }); } },
onTouchEnd: () => { this.lastTouch = Date.now(); const sw = this.sw; this.sw = null; if (sw && !sw.moved) this.tapAt(sw.x, sw.y); },
skip: () => { this.startBox(); this.skip(); },
close: () => this.closePage(),
takeOff: () => this.journey(false),
replay: () => this.journey(false),
scrubStart: (e) => { this.scrub = true; const p = this.pos(e); this.setState({ x: Math.max(0, Math.min(300, this.state.view + (p.mx - 180) / this.pz())), moved: true }); },
thumbStart: (e) => { const p = this.pos(e); this.thumb = { mx0: p.mx, v0: this.state.view }; if (this.state.pan) this.setState({ pan: 0, twOpen: false }); },
scrollL: () => this.panBy(-480, true),
scrollR: () => this.panBy(480, true),
seek: (e) => { if (this.lastThumb && Date.now() - this.lastThumb < 250) return; const p = this.pos(e); const v = Math.max(0, Math.min(this.vmax(), (p.mx - 331) / 900 * 300 - 600 / this.pz())); this.setState({ view: v, pan: 0, twOpen: false, moved: true, smooth: true }); },
cursor: ph === 'timeline' && (!(st.pan > 0) || st.mode !== 'key') ? 'none' : 'default',
hud: huds[ph],
bgY: ph === 'page' ? -140 : 0,
playCity: ph === 'timeline' || ph === 'page' ? 'paused' : 'running', playFar: 'running', playNear: ph === 'cruise' || ph === 'approach' ? 'running' : 'paused', nearOp: ph === 'cruise' || ph === 'approach' ? 1 : 0,
tilt: ph === 'approach' ? 7 : (ph === 'cruise' ? -2 + (st.pitch || 0) * (st.face || 1) : (ph === 'intro' ? (st.pitch || 0) * (st.face || 1) : 0)), tiltTrans: (ph === 'intro' || ph === 'cruise') && st.steered ? 'none' : 'transform 1.2s ease', touchClass: st.touched ? 'touch' : '',
preTimeline: (ph === 'intro' || ph === 'cruise' || ph === 'approach') && !st.boxSeq,
onGround: ph === 'timeline' || ph === 'page', takeOffShow: ph === 'timeline' && !st.boxSeq, boxSeqOn: !!st.boxSeq, boxStaticOp: st.boxAnim ? 0 : 1, boxAnimOp: st.boxAnim ? 1 : 0, boxBlinkCls: st.boxBlink ? 'abl' : '', setBoxSpr: (el) => this.setBoxSpr(el),
isTimeline: ph === 'timeline',
isPage: ph === 'page',
showHint: ph === 'timeline' && !st.moved,
farX: -Math.round(((st.w || 0) * 0.066) % 4320), cityX: -Math.round(((st.w || 0) * 0.15) % 2880), nearX: -Math.round(((st.w || 0) * 0.55) % 1440),
...this.towerVals(ph), ...((() => { this.twVidSync(ph === 'timeline' && !st.twOpen && !!st.twHover); return {}; })()),
setTwVid: (el) => { if (!el || el === this.twVid) return; this.twVid = el; this.prepVid(el); el.addEventListener('ended', () => { if (this.twWant) { el.currentTime = 0; const p = el.play(); if (p && p.catch) p.catch(() => {}); } }); },
setCamVid: (el) => { if (!el || el === this.camVid) return; this.camVid = el; this.prepVid(el); const go = () => { try { el.currentTime = 0.9; } catch (err) {} const p = el.play(); if (p && p.catch) p.catch(() => {}); }; if (el.readyState >= 1) go(); else el.addEventListener('loadedmetadata', go, { once: true }); }, twWave: ph === 'timeline' && !st.twOpen && st.twHover ? 'wave' : '', doorCls: st.doorOpen ? 'open' : '',
toggleDoor: (e) => { if (e && e.stopPropagation) e.stopPropagation(); this.sndInit(); const o = !this.state.doorOpen; this.setState({ doorOpen: o }); this.sfx(o ? 'door' : 'thunk'); },
goContact: () => { this.sndInit(); const D = this.data(); let ci = -1, cc = null; D.forEach((t, i) => { if (!cc) { const k = t.clips.find((x) => /contact/i.test(x.name || '')); if (k) { cc = k; ci = i; } } }); if (!cc) return; const ph0 = this.state.phase; if (ph0 === 'timeline' || ph0 === 'page') this.openClip(cc, ci); else { this.skip(); setTimeout(() => this.openClip(cc, ci), 350); } },
towerClick: () => { this.sndInit(); if (this.state.twOpen) { this.setState({ twOpen: false }); this.sfx('cut'); } else this.openTower(); }, toggleMute: () => { this.sndInit(); this.toggleMute(); }, muteLbl: st.mute ? 'SOUND OFF' : 'SOUND ON', soundOn: !st.mute, soundOff: !!st.mute, sndOnOp: st.mute ? 0 : 1, dbgOn: this.dbgOn(), dbgTxt: this.dbgTxt(), ...this.trimVals(this.pz(), g),
site: this.siteTexts(),
needStart: !!st.needStart && st.phase === 'intro', startEngine: (e) => { if (e && e.stopPropagation) e.stopPropagation(); this.sndInit(); }, cd3: st.cd === 3, cd2: st.cd === 2, cd1: st.cd === 1, cdGo: st.cd === 'GO',
airClips: airClips, bgPlanesOn: (ph === 'intro' || ph === 'cruise') && !st.shot, airOp: st.shot === 3 && ph === 'cruise' ? 0 : 1, counters: counters, showCounter: ph === 'cruise' || ph === 'approach' || ph === 'timeline', showCatchHint: ph === 'cruise' && (st.now || 0) > 700 && (st.now || 0) < 4500,
nameL: ph === 'intro' ? 120 : -1100, nameOp: ph === 'intro' ? 1 : 0, nameClass: ph === 'intro' ? 'namein' : '', needFocus: false,
big: big,
pTop: pTop, pLeft: pLeft, pOp: pOp, pTrans: pTrans, pH: g.ruler + 4 * g.rh, rulerH: g.ruler, rowH: g.rh,
rulerFont: big ? 13 : 10, labelFont: big ? 15 : 11, clipFont: big ? 15 : 11, clipPad: big ? 14 : 5,
stripW: 300 * this.pz() + 12, headX: st.x * this.pz(), viewPx: Math.round(st.view * this.pz()), stripTrans: st.smooth === false ? 'none' : 'transform .25s ease-out', headTrans: st.mode === 'mouse' && ph === 'timeline' ? 'none' : 'left .25s ease-out',
tcLabel: '00:' + String(Math.floor(st.x / 60)).padStart(2, '0') + ':' + String(Math.floor(st.x % 60)).padStart(2, '0') + ':' + String(Math.floor((st.x % 1) * 25)).padStart(2, '0'),
sbTop: g.top + g.ruler + 4 * g.rh + 7, thumbL: Math.round(st.view / 300 * 900), thumbW: Math.round(Math.min(900, 3600 / this.pz())), showBar: ph === 'timeline' || ph === 'page', viewLabel: Math.round(st.view) + 's – ' + Math.round(Math.min(300, st.view + 1200 / this.pz())) + 's of 300s',
ticks: Array.from({ length: 61 }, (_, i) => i * 5).map((t) => ({ left: t * this.pz(), h: t % 20 === 0 ? (big ? 30 : 18) : (t % 10 === 0 ? 12 : 6), label: t % 20 === 0 ? '0' + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') : '' })),
tracks: tracks.map((tr, ti) => ({
id: tr.id, sub: tr.sub, color: tr.color,
headBg: ti === st.ti && (ph === 'timeline' || ph === 'page') ? '#132233' : 'transparent',
pins: this.pinIcons(tr, this.pz(), g.rh), icons: this.igIcons(tr, this.pz(), g.rh, (this.siteTexts() || {}).instagram),
clips: tr.clips.map((c) => {
const on = cur === c && ti === st.ti && (ph === 'timeline' || ph === 'page');
const ck = ti + '-' + tr.clips.indexOf(c);
const isNext = c.kind === 'next';
const missed = airKeys[ck] && !caughtCk[ck];
const caught = !!caughtCk[ck];
return {
name: (caught ? '✦ ' : '') + c.name, thumb: c.image ? 'url(' + c.image + ') center/cover no-repeat' : tr.thumb, op: missed && !on ? 0.4 : 1,
left: c.start * this.pz(), w: c.len * this.pz(), audio: false, video: !c.audio && !isNext && big, fg: isNext ? tr.color : '#F4F1EA',
bg: isNext ? (on ? 'rgba(255,255,255,0.08)' : 'transparent') : (on ? tr.color : tr.bg),
outline: isNext ? (on ? '3px dashed #FF6B2C' : '2px dashed ' + tr.color) : on ? '3px solid #FF6B2C' : (missed ? '1px dashed ' + tr.color : (caught ? '2px solid ' + tr.color : '0 solid transparent')),
glow: on ? '0 0 24px rgba(255,107,44,0.5)' : (caught ? '0 0 16px ' + tr.color : 'none'),
trimOk: ph === 'timeline', trimCls: st.trimK === ti + ':' + tr.clips.indexOf(c) ? 'trimming' : '',
trimL: (e) => { if (this.state.phase !== 'timeline') return; if (e && e.stopPropagation) e.stopPropagation(); if (e && e.preventDefault) e.preventDefault(); this.trimStart(c, ti, 'L', this.pos(e).mx); },
trimR: (e) => { if (this.state.phase !== 'timeline') return; if (e && e.stopPropagation) e.stopPropagation(); if (e && e.preventDefault) e.preventDefault(); this.trimStart(c, ti, 'R', this.pos(e).mx); },
click: () => {
if (this.lastTouch && Date.now() - this.lastTouch < 900) return;
if (this.trimEnd && Date.now() - this.trimEnd < 350) return;
const s = this.state;
if (s.phase === 'page' && this.isOpenClip(c, ti)) { this.closePage(); return; }
if (s.phase === 'page' || (this.find(s.ti, s.x) === c && s.ti === ti)) { this.openClip(c, ti); return; }
const cx = c.start + c.len / 2;
this.setState({ ti: ti, x: cx, view: this.follow(cx), mode: 'key', moved: true, smooth: true, face: cx < s.x ? -1 : 1 });
},
down: (e) => { if (this.lastTouch && Date.now() - this.lastTouch < 900) return; if (this.state.phase !== 'timeline') return; const p = this.pos(e); this.setState({ drag: { clip: c, ti: ti, x0: p.mx, y0: p.my, dy: 0, bg: tr.bg } }); }
};
})
})),
curName: cur ? cur.name : '—',
dragging: !!(d && d.dy > 8),
dropColor: d && d.dy > 60 ? '#FF6B2C' : '#9FB3C8',
gx: st.mx - 100, gy: st.my - 21, gBg: d ? d.bg : '#2F5E7A', gName: d ? d.clip.name : '',
pageTop: ph === 'page' ? 268 : 1000,
pageLabel: o ? pages[o.kind] : '', pageTitle: o ? o.name : '', pageBody: o ? ((o.reel && o.videos && o.videos.length) ? (o.videos[Math.min(st.vi || 0, o.videos.length - 1)].desc || o.body || '') : o.body) : '',
pageCta: o ? ((o.kind === 'about' && st.voiceOn) ? '❚❚ PAUSE' : ctas[o.kind]) : '', voiceClock: (() => { const t = Math.floor(st.voiceT || 0); return '00:' + String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); })() + ' / 00:01:11', voiceX: Math.min(498, (st.voiceT || 0) / 71 * 500).toFixed(1), ctaClick: () => { const oo = this.state.open; if (oo && oo.kind === 'about') this.voiceToggle(); },  pageMedia: o ? (o.kind === 'contact' ? '[CONTACT FORM]' : '[PROJECT VIDEO / DEMO]') : '',
isAbout: !!(o && o.kind === 'about'), bodyCol: (o && o.kind === 'about') ? '#FFFFFF' : '#C9D4DF', notAbout: !(o && (o.kind === 'about' || o.kind === 'next')), isNext: !!(o && o.kind === 'next'), notNext: !(o && (o.kind === 'next' || o.blank)), sent: !!st.sent, notSent: !st.sent,
send: () => this.nxSend('idea', 'nx-email', (o && o.ti != null && this.data()[o.ti]) ? this.data()[o.ti].id : ''), nxBtn: st.nxBusy ? 'SENDING…' : 'SEND TO OMRIE →', nxBtnOp: st.nxBusy ? 0.6 : 1, nxMsg: st.nxMsg || '',
pageColor: o ? tracks[o.ti].color : '#FF6B2C',
...this.pageVals(o, tracks),
planeClass: ph === 'intro' ? 'fly' : '', pinOn: !!st.pin, pinLk: !!st.pinLk, pinPE: st.pinLk ? 'auto' : 'none', pinSnd: st.pinLk ? '🔊' : '🔇', pinL: st.pinL || 0, pinT: 68, pinW: 168, pinVH: 298, pinName: st.pin ? st.pin.name : '', pinSrc: st.pin ? st.pin.video : '', pinPoster: st.pin ? (st.pin.poster || st.pin.image) : '', pinStop: (e) => { if (e && e.stopPropagation) e.stopPropagation(); }, pinX: (e) => { if (e && e.stopPropagation) e.stopPropagation(); this.pinClose(); }, setPinVid: this._pinRef || (this._pinRef = (el) => this.pinRef(el)), setPovHost: this._povRef || (this._povRef = (el) => { this.povHost = el; }), tnOp: ph === 'intro' ? 0 : 1, tnDelay: ph === 'intro' ? '0s' : '1.15s', twlOp: ph === 'intro' ? 1 : 0, twlDelay: ph === 'intro' ? '0s' : '.8s', welcomeLine: this.welcomeLine(), ctStop: (e) => { if (e && e.stopPropagation) e.stopPropagation(); }, ctBtn: st.ctBusy ? 'SENDING…' : 'SEND MESSAGE ▸', ctBtnOp: st.ctBusy ? 0.6 : 1, ctMsg: st.ctMsg || '', ctMsgCol: st.ctOk ? '#7BD88F' : '#FF8A6B', ctSend: () => this.ctSend(), ctCopyLbl: st.ctCopied ? 'COPIED ✓' : 'COPY', ctCopy: () => { try { navigator.clipboard.writeText('Omrielevy@gmail.com').then(() => { this.setState({ ctCopied: true }); setTimeout(() => this.setState({ ctCopied: false }), 1600); }).catch(() => {}); } catch (err) {} }, ctIg: (CONTENT.site && CONTENT.site.instagram) || '#', ctLi: (CONTENT.site && CONTENT.site.linkedin) || '#', adminBtnOn: !!st.isAdmin && ph === 'timeline', adminLbl: st.saveSt === 'saving' ? 'SAVING…' : (st.saveSt === 'done' ? 'SAVED ✓ LIVE IN ~1 MIN' : (st.saveSt === 'error' ? 'NOT SAVED: ' + (st.saveMsg || '') : 'SAVE AS DEFAULT')), adminCol: st.saveSt === 'error' ? '#FF6B6B' : (st.saveSt === 'done' ? '#7FD88F' : '#FF6B2C'), saveDef: () => this.saveDefault(),  fgClip: (ph === 'cruise' && st.shot === 2) ? 'inset(0 -1500px)' : (ph === 'intro' ? 'inset(0 0 0 -1500px)' : 'inset(0 -' + this.extX() + 'px)'), fgMask: (ph === 'intro' || (ph === 'cruise' && (st.shot === 2 || st.shot === 4)) || this.extX() > 0) ? 'none' : 'linear-gradient(to right, transparent 0, #000 70px, #000 ' + (1370 + 2 * this.extX()) + 'px, transparent ' + (1440 + 2 * this.extX()) + 'px)', fgMS: (1440 + 2 * this.extX()) + 'px 100%', extPx: this.extX(), fgMP: (-this.extX()) + 'px 0',
planeTrans: ptr, planeOp: (st.shot === 3 || st.shot === 4) && ph === 'cruise' ? 0 : 1,
px: Math.round(px), py: Math.round(py), pw: W, ph: H,
...this.camVals(ph, st, px, py, W, H),
...this.scrubVals(ph, st, g, tracks, cur),
face: ph === 'approach' ? 1 : st.face,
...this.planeVals(ph, st)
};
}
}
}
