/*
 * Glass Style Kit — behaviour (about 160 lines, vanilla, no dependencies). Everything is progressive: without this file the CSS still
 * renders; it only adds
 *   1. the colour theme (auto / light / dark), remembered, with no flash (see the inline snippet in README.md);
 *   2. the sliding droplet of segmented controls ([data-gl-seg]);
 *   3. open / close of panels, drawers, bottom sheets and popovers ([data-gl-open="#id"], [data-gl-close], Esc, click outside);
 *   4. the mobile menu (.gl-menu-toggle) and the pointer light on .gl-cta.
 * Events (on document): "gl:theme" {pref, theme}, "gl:seg" {el, value, index}, "gl:open" / "gl:close" {el}.
 * API: Glass.init(root), Glass.setTheme("auto"|"light"|"dark"), Glass.open(el), Glass.close(el)
 * Load with <script src="js/glass.js" defer></script>; add data-gl-manual to the tag to call Glass.init() yourself.
 */
(function (global) {
  'use strict';

  var KEY = 'gl-theme';
  var root = document.documentElement;
  var mq = global.matchMedia ? global.matchMedia('(prefers-color-scheme: dark)') : null;
  var ready = false;

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function write(v) { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) { /* storage may be blocked (private mode, frames) */ } }
  function emit(name, detail) { document.dispatchEvent(new CustomEvent(name, { detail: detail })); }

  // ---- 1. theme -------------------------------------------------------------------------------------------------
  function applyTheme() {
    var pref = read();                                          // "light" | "dark" | null (= auto)
    var theme = pref || (mq && mq.matches ? 'dark' : 'light');
    root.setAttribute('data-theme', theme);
    [].forEach.call(document.querySelectorAll('[data-gl-theme-toggle]'), function (b) {
      b.setAttribute('data-pref', pref || 'auto');
      b.setAttribute('aria-label', 'Colour theme: ' + (pref || 'auto (system)') + '. Press to change.');
    });
    emit('gl:theme', { pref: pref || 'auto', theme: theme });
  }
  function setTheme(pref) { write(pref === 'light' || pref === 'dark' ? pref : null); applyTheme(); }
  function cycleTheme() { setTheme({ auto: 'light', light: 'dark', dark: 'auto' }[read() || 'auto']); }

  // ---- 2. segmented control: a droplet of glass slides to the selected tab -------------------------------------------
  function placeThumb(seg) {
    var on = seg.querySelector('[aria-selected="true"]');
    var thumb = seg.querySelector('.gl-seg__thumb');
    if (!on || !thumb) return;
    seg.style.setProperty('--tx', on.offsetLeft + 'px');
    seg.style.setProperty('--tw', on.offsetWidth + 'px');
  }
  function initSeg(seg) {
    if (seg.__gl) return; seg.__gl = true;
    if (!seg.querySelector('.gl-seg__thumb')) { var t = document.createElement('i'); t.className = 'gl-seg__thumb'; t.setAttribute('aria-hidden', 'true'); seg.insertBefore(t, seg.firstChild); }
    var tabs = function () { return [].slice.call(seg.querySelectorAll('button')); };
    function select(btn, focus) {
      tabs().forEach(function (b) { var on = b === btn; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
      placeThumb(seg);
      if (focus) btn.focus();
      emit('gl:seg', { el: seg, value: btn.getAttribute('data-value') || btn.textContent.trim(), index: tabs().indexOf(btn) });
    }
    seg.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && seg.contains(b)) select(b, false); });
    seg.addEventListener('keydown', function (e) {          // arrow keys move between tabs (roving tabindex)
      var list = tabs(), i = list.indexOf(document.activeElement);
      if (i < 0) return;
      var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : -1;
      if (n < 0) return;
      e.preventDefault(); select(list[(n + list.length) % list.length], true);
    });
    var cur = seg.querySelector('[aria-selected="true"]') || tabs()[0];
    tabs().forEach(function (b) { b.tabIndex = b === cur ? 0 : -1; });
    placeThumb(seg);
    var thumb = seg.querySelector('.gl-seg__thumb');
    thumb.style.transition = 'none';                         // no slide on first paint
    requestAnimationFrame(function () { requestAnimationFrame(function () { thumb.style.transition = ''; }); });
    if (global.ResizeObserver) new ResizeObserver(function () { placeThumb(seg); }).observe(seg); else global.addEventListener('resize', function () { placeThumb(seg); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { placeThumb(seg); });
  }

  // ---- 3. panels, drawers, sheets, popovers ----------------------------------------------------------------------------
  var openEls = [];
  function scrim() {
    var s = document.querySelector('.gl-scrim');
    if (!s) { s = document.createElement('div'); s.className = 'gl-scrim'; document.body.appendChild(s); s.addEventListener('click', function () { openEls.slice().forEach(close); }); }
    return s;
  }
  function triggersFor(el) { return [].slice.call(document.querySelectorAll('[data-gl-open]')).filter(function (t) { return document.querySelector(t.getAttribute('data-gl-open')) === el; }); }
  function open(el) {
    if (!el || el.classList.contains('is-open')) return;
    if (el.classList.contains('gl-sheet')) openEls.slice().forEach(function (o) { if (o.classList.contains('gl-sheet')) close(o); });
    el.removeAttribute('inert');
    el.classList.add('is-open');
    el.__from = document.activeElement;
    if (el.classList.contains('gl-sheet')) scrim().classList.add('is-open');
    triggersFor(el).forEach(function (t) { t.setAttribute('aria-expanded', 'true'); });
    openEls.push(el);
    if (!el.classList.contains('gl-popover')) setTimeout(function () { var f = el.querySelector('[data-gl-close], button, [href], input, select'); if (f) f.focus({ preventScroll: true }); }, 60);
    emit('gl:open', { el: el });
  }
  function close(el) {
    if (!el || !el.classList.contains('is-open')) return;
    el.classList.remove('is-open'); el.setAttribute('inert', '');
    if (el.classList.contains('gl-sheet')) scrim().classList.remove('is-open');
    triggersFor(el).forEach(function (t) { t.setAttribute('aria-expanded', 'false'); });
    openEls = openEls.filter(function (o) { return o !== el; });
    if (el.__from && el.__from.focus) el.__from.focus({ preventScroll: true });
    emit('gl:close', { el: el });
  }
  function initOverlays(scope) {
    [].forEach.call(scope.querySelectorAll('.gl-panel, .gl-sheet, .gl-popover'), function (el) { if (!el.classList.contains('is-open')) el.setAttribute('inert', ''); });
    [].forEach.call(scope.querySelectorAll('[data-gl-open]'), function (t) {
      if (t.__gl) return; t.__gl = true;
      t.setAttribute('aria-expanded', 'false');
      t.addEventListener('click', function (e) { e.stopPropagation(); var el = document.querySelector(t.getAttribute('data-gl-open')); if (el) el.classList.contains('is-open') ? close(el) : open(el); });
    });
    [].forEach.call(scope.querySelectorAll('[data-gl-close]'), function (b) {
      if (b.__gl) return; b.__gl = true;
      b.addEventListener('click', function () { close(b.closest('.gl-panel, .gl-sheet, .gl-popover')); });
    });
  }

  // ---- 4. mobile menu and pointer light ------------------------------------------------------------------------------
  function initMenu(scope) {
    [].forEach.call(scope.querySelectorAll('.gl-menu-toggle'), function (b) {
      if (b.__gl) return; b.__gl = true;
      var nav = document.getElementById(b.getAttribute('aria-controls')) || (b.closest('.gl-header') || document).querySelector('.gl-nav');
      b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', function (e) { e.stopPropagation(); var on = nav.hasAttribute('data-open'); on ? nav.removeAttribute('data-open') : nav.setAttribute('data-open', ''); b.setAttribute('aria-expanded', String(!on)); });
      nav.addEventListener('click', function (e) { if (e.target.closest('a')) { nav.removeAttribute('data-open'); b.setAttribute('aria-expanded', 'false'); } });
    });
  }
  function initLight(scope) {
    [].forEach.call(scope.querySelectorAll('.gl-cta'), function (c) {
      if (c.__gl) return; c.__gl = true;
      c.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    });
    [].forEach.call(scope.querySelectorAll('[data-gl-sheen]'), function (s) {     // optional: the pearly rainbow follows the pointer
      if (s.__glsheen) return; s.__glsheen = true;
      var raf = 0;
      s.addEventListener('pointermove', function (e) { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; var r = s.getBoundingClientRect(); s.style.setProperty('--gx', String(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)))); }); });
    });
  }

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openEls.length) close(openEls[openEls.length - 1]); });
  document.addEventListener('click', function (e) {                // click outside closes popovers and panels
    openEls.slice().forEach(function (el) { if ((el.classList.contains('gl-popover') || el.classList.contains('gl-panel')) && !el.contains(e.target)) close(el); });
    var nav = document.querySelector('.gl-nav[data-open]'); if (nav && !nav.contains(e.target)) { nav.removeAttribute('data-open'); var mb = document.querySelector('.gl-menu-toggle'); if (mb) mb.setAttribute('aria-expanded', 'false'); }
  });

  function init(scope) {
    scope = scope || document;
    if (!ready) {
      ready = true;
      if (mq) { mq.addEventListener ? mq.addEventListener('change', function () { if (!read()) applyTheme(); }) : mq.addListener(function () { if (!read()) applyTheme(); }); }
      document.addEventListener('click', function (e) { var t = e.target.closest('[data-gl-theme-toggle]'); if (t) cycleTheme(); });
    }
    applyTheme();
    [].forEach.call(scope.querySelectorAll('[data-gl-seg]'), initSeg);
    initOverlays(scope); initMenu(scope); initLight(scope);
  }

  global.Glass = { init: init, setTheme: setTheme, open: open, close: close };
  var tag = document.currentScript;
  if (!tag || !tag.hasAttribute('data-gl-manual')) { document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', function () { init(); }) : init(); }
})(window);
