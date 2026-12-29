// First-person (pilot's eyes) flight shot, rendered with three.js.
// startPov(opts) mounts a canvas + cockpit overlay into opts.host and returns { stop }.
import * as THREE from 'three';
// the boards use React's low-priority updates for catches, so the flight keeps its frame rate
export { startTransition } from 'react';

const SPEED = 158;          // world units per second
const GAP = 130;           // distance between clip cards
const CATCH_X = 34, CATCH_Y = 22;
const START_Y = 16; // the pilot starts level with the first clips and a touch above them
const RANGE_X = 105, RANGE_Y = 58;

function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

function cardTexture(label, name, color, bg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 120;
  const g = c.getContext('2d');
  g.shadowColor = color; g.shadowBlur = 18;
  roundRect(g, 12, 12, 488, 96, 10); g.fillStyle = bg; g.fill();
  g.shadowBlur = 0; g.lineWidth = 3; g.strokeStyle = color; g.stroke();
  g.fillStyle = color; g.font = '600 22px "JetBrains Mono", monospace'; g.textBaseline = 'middle';
  g.fillText(label, 34, 60);
  const lw = g.measureText(label).width;
  g.fillStyle = '#F4F1EA'; g.font = '700 30px Inter, system-ui, sans-serif';
  let n = name; while (g.measureText(n).width > 470 - lw - 30 && n.length > 4) n = n.slice(0, -2);
  if (n !== name) n = n.trim() + '…';
  g.fillText(n, 34 + lw + 18, 61);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function textTexture(txt, color, size, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = color; g.font = size; g.textBaseline = 'middle'; g.fillText(txt, 8, h / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function skyTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#02060d'); gr.addColorStop(0.45, '#081a33'); gr.addColorStop(0.62, '#1d3f66'); gr.addColorStop(0.72, '#0d1d33'); gr.addColorStop(1, '#03070d');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function glowTexture(rgb) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.35, 'rgba(' + rgb + ',.45)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

export function startPov(o) {
  const host = o.host; const mobile = !!o.mobile;
  host.innerHTML = '';
  let shown = !o.hidden;
  // decode the cockpit and both mirror faces ahead of time, so neither the cut nor the first smile waits on them
  const citySrc = o.citySrc || '/media/pov/city.webp', moonImg = o.moonImg || '/media/pov/moon.webp';
  const keepImgs = [o.cockpitSrc, o.faceSrc, o.smileSrc, citySrc, moonImg].filter(Boolean).map((u) => { const im = new Image(); im.src = u; if (im.decode) im.decode().catch(() => {}); return im; });
  host.style.visibility = shown ? 'visible' : 'hidden';
  host.style.pointerEvents = shown ? 'auto' : 'none'; host.style.touchAction = 'none'; host.style.overflow = 'hidden'; host.style.cursor = 'grab';
  // the size is read once and on resize only: reading it every frame forced the browser to re-measure the page each frame
  let cw = host.clientWidth || 1440, ch = host.clientHeight || 900;
  const W = () => cw, H = () => ch;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
  renderer.setSize(W(), H(), false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  // Behind the 3D: the same night city as the side view, with its blue haze on the horizon, and the big moon up on the right.
  const bd = document.createElement('div');
  bd.style.cssText = 'position:absolute;left:50%;top:50%;pointer-events:none;background:#03070d url(' + citySrc + ') center/100% 100% no-repeat;will-change:transform';
  const moonEl = document.createElement('div');
  moonEl.style.cssText = 'position:absolute;pointer-events:none;background:url(' + moonImg + ') center/contain no-repeat;mix-blend-mode:screen;opacity:.92';
  const moonHalo = document.createElement('div');
  moonHalo.style.cssText = 'position:absolute;pointer-events:none;border-radius:50%;background:radial-gradient(circle, rgba(200,220,255,.30) 0%, rgba(160,190,255,.12) 34%, transparent 66%)';
  bd.appendChild(moonHalo); bd.appendChild(moonEl);
  const HZ = 0.594; // where the horizon sits in the city picture
  const placeBd = () => { const w = W(), h = H(); let bw = w * 1.4, bh = bw * 926 / 2160; if (bh < h * 1.5) { bh = h * 1.5; bw = bh * 2160 / 926; }
    bd.style.width = bw + 'px'; bd.style.height = bh + 'px'; bd.style.marginLeft = (-bw / 2) + 'px'; bd.style.marginTop = (-bh * HZ + h * 0.03) + 'px'; bd.style.transformOrigin = '50% ' + (HZ * 100) + '%';
    const ms = mobile ? Math.max(84, w * 0.24) : Math.max(130, w * 0.146); const mx = bw / 2 + w * (mobile ? 0.26 : 0.31) - ms / 2, my = bh * HZ - h * (mobile ? 0.36 : 0.37) - ms / 2;
    moonEl.style.left = mx + 'px'; moonEl.style.top = my + 'px'; moonEl.style.width = ms + 'px'; moonEl.style.height = ms + 'px';
    moonHalo.style.left = (mx - ms * 0.55) + 'px'; moonHalo.style.top = (my - ms * 0.55) + 'px'; moonHalo.style.width = (ms * 2.1) + 'px'; moonHalo.style.height = (ms * 2.1) + 'px'; };
  host.appendChild(bd); placeBd();
  host.appendChild(cv);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x14304f, 2500, 24000);
  const camera = new THREE.PerspectiveCamera(mobile ? 72 : 60, W() / H(), 1, 30000);
  const rig = new THREE.Group(); rig.position.y = START_Y; rig.add(camera); scene.add(rig);
  scene.add(new THREE.AmbientLight(0xbfd2ff, 1.1));
  const key = new THREE.DirectionalLight(0xffe2c0, 1.4); key.position.set(-1, 2, 1); scene.add(key);

  const loader = new THREE.TextureLoader();
  const disposables = [];
  const track = (x) => { disposables.push(x); return x; };

  // Stars and moon ride with the camera, so they never come closer.
  const sky = new THREE.Group(); rig.add(sky);
  { const n = 700, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, e = 0.05 + Math.random() * 1.2; p[i * 3] = Math.cos(a) * Math.cos(e) * 2500; p[i * 3 + 1] = Math.sin(e) * 2500; p[i * 3 + 2] = Math.sin(a) * Math.cos(e) * 2500; }
    const gm = track(new THREE.BufferGeometry()); gm.setAttribute('position', new THREE.BufferAttribute(p, 3));
    sky.add(new THREE.Points(gm, track(new THREE.PointsMaterial({ color: 0xcfdcff, size: 2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 })))); }

  // City lights far below, recycled as we fly over them.
  const LN = mobile ? 1300 : 4200, lp = new Float32Array(LN * 3), lc = new Float32Array(LN * 3);
  const warm = [[1, 0.78, 0.45], [1, 0.62, 0.3], [0.85, 0.9, 1], [1, 0.9, 0.7]];
  for (let i = 0; i < LN; i++) { lp[i * 3] = (Math.random() - 0.5) * 3600; lp[i * 3 + 1] = -190 - Math.random() * 6; lp[i * 3 + 2] = -250 - Math.random() * 3600; const k = warm[i % 4]; lc.set(k, i * 3); }
  const lgeo = track(new THREE.BufferGeometry()); lgeo.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lgeo.setAttribute('color', new THREE.BufferAttribute(lc, 3));
  const lights = new THREE.Points(lgeo, track(new THREE.PointsMaterial({ size: 3.2, vertexColors: true, map: track(glowTexture('255,255,255')), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  scene.add(lights);

  // The timeline, spread out in 3D off to the right.
  const tracks = o.tracks || [];
  // Far ahead, standing on its side like the clips: its face turned sideways, running away from us.
  const FAR = -16000, TLX = mobile ? 1350 : 5900;
  const TLO = new THREE.Group(); TLO.position.set(TLX, -40, FAR); TLO.rotation.y = 0.2; scene.add(TLO);
  const TL = new THREE.Group(); TL.rotation.z = Math.PI / 2; TLO.add(TL);
  const SEC = 6.8, rowW = 80, rows = Math.max(1, tracks.length), baseW = rows * rowW + 16, LEN = 312 * SEC;
  { const base = new THREE.Mesh(track(new THREE.BoxGeometry(baseW, 3, LEN)), track(new THREE.MeshStandardMaterial({ color: 0x0b1626, roughness: 0.8 })));
    base.position.set(0, -2, -LEN / 2); TL.add(base);
    const edge = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 1.2, LEN)), track(new THREE.MeshBasicMaterial({ color: 0xff6b2c })));
    edge.position.set(-baseW / 2, 0, -LEN / 2); TL.add(edge);
    tracks.forEach((tr, ti) => {
      const x = -baseW / 2 + 8 + rowW * ti + rowW / 2;
      const lane = new THREE.Mesh(track(new THREE.BoxGeometry(rowW - 4, 0.6, LEN)), track(new THREE.MeshBasicMaterial({ color: new THREE.Color(tr.bg).multiplyScalar(0.35) })));
      lane.position.set(x, 0, -LEN / 2); TL.add(lane);
      (tr.clips || []).filter((c) => c.kind !== 'next').forEach((c) => {
        const len = Math.max(8, c.len * SEC - 6);
        const blk = new THREE.Mesh(track(new THREE.BoxGeometry(rowW - 6, 5, len)), track(new THREE.MeshStandardMaterial({ color: tr.bg, emissive: new THREE.Color(tr.color), emissiveIntensity: 0.35, roughness: 0.5 })));
        blk.position.set(x, 3, -(c.start * SEC) - len / 2); TL.add(blk);
        const lab = new THREE.Mesh(track(new THREE.PlaneGeometry(rowW - 8, (rowW - 8) / 4)), track(new THREE.MeshBasicMaterial({ map: track(textTexture(c.name.toUpperCase(), '#F4F1EA', '700 26px Inter, sans-serif', 512, 128)), transparent: true, depthWrite: false })));
        lab.rotation.x = -Math.PI / 2; lab.rotation.z = Math.PI / 2; lab.position.set(x, 5.8, -(c.start * SEC) - Math.min(len, 60) / 2); TL.add(lab);
      });
    });
    for (let s = 0; s <= 300; s += 30) {
      const t = new THREE.Mesh(track(new THREE.PlaneGeometry(40, 10)), track(new THREE.MeshBasicMaterial({ map: track(textTexture((s / 60 | 0).toString().padStart(2, '0') + ':' + (s % 60).toString().padStart(2, '0'), '#9FB3C8', '500 40px "JetBrains Mono", monospace', 256, 64)), transparent: true, depthWrite: false })));
      t.position.set(-baseW / 2 - 24, 1, -s * SEC); t.rotation.x = -Math.PI / 2; TL.add(t);
    } }

  // The control tower, waiting in the distance.
  const tower = new THREE.Group(); tower.position.set(0, -160, -LEN - 180); TLO.add(tower);
  if (o.towerSrc) { const tm = track(new THREE.SpriteMaterial({ map: track(loader.load(o.towerSrc, (t) => { t.colorSpace = THREE.SRGBColorSpace; try { renderer.initTexture(t); } catch (err) {} })), fog: true }));
    const ts = new THREE.Sprite(tm); ts.center.set(0.5, 0); ts.scale.set(300, 850, 1); tower.add(ts); }
  const beacon = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: track(glowTexture('255,90,60')), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
  beacon.position.set(0, 870, 0); beacon.scale.set(110, 110, 1); tower.add(beacon);

  // The clips to catch, flying at the pilot.
  // at the cut, the first three clips are already close in front of the plane; the rest follow at the normal gap
  const NEAR = [-75, -140, -210];
  const slotZ = (j) => (j < NEAR.length ? NEAR[j] : NEAR[NEAR.length - 1] - (j - NEAR.length + 1) * GAP);
  let px = (Math.random() - 0.5) * 30, py = 12;
  const cards = (o.clips || []).map((c, i) => {
    const tex = track(cardTexture(c.label, c.name, c.color, c.bg));
    const side = track(new THREE.MeshStandardMaterial({ color: new THREE.Color(c.bg), emissive: new THREE.Color(c.color), emissiveIntensity: 0.45, roughness: 0.4 }));
    const face = track(new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    const m = new THREE.Mesh(track(new THREE.BoxGeometry(50, 11.5, 3.2)), [side, side, side, side, face, face]);
    const halo = new THREE.Sprite(track(new THREE.SpriteMaterial({ map: track(glowTexture(new THREE.Color(c.color).toArray().map((v) => Math.round(v * 255)).join(','))), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35 })));
    halo.scale.set(70, 30, 1); m.add(halo);
    const z = slotZ(i);
    // a flowing path: each clip is a short hop from the one before, so the pilot can chain catches
    // spread out: each clip lands well away from the one before, across the whole width and height
    if (i === 0) { px = -18; py = 6; } else {
      let nx, ny, tries = 0;
      // the first few are an easy warm-up close to the middle, then they spread out
      const easy = i < 4, rx = easy ? 26 : RANGE_X * 0.9, y0 = easy ? -2 : -14, ry = easy ? 18 : RANGE_Y + 14, gap = easy ? 18 : 55;
      do { nx = (Math.random() * 2 - 1) * rx; ny = y0 + Math.random() * ry; tries++; } while (tries < 20 && (Math.hypot(nx - px, (ny - py) * 1.4) < gap || Math.abs(nx - px) > 120));
      px = nx; py = ny; }
    m.position.set(px, py, z);
    m.rotation.y = -1.22 + (Math.random() - 0.5) * 0.12;
    scene.add(m);
    return { key: c.key, ti: c.ti, label: c.label, name: c.name, color: c.color, bg: c.bg, m, mats: [side, face, halo.material], done: false, t: 0, bob: Math.random() * 6 };
  });
  // Speed streaks: thin lines of wind rushing past close to the plane.
  const SN = mobile ? 60 : 130, sp = new Float32Array(SN * 6);
  const putStreak = (i, z, ox, oy) => { let x, y; do { x = (Math.random() - 0.5) * 320; y = (Math.random() - 0.5) * 200; } while (Math.abs(x) < 28 && Math.abs(y) < 22);
    x += ox; y += oy; sp[i * 6] = x; sp[i * 6 + 1] = y; sp[i * 6 + 2] = z; sp[i * 6 + 3] = x; sp[i * 6 + 4] = y; sp[i * 6 + 5] = z + 16 + Math.random() * 14; };
  for (let i = 0; i < SN; i++) putStreak(i, -20 - Math.random() * 420, 0, 0);
  const sgeo = track(new THREE.BufferGeometry()); sgeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.LineSegments(sgeo, track(new THREE.LineBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))));

  // Cockpit overlay: instrument panel, nose, spinning propeller.
  const ov = document.createElement('div');
  ov.style.cssText = 'position:absolute;left:50%;bottom:0;pointer-events:none;transform-origin:50% 100%;will-change:transform';
  const ow = () => { const w = W(), h = H(); const byW = w * (mobile ? 1.75 : 1.02); const minH = h * (mobile ? 0.42 : 0.5); return Math.max(byW, minH * 1402 / 789); };
  const place = () => { const w = ow(), oh = w * 789 / 1402, h = H(); ov.style.width = w + 'px'; ov.style.height = oh + 'px'; ov.style.marginLeft = (-w / 2) + 'px';
    // keep the nose low so the pilot can see ahead: the spinner sits at about two thirds of the screen height
    ov.style.marginBottom = (-Math.max(0, oh * 0.5 - h * (1 - (mobile ? 0.75 : 0.69)))) + 'px'; };
  const img = document.createElement('img'); img.src = o.cockpitSrc; img.alt = ''; img.draggable = false;
  img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  const prop = document.createElement('div');
  prop.style.cssText = 'position:absolute;left:49.9%;top:50.3%;width:40%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;' +
    'background:none;';
  const blades = document.createElement('div');
  blades.style.cssText = 'position:absolute;inset:0;border-radius:50%;animation:povSpin .18s linear infinite;' +
    'background:conic-gradient(from 0deg, rgba(80,52,30,0) 0deg, rgba(80,52,30,.035) 30deg, rgba(80,52,30,0) 70deg, rgba(80,52,30,0) 180deg, rgba(80,52,30,.035) 210deg, rgba(80,52,30,0) 250deg, rgba(70,45,25,0) 360deg);' +
    '-webkit-mask:radial-gradient(circle, transparent 0 9%, #000 11% 95%, transparent 97%);mask:radial-gradient(circle, transparent 0 9%, #000 11% 95%, transparent 97%)';
  prop.appendChild(blades);
  const st = document.createElement('style'); st.textContent = '@keyframes povSpin{to{transform:rotate(360deg)}}';
  // Rear-view mirror on a strut above the left side of the rim: the pilot's face, smiling on each catch.
  const mir = document.createElement('div');
  mir.style.cssText = 'position:absolute;' + (mobile ? 'left:24.6%;top:47%;' : 'left:14%;top:47%;') + 'width:12%;aspect-ratio:1.9;border-radius:46%/60%;padding:0.45%;box-sizing:border-box;' +
    'background:linear-gradient(160deg,#e7c27a,#8a6430 55%,#5b3f1c);box-shadow:0 6px 18px rgba(0,0,0,.55)';
  // Brass arm from the mirror down to a clamp on the left side of the nose, so the mirror is mounted on the plane.
  const arm = document.createElement('div');
  arm.style.cssText = 'position:absolute;' + (mobile ? 'left:30.6%;top:57.2%;width:7.4%;transform:rotate(57deg);' : 'left:24.5%;top:56.5%;width:11.8%;transform:rotate(41.8deg);') + 'height:1.15%;transform-origin:0 50%;border-radius:6px;' +
    'background:linear-gradient(180deg,#e2bd74,#9a7036 55%,#4d3416);box-shadow:0 2px 4px rgba(0,0,0,.5)';
  const clamp = document.createElement('div');
  clamp.style.cssText = 'position:absolute;' + (mobile ? 'left:34.6%;top:68.4%;' : 'left:33.2%;top:69.6%;') + 'width:1.9%;aspect-ratio:1.4;border-radius:40%;transform:translate(-50%,-50%) rotate(-30deg);' +
    'background:radial-gradient(circle at 35% 30%,#f1d08a,#8a6430 60%,#3b2a14);box-shadow:0 2px 5px rgba(0,0,0,.6)';
  const knob = document.createElement('div');
  knob.style.cssText = 'position:absolute;' + (mobile ? 'left:30.7%;top:57.3%;' : 'left:24.6%;top:56.6%;') + 'width:1.3%;aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%);background:radial-gradient(circle at 35% 30%,#f1d08a,#7a5626 70%)';
  const glass = document.createElement('div');
  glass.style.cssText = 'position:relative;width:100%;height:100%;border-radius:inherit;overflow:hidden;background:#0d1828';
  const faceA = document.createElement('div'), faceB = document.createElement('div');
  [faceA, faceB].forEach((f, i) => { f.style.cssText = 'position:absolute;inset:0;background-repeat:no-repeat;background-size:240% auto;background-position:40% 7%;transform:scaleX(-1);transition:opacity .18s ease;opacity:' + (i ? 0 : 1); });
  if (o.faceSrc) faceA.style.backgroundImage = 'url(' + o.faceSrc + ')';
  if (o.smileSrc) faceB.style.backgroundImage = 'url(' + o.smileSrc + ')';
  const shine = document.createElement('div');
  shine.style.cssText = 'position:absolute;inset:0;background:linear-gradient(125deg,rgba(255,255,255,.28),rgba(255,255,255,0) 38%,rgba(255,255,255,0) 70%,rgba(255,255,255,.12));pointer-events:none';
  glass.appendChild(faceA); glass.appendChild(faceB); glass.appendChild(shine); mir.appendChild(glass);
  let smileT = 0, hitK = 0;
  const baseFov = mobile ? 72 : 60;
  const hit = (c) => {
    hitK = 1; const x = retX, y = retY;
    flash.style.background = 'radial-gradient(circle at ' + x + 'px ' + y + 'px, ' + c.color + ' 0%, rgba(255,255,255,.25) 18%, rgba(0,0,0,0) 55%)';
    if (flash.animate) flash.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' });
    if (!host.animate) return;
    for (let i = 0; i < 10; i++) { const s = document.createElement('div'); const a = (i / 10) * Math.PI * 2 + Math.random() * 0.4, d = 60 + Math.random() * 70;
      s.style.cssText = 'position:absolute;left:' + x + 'px;top:' + y + 'px;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;pointer-events:none;will-change:transform,opacity;background:' + c.color;
      host.appendChild(s); const an = s.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) scale(.2)', opacity: 0 }], { duration: 520 + Math.random() * 200, easing: 'cubic-bezier(.2,.7,.3,1)' }); an.onfinish = () => s.remove(); }
  };
  const smile = () => { faceA.style.opacity = '0'; faceB.style.opacity = '1'; clearTimeout(smileT); smileT = setTimeout(() => { faceA.style.opacity = '1'; faceB.style.opacity = '0'; }, 1400); };
  // Aim: where the plane will hit. Lights up in the clip's colour when one is on the line.
  const ret = document.createElement('div');
  ret.style.cssText = 'position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:2px solid rgba(244,241,234,.55);box-sizing:border-box;pointer-events:none;will-change:transform;transition:border-color .12s,box-shadow .12s,width .12s,height .12s,margin .12s';
  const dot = document.createElement('div'); dot.style.cssText = 'position:absolute;left:50%;top:50%;width:4px;height:4px;margin:-2px 0 0 -2px;border-radius:50%;background:rgba(244,241,234,.8)';
  ret.appendChild(dot); host.appendChild(ret);
  const flash = document.createElement('div'); flash.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;will-change:opacity'; host.appendChild(flash);
  const hint = document.createElement('div');
  hint.textContent = mobile ? 'DRAG TO STEER' : 'STEER WITH THE ARROWS  ← → ↑ ↓';
  hint.style.cssText = 'position:absolute;left:50%;top:' + (mobile ? '24%' : '27%') + ';transform:translateX(-50%);pointer-events:none;white-space:nowrap;font-family:"JetBrains Mono",monospace;font-size:' + (mobile ? 11 : 12) + 'px;letter-spacing:.2em;color:#F4F1EA;background:rgba(8,18,32,.62);border:1px solid rgba(244,241,234,.22);border-radius:4px;padding:8px 14px;opacity:0;transition:opacity .4s ease';
  host.appendChild(hint);
  let hintT = 0; const hideHint = () => { clearTimeout(hintT); hint.style.opacity = '0'; };
  ov.appendChild(img); ov.appendChild(prop); ov.appendChild(arm); ov.appendChild(clamp); ov.appendChild(mir); ov.appendChild(knob); host.appendChild(st); host.appendChild(ov); place();

  // A caught clip turns into a tag and is pulled along an arc up to its counter (about one second).
  // where each counter sits, measured once (not on every catch)
  const counterPos = {};
  const counterAt = (lbl) => { if (lbl in counterPos) return counterPos[lbl]; let r0 = null;
    const el = [...document.querySelectorAll('span')].find((e) => e.textContent.trim().startsWith(lbl + ' ') && e.textContent.includes('/'));
    if (el) { const r = el.getBoundingClientRect(), hr = host.getBoundingClientRect(); const k = hr.width / (host.clientWidth || hr.width); r0 = [(r.left + r.width / 2 - hr.left) / k, (r.top + r.height / 2 - hr.top) / k]; }
    counterPos[lbl] = r0; return r0; };
  const pull = (c) => {
    const v = c.m.position.clone().project(camera);
    let sx = (v.x * 0.5 + 0.5) * W(), sy = (-v.y * 0.5 + 0.5) * H();
    sx = Math.max(120, Math.min(W() - 120, sx)); sy = Math.max(H() * 0.25, Math.min(H() * 0.7, sy));
    const lbl = c.label;
    let ex = W() / 2, ey = 30;
    const cp = counterAt(lbl); if (cp) { ex = cp[0]; ey = cp[1]; }
    const tag = document.createElement('div');
    tag.style.cssText = 'position:absolute;left:0;top:0;width:170px;height:40px;margin:-20px 0 0 -85px;box-sizing:border-box;display:flex;align-items:center;gap:8px;padding:0 10px;border-radius:4px;' +
      'font-family:Inter,sans-serif;font-size:13px;font-weight:600;color:#F4F1EA;white-space:nowrap;overflow:hidden;pointer-events:none;z-index:5;background:' + c.bg + ';box-shadow:0 0 22px ' + c.color + ',0 0 4px ' + c.color;
    const t1 = document.createElement('span'); t1.textContent = lbl; t1.style.cssText = 'font-family:"JetBrains Mono",monospace;font-size:10px;letter-spacing:.06em;color:' + c.color;
    const t2 = document.createElement('span'); t2.textContent = c.name; t2.style.cssText = 'overflow:hidden;text-overflow:ellipsis';
    tag.appendChild(t1); tag.appendChild(t2); host.appendChild(tag);
    const mx = sx + (ex - sx) * 0.2 + (ex > sx ? -70 : 70), my = sy - (sy - ey) * 0.62;
    try {
      tag.animate([
        { transform: 'translate(' + sx + 'px,' + sy + 'px) scale(1.7)', opacity: 1 },
        { transform: 'translate(' + mx + 'px,' + my + 'px) scale(1.15)', opacity: 1, offset: 0.45 },
        { transform: 'translate(' + ex + 'px,' + ey + 'px) scale(0.7)', opacity: 1, offset: 0.85 },
        { transform: 'translate(' + ex + 'px,' + ey + 'px) scale(0.5)', opacity: 0 },
      ], { duration: 1050, easing: 'cubic-bezier(.45,0,.35,1)', fill: 'forwards' });
    } catch (err) {}
    setTimeout(() => { tag.remove(); if (o.onCatch) o.onCatch(c.key); }, 900);
  };


  // Steering: arrows/WASD on the keyboard, dragging with mouse or finger.
  const keys = {};
  let hintUsed = false; const usedHint = () => { if (hintUsed) return; hintUsed = true; clearTimeout(hintT); hintT = setTimeout(hideHint, 1400); };
  const kd = (e) => { const k = e.key; if (/^(Arrow(Up|Down|Left|Right)|[wasdWASD])$/.test(k)) { keys[k.toLowerCase()] = true; e.preventDefault(); if (shown) usedHint(); } };
  const ku = (e) => { keys[e.key.toLowerCase()] = false; };
  window.addEventListener('keydown', kd, { passive: false }); window.addEventListener('keyup', ku);
  let drag = null; let tx = 0, ty = START_Y;
  const pd = (e) => { usedHint(); drag = { x: e.clientX, y: e.clientY, tx, ty }; host.style.cursor = 'grabbing'; try { host.setPointerCapture(e.pointerId); } catch (err) {} };
  const pm = (e) => { if (!drag) return; const r = host.getBoundingClientRect(); const sx = (RANGE_X * 3.2) / r.width, sy = (RANGE_Y * 3.2) / r.height;
    tx = Math.max(-RANGE_X, Math.min(RANGE_X, drag.tx + (e.clientX - drag.x) * sx)); ty = Math.max(-RANGE_Y, Math.min(RANGE_Y, drag.ty - (e.clientY - drag.y) * sy)); };
  const pu = () => { drag = null; host.style.cursor = 'grab'; };
  host.addEventListener('pointerdown', pd); host.addEventListener('pointermove', pm); host.addEventListener('pointerup', pu); host.addEventListener('pointercancel', pu);
  const onResize = () => { cw = host.clientWidth || cw; ch = host.clientHeight || ch; renderer.setSize(W(), H(), false); camera.aspect = W() / H(); camera.updateProjectionMatrix(); place(); placeBd(); for (const k in counterPos) delete counterPos[k]; };
  const ro = new ResizeObserver(onResize); ro.observe(host);

  const counterPoint = (ti) => {
    const lbl = ['BUILD', 'DESIGN', 'VIDEO'][ti] || 'BUILD';
    let px = W() / 2, py = 40;
    const el = [...document.querySelectorAll('span')].find((e) => e.textContent.trim().startsWith(lbl + ' ') && e.textContent.includes('/'));
    if (el) { const r = el.getBoundingClientRect(), hr = host.getBoundingClientRect(); const k = hr.width / (host.clientWidth || hr.width); px = (r.left + r.width / 2 - hr.left) / k; py = (r.top + r.height / 2 - hr.top) / k; }
    const v = new THREE.Vector3((px / W()) * 2 - 1, -(py / H()) * 2 + 1, 0.5).unproject(camera);
    const dir = v.sub(camera.getWorldPosition(new THREE.Vector3())).normalize();
    return camera.getWorldPosition(new THREE.Vector3()).add(dir.multiplyScalar(45));
  };
  const aimV = new THREE.Vector3(); let lockC = null, retX = 0, retY = 0;
  let stopped = false, raf = 0, last = performance.now(), cx = 0, cy = START_Y, vx = 0, svx = 0, svy = 0, ended = false, t0 = last;
  const step = (now) => {
    if (stopped) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const kx = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0);
    const ky = (keys.arrowup || keys.w ? 1 : 0) - (keys.arrowdown || keys.s ? 1 : 0);
    svx += (kx * 225 - svx) * Math.min(1, dt * 11); svy += (ky * 135 - svy) * Math.min(1, dt * 11);
    if (Math.abs(svx) > 0.5 || Math.abs(svy) > 0.5) { tx = Math.max(-RANGE_X, Math.min(RANGE_X, tx + svx * dt)); ty = Math.max(-RANGE_Y, Math.min(RANGE_Y, ty + svy * dt)); }
    const nx = cx + (tx - cx) * Math.min(1, dt * 9), ny = cy + (ty - cy) * Math.min(1, dt * 9);
    vx = (nx - cx) / Math.max(dt, 1e-3); cx = nx; cy = ny;
    rig.position.x = cx; rig.position.y = cy; rig.position.z -= SPEED * dt;
    const roll = Math.max(-0.36, Math.min(0.36, -vx * 0.0024));
    camera.rotation.z += (roll - camera.rotation.z) * Math.min(1, dt * 5);
    // a little turn of the head into the bank
    const yaw = Math.max(-0.1, Math.min(0.1, -vx * 0.0006)); camera.rotation.y += (yaw - camera.rotation.y) * Math.min(1, dt * 4);
    hitK = Math.max(0, hitK - dt * 3.2);
    camera.position.x = (Math.sin(now * 0.043) * 0.12 + (Math.random() - 0.5) * 2.4 * hitK);
    camera.position.y = (Math.sin(now * 0.057) * 0.1 + (Math.random() - 0.5) * 1.6 * hitK);
    const fov = baseFov + 6 * hitK * hitK; if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    camera.rotation.x = (ty - cy) * 0.004;
    const shake = Math.sin(now * 0.05) * 0.6 + Math.sin(now * 0.031) * 0.4;
    ov.style.transform = 'rotate(' + (camera.rotation.z * 57.3 * 0.55).toFixed(2) + 'deg) translateY(' + (shake + (cy - ty) * 0.6).toFixed(1) + 'px)';
    const rz = rig.position.z;
    // recycle city lights
    const pa = lgeo.attributes.position.array; let moved = false;
    for (let i = 0; i < LN; i++) { if (pa[i * 3 + 2] > rz - 250) { pa[i * 3 + 2] -= 3600; moved = true; } }
    if (moved) lgeo.attributes.position.needsUpdate = true;
    for (let i = 0; i < SN; i++) { if (sp[i * 6 + 2] > rz + 4) putStreak(i, rz - 380 - Math.random() * 120, cx, cy); }
    sgeo.attributes.position.needsUpdate = true;
    beacon.material.opacity = 0.5 + 0.5 * Math.sin(now * 0.006);
    // clips
    cards.forEach((c) => {
      const m = c.m;
      if (c.done) { return; }
      if (false) { c.t += dt; const goal = counterPoint(c.ti); m.position.lerp(goal, Math.min(1, dt * 6)); m.quaternion.slerp(camera.getWorldQuaternion(new THREE.Quaternion()), Math.min(1, dt * 8)); const sc = Math.max(0.12, 1 - c.t * 1.6); m.scale.setScalar(sc); const op = c.t < 0.45 ? 1 : Math.max(0, 1 - (c.t - 0.45) * 4); c.mats.forEach((mt) => { mt.transparent = true; mt.opacity = op; }); if (op <= 0) m.visible = false; return; }
      m.position.y += Math.sin(now * 0.002 + c.bob) * 0.03;
      const dz = m.position.z - rz;
      if (dz > -8 && dz < 10) {
        if (Math.abs(m.position.x - cx) < CATCH_X && Math.abs(m.position.y - cy) < CATCH_Y) { c.done = true; m.visible = false; smile(); hit(c); if (o.onHit) o.onHit(c.key); pull(c); }
      }
      if (dz > 40) m.visible = false;
    });
    // aim: the point the plane is heading for, and whether a clip is on that line
    aimV.set(cx, cy, rz - 90).project(camera);
    let lock = null; for (let i = 0; i < cards.length; i++) { const c = cards[i]; if (c.done) continue; const dz = c.m.position.z - rz; if (dz < -320 || dz > 0) continue; if (Math.abs(c.m.position.x - cx) < CATCH_X && Math.abs(c.m.position.y - cy) < CATCH_Y) { lock = c; break; } }
    retX = (aimV.x * 0.5 + 0.5) * W(); retY = (-aimV.y * 0.5 + 0.5) * H();
    ret.style.transform = 'translate(' + retX.toFixed(1) + 'px,' + retY.toFixed(1) + 'px)';
    bd.style.transform = 'translateY(' + (camera.rotation.x * H() * 0.85).toFixed(1) + 'px) rotate(' + (camera.rotation.z * 57.2958).toFixed(2) + 'deg)';
    if (lock !== lockC) { lockC = lock; ret.style.borderColor = lock ? lock.color : 'rgba(244,241,234,.55)'; ret.style.boxShadow = lock ? '0 0 14px ' + lock.color + ', inset 0 0 8px ' + lock.color : 'none'; dot.style.background = lock ? lock.color : 'rgba(244,241,234,.8)'; }
    renderer.render(scene, camera);
    // the shot ends on time while clips are still coming, so the cut back to the side view feels continuous
    const allGone = cards.every((c) => c.done || c.m.position.z - rz > 10);
    if (!ended && (now - t0 > (o.durMs || 15000) || allGone)) { ended = true; if (o.onEnd) o.onEnd(cards.filter((c) => c.done || c.m.position.z - rz > -10).map((c) => c.key)); }
    if (!stopped) raf = requestAnimationFrame(step);
  };
  const upload = () => { disposables.forEach((d) => { if (d && d.isTexture) { try { renderer.initTexture(d); } catch (err) {} } }); };
  const warmUp = () => { upload(); renderer.render(scene, camera); };
  // shaders compile in the background where the browser supports it, so the side view keeps flowing meanwhile
  if (renderer.compileAsync) renderer.compileAsync(scene, camera).then(() => { if (!stopped) warmUp(); }).catch(() => { if (!stopped) warmUp(); });
  else warmUp();
  const showHint = () => { hint.style.opacity = '1'; clearTimeout(hintT); hintT = setTimeout(hideHint, 4200);
    // measure the counters a moment after the cut, away from the cut frame itself
    setTimeout(() => { if (!stopped) cards.forEach((c) => counterAt(c.label)); }, 350); };
  if (shown) { raf = requestAnimationFrame(step); showHint(); }

  return {
    reveal() {
      if (shown || stopped) return; shown = true;
      host.style.visibility = 'visible'; host.style.pointerEvents = 'auto';
      last = performance.now(); t0 = last; raf = requestAnimationFrame(step);
      showHint();
    },
    drop(keys) { const K = {}; (keys || []).forEach((k) => { K[k] = true; }); cards.forEach((c) => { if (K[c.key] && !c.done) { c.done = true; c.m.visible = false; } });
      // close the gaps, so the clips still to catch start right in front of the plane
      let j = 0; cards.forEach((c) => { if (!c.done) c.m.position.z = slotZ(j++); });
      try { renderer.render(scene, camera); } catch (err) {} },
    stop(later) {
      if (stopped) return; stopped = true; clearTimeout(smileT); clearTimeout(hintT);
      cancelAnimationFrame(raf); ro.disconnect();
      if (later) {
        // lift the view off at once, and free the 3D memory a moment later so the cut back stays smooth
        host.style.visibility = 'hidden'; host.style.pointerEvents = 'none';
        window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
        setTimeout(() => this.stop2(), 1200); return;
      }
      this.stop2();
    },
    stop2() {
      window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku);
      host.removeEventListener('pointerdown', pd); host.removeEventListener('pointermove', pm); host.removeEventListener('pointerup', pu); host.removeEventListener('pointercancel', pu);
      disposables.forEach((d) => { try { d.dispose(); } catch (err) {} });
      renderer.dispose(); try { renderer.forceContextLoss(); } catch (err) {}
      host.innerHTML = ''; host.style.pointerEvents = 'none'; host.style.cursor = ''; host.style.visibility = '';
    },
  };
}
