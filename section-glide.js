/*
 * section-glide.js — smooth section-to-section scrolling (shared rule for all sites)
 *
 * Goal: with the mouse wheel / PageUp / PageDown / Space, each top-level section
 * glides (eased animation) into the previous / next section.
 *
 * Why JS and not CSS scroll-snap: native snap is magnetic and was tested and
 * rejected (traps users in tall sections / freezes a plain 100px wheel notch at
 * the hero). This script instead moves ONE section per gesture and never blocks
 * ordinary scrolling:
 *   - sections taller than the viewport scroll natively until their edge is
 *     reached; only then does the next gesture glide to the neighbour
 *   - touch (phones/tablets) stays 100% native — the script only reacts to
 *     wheel and keyboard
 *   - trackpad momentum is absorbed: one gesture = one section
 *   - in-page links (#section) glide to the section start (below a sticky header)
 *   - ignored inside <dialog>/modals, selects, inputs, scrollable inner boxes,
 *     with Ctrl (zoom), and under prefers-reduced-motion
 *   - opt-out for any element / subtree: data-glide="off"
 *
 * Config (optional, set before the script loads):
 *   window.SECTION_GLIDE = { selector: 'main > section, footer', duration: 650 };
 *
 * Usage: <script src="section-glide.js" defer></script>
 */
