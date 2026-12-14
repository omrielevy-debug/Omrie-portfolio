(() => {
  'use strict';

  /* ------------------------------------------------------------------
     Page manifest
     Numbers with a video page get their filename + poster listed;
     everything else is a static image.
     ------------------------------------------------------------------ */
  const VIDEO_PAGES = new Set([12, 13, 15, 18, 19, 20, 21, 22, 23, 24, 25, 26]);
  const CONTENT_PAGE_COUNT = 26;

  function pad(n) { return String(n).padStart(2, '0'); }

  const COVER_PAGE = {
    number: null,
    type: 'image',
    src: 'media/page_00.webp',
    poster: null,
    isCover: true,
  };

  const PAGES = [
    COVER_PAGE,
    ...Array.from({ length: CONTENT_PAGE_COUNT }, (_, i) => {
      const n = i + 1;
      const isVideo = VIDEO_PAGES.has(n);
      return {
        number: n,
        type: isVideo ? 'video' : 'image',
        src: `media/page_${pad(n)}.${isVideo ? 'mp4' : 'webp'}`,
        poster: isVideo ? `media/page_${pad(n)}_poster.jpg` : null,
        isCover: false,
      };
    }),
  ];

  const TOTAL_PAGES = PAGES.length;

  /* ------------------------------------------------------------------
     DOM references
     ------------------------------------------------------------------ */
  const mediaArea = document.getElementById('mediaArea');
  const pageCounter = document.getElementById('pageCounter');
  const bookTitle = document.getElementById('bookTitle');
  const playBtn = document.getElementById('playBtn');
  const forwardBtn = document.getElementById('forwardBtn'); // right arrow = next
  const backBtn = document.getElementById('backBtn');       // left arrow = previous

  /* ------------------------------------------------------------------
     State
     ------------------------------------------------------------------ */
  let currentIndex = 0; // 0-based
  const elementCache = new Map(); // index -> HTMLElement (img|video)
  const LEAVE_CLEANUP_MS = 340;

  /* ------------------------------------------------------------------
     Element creation / caching
     ------------------------------------------------------------------ */
  function createElementForPage(index) {
    const page = PAGES[index];
    let el;

    if (page.type === 'image') {
      el = document.createElement('img');
      el.src = page.src;
      el.alt = page.isCover ? 'Wonder Valley — cover' : `Page ${page.number}`;
      el.draggable = false;
    } else {
      el = document.createElement('video');
      el.src = page.src;
      el.poster = page.poster;
      el.muted = false;
      el.playsInline = true;
      el.preload = 'auto';
      el.setAttribute('playsinline', '');

      // When the clip ends it stays frozen on its last frame (no Play button).
      // Tapping the frozen video plays it again from the start.
      el.addEventListener('ended', () => {
        el.classList.add('is-ended');
        if (index === currentIndex) hidePlayButton();
      });
      el.__onTap = () => {
        if (index !== currentIndex) return;
        if (el.classList.contains('is-ended')) {
          el.classList.remove('is-ended');
          el.currentTime = 0;
          el.play().catch(() => {
            el.classList.add('is-ended');
          });
          return;
        }
        if (!el.paused) {
          el.pause();
          showPlayButton();
        }
      };
    }

    mediaArea.appendChild(el);
    elementCache.set(index, el);
    return el;
  }

  function ensureElement(index) {
    if (index < 0 || index >= TOTAL_PAGES) return null;
    return elementCache.get(index) || createElementForPage(index);
  }

  function preloadAround(index) {
    ensureElement(index - 1);
    ensureElement(index);
    ensureElement(index + 1);
  }

  /* ------------------------------------------------------------------
     Play button
     ------------------------------------------------------------------ */
  function showPlayButton() {
    playBtn.hidden = false;
  }
  function hidePlayButton() {
    playBtn.hidden = true;
  }

  playBtn.addEventListener('click', () => {
    const el = elementCache.get(currentIndex);
    if (!el || el.tagName !== 'VIDEO') return;
    hidePlayButton();
    el.play().catch(() => {
      // Playback failed (rare) — bring the button back so the child can retry
      showPlayButton();
    });
  });

  /* ------------------------------------------------------------------
     Page rendering
     ------------------------------------------------------------------ */
  function renderPage(newIndex) {
    const prevIndex = currentIndex;
    const prevEl = elementCache.get(prevIndex);
    clearTimeout(singleTimer); lastTap = null;
    resetZoomOn(prevEl);

    // Pause & reset any playing video we're leaving
    if (prevEl && prevEl.tagName === 'VIDEO' && !prevEl.paused) {
      prevEl.pause();
    }
    if (prevEl && prevIndex !== newIndex) {
      prevEl.classList.remove('is-active');
      prevEl.classList.add('is-leaving');
      setTimeout(() => prevEl.classList.remove('is-leaving'), LEAVE_CLEANUP_MS);
    }

    currentIndex = newIndex;
    const el = ensureElement(newIndex);
    el.classList.add('is-active');

    const page = PAGES[newIndex];
    if (page.type === 'video') {
      // Coming back to a video page always starts fresh, with the Play button
      el.classList.remove('is-ended');
      if (el.currentTime > 0 && el.paused) el.currentTime = 0;
      showPlayButton();
    } else {
      hidePlayButton();
    }

    pageCounter.textContent = page.number ? `Page ${page.number}` : '';
    pageCounter.style.visibility = page.isCover ? 'hidden' : 'visible';
    bookTitle.style.visibility = page.isCover ? 'hidden' : 'visible';
    updateArrowStates();
    preloadAround(newIndex);
  }

  function updateArrowStates() {
    backBtn.disabled = currentIndex === 0;
    forwardBtn.disabled = currentIndex === TOTAL_PAGES - 1;
  }

  /* ------------------------------------------------------------------
     Navigation — right arrow = forward, left arrow = back
     ------------------------------------------------------------------ */
  function goForward() {
    if (currentIndex < TOTAL_PAGES - 1) renderPage(currentIndex + 1);
  }
  function goBack() {
    if (currentIndex > 0) renderPage(currentIndex - 1);
  }

  forwardBtn.addEventListener('click', goForward);
  backBtn.addEventListener('click', goBack);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); goForward(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); goBack(); }
    else if (e.key === ' ' || e.key === 'Enter') {
      const page = PAGES[currentIndex];
      if (page.type === 'video' && !playBtn.hidden) {
        e.preventDefault();
        playBtn.click();
      }
    }
  });

  /* ------------------------------------------------------------------
     Zoom (images & videos), like a phone photo gallery:
     - pinch with two fingers to zoom, drag to move while zoomed
     - double-tap / double-click to zoom in at that spot or back out
     - while zoomed, a drag moves the picture and never turns the page
     - changing page always resets the zoom
     - desktop: drag with the mouse, trackpad pinch (ctrl+wheel)
     ------------------------------------------------------------------ */
  const stage = document.getElementById('stage');
  const MAX_ZOOM = 4, DOUBLE_ZOOM = 2.5, SWIPE_MIN = 44, TAP_MOVE = 10, DOUBLE_MS = 280;
  let zs = 1, ztx = 0, zty = 0;          // current zoom state of the active page
  let gesture = null;                    // active touch gesture
  let lastTap = null, singleTimer = null, suppressClickUntil = 0;

  function activeEl() { return elementCache.get(currentIndex); }
  function baseCenter(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 - ztx, y: r.top + r.height / 2 - zty };
  }
  function clampPan(el) {
    const mx = el.offsetWidth * (zs - 1) / 2, my = el.offsetHeight * (zs - 1) / 2;
    ztx = Math.max(-mx, Math.min(mx, ztx));
    zty = Math.max(-my, Math.min(my, zty));
  }
  function applyZoom(animated) {
    const el = activeEl(); if (!el) return;
    clampPan(el);
    el.style.transition = animated ? 'transform 220ms ease' : 'none';
    el.style.transform = `translate(${ztx}px, ${zty}px) scale(${zs})`;
    el.classList.toggle('is-zoomed', zs > 1.01);
  }
  function resetZoomOn(el) {
    zs = 1; ztx = 0; zty = 0;
    if (!el) return;
    el.style.transition = ''; el.style.transform = '';
    el.classList.remove('is-zoomed');
  }
  function zoomAt(px, py, newScale, animated) {
    const el = activeEl(); if (!el) return;
    const c = baseCenter(el);
    // keep the content point under (px,py) fixed while scaling
    const qx = (px - c.x - ztx) / zs, qy = (py - c.y - zty) / zs;
    zs = Math.max(1, Math.min(MAX_ZOOM, newScale));
    ztx = px - c.x - qx * zs; zty = py - c.y - qy * zs;
    if (zs <= 1.01) { const keep = el; resetZoomOn(keep); keep.style.transition = 'transform 220ms ease'; return; }
    applyZoom(animated);
  }
  function toggleZoom(px, py) {
    if (zs > 1.01) { const el = activeEl(); zs = 1; ztx = 0; zty = 0; applyZoom(true); el.classList.remove('is-zoomed'); }
    else zoomAt(px, py, DOUBLE_ZOOM, true);
  }
  function singleTap() {
    const el = activeEl();
    if (el && typeof el.__onTap === 'function') el.__onTap();
  }
  function handleTap(x, y) {
    const now = Date.now();
    if (lastTap && now - lastTap.t < DOUBLE_MS + 40 && Math.hypot(x - lastTap.x, y - lastTap.y) < 40) {
      clearTimeout(singleTimer); lastTap = null; toggleZoom(x, y); return;
    }
    lastTap = { t: now, x, y };
    clearTimeout(singleTimer);
    singleTimer = setTimeout(() => { lastTap = null; singleTap(); }, DOUBLE_MS);
  }
  const onMedia = (t) => { const el = activeEl(); return el && (t === el || el.contains(t)); };
  const isControl = (t) => !!(t.closest && t.closest('button'));

  // Safari's own page pinch-zoom would fight ours
  document.addEventListener('gesturestart', (e) => e.preventDefault());

  stage.addEventListener('touchstart', (e) => {
    if (isControl(e.target)) return;
    const el = activeEl(); if (!el) return;
    if (e.touches.length >= 2) {
      const [a, b] = e.touches;
      gesture = { mode: 'pinch', d0: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, s0: zs,
                  mx: (a.clientX + b.clientX) / 2, my: (a.clientY + b.clientY) / 2, tx0: ztx, ty0: zty };
      clearTimeout(singleTimer); lastTap = null;
      e.preventDefault(); return;
    }
    const t = e.touches[0];
    gesture = { mode: zs > 1.01 ? 'pan' : 'swipe', x0: t.clientX, y0: t.clientY, tx0: ztx, ty0: zty,
                t0: Date.now(), moved: false, target: e.target };
  }, { passive: false });

  stage.addEventListener('touchmove', (e) => {
    if (!gesture) return;
    const el = activeEl(); if (!el) return;
    if (gesture.mode === 'pinch' && e.touches.length >= 2) {
      const [a, b] = e.touches;
      const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const mx = (a.clientX + b.clientX) / 2, my = (a.clientY + b.clientY) / 2;
      const c = baseCenter(el);
      const qx = (gesture.mx - c.x - gesture.tx0) / gesture.s0, qy = (gesture.my - c.y - gesture.ty0) / gesture.s0;
      zs = Math.max(1, Math.min(MAX_ZOOM, gesture.s0 * d / gesture.d0));
      ztx = mx - c.x - qx * zs; zty = my - c.y - qy * zs;
      applyZoom(false);
      e.preventDefault(); return;
    }
    const t = e.touches[0];
    const dx = t.clientX - gesture.x0, dy = t.clientY - gesture.y0;
    if (Math.hypot(dx, dy) > TAP_MOVE) gesture.moved = true;
    if (gesture.mode === 'pan') {
      ztx = gesture.tx0 + dx; zty = gesture.ty0 + dy;
      applyZoom(false);
    }
    e.preventDefault();
  }, { passive: false });

  stage.addEventListener('touchend', (e) => {
    if (!gesture) return;
    if (gesture.mode === 'pinch') {
      if (e.touches.length === 1) {            // one finger left: continue as a pan
        const t = e.touches[0];
        gesture = { mode: 'pan', x0: t.clientX, y0: t.clientY, tx0: ztx, ty0: zty, t0: Date.now(), moved: true };
        return;
      }
      if (zs < 1.05) { zs = 1; ztx = 0; zty = 0; applyZoom(true); activeEl().classList.remove('is-zoomed'); }
      suppressClickUntil = Date.now() + 400;
      gesture = null; return;
    }
    const t = e.changedTouches[0];
    const dx = t.clientX - gesture.x0, dy = t.clientY - gesture.y0;
    const quick = Date.now() - gesture.t0 < 350;
    if (!gesture.moved && quick && onMedia(gesture.target)) {
      e.preventDefault();                      // we handle the tap ourselves (no ghost click)
      suppressClickUntil = Date.now() + 400;
      handleTap(t.clientX, t.clientY);
    } else if (gesture.mode === 'swipe' && Math.abs(dx) > SWIPE_MIN && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goForward(); else goBack();
    }
    gesture = null;
  }, { passive: false });

  // Mouse: double-click zooms, single click keeps its old meaning (pause / replay), drag pans when zoomed
  let mouseDrag = null;
  mediaArea.addEventListener('click', (e) => {
    if (Date.now() < suppressClickUntil || !onMedia(e.target)) return;
    if (e.detail >= 2) { clearTimeout(singleTimer); toggleZoom(e.clientX, e.clientY); return; }
    clearTimeout(singleTimer);
    singleTimer = setTimeout(singleTap, DOUBLE_MS);
  });
  mediaArea.addEventListener('mousedown', (e) => {
    if (zs <= 1.01 || !onMedia(e.target)) return;
    e.preventDefault();
    mouseDrag = { x0: e.clientX, y0: e.clientY, tx0: ztx, ty0: zty, moved: false };
  });
  window.addEventListener('mousemove', (e) => {
    if (!mouseDrag) return;
    const dx = e.clientX - mouseDrag.x0, dy = e.clientY - mouseDrag.y0;
    if (Math.hypot(dx, dy) > 3) mouseDrag.moved = true;
    ztx = mouseDrag.tx0 + dx; zty = mouseDrag.ty0 + dy; applyZoom(false);
  });
  window.addEventListener('mouseup', () => {
    if (mouseDrag && mouseDrag.moved) suppressClickUntil = Date.now() + 300;
    mouseDrag = null;
  });
  mediaArea.addEventListener('wheel', (e) => {     // trackpad pinch arrives as ctrl+wheel
    if (!e.ctrlKey || !onMedia(e.target)) return;
    e.preventDefault();
    zoomAt(e.clientX, e.clientY, zs * Math.exp(-e.deltaY * 0.01), false);
  }, { passive: false });



  /* ------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------ */
  renderPage(0);
})();
