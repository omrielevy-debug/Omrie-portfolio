/* Generated from the Claude Design prototype. */

export default function make(DCLogic, CONTENT) {
return class Component extends DCLogic {
constructor(props) {
super(props);
this.state = { lang: 'en', phase: 'intro', sx: 0, sy: 0, view: 0, ti: 2, x: 6, face: 1, moved: false, open: null, smooth: true, tick: 0 };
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
e.preventDefault();
const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
this.panBy(d);
};
if (this.stage) this.stage.addEventListener('wheel', this.wheelH, { passive: false });
this.tickT = setInterval(() => { if (this.state.phase === 'timeline') this.setState({ tick: (this.state.tick || 0) + 1 }); }, 700);
this.journey();
}
componentWillUnmount() { if (this.visH) document.removeEventListener('visibilitychange', this.visH); if (this.twIv) clearInterval(this.twIv); this.clearT(); clearInterval(this.tickT); if (this.raf) cancelAnimationFrame(this.raf); if (this.stage && this.wheelH) this.stage.removeEventListener('wheel', this.wheelH); }
clearT() { (this.timers || []).forEach((t) => clearTimeout(t)); this.timers = []; }
later(fn, ms) { this.timers.push(setTimeout(fn, ms)); }
maxView() { return 300 - 31.8; }
navList(ti) { return this.data()[ti].clips.filter((k) => k.kind !== 'next').slice().sort((a, b) => a.start - b.start); }
airSet() {
if (this._air) return this._air;
const D = this.data();
const pools = [0, 1, 2].map((ti) => D[ti].clips.map((c, ci) => ({ ti: ti, ci: ci, kind: c.kind })).filter((x) => x.kind !== 'next'));
const lanes = [150, 262, 374, 486, 598];
// a new order of clips on every flight
let seed = (Math.random() * 2147483647) | 0;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let q = Math.imul(seed ^ seed >>> 15, 1 | seed); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
const shuf = (arr) => { const r = arr.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const tmp = r[i]; r[i] = r[j]; r[j] = tmp; } return r; };
const queues = pools.map((pl) => shuf(pl)); const qi = [0, 0, 0];
const out = [];
let k = 0, bag = [];
for (let w = 0; w < 15; w++) {
const r0 = rnd(); const n = r0 < 0.25 ? 1 : (r0 < 0.7 ? 2 : 3);
const ls = shuf(lanes).slice(0, n);
const tw = 600 + w * 1500 + Math.round((rnd() - 0.5) * 500);
let off = 0;
for (let m = 0; m < n; m++) {
if (!bag.length) bag = shuf([0, 1, 2]);
const ti = bag.pop();
const q = queues[ti]; const pick = q[qi[ti]++ % q.length];
const t = tw + off; off += 300 + Math.round(rnd() * 350);
const clash = (yy) => out.some((o2) => Math.abs(o2.d - t * 0.36) < 300 && Math.abs(o2.y - yy) < 44);
let y = ls[m] + Math.round((rnd() - 0.5) * 36);
if (clash(y)) { const alt = shuf(lanes).find((ln) => !clash(ln)); if (alt !== undefined) y = alt; }
out.push({ key: 'a' + k++, ck: pick.ti + '-' + pick.ci, ti: pick.ti, ci: pick.ci, t: t, d: t * 0.36, y: y });
}
}
this._air = out;
return this._air;
}
airX(a, w) { return 400 - ((w || 0) - (this.w0 || 0) - a.d) * 0.45; }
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
target = rel < lastD + 1450 ? fast : base * 0.6;
if (!this.czDone && rel > lastD * 0.5) { this.czDone = true; setTimeout(() => this.crossZoom(), 0); }
if (rel > lastD + 1450 || el > 50000) setTimeout(() => this.towerShot(), 0);
}
const v = (st.v || 0) + (target - (st.v || 0)) * Math.min(1, dt / (target < (st.v || 0) ? 1400 : 350));
const w = (st.w || 0) + v * dt;
const now = tnow - (this.cruiseT || tnow);
let changed = false; const newly = [];
if (ph === 'cruise' && !st.shot) {
const W = 170, H = Math.round(W * 180 / 340); const px = 40 + st.sx, py = this.ly(360) + st.sy;
this.airSet().forEach((a) => {
if (got[a.key] || (this.povGone && this.povGone[a.key])) return;
const x = this.airX(a, w);
if (x > -130 && x < 400 && x < px + W * 0.95 && x + 122 > px + W * 0.12 && this.ly(a.y) < py + H * 0.85 && this.ly(a.y) + 30 > py + H * 0.15) { got[a.key] = now; changed = true; newly.push(a); }
});
}
const upd = { now: now, v: v, w: w };
this.sndEngine(st.shot !== 2, v / 0.36, st.pitch || 0);
if (changed) upd.got = got;
if (newly.length) { this.sfx('catch'); const first = caught === 0; setTimeout(() => this.bc(first ? 'first' : ['build', 'design', 'video'][newly[0].ti], first), 0); }
if (ph === 'cruise' && tnow - (this.bcLast || tnow) > 9000) setTimeout(() => this.bc('idle'), 0);
if ((ph === 'intro' || ph === 'cruise') && st.tsx != null) {
const k = 1 - Math.exp(-dt / 40);
const nsx = st.sx + (st.tsx - st.sx) * k, nsy = st.sy + (st.tsy - st.sy) * k;
const vy = dt > 0 ? (nsy - st.sy) / dt : 0;
const pt = Math.max(-12, Math.min(12, vy * 22));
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
startApproach() {
if (this.approaching) return;
this.approaching = true;
this.setState({ phase: 'approach', ti: 2, x: 6, view: 0, face: 1, shot: 0 }); if (!this.shotDone) this.bc('land', true);
this.later(() => { this.setState({ phase: 'timeline', touched: true, bc: null }); this.sfx('land'); this.startBox(); }, 4000);
this.later(() => this.setState({ touched: false }), 4800);
}
journey() {
this._air = null;
this.clearT();
this.setState({ got: {}, now: 0, v: 0.2, w: 0 });
this.anchor = null;
this.setState({ phase: 'intro', cd: null, steered: false, tsx: null, tsy: null, pitch: 0, sx: 0, sy: 0, view: 0, ti: 2, x: 6, moved: false, smooth: true, face: 1, touched: false, open: null });
this.cruiseT = Date.now(); this.loop();
this.launch = () => { this.launch = null; if (this.state.phase !== 'intro') return; this.track('play'); import('../pov/pov.js').catch(() => {}); ['/media/pov/cockpit.webp', '/assets/754d966fc6a5.webp', '/assets/dea211f72779.webp'].forEach((u) => { (new Image()).src = u; }); this.setState({ needStart: false }); this.later(() => this.bc('pre', true), 300); this.later(() => { this.setState({ cd: 3 }); this.sfx('beep'); }, 1500); this.later(() => { this.setState({ cd: 2 }); this.sfx('beep'); }, 2100); this.later(() => { this.setState({ cd: 1 }); this.sfx('beep'); }, 2700);
this.later(() => { this.anchor = null; this.setState({ phase: 'cruise', cd: 'GO', sx: 0, sy: 0, tsx: null, tsy: null, pitch: 0, steered: false, face: 1 }); this.cruiseT = Date.now(); this.w0 = this.state.w || 0; this.bc('go', true); this.sfx('go'); }, 3300);
this.later(() => this.setState({ cd: null }), 3900); };
if (this.ac) this.launch(); else this.setState({ needStart: true });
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
if (air && st.bc) { const full = ((T.bcM && T.bcM[st.bc.kind]) || T.bc[st.bc.kind])[st.bc.i] || ''; const el = now - st.bc.t0; bcOn = el < Math.max(full.length * 28 + 3400, (st.bc.d || 0) * 1000 + 1600); bcText = st.shot === 4 ? full : full.slice(0, Math.max(0, Math.floor(el / 28))); }
const hot = ph === 'timeline' && !st.twOpen && (st.pan || 0) >= 100;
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
bcTop: ph === 'intro' ? 60 : (st.shot === 2 ? 700 + this.fdy() : 92), ftOp: ph === 'intro' || ph === 'cruise' ? 1 : 0,
towerOp: ph === 'timeline' && (st.x >= 285 || (st.pan || 0) > 0) ? 1 : 0, towerPE: ph === 'timeline' && (st.x >= 285 || (st.pan || 0) > 0) ? 'auto' : 'none', towerHot: hot ? 'hot' : '',
towerLabel: hot ? T.ui.tap : '',
...this.shotVals(ph, st, now),
panX: -Math.round(ph === 'timeline' ? (st.pan || 0) : 0), panBg: -Math.round((ph === 'timeline' ? (st.pan || 0) : 0) * 0.6), panDur: st.smooth === false ? '0s' : '.6s cubic-bezier(.3,.7,.25,1)',
openTower: () => this.openTower(), towerIn: () => this.setState({ twHover: true }), towerOut: () => this.setState({ twHover: false }),
twOpen: ph === 'timeline' && !!st.twOpen, twOpenLbl: T.ui.open, twCloseLbl: T.ui.close, twAskLbl: T.ui.ask,
closeTower: () => this.setState({ twOpen: false }),
twLog: log, twQOp: busy ? 0.45 : 1, twRot: st.twRot || 0, twDialCls: 'twdial' + (st.twPress ? ' press' : ''), twBtnCls: (!asked.length && !st.twSpin) ? 'twpulse' : '', twTipCls: 'twtip' + (st.twSpin ? ' blur' : ''), twTipA: st.twSpin ? (st.twFlick || '') : (asked.length >= T.qa.length ? 'ALL QUESTIONS ANSWERED' : 'PRESS THE SILVER BUTTON'), twTipB: st.twSpin || asked.length >= T.qa.length ? '' : ' TO DRAW A QUESTION · ' + (T.qa.length - asked.length) + ' LEFT', twSpinGo: () => this.twSpinGo(),
twQMax: asked.length ? '172px' : '330px', twQs: T.qa.map((q, i) => ({ text: q[0], i: i, ask: () => this.twAsk(i) })).filter((q) => asked.indexOf(q.i) < 0)
};
}
dbgOn() { if (this._dbgOn === undefined) { try { this._dbgOn = typeof window !== 'undefined' && /[?&]debug=1/.test(window.location.search); } catch (err) { this._dbgOn = false; } } return this._dbgOn; }
dbgSet(k, v) { if (!this.dbg) this.dbg = {}; this.dbg[k] = v; if (this.dbgOn()) this.setState({ dbgT: Date.now() }); }
dbgTxt() { if (!this.dbgOn()) return ''; const d = this.dbg || {}; return 'AUDIO ' + (this.ac ? this.ac.state : 'none') + ' · VOICES ' + (d.loaded || 0) + '/' + (d.total || 0) + ' · LAST ' + (d.last || '-') + ' · ' + (d.play || '-') + (d.err ? ' · ERR ' + d.err : '') + (this.state.mute ? ' · MUTED' : ''); }
pinIcons(tr, k, rh) { const ps = tr.pins || []; const cs = tr.clips || []; const out = []; ps.forEach((pp) => { const ab = cs.find((c) => c.name === pp.after); if (!ab) return; const a = ab.start + ab.len; let b = 1e9; cs.forEach((c) => { if (c !== ab && c.start >= a - 0.01 && c.start < b) b = c.start; }); if (b > 300) b = Math.min(300, a + 20); const h = Math.max(22, rh - 14), w = Math.round(h * 9 / 16) + 4; if ((b - a) * k < w + 10) return; const stop = (e) => { if (e && e.stopPropagation) e.stopPropagation(); }; out.push({ left: Math.round((a + b) / 2 * k), w: w, h: h, hw: Math.round(w / 2), hh: Math.round(h / 2), img: 'url(' + pp.image + ') center/cover no-repeat', name: pp.name, stop: stop, open: (e) => { stop(e); this.pinLock(pp, e); }, enter: (e) => this.pinHover(pp, e), leave: () => this.pinLeave() }); }); return out; }
pinPlace(e) { const W = 192; if (true) return Math.round((390 - W) / 2); const mx = e ? this.pos(e).mx : 720; return Math.round(Math.max(70, Math.min(1440 - W - 20, mx - W / 2))); }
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
const body = JSON.stringify({ e: e, k: k || '', f: f, r: r, d: 'm', v: v });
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
voiceFor(kind, i, T) { const V = (T.voiceM && T.voiceM[kind]) || (T.voice && T.voice[kind]); return V && V[i] && V[i].src ? V[i] : null; }
loadVoice(src, cb) { if (!this.ac) return; if (!this.vBuf) this.vBuf = {}; if (!this.vLoad) this.vLoad = {}; if (this.vBuf[src]) { if (cb) cb(this.vBuf[src]); return; } if (this.vLoad[src]) { if (cb) this.vLoad[src].push(cb); return; } this.vLoad[src] = cb ? [cb] : []; fetch(src).then((r) => r.arrayBuffer()).then((ab) => new Promise((res, rej) => this.ac.decodeAudioData(ab, res, rej))).then((buf) => { this.vBuf[src] = buf; this.dbgSet('loaded', Object.keys(this.vBuf).length); const q = this.vLoad[src] || []; this.vLoad[src] = null; q.forEach((fn) => fn(buf)); }).catch((err) => { this.vLoad[src] = null; this.dbgSet('err', (src.split('/').pop()) + ': ' + (err && err.message ? err.message : String(err))); }); }
preloadVoices() { const all = this.twT() || {}; let tot = 0; Object.keys(all).forEach((lg) => { const T = all[lg] || {}; [T.voice, T.voiceM].forEach((V) => { if (V) Object.keys(V).forEach((k) => (V[k] || []).forEach((v) => { if (v && v.src) tot++; })); }); }); this.dbgSet('total', tot); Object.keys(all).forEach((lg) => { const T = all[lg] || {}; [T.voice, T.voiceM].forEach((V) => { if (!V) return; Object.keys(V).forEach((k) => (V[k] || []).forEach((v) => { if (v && v.src) this.loadVoice(v.src); })); }); }); }
playVoice(src, delay, tok) { const ac = this.ac; this.dbgSet('last', src.split('/').pop()); if (!ac) { this.dbgSet('play', 'no audio context'); return; } if (this.state.mute) { this.dbgSet('play', 'muted'); return; } this.dbgSet('play', 'loading'); if (this.vSrc) { try { this.vSrc.stop(); } catch (err) {} this.vSrc = null; } this.loadVoice(src, (buf) => { if (this.state.mute) { this.dbgSet('play', 'muted'); return; } if (this.bcTok !== tok && (!this.state.bc || this.state.bc.t0 !== tok)) { this.dbgSet('play', 'skipped (newer broadcast)'); return; } if (this.vSrc) { try { this.vSrc.stop(); } catch (err) {} } const sn = ac.createBufferSource(); sn.buffer = buf; if (!this.vBus) { const cp = ac.createDynamicsCompressor(); cp.threshold.value = -16; cp.knee.value = 6; cp.ratio.value = 4; cp.attack.value = 0.003; cp.release.value = 0.15; const vg = ac.createGain(); vg.gain.value = 2.6; cp.connect(vg); vg.connect(this.master); this.vBus = cp; } sn.connect(this.vBus); sn.onended = () => this.dbgSet('play', 'ended'); sn.start(ac.currentTime + (delay || 0)); this.vSrc = sn; this.dbgSet('play', 'started ' + Math.round(buf.duration * 10) / 10 + 's'); }); }
bc(kind, force) {
const now = Date.now();
const ph = this.state.phase;
if (ph !== 'intro' && ph !== 'cruise' && ph !== 'approach') return;
const cur = this.state.bc;
if (force && cur && cur.kind === 'pre' && kind !== 'pre') { const left = (cur.d || 0) * 1000 + 300 - (now - cur.t0); if (left > 0) { const w = { kind: kind }; this.bcWait = w; this.later(() => { if (this.bcWait !== w) return; this.bcWait = null; this.bc(kind, true); }, left); return; } }
const T0 = this.twT()[this.state.lang || 'en']; const T = T0.bcM ? Object.assign({}, T0, { bc: Object.assign({}, T0.bc, T0.bcM) }) : T0;
if (!force && cur) { const L = (T.bc[cur.kind][cur.i] || '').length; if (now - cur.t0 < Math.max(L * 28 + 1800, (cur.d || 0) * 1000 + 600)) return; }
if (!force && this.bcLast && now - this.bcLast < 3200) return;
if (!this.bcN) this.bcN = {};
const n = this.bcN[kind] || 0; this.bcN[kind] = n + 1;
this.bcLast = now;
const bi = n % T.bc[kind].length; const vv = this.voiceFor(kind, bi, T);
this.bcTok = now; this.setState({ bc: { kind: kind, i: bi, t0: now, d: vv ? vv.d : 0 } });
this.sfx('radio'); if (vv) this.playVoice(vv.src, 0.16, now); this.sfx('roger', vv ? vv.d + 0.3 : (T.bc[kind][bi] || '').length * 0.028 + 0.25);
}
panBy(d) {
const st = this.state;
const tot = Math.max(0, Math.min(3000 + (st.phase === 'timeline' ? (st.twOpen ? 442 : 187) : 0), st.x * 10 + (st.pan || 0) + d));
this.setState({ x: Math.min(300, tot / 10), pan: Math.max(0, tot - 3000), moved: true, pvTap: false, smooth: false, twOpen: !!st.twOpen && tot - 3000 > 300 });
}
playGreet() { if (this.greeted || !this.ac || this.state.mute) return; this.greeted = true; const ac = this.ac; [['/media/tower/greet/david.mp3', 0.1], ['/media/tower/greet/jasmine.mp3', 0.95], ['/media/tower/greet/greg.mp3', 1.4]].forEach((g) => this.loadVoice(g[0], (buf) => { if (this.state.mute) return; const sn = ac.createBufferSource(); sn.buffer = buf; const gn = ac.createGain(); gn.gain.value = 0.5; sn.connect(gn); gn.connect(this.master); sn.start(ac.currentTime + g[1]); })); }
wideGeo(st) { const K0 = 0.4; const fH = this.vH(); const cl = (v, a, b) => Math.max(a, Math.min(b, v)); const tly = Math.round(fH * 0.60); const twX = Math.round(164 + (307 - 8) * K0), twW = Math.round(150 * K0), twY = Math.round(tly + (384 - 432) * K0), twH = Math.round(425 * K0); const s0 = this.w3s || { sx: st.sx || 0, sy: st.sy || 0 }; const rcx0 = 40 + s0.sx + 85, rcy0 = this.ly(360) + s0.sy + 45; const y1 = Math.round(fH * 0.14), y2 = Math.round(fH * 0.55); const p0x = cl(rcx0, 30, 115), p0y = cl(rcy0, y1, y2); const drift = 5 * Math.max(0, Date.now() - (this.shotT || Date.now())) / 1000; return { ox: twX + twW * 0.507, oy: twY + twH * 0.153, pcx: cl(p0x + ((st.sx || 0) - s0.sx) * 0.7 + drift, 30, 115), pcy: cl(p0y + ((st.sy || 0) - s0.sy) * 0.7, y1, y2), rcx0: rcx0, rcy0: rcy0, p0x: p0x, p0y: p0y }; }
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
shotVals(ph, st, now) {
const out = { shotBeam: false, shotCam: false, lkOn: false, shotWide: false };
if (ph !== 'cruise' || !st.shot || st.shot === 4) return out;
if (st.shot === 3) {
  const K0 = 0.4; const fH = this.vH(); const PZ = 10, TLH = 28 + 4 * 78, TKB = 18, HEAD = 30, RW = 170, RH = 90, BH = 34, SD = 110;
  out.wTlX = 164; out.wTlY = Math.round(fH * 0.60); out.wTwW = Math.round(150 * K0); out.wTwH = Math.round(425 * K0); out.wTwX = Math.round(164 + (307 - 8) * K0); out.wTwY = Math.round(out.wTlY + (384 - 432) * K0);
  const g3 = this.wideGeo(st); const pcx = g3.pcx, pcy = g3.pcy, p0x = g3.p0x, p0y = g3.p0y; const rcx = g3.rcx0, rcy = g3.rcy0;

  const K = 0.4, S = 1 / K;
  const D = this.data();
  out.wTracks = D.map((tr) => ({ id: tr.id, sub: tr.sub, color: tr.color, clips: tr.clips.map((c) => { const isNext = c.kind === 'next'; return { name: c.name, left: c.start * PZ, w: c.len * PZ, bg: isNext ? 'transparent' : tr.bg, fg: isNext ? tr.color : '#F4F1EA', outline: isNext ? '2px dashed ' + tr.color : '0 solid transparent', audio: !!c.audio, video: !c.audio && !isNext, thumb: c.image ? 'url(' + c.image + ') center/cover no-repeat' : tr.thumb }; }) }));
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
const ox = 300, oy = 668 + this.fdy();
const sx = st.sx || 0, sy = st.sy || 0;
const tx = 40 + sx + 85, ty = this.ly(360) + sy + 45;
const W = 170, H = 90; const bx = 40 + sx, by = this.ly(360) + sy;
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
trimArm(c, ti, edge, e) {
if (this.state.phase !== 'timeline') return;
const pt = e && e.touches ? e.touches[0] : e; const mx = this.pos(pt).mx;
if (this.armT) clearTimeout(this.armT);
this.armT = setTimeout(() => { this.armT = null; this.trimStart(c, ti, edge, this.lastMx != null ? this.lastMx : mx); this.g = { trim: true }; this.sfx('tick'); if (typeof navigator !== 'undefined' && navigator.vibrate) { try { navigator.vibrate(12); } catch (err) {} } }, 260);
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
if (!this.state.twOpen) this.setState({ twOpen: true, twLog: this.state.twLog && this.state.twLog.length ? this.state.twLog : [{ who: 't', k: 'greet', t0: now }], x: 300, pan: 442, smooth: true, moved: true });
this.twTick();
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
const list = this.airSet().filter((a) => !got[a.key] && this.airX(a, w) > 260).sort((a, b) => a.d - b.d).slice(0, 26);
if (!list.length) return;
this.povList = list; this.povPrepT = Date.now();
const lbl = ['BUILD', 'DESIGN', 'VIDEO'];
const clips = list.map((a) => { const tr = D[a.ti]; const c = tr.clips[a.ci]; return { key: a.key, ti: a.ti, label: lbl[a.ti], name: c.name, color: tr.color, bg: tr.bg }; });
const ck = new Image(); ck.src = '/media/pov/cockpit.webp';
const ready = new Promise((res) => { if (ck.complete) res(); else { ck.onload = res; ck.onerror = res; setTimeout(res, 1500); } });
this.povReady = Promise.all([import('../pov/pov.js'), ready]).then(([M]) => {
if (this.pov || !this.povHost || this.state.phase !== 'cruise' || !this.povPrepT) return false;
this.povT = M.startTransition; this.pov = M.startPov({ host: this.povHost, hidden: true, mobile: true, clips: clips, tracks: D, cockpitSrc: '/media/pov/cockpit.webp', towerSrc: '/assets/0aee11802c10.webp', moonSrc: '/assets/3e8e475db63c.jpg', faceSrc: '/assets/754d966fc6a5.webp', smileSrc: '/assets/dea211f72779.webp', onHit: () => this.sfx('catch'), onCatch: (k) => this.povCatch(k), onEnd: (ps) => this.povEnd(ps) });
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
povStop(later) { this.povPrepT = 0; this.povReady = null; if (this.pov) { try { this.pov.stop(later); } catch (err) {} this.pov = null; } }
povEnd(passed) { if (this.state.shot !== 4) { this.povStop(); return; }
const list = this.povList || []; const w0 = this.w0 || 0; const got = this.state.got || {}; const P = {}; (passed || []).forEach((k) => { P[k] = true; });
const dMin = list.length ? Math.min.apply(null, list.map((a) => a.d)) : 0;
// clips the pilot already flew past (in the eyes view, or before it) don't come back in the side view
this.povGone = this.povGone || {}; this.airSet().forEach((a) => { if (!got[a.key] && (P[a.key] || a.d < dMin)) this.povGone[a.key] = true; });
// the clips still ahead keep coming: place the next one just ahead of the plane
const next = this.airSet().filter((a) => !got[a.key] && !this.povGone[a.key]).sort((a, b) => a.d - b.d)[0];
const w = next ? w0 + next.d - ((400 - 330) / 0.45) : (this.state.w || 0);
// straight back to the wide side view. It is drawn underneath first, then the eyes view is lifted off it two frames later
this.setState({ shot: 0, w: w }); requestAnimationFrame(() => requestAnimationFrame(() => { this.povStop(true); this.sfx('cut'); })); }
crossZoom(cut) {
this.bc('zoom', true); if (!cut) this.sfx('whoosh', 0);
this.czCut = !!cut; this.czT = Date.now(); this.camT0 = null; this.setState({ cz: 1 });
const hold = cut ? 2600 : 3700;
this.later(() => { this.czT = Date.now(); this.setState({ cz: 2 }); }, hold);
this.later(() => { this.czCut = false; this.setState({ cz: 0 }); this.sfx('whoosh', 1); }, hold + 1250);
}
skip() { this.track('skip'); this.clearT(); this.povStop(); this.bcTok = null; this.approaching = true; this.setState({ bc: null, pan: 0, shot: 0, twOpen: false, cd: null, cz: 0, phase: 'timeline', view: 0, ti: 2, x: 6, touched: false }); }
data() {
if (this._d) return this._d;
this._d = JSON.parse(JSON.stringify(CONTENT.tracks));
return this._d;
}
follow(x) {
let v = this.state.view;
if (x > v + 26) v = Math.min(this.maxView(), x - 26);
if (x < v + 5) v = Math.max(0, x - 5);
return v;
}
find(ti, x) {
const tr = this.data()[ti];
return tr ? (tr.clips.find((c) => x >= c.start && x <= c.start + c.len) || null) : null;
}
vH() { const v = (typeof window !== 'undefined' && window.__dcH) || 844; return Math.max(600, Math.min(1100, Math.round(v))); }
fdy() { return this.vH() - 844; }
ly(y) { const d = this.fdy(); if (d >= 0) return y; const k = (448 + d) / 448; return Math.round(150 + (y - 150) * k); }
flexVals() { const d = this.fdy(); return { fH: 844 + d, fFar: -78 + d, fMist1: 525 + d, fMist2: 655 + d, fGround: 735 + d, fBgTw: 598 + d, fTw: 384 + d, fHelp: 786 + d, fCd: 560 + Math.round(d * 0.35), fSheet: 660 + d, fPv: Math.min(1, Math.round((432 + d - 8 - 60) / 244 * 1000) / 1000) }; }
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
pos(e) {
if (!this.stage) return { mx: 0, my: 0 };
const r = this.stage.getBoundingClientRect();
const s = r.width / 390 || 1;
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
closePage() { clearTimeout(this.autoT); this.voiceStop(); [this.monVid].concat(Object.values(this.gridEls || {})).forEach((v) => { if (v && v.pause) { try { v.pause(); } catch (err) {} } }); this.setState({ phase: 'timeline', pvTap: false }); }
isOpenClip(c, ti) { const o = this.state.open; return !!(o && this.state.phase === 'page' && o.ti === ti && o.start === c.start && o.name === c.name); }
voiceToggle() { if (!this.voiceEl) { const a = new Audio('/media/about/voice.mp3'); a.preload = 'auto'; a.addEventListener('timeupdate', () => this.setState({ voiceT: a.currentTime })); a.addEventListener('ended', () => this.setState({ voiceOn: false, voiceT: 0 })); this.voiceEl = a; } const a = this.voiceEl; if (a.paused) { const p = a.play(); if (p && p.catch) p.catch(() => {}); this.setState({ voiceOn: true }); } else { a.pause(); this.setState({ voiceOn: false }); } }
voiceStop() { if (this.voiceEl) { try { this.voiceEl.pause(); this.voiceEl.currentTime = 0; } catch (err) {} } if (this.state.voiceOn || this.state.voiceT) this.setState({ voiceOn: false, voiceT: 0 }); }
openClip(c, ti) { this.voiceStop(); this.pinClose(); if (c && c.kind === 'about') this.voiceToggle();
if (!c) return;
this.track('open', this.workSlug(c) || (c.blank ? 'blank' : c.kind));
clearTimeout(this.autoT); this.autoT = setTimeout(() => this.autoPlay(), 1300);
this.sfx('open');
if (this.panel) this.panel.scrollTop = 0;
const cx = c.start + c.len / 2;
this.setState({ pan: 0, twOpen: false, phase: 'page', open: Object.assign({ ti: ti }, c), ti: ti, x: cx, moved: true, smooth: true, sent: false, img: 1, vi: 0, wi: 0, reelMan: false, gsnd: -1, face: cx < this.state.x ? -1 : 1 });
}
geom(ph) { return (ph || this.state.phase) === 'page' ? { top: 52, ruler: 18, rh: 28 } : { top: 432 + this.fdy(), ruler: 28, rh: 78 }; }
gStart(p) {
const st = this.state;
if (this.trim) { this.g = { trim: true }; return; }
if (st.phase === 'page' && p.my > 186) { this.g = null; return; }
this.lastMx = p.mx;
this.g = { x0: st.x, tot: st.x * 10 + (st.pan || 0), x: p.mx, y: p.my, sx: st.tsx != null ? st.tsx : st.sx, sy: st.tsy != null ? st.tsy : st.sy, v: st.view, moved: false };
if (this.anchor == null) this.anchor = this.g.sx;
}
gMove(p) {
const g = this.g; const st = this.state;
this.lastMx = p.mx;
if (!g) return;
if (g.trim) { this.doTrim(p.mx, 10); return; }
if (this.armT && Math.abs(p.mx - g.x) + Math.abs(p.my - g.y) > 6) { clearTimeout(this.armT); this.armT = null; }
const dx = p.mx - g.x, dy = p.my - g.y;
if (Math.abs(dx) + Math.abs(dy) > 6) g.moved = true;
if (!g.moved) return;
if (st.phase === 'intro' || st.phase === 'cruise') {
const nsx = Math.max(-30, Math.min(190, g.sx + dx)), nsy = Math.max(this.ly(130) - this.ly(360), Math.min(this.ly(630) - this.ly(360), g.sy + dy));
let f = st.face;
if (this.anchor == null) this.anchor = nsx;
if (f > 0) { if (nsx > this.anchor) this.anchor = nsx; else if (nsx < this.anchor - 40) { f = -1; this.anchor = nsx; } }
else { if (nsx < this.anchor) this.anchor = nsx; else if (nsx > this.anchor + 40) { f = 1; this.anchor = nsx; } }
this.setState({ steered: true, tsx: nsx, tsy: nsy, face: 1 });
} else if (st.phase === 'timeline' || st.phase === 'page') {
const tot = Math.max(0, Math.min(3000 + (st.twOpen ? 442 : 187), g.tot - dx));
const nx = Math.min(300, tot / 10); const pan = st.phase === 'timeline' ? Math.max(0, tot - 3000) : 0;
const ff = nx > st.x + 0.05 ? 1 : (nx < st.x - 0.05 ? -1 : st.face);
this.setState({ x: nx, pan: pan, moved: true, pvTap: false, smooth: false, face: ff, twOpen: !!st.twOpen && pan > 300 });
}
}
gEnd() { if (this.armT) { clearTimeout(this.armT); this.armT = null; } if (this.trim) this.trimDone(); this.g = null; if (this.state.smooth === false) this.setState({ smooth: true }); }
camVals(ph, st, px, py, W, H) {
const on = ph === 'cruise' && st.cz;
const ox = px + W * 0.40, oy = py + H * 0.35;
const hx = 195 / 2, hy = 422 / 2;
const cx = Math.max(hx, Math.min(390 - hx, ox)), cy = Math.max(hy + 26, Math.min(this.vH() - hy, oy));
const tX = Math.round(2 * (195 - cx)), tY = Math.round(2 * (420 - cy));
const EASE = 'transform 1.2s cubic-bezier(.65,0,.35,1)';
let camT = 'none', camTr = 'transform 0s';
if (on && st.cz === 1) {
  const el = Date.now() - (this.czT || 0);
  if (el < 1250) { if (!this.camT0) this.camT0 = [tX, tY]; camT = 'translate(' + this.camT0[0] + 'px,' + this.camT0[1] + 'px) scale(2)'; camTr = this.czCut ? 'transform 0s' : EASE; }
  else { camT = 'translate(' + tX + 'px,' + tY + 'px) scale(2)'; camTr = 'transform .5s ease-out'; }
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
if (o) { const list = this.navList(o.ti); const i = list.findIndex((k) => k.start === o.start && k.name === o.name); if (i > 0) prev = list[i - 1]; if (i >= 0 && i < list.length - 1) next = list[i + 1]; }
const img = st.img || 1;
const pages = { video: 'V1 · VIDEO / AI', design: 'V2 · DESIGN', product: 'BUILD · PRODUCT', about: 'A1 · ABOUT', contact: 'A1 · CONTACT', next: 'NEXT ON THE TIMELINE' };
const ctas = { about: '▶ HEAR MY VOICE', contact: "LET'S TALK →" };
return {
setPanel: (el) => { this.panel = el; }, setMonVid: (el) => { this.monVid = el; },
pageTop: st.phase === 'page' ? 186 : 860 + this.fdy(),
pageLabel: o ? pages[o.kind] : '', pageTitle: o ? o.name : '', pageBody: o ? ((o.reel && o.videos && o.videos.length) ? (o.videos[Math.min(st.vi || 0, o.videos.length - 1)].desc || o.body || '') : o.body) : '',
pageColor: o ? tracks[o.ti].color : '#FF6B2C',
isMedia: media, isVideo: kind === 'video' || kind === 'product', isDesign: kind === 'design',
monTag: (o && o.monLabel) || (kind === 'design' ? 'STILLS' : 'PLAYBACK'), designGal: kind === 'design' && !(o && (o.embed || o.reel)), monTagFull: (kind === 'design' && o && (o.embed || o.reel) && !o.monLabel) ? '' : '● ' + ((o && o.monLabel) || (kind === 'design' ? 'STILLS' : 'PLAYBACK')),
monVideo: (rv && rv.set) ? (rv.set[Math.min(st.wi || 0, rv.set.length - 1)].video || '') : (rv && rv.grid) ? '' : (o && o.videos && o.videos.length ? (o.videos[Math.min(st.vi || 0, o.videos.length - 1)].video || '') : ((o && o.video) || '')), monMeta: (e) => { const v = e && e.currentTarget; if (!v || !v.videoWidth) return; const src = v.getAttribute('src'); const vert = v.videoHeight > v.videoWidth; if (vert && this.state.monVert !== src) this.setState({ monVert: src }); else if (!vert && this.state.monVert === src) this.setState({ monVert: null }); }, monImage: o && !o.video && !(o.videos && o.videos.length) && o.image ? o.image : '', monPoster: (rv && rv.set) ? (rv.set[Math.min(st.wi || 0, rv.set.length - 1)].image || '') : (o && o.videos && o.videos.length ? (o.videos[Math.min(st.vi || 0, o.videos.length - 1)].image || o.image || '') : ((o && o.image) || '')), hasSamples: !!(o && o.videos && o.videos.length > 1 && !o.reel), isVideoPlain: (kind === 'video' || kind === 'product') && !(o && (o.video || o.embed || (o.videos && o.videos.length))), monFootDisp: ((kind === 'design' && !(o && (o.embed || o.reel))) || !!(o && o.videos && o.videos.length > 1 && !o.reel) || ((kind === 'video' || kind === 'product') && !(o && (o.video || o.embed || (o.videos && o.videos.length))))) ? 'flex' : 'none', isReel: !!(o && o.reel && o.videos && o.videos.length >= 1), reelGrid: !!(rv && rv.grid), monBoxDisp: (rv && rv.grid) ? 'none' : 'block', setOn: !!(rv && rv.set), setBtns: ((rv && rv.set) ? rv.set : []).map((x, i) => { const on = i === Math.min(st.wi || 0, rv.set.length - 1); return { img: 'url(' + x.image + ') center/cover no-repeat', bd: on ? '#FF6B2C' : '#2B415A', op: on ? 1 : 0.7, n: String(i + 1).padStart(2, '0'), lbl: 'Animation ' + (i + 1), stop: (e) => { if (e && e.stopPropagation) e.stopPropagation(); }, pick: () => { this.setState({ wi: i }); setTimeout(() => this.reelPlay(), 80); } }; }), gridTiles: (rv && rv.grid ? rv.grid : []).map((g, i, arr) => { const W = 358, G = 6; const ar = (x) => x.ar || 1.7778; let w, h; if (arr.length >= 3 && i < 2) { h = Math.floor((W - G) / (ar(arr[0]) + ar(arr[1]))); w = Math.round(h * ar(g)); } else { w = W; h = Math.round(W / ar(g)); } const on = st.gsnd === i; return { w: w, h: h, src: g.video, poster: g.image || '', ref: this.gRef(i), tog: () => this.gTog(i), snd: on ? '♪ SOUND ON' : '♪ TAP FOR SOUND', bd: on ? tracks[o.ti].color : '#3A506A' }; }), reelTabs: (o && o.reel && o.videos ? o.videos : []).map((v, i) => { const on = i === Math.min(st.vi || 0, o.videos.length - 1); const col = tracks[o.ti].color; return { n: String(i + 1).padStart(2, '0'), name: v.name || ('FILM ' + (i + 1)), fg: on ? '#F4F1EA' : '#7F93A8', nc: on ? col : '#3A506A', bd: on ? col : 'transparent', bg: on ? 'rgba(255,255,255,0.04)' : 'transparent', pick: () => { if (i === Math.min(this.state.vi || 0, o.videos.length - 1)) { this.setState({ reelMan: true }); return; } this.sfx('tick'); this.setState({ vi: i, wi: 0, reelMan: true, gsnd: -1 }); setTimeout(() => this.reelPlay(), 80); } }; }), monEnded: () => { if (rv && rv.set) { if (this.state.phase !== 'page') return; this.setState({ wi: ((this.state.wi || 0) + 1) % rv.set.length }); setTimeout(() => this.reelPlay(), 80); return; } if (!o || !o.reel || !o.videos || o.videos.length < 2 || this.state.reelMan || this.state.phase !== 'page') return; this.setState({ vi: ((this.state.vi || 0) + 1) % o.videos.length, gsnd: -1 }); setTimeout(() => this.reelPlay(), 80); }, reelTS: (e) => { const t = e.touches && e.touches[0]; this.rsx = t ? t.clientX : null; this.rsy = t ? t.clientY : null; }, reelTE: (e) => { const t = e.changedTouches && e.changedTouches[0]; if (!t || this.rsx == null || !o || !o.reel || !o.videos) return; const dx = t.clientX - this.rsx, dy = t.clientY - this.rsy; this.rsx = null; if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return; const n = o.videos.length; this.sfx('tick'); this.setState({ vi: ((this.state.vi || 0) + (dx < 0 ? 1 : -1) + n) % n, reelMan: true, gsnd: -1 }); setTimeout(() => this.reelPlay(), 80); }, samples: (o && o.videos ? o.videos : []).map((v, i) => { const on = i === Math.min(st.vi || 0, o.videos.length - 1); const col = tracks[o.ti].color; return { n: i + 1, bg: on ? col : 'transparent', fg: on ? '#0E1B2C' : '#F4F1EA', bd: on ? col : '#3A506A', pick: () => { this.sfx('tick'); this.setState({ vi: i }); } }; }),
monMedia: (o && (o.embed || o.reel)) ? '' : (kind === 'design' ? '[PROJECT IMAGE ' + img + ']' : ((o && o.media) || '[PROJECT VIDEO]')), monEmbed: (st.phase === 'page' && (rv ? rv.embed : (o && o.embed))) || '', monH: (o && o.embed) ? 440 : (st.monVert && st.monVert === (rv ? rv.video : (o && o.video))) ? 380 : 200, monBoxW: (st.monVert && o && !o.embed && st.monVert === (rv ? rv.video : o.video)) ? '60%' : 'auto',
tcEnd: '[DURATION]', imgN: img,
imgPrev: () => this.setState({ img: img > 1 ? img - 1 : 6 }),
imgNext: () => this.setState({ img: img < 6 ? img + 1 : 1 }),
metaRows: (o && o.blank) ? [] : (o && (o.video || o.image || o.embed || (o.videos && o.videos.length))) ? metaRows.filter((r) => !/^\[.*\]$/.test(r.v)) : metaRows, pageLink: (rv && rv.link) || (o && o.link) || '', pageLinkLbl: (rv && rv.link && rv.linkLabel) || (o && o.linkLabel) || 'WATCH THE FULL FILM',
hasCase: !!(o && o.caseStudy),
caseCols: [{ k: 'THE BRIEF', v: (o && o.brief) || '[What was asked, by whom, and why it mattered.]' }, { k: 'THE PROCESS', v: (o && o.process) || '[The key decisions, what you tried, what changed along the way.]' }, { k: 'THE RESULT', v: (o && o.result) || '[What shipped, and how people reacted: numbers, quotes, screenings.]' }],
caseStills: [{ label: '[PROCESS STILL 1]' }, { label: '[PROCESS STILL 2]' }, { label: '[PROCESS STILL 3]' }],
hasPrev: !!prev, hasNext: !!next, prevName: prev ? prev.name : '', nextName: next ? next.name : '',
goPrev: () => { if (prev) this.openClip(prev, o.ti); },
goNext: () => { if (next) this.openClip(next, o.ti); },
isAbout: kind === 'about', bodyCol: kind === 'about' ? '#FFFFFF' : '#C9D4DF', isContact: kind === 'contact', isNext: kind === 'next', svcOn: (kind === 'about' || kind === 'contact') && !!((this.siteTexts() || {}).services || {}).en, svcTitle: ((((this.siteTexts() || {}).services || {}).en || {}).title || '').toUpperCase(), svcIntro: (((this.siteTexts() || {}).services || {}).en || {}).intro || '', svcItems: ((((this.siteTexts() || {}).services || {}).en || {}).items || []).map((t) => ({ t: t })), svcContact: (((this.siteTexts() || {}).services || {}).en || {}).contact || '',
hasCta: kind === 'about' || kind === 'contact', pageCta: (kind === 'about' && st.voiceOn) ? '❚❚ PAUSE' : (ctas[kind] || ''), voiceClock: (() => { const t = Math.floor(st.voiceT || 0); return '00:' + String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); })() + ' / 00:01:11', voiceX: Math.min(498, (st.voiceT || 0) / 71 * 500).toFixed(1), ctaClick: () => { const oo = this.state.open; if (oo && oo.kind === 'about') this.voiceToggle(); }, 
sent: !!st.sent, notSent: !st.sent, send: () => this.nxSend('idea-m', 'nx-email-m', (o && o.ti != null && this.data()[o.ti]) ? this.data()[o.ti].id : ''), nxBtn: st.nxBusy ? 'SENDING…' : 'SEND TO OMRIE →', nxBtnOp: st.nxBusy ? 0.6 : 1, nxMsg: st.nxMsg || ''
};
}
siteTexts() { return CONTENT.site; }
renderVals() {
const st = this.state;
this.urlSync();
const ph = st.phase;
const tracks = this.data();
const cur = this.find(st.ti, st.x);
const gg = this.geom(ph === 'approach' ? 'timeline' : ph);
const lane = (ti) => gg.top + gg.ruler + ti * gg.rh;
const W = ph === 'intro' ? 143 : (ph === 'cruise' ? 170 : (ph === 'page' ? 44 : 84));
const H = Math.round(W * 180 / 340);
const vw = Math.max(0, Math.min(300 - 31.8, st.x - 15.9));
const headS = (st.x - vw) * 10;
const keyPos = () => ({ x: 8 + 56 + headS - W / 2, y: lane(st.ti) + gg.rh / 2 - H * 0.95 });
let px, py, ptr;
if (ph === 'intro') { px = 193 + st.sx; py = 273 + st.sy; ptr = 'none'; }
else if (ph === 'cruise') { px = 40 + st.sx; py = this.ly(360) + st.sy; ptr = st.steered ? 'width 1.6s ease, height 1.6s ease' : 'left 2.4s ease-in-out, top 2.4s ease-in-out, width 1.6s ease, height 1.6s ease'; }
else if (ph === 'approach') { const k = keyPos(); px = k.x; py = k.y; ptr = 'left 4s cubic-bezier(.45,.05,.35,1), top 4s cubic-bezier(.5,0,.3,1), width 3.6s ease, height 3.6s ease'; }
else { const k = keyPos(); px = k.x; py = k.y; ptr = st.smooth === false ? 'top .18s ease-out, width .9s ease, height .9s ease' : 'left .18s ease-out, top .18s ease-out, width .9s ease, height .9s ease'; }
const air = ph === 'intro' || ph === 'cruise';
let pLeft = 8, pTrans = 'left .6s ease, opacity .5s ease, top .9s cubic-bezier(.65,0,.35,1), height .9s cubic-bezier(.65,0,.35,1)';
if (air) { pLeft = 420; pTrans = 'none'; }
if (ph === 'approach') { pLeft = 8; pTrans = 'left 4s cubic-bezier(.25,.6,.3,1)'; }
const gotMap = st.got || {};
const airKeys = {}; const caughtCk = {};
this.airSet().forEach((a) => { airKeys[a.ck] = true; if (gotMap[a.key]) caughtCk[a.ck] = true; });
const trackLabel = ['BUILD', 'DESIGN', 'VIDEO'];
const off = { left: -300, top: 0, bg: '#000', color: '#000', track: '', name: '', op: 0, scale: 1, trans: 'none' };
const airClips = (ph === 'cruise' || ph === 'approach') ? this.airSet().map((a) => {
const tr = tracks[a.ti]; const c = tr.clips[a.ci];
const t = st.now || 0;
if (this.povGone && this.povGone[a.key]) return { left: -400, top: 0, bg: tr.bg, color: tr.color, track: '', name: '', op: 0, scale: 1, trans: 'none' };
const g2 = gotMap[a.key];
if (g2) {
const age = t - g2;
if (age > 1000) return off;
const cx = 24 + a.ti * 116 + 55, cy = 72;
return { left: cx - 61, top: cy - 15, bg: tr.color, color: tr.color, track: trackLabel[a.ti], name: c.name, op: 0, scale: 0.35, trans: 'left .7s cubic-bezier(.5,0,.3,1), top .7s cubic-bezier(.5,0,.3,1), transform .7s cubic-bezier(.5,0,.3,1), opacity .15s ease .7s' };
}
const x = this.airX(a, st.w);
if (!this.missT) this.missT = {};
if (!this.missT[a.key] && x + 122 < (ph === 'cruise' ? px + W * 0.12 : 120)) { this.missT[a.key] = t || 1; if (ph === 'cruise' && st.shot !== 4) setTimeout(() => { this.sfx('miss'); this.bc('miss'); }, 0); }
if (this.missT[a.key]) {
if (t - this.missT[a.key] > 800 || x < -140) return off;
return { left: Math.round(x), top: this.ly(a.y) + 18, bg: tr.bg, color: tr.color, track: trackLabel[a.ti], name: c.name, op: 0, scale: 0.82, trans: 'top .7s ease-in, transform .7s ease-in, opacity .7s ease-in' };
}
if (x < -140 || x > 400) return off;
return { left: Math.round(x), top: this.ly(a.y), bg: tr.bg, color: tr.color, track: trackLabel[a.ti], name: c.name, op: 1, scale: 1, trans: 'none' };
}) : [];
const counters = [0, 1, 2].map((ti) => { const items = this.airSet().filter((a) => a.ti === ti); const t = st.now || 0; const flash = items.some((a) => gotMap[a.key] && t - gotMap[a.key] > 650 && t - gotMap[a.key] < 1100); return { label: trackLabel[ti], color: tracks[ti].color, total: items.length, got: items.filter((a) => gotMap[a.key] && t - gotMap[a.key] > 700).length, bg: flash ? tracks[ti].color + '55' : 'rgba(0,0,0,0.6)', scale: flash ? 1.12 : 1 }; });
const o = st.open;
const onTl = ph === 'timeline';
const pvOn = onTl && !!cur && st.moved && !!st.pvTap;
const ptr2 = pvOn ? tracks[st.ti] : null;
const k6 = (st.tick || 0) % 6;
const kinds = { video: 'VIDEO / AI', design: 'DESIGN', product: 'PRODUCT', about: 'ABOUT', contact: 'CONTACT', next: 'YOUR NEXT PROJECT' };
return {
setStage: (el) => { this.stage = el; },
poke: () => { const ph3 = this.state.phase; if (ph3 !== 'intro' && ph3 !== 'cruise') return; if (this.g && this.g.moved) return; this.setState({ poke: (this.state.poke || 0) + 1 }); },
onDown: (e) => { this.sndInit(); if (this.lastTouch && Date.now() - this.lastTouch < 900) return; this.gStart(this.pos(e)); },
onMove: (e) => { if (this.lastTouch && Date.now() - this.lastTouch < 900) return; if (this.g) this.gMove(this.pos(e)); },
onUp: () => { this.gEnd(); },
onTouchStart: (e) => { if (this.state.pin) this.pinClose(); this.sndInit(); this.lastTouch = Date.now(); this.gStart(this.pos(e.touches[0])); },
onTouchMove: (e) => { this.lastTouch = Date.now(); this.gMove(this.pos(e.touches[0])); },
onTouchEnd: () => { this.lastTouch = Date.now(); this.gEnd(); },
skip: () => { this.startBox(); this.skip(); },
takeOff: () => this.journey(),
close: () => this.closePage(),
openCur: () => this.openClip(this.find(this.state.ti, this.state.x), this.state.ti),
preTimeline: (ph === 'intro' || ph === 'cruise' || ph === 'approach') && !st.boxSeq,
onGround: ph === 'timeline' || ph === 'page', takeOffShow: ph === 'timeline' && !st.boxSeq, isPageTop: ph === 'page', boxSeqOn: !!st.boxSeq, boxStaticOp: st.boxAnim ? 0 : 1, boxAnimOp: st.boxAnim ? 1 : 0, boxBlinkCls: st.boxBlink ? 'abl' : '', setBoxSpr: (el) => this.setBoxSpr(el),
showHint: onTl && !st.moved,
showPreview: pvOn && !(st.pan > 4), pvThumb: !(cur && (cur.kind === 'about' || cur.kind === 'contact' || cur.blank)),
pvColor: ptr2 ? ptr2.color : '#FF6B2C', pvTrack: ptr2 ? ptr2.id + ' · ' + (ptr2.sub || '').toUpperCase() : '',
pvTC: '00:00:' + String(Math.floor(((k6 + 0.5) / 6) * (cur ? cur.len : 0))).padStart(2, '0') + ':00',
pvBg: ptr2 ? (cur.thumbs && cur.thumbs[k6] ? 'url(' + cur.thumbs[k6] + ')' : cur.image ? 'url(' + cur.image + ')' : 'linear-gradient(' + (110 + k6 * 38) + 'deg, ' + ptr2.color + '55 0%, #0E1B2C ' + (45 + k6 * 6) + '%, ' + ptr2.color + '22 100%)') : 'none',
pvFrame: cur && (cur.image || cur.preview || cur.video) ? '' : '[THUMBNAIL ' + (k6 + 1) + '/6]', pvPct: cur && (cur.preview || cur.video) ? Math.round(Math.max(0, Math.min(1, (st.x - cur.start) / cur.len)) * 100) : Math.round(((k6 + 1) / 6) * 100),
pvSeq: !!(cur && cur.previewSeq), svEnded: () => { if (cur && cur.previewSeq) this.setState({ seqI: ((this.state.seqI || 0) + 1) % cur.previewSeq.length }); }, pvVid: (cur && cur.previewSeq) ? (() => { if (this._seqFor !== cur) { this._seqFor = cur; this.skimWant = null; if (st.seqI) setTimeout(() => this.setState({ seqI: 0 }), 0); return cur.previewSeq[0]; } this.skimWant = null; return cur.previewSeq[(st.seqI || 0) % cur.previewSeq.length]; })() : (() => { const v = cur ? (cur.preview || cur.video || '') : ''; if (v) this.skimTo(Math.max(0, Math.min(0.999, (st.x - cur.start) / cur.len))); return v; })(), skimRef: (el) => this.skimRef(el),
pvName: cur ? cur.name : '', pvKind: cur ? (kinds[cur.kind] || '') + ' · TAP AGAIN OR OPEN' : '',
tilt: ph === 'approach' ? 7 : (ph === 'cruise' ? -2 + (st.pitch || 0) * (st.face || 1) : (ph === 'intro' ? (st.pitch || 0) * (st.face || 1) : 0)), tiltTrans: (ph === 'intro' || ph === 'cruise') && st.steered ? 'none' : 'transform 1.2s ease', touchClass: st.touched ? 'touch' : '',
farX: -Math.round(((st.w || 0) * 0.066) % 4320),
...this.towerVals(ph), ...((() => { this.twVidSync(ph === 'timeline' && !st.twOpen && (st.pan || 0) >= 100); return {}; })()),
setTwVid: (el) => { if (!el || el === this.twVid) return; this.twVid = el; this.prepVid(el); el.addEventListener('ended', () => { if (this.twWant) { el.currentTime = 0; const p = el.play(); if (p && p.catch) p.catch(() => {}); } }); },
setCamVid: (el) => { if (!el || el === this.camVid) return; this.camVid = el; this.prepVid(el); const go = () => { try { el.currentTime = 0.9; } catch (err) {} const p = el.play(); if (p && p.catch) p.catch(() => {}); }; if (el.readyState >= 1) go(); else el.addEventListener('loadedmetadata', go, { once: true }); }, twWave: ph === 'timeline' && !st.twOpen && (st.pan || 0) >= 100 ? 'wave' : '', doorCls: st.doorOpen ? 'open' : '',
toggleDoor: (e) => { if (e && e.stopPropagation) e.stopPropagation(); this.sndInit(); const o = !this.state.doorOpen; this.setState({ doorOpen: o }); this.sfx(o ? 'door' : 'thunk'); },
goContact: () => { this.sndInit(); const D = this.data(); let ci = -1, cc = null; D.forEach((t, i) => { if (!cc) { const k = t.clips.find((x) => /contact/i.test(x.name || '')); if (k) { cc = k; ci = i; } } }); if (!cc) return; const ph0 = this.state.phase; if (ph0 === 'timeline' || ph0 === 'page') this.openClip(cc, ci); else { this.skip(); setTimeout(() => this.openClip(cc, ci), 350); } },
towerClick: () => { this.sndInit(); if (this.state.twOpen) { this.setState({ twOpen: false }); this.sfx('cut'); } else this.openTower(); }, toggleMute: () => { this.sndInit(); this.toggleMute(); }, muteLbl: st.mute ? 'SOUND OFF' : 'SOUND ON', soundOn: !st.mute, soundOff: !!st.mute, sndOnOp: st.mute ? 0 : 1, dbgOn: this.dbgOn(), dbgTxt: this.dbgTxt(), ...this.trimVals(10, this.geom(ph === 'approach' ? 'timeline' : ph)), stopT: (e) => { if (e && e.stopPropagation) e.stopPropagation(); },
site: this.siteTexts(),
needStart: !!st.needStart && st.phase === 'intro', startTop: this.flexVals().fCd + 110, startEngine: (e) => { if (e && e.stopPropagation) e.stopPropagation(); this.sndInit(); }, cd3: st.cd === 3, cd2: st.cd === 2, cd1: st.cd === 1, cdGo: st.cd === 'GO',
airClips: airClips, bgPlanesOn: (ph === 'intro' || ph === 'cruise') && !st.shot, bgLow1: Math.round(this.vH() * 0.475), bgLow2: Math.round(this.vH() * 0.5), airOp: st.shot === 3 && ph === 'cruise' ? 0 : 1, counters: counters, showCounter: ph === 'cruise' || ph === 'approach', showCatchHint: ph === 'cruise' && (st.now || 0) > 700 && (st.now || 0) < 4500,
nameOp: ph === 'intro' ? 1 : 0, nameClass: ph === 'intro' ? 'namein' : '',
pLeft: pLeft, pOp: 1, pTrans: pTrans,
headX: Math.round(st.x * 10), stripX: Math.round(-vw * 10), stripTrans: st.smooth === false ? 'none' : 'transform .35s ease-out', headTrans: st.smooth === false ? 'none' : 'left .35s ease-out',
...this.flexVals(), tlTop: gg.top, tlH: gg.ruler + 4 * gg.rh, rulerH: gg.ruler, rowH: gg.rh, big: ph !== 'page', labelFont: ph === 'page' ? 9 : 12, clipFont: ph === 'page' ? 10 : 12, clipPad: ph === 'page' ? 3 : 12,
tcShort: String(Math.floor(st.x / 60)).padStart(2, '0') + ':' + String(Math.floor(st.x % 60)).padStart(2, '0') + ':' + String(Math.floor((st.x % 1) * 25)).padStart(2, '0'),
showBar: onTl, thumbPct: Math.round(Math.max(0, Math.min(89, st.x / 300 * 100 - 5.5))), viewLabel: Math.round(st.x) + 's / 300s',
ticks: Array.from({ length: 31 }, (_, i) => i * 10).map((t) => ({ left: t * 10, h: t % 30 === 0 ? 20 : 8, label: t % 30 === 0 ? '0' + Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') : '' })),
tracks: tracks.map((tr, ti) => ({
id: tr.id, sub: tr.sub, color: tr.color,
headBg: ti === st.ti && (ph === 'timeline' || ph === 'page') ? '#132233' : 'transparent',
pins: this.pinIcons(tr, 10, gg.rh), icons: this.igIcons(tr, 10, gg.rh, (this.siteTexts() || {}).instagram),
clips: tr.clips.map((c) => {
const on = cur === c && ti === st.ti && (ph === 'timeline' || ph === 'page');
const ck = ti + '-' + tr.clips.indexOf(c);
const isNext = c.kind === 'next';
const missed = airKeys[ck] && !caughtCk[ck];
const caught = !!caughtCk[ck];
return {
name: (caught ? '✦ ' : '') + c.name, op: missed && !on ? 0.45 : 1,
left: c.start * 10, w: c.len * 10, fg: isNext ? tr.color : '#F4F1EA',
bg: isNext ? (on ? 'rgba(255,255,255,0.08)' : 'transparent') : (on ? tr.color : tr.bg),
outline: isNext ? (on ? '3px dashed #FF6B2C' : '2px dashed ' + tr.color) : on ? '3px solid #FF6B2C' : (missed ? '1px dashed ' + tr.color : (caught ? '2px solid ' + tr.color : '0 solid transparent')),
glow: on ? '0 0 18px rgba(255,107,44,0.5)' : (caught ? '0 0 12px ' + tr.color : 'none'),
trimOk: (on || st.trimK === ti + ':' + tr.clips.indexOf(c)) && ph === 'timeline' && !isNext,
trimL: (e) => this.trimArm(c, ti, 'L', e),
trimR: (e) => this.trimArm(c, ti, 'R', e),
moveArm: (e) => { if (isNext || (e && e.target && e.target.classList && e.target.classList.contains('mtrh'))) return; this.trimArm(c, ti, 'M', e); },
hcls: st.trimK === ti + ':' + tr.clips.indexOf(c) ? 'armed' : '',
click: () => {
if (this.trimEnd && Date.now() - this.trimEnd < 350) return;
const s = this.state;
if (s.phase === 'page' && this.isOpenClip(c, ti)) { this.closePage(); return; }
if (s.phase === 'page') { this.openClip(c, ti); return; }
if (s.phase !== 'timeline') return;
if (this.find(s.ti, s.x) === c && s.ti === ti && s.moved) { this.openClip(c, ti); return; }
const cx = c.start + c.len / 2;
this.setState({ ti: ti, x: cx, pan: 0, twOpen: false, moved: true, pvTap: true, smooth: true, face: cx < s.x ? -1 : 1, tick: 0 });
}
};
})
})),
...this.pageVals(o, tracks),
planeClass: ph === 'intro' ? 'fly' : '', pinOn: !!st.pin, pinLk: !!st.pinLk, pinPE: st.pinLk ? 'auto' : 'none', pinSnd: st.pinLk ? '🔊' : '🔇', pinL: st.pinL || 0, pinT: 60, pinW: 192, pinVH: 342, pinName: st.pin ? st.pin.name : '', pinSrc: st.pin ? st.pin.video : '', pinPoster: st.pin ? (st.pin.poster || st.pin.image) : '', pinStop: (e) => { if (e && e.stopPropagation) e.stopPropagation(); }, pinX: (e) => { if (e && e.stopPropagation) e.stopPropagation(); this.pinClose(); }, setPinVid: this._pinRef || (this._pinRef = (el) => this.pinRef(el)), setPovHost: this._povRef || (this._povRef = (el) => { this.povHost = el; }), tnOp: ph === 'intro' ? 0 : 1, tnDelay: ph === 'intro' ? '0s' : '1.15s', twlOp: ph === 'intro' ? 1 : 0, twlDelay: ph === 'intro' ? '0s' : '.8s', welcomeLine: this.welcomeLine(), ctStop: (e) => { if (e && e.stopPropagation) e.stopPropagation(); }, ctBtn: st.ctBusy ? 'SENDING…' : 'SEND MESSAGE ▸', ctBtnOp: st.ctBusy ? 0.6 : 1, ctMsg: st.ctMsg || '', ctMsgCol: st.ctOk ? '#7BD88F' : '#FF8A6B', ctSend: () => this.ctSend(), ctCopyLbl: st.ctCopied ? 'COPIED ✓' : 'COPY', ctCopy: () => { try { navigator.clipboard.writeText('Omrielevy@gmail.com').then(() => { this.setState({ ctCopied: true }); setTimeout(() => this.setState({ ctCopied: false }), 1600); }).catch(() => {}); } catch (err) {} }, ctIg: (CONTENT.site && CONTENT.site.instagram) || '#', ctLi: (CONTENT.site && CONTENT.site.linkedin) || '#', adminBtnOn: !!st.isAdmin && ph === 'timeline', adminLbl: st.saveSt === 'saving' ? 'SAVING…' : (st.saveSt === 'done' ? 'SAVED ✓ LIVE IN ~1 MIN' : (st.saveSt === 'error' ? 'NOT SAVED: ' + (st.saveMsg || '') : 'SAVE AS DEFAULT')), adminCol: st.saveSt === 'error' ? '#FF6B6B' : (st.saveSt === 'done' ? '#7FD88F' : '#FF6B2C'), saveDef: () => this.saveDefault(), 
planeTrans: ptr, planeOp: (st.shot === 3 || st.shot === 4) && ph === 'cruise' ? 0 : 1,
px: Math.round(px), py: Math.round(py), pw: W, ph: H,
...this.camVals(ph, st, px, py, W, H),
face: ph === 'approach' ? 1 : st.face,
...this.planeVals(ph, st)
};
}
}
}