(function () {
  'use strict';
  if (window.__sectionGlide) return;
  var cfg = window.SECTION_GLIDE || {};
  var SELECTOR = cfg.selector || 'main > section, footer';
  var MIN_MS = cfg.minDuration || 450, MAX_MS = cfg.maxDuration || 900;
  var QUIET_MS = 110;     // gap without wheel events that ends a gesture
  var TRIGGER = 40;       // accumulated |deltaY| needed to start a glide (a mouse notch is ~100)
  var EDGE = 3;           // px tolerance when comparing positions

  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var anim = null;                // { raf, to }
  var lockUntilQuiet = false;     // swallow wheel events until the gesture (momentum) is over
  var lastWheel = 0, acc = 0, accDir = 0, glideEnd = 0;

  function vh() { return window.innerHeight; }
  function maxScroll() { return Math.max(0, document.documentElement.scrollHeight - vh()); }
  function y() { return window.pageYOffset; }

  // Height of a sticky/fixed header that sits on top of the viewport (landing under it would hide the section start).
  function headerH() {
    var h = document.querySelector('body > header, header[class*="nav"], body > div > header');
    if (!h) return 0;
    var p = getComputedStyle(h).position;
    return (p === 'sticky' || p === 'fixed') ? h.getBoundingClientRect().height : 0;
  }

  // Stops: one per section; the first stop absorbs everything above it (header) and starts at 0.
  // top    = scroll position that shows the section's start just below a sticky header
  // docTop / bottom = the section's extent in the document
  function stops() {
    var off = headerH(), list = [];
    var nodes = document.querySelectorAll(SELECTOR);
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (el.closest('[data-glide="off"]') || !el.offsetHeight) continue;
      var r = el.getBoundingClientRect(), dt = r.top + y();
      list.push({ el: el, top: dt - off, docTop: dt, bottom: r.bottom + y() });
    }
    if (list.length && list[0].top < vh() * 0.25) list[0].top = 0;
    return { list: list, view: vh() - off, off: off };
  }

  // A section is "tall" when it cannot be fully shown at once (below the sticky header).
  function isTall(s, i) {
    var st = s.list[i];
    return i === 0 && st.top === 0 ? st.bottom > vh() + EDGE : st.bottom - st.docTop > s.view + EDGE;
  }

  function current(s) {            // index of the stop containing the viewport top
    var pos = y() + EDGE, idx = 0;
    for (var i = 0; i < s.list.length; i++) if (s.list[i].top <= pos) idx = i;
    return idx;
  }

  // Where should one step in `dir` (+1 / -1) go? null => let the browser scroll natively.
  function target(dir) {
    var s = stops();
    if (s.list.length < 2) return null;
    var i = current(s), cur = s.list[i], pos = y(), view = s.view;
    if (dir > 0) {
      if (pos >= maxScroll() - EDGE) return null;
      if (isTall(s, i) && cur.bottom > pos + vh() + EDGE) return null;   // still inside a tall section: native
      if (i === s.list.length - 1) return maxScroll();
      return Math.min(s.list[i + 1].top, maxScroll());
    }
    if (pos <= EDGE) return null;
    if (pos > cur.top + EDGE) {                                         // mid-section
      if (isTall(s, i)) return null;                                     // tall section: native until its top
      return Math.max(cur.top, 0);
    }
    if (i === 0) return 0;
    var p = s.list[i - 1];
    // coming back from below into a tall section: land on its bottom part, then scroll natively
    return Math.max(0, isTall(s, i - 1) ? Math.max(p.top, p.bottom - vh()) : p.top);
  }

  // Scroll position that shows `el` (a section, or something inside one) at the start of its section.
  function topFor(el) {
    var s = stops(), sec = null;
    for (var i = 0; i < s.list.length; i++) if (s.list[i].el === el || s.list[i].el.contains(el)) { sec = s.list[i]; break; }
    var to = sec ? sec.top : el.getBoundingClientRect().top + y() - s.off;
    return Math.max(0, Math.min(to, maxScroll()));
  }

  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function glideTo(to) {
    cancel();
    var from = y(), dist = to - from;
    if (Math.abs(dist) < 2) return;
    var dur = Math.min(MAX_MS, Math.max(MIN_MS, MIN_MS + Math.abs(dist) * 0.12));
    var t0 = null, rec = { raf: 0, to: to };
    anim = rec;
    document.documentElement.setAttribute('data-glide-active', '');
    function step(ts) {
      if (anim !== rec) return;
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur);
      window.scrollTo({ top: from + dist * ease(k), left: 0, behavior: 'instant' });   // 'instant' so a page-level scroll-behavior:smooth does not fight the animation
      if (k < 1) rec.raf = requestAnimationFrame(step);
      else { anim = null; glideEnd = performance.now(); document.documentElement.removeAttribute('data-glide-active'); }
    }
    rec.raf = requestAnimationFrame(step);
  }
  function cancel() {
    if (anim) { cancelAnimationFrame(anim.raf); anim = null; document.documentElement.removeAttribute('data-glide-active'); }
  }

  function ignoreTarget(t, dir) {
    if (!(t instanceof Element)) return false;
    if (t.closest('dialog[open], [role="dialog"], select, textarea, input[type="range"], [data-glide="off"], [contenteditable="true"]')) return true;
    // an inner scrollable box that can still scroll in this direction keeps the wheel
    for (var el = t; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      var cs = getComputedStyle(el);
      if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
        if (dir > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
      }
    }
    return false;
  }

  function onWheel(e) {
    if (e.ctrlKey || e.defaultPrevented || reduce.matches) return;
    var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * vh() : e.deltaY;
    if (Math.abs(e.deltaX) > Math.abs(dy) || dy === 0) return;
    var dir = dy > 0 ? 1 : -1, now = performance.now();

    // Gesture bookkeeping comes BEFORE the target check: while a glide runs, the element under a still pointer changes
    // (a <select> may pass under it); those events must neither leak to native scrolling nor hide the gesture's rhythm.
    var gap = now - lastWheel; lastWheel = now;
    if (gap > QUIET_MS) { acc = 0; lockUntilQuiet = false; }   // a new gesture begins
    if (anim) { if (e.cancelable) e.preventDefault(); return; } // swallow input while gliding
    if (lockUntilQuiet) {
      // momentum tail of the previous gesture: swallow — unless the user clearly starts a new strong notch after the glide settled
      if (now - glideEnd > 500 && Math.abs(dy) >= 80 && gap > 40) lockUntilQuiet = false;
      else { e.preventDefault(); return; }
    }
    if (ignoreTarget(e.target, dir)) return;
    if (dir !== accDir) { acc = 0; accDir = dir; }
    acc += dy;
    var to = target(dir);
    if (to === null) { acc = 0; return; }                       // native scrolling (tall section / page end)
    e.preventDefault();
    if (Math.abs(acc) < TRIGGER) return;
    acc = 0; lockUntilQuiet = true;
    glideTo(to);
  }

  function onKey(e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || reduce.matches) return;
    var k = e.key, dir = 0;
    if (k === 'PageDown' || (k === ' ' && !e.shiftKey)) dir = 1;
    else if (k === 'PageUp' || (k === ' ' && e.shiftKey)) dir = -1;
    if (!dir) return;
    var t = e.target;
    if (t instanceof Element && t.closest('input, textarea, select, button, a[href], summary, [contenteditable="true"], [role="button"], [role="menuitem"], dialog[open], [data-glide="off"]')) return;
    var to = target(dir);
    if (to === null) return;
    e.preventDefault();
    glideTo(to);
  }

  // In-page links (#section): glide to the section instead of jumping, keep the URL hash, move focus for keyboard/screen-reader users.
  function samePage(a) {
    if (!a.hash || a.hash.length < 2) return false;
    var raw = a.getAttribute('href') || '';
    if (raw.charAt(0) === '#') return true;
    return a.origin === location.origin && a.pathname === location.pathname;
  }
  function onClick(e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target instanceof Element ? e.target.closest('a[href]') : null;
    if (!a || a.target === '_blank' || !samePage(a)) return;
    var id = decodeURIComponent(a.hash.slice(1)), el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    var to = topFor(el);
    if (reduce.matches) window.scrollTo({ top: to, left: 0, behavior: 'instant' }); else glideTo(to);
    try { history.pushState(null, '', '#' + id); } catch (err) { /* sandboxed frames may refuse */ }
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }
  document.addEventListener('click', onClick);
  window.addEventListener('load', function () {      // landing with a #hash: put the section at its start
    var id = location.hash && decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id);
    if (el) window.scrollTo({ top: topFor(el), left: 0, behavior: 'instant' });
  });

  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKey);
  ['touchstart', 'mousedown'].forEach(function (n) { window.addEventListener(n, cancel, { passive: true }); });

  window.__sectionGlide = { target: target, stops: stops, glideTo: glideTo, cancel: cancel, topFor: topFor, current: function () { return current(stops()); } };
})();
