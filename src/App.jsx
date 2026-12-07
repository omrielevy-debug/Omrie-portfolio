import { lazy, Suspense, useEffect, useState } from 'react';
import { Board } from './dc/runtime.jsx';
import content from './content.js';
import desktopTree from './boards/desktop.tree.json';
import mobileTree from './boards/mobile.tree.json';
import desktopCss from './boards/desktop.css?raw';
import mobileCss from './boards/mobile.css?raw';
import makeDesktop from './boards/desktop.logic.js';
import makeMobile from './boards/mobile.logic.js';

const Admin = lazy(() => import('./admin/Admin.jsx'));

const BOARDS = {
  desktop: { ...desktopTree, css: desktopCss, make: makeDesktop },
  mobile: { ...mobileTree, css: mobileCss, make: makeMobile },
};

function pick() {
  const w = window.innerWidth, h = window.innerHeight;
  return w < 768 || w / h < 0.8 ? 'mobile' : 'desktop';
}

export default function App() {
  if (window.location.pathname.startsWith('/admin')) {
    return <Suspense fallback={null}><Admin /></Suspense>;
  }
  return <Site />;
}

function Site() {
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight, kind: pick() });
  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight, kind: pick() });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  const base = BOARDS[size.kind];
  let b = base, scale = Math.min(size.w / base.w, size.h / base.h);
  if (size.kind === 'mobile') {
    // Fill the full width; the board's height follows the visible screen height.
    scale = size.w / base.w;
    let h = size.h / scale;
    if (h < 600) { h = 600; scale = size.h / h; }
    if (h > 1100) h = 1100;
    h = Math.round(h);
    window.__dcH = h;
    b = { ...base, h };
  }
  return (
    <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', background: '#03060C' }}>
      <div style={{ width: b.w * scale, height: b.h * scale, position: 'relative', flex: 'none' }}>
        <div style={{ width: b.w, height: b.h, transform: `scale(${scale})`, transformOrigin: '0 0', position: 'absolute', left: 0, top: 0 }}>
          <Board key={size.kind} board={base} make={base.make} content={content} />
        </div>
      </div>
    </div>
  );
}
