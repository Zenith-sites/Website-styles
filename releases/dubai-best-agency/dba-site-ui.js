/*
 * site-ui.js — shared UI chrome for the redesigned sites (no dependencies, no markup changes needed)
 *
 *  1. Scroll-spy   marks the header link of the section on screen: aria-current="location" + data-active
 *  2. Section dots a slim, fixed progress navigator on the right edge (desktop/tablet): one dot per
 *                  section, label on hover/focus, click glides there (handled by section-glide.js)
 *  3. Halo pointer a small dot + a trailing ring that blooms over links/buttons and shows a label
 *                  ("View") over cards. Fine pointers only, never on touch, off under
 *                  prefers-reduced-motion, switched off while a <dialog> is open (the native cursor
 *                  returns), native cursor kept over inputs/selects.
 *
 * Config (optional, BEFORE the script):
 *   window.SITE_UI = {
 *     sections: 'main > section',           // what the dots / spy treat as sections
 *     nav:      'header a[href*="#"]',      // header links to mark
 *     labels:   ['Home', 'Properties'],     // dot labels by section index (fallback: first heading)
 *     cursor: true, dots: true, spy: true,
 *     cursorLabels: { '.dba-property': 'View' }   // selector -> label shown inside the halo
 *   };
 * Colours: CSS variables --ui-fg (halo/dots on dark+light via difference blend, default #fff),
 * --ui-label-bg, --ui-label-fg. Remove the <script> to remove everything.
 */
(function () {
  'use strict';
  if (window.__siteUI) return;
  var cfg = window.SITE_UI || {};
  var SECTIONS = cfg.sections || 'main > section';
  var NAV = cfg.nav || 'header a[href*="#"]';
  var LABELS = cfg.labels || [];
  var CURSOR_LABELS = cfg.cursorLabels || {};
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var finePointer = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : { matches: false };

  var css = '' +
    '.ui-dots{position:fixed;right:18px;top:50%;transform:translateY(-50%);z-index:30;margin:0;padding:0;mix-blend-mode:difference;color:var(--ui-fg,#fff)}' +
    '.ui-dots ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}' +
    '.ui-dots a{position:relative;display:flex;align-items:center;justify-content:flex-end;width:28px;height:22px;text-decoration:none;color:inherit}' +
    '.ui-dots a::before{content:"";width:6px;height:6px;border-radius:99px;background:currentColor;opacity:.45;transition:width .35s cubic-bezier(.7,0,.2,1),opacity .25s,height .35s}' +
    '.ui-dots a[aria-current="true"]::before{width:6px;height:22px;opacity:1}' +
    '.ui-dots a:hover::before,.ui-dots a:focus-visible::before{opacity:1}' +
    '.ui-dots a span{position:absolute;right:20px;white-space:nowrap;font:600 12px/1 system-ui,sans-serif;letter-spacing:.04em;opacity:0;transform:translateX(6px);transition:opacity .25s,transform .35s cubic-bezier(.7,0,.2,1);pointer-events:none}' +
    '.ui-dots a:hover span,.ui-dots a:focus-visible span{opacity:1;transform:none}' +
    '@media (max-width:700px){.ui-dots{display:none}}' +
    'html:has(dialog[open]) .ui-dots{display:none}' +
    '.ui-halo{position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:2147483000;opacity:0;transition:opacity .25s;mix-blend-mode:difference}' +
    '.ui-halo.on{opacity:1}' +
    '.ui-halo .d,.ui-halo .r{position:absolute;left:0;top:0;will-change:transform}' +
    '.ui-halo .d i{display:block;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:99px;background:var(--ui-fg,#fff);transition:transform .25s cubic-bezier(.7,0,.2,1)}' +
    '.ui-halo .r i{display:flex;align-items:center;justify-content:center;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:99px;border:1.5px solid var(--ui-fg,#fff);' +
    'transition:transform .45s cubic-bezier(.2,.9,.2,1),background-color .3s,border-color .3s,width .3s,height .3s,margin .3s}' +
    '.ui-halo .r b{font:600 12px/1 system-ui,sans-serif;letter-spacing:.06em;color:var(--ui-label-fg,#fff);opacity:0;transform:scale(.6);transition:opacity .2s,transform .35s cubic-bezier(.2,.9,.2,1)}' +
    '.ui-halo.link .r i{transform:scale(1.45);background:rgba(255,255,255,.14);border-width:1px}' +
    '.ui-halo.link .d i{transform:scale(0)}' +
    '.ui-halo.label .r i{width:76px;height:76px;margin:-38px 0 0 -38px;transform:none;background:var(--ui-label-bg,#0b2434);border-color:transparent}' +
    '.ui-halo.label{mix-blend-mode:normal}' +
    '.ui-halo.label .d i{transform:scale(0)}' +
    '.ui-halo.label .r b{opacity:1;transform:none}' +
    '.ui-halo.down .r i{transform:scale(.8)}' +
    '.ui-halo.link.down .r i{transform:scale(1.3)}' +
    '.ui-halo.hide{opacity:0!important}' +
    'html.ui-cursor-on,html.ui-cursor-on *{cursor:none!important}' +
    'html.ui-cursor-on :is(input,textarea,select,[contenteditable="true"]){cursor:auto!important}';

  var style = document.createElement('style');
  style.setAttribute('data-site-ui', '');
  style.textContent = css;
  document.head.appendChild(style);

  function slug(t) { return String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function headerBottom() {
    var h = document.querySelector('header');
    if (!h) return 0;
    var p = getComputedStyle(h).position;
    return (p === 'sticky' || p === 'fixed') ? Math.max(0, h.getBoundingClientRect().bottom) : 0;
  }

  /* ---------- sections, ids, dots, scroll-spy ---------- */
  var secs = [], dots = null, links = [];
  function init() {
    secs = Array.prototype.slice.call(document.querySelectorAll(SECTIONS));
    if (!secs.length) return;
    secs.forEach(function (s, i) {
      var label = LABELS[i];
      if (!label) { var hd = s.querySelector('h1,h2,h3'); label = hd ? hd.textContent.trim().slice(0, 28) : 'Section ' + (i + 1); }
      s.__uiLabel = label;
      if (!s.id) { var id = slug(label) || 'section-' + (i + 1); if (!document.getElementById(id)) s.id = id; }
    });
    if (cfg.dots !== false) {
      dots = document.createElement('nav');
      dots.className = 'ui-dots';
      dots.setAttribute('aria-label', 'Page sections');
      var ul = document.createElement('ul');
      secs.forEach(function (s) {
        if (!s.id) return;
        var li = document.createElement('li'), a = document.createElement('a'), sp = document.createElement('span');
        a.href = '#' + s.id; a.setAttribute('aria-label', s.__uiLabel); sp.textContent = s.__uiLabel; sp.setAttribute('aria-hidden', 'true');
        a.appendChild(sp); li.appendChild(a); ul.appendChild(li);
      });
      dots.appendChild(ul);
      document.body.appendChild(dots);
    }
    if (cfg.spy !== false) links = Array.prototype.slice.call(document.querySelectorAll(NAV));
    update();
  }

  var raf = 0;
  function schedule() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; update(); }); }
  function update() {
    if (!secs.length) return;
    var off = headerBottom(), vh = window.innerHeight, best = 0, bestV = -1;
    secs.forEach(function (s, i) {
      var r = s.getBoundingClientRect();
      var v = Math.min(r.bottom, vh) - Math.max(r.top, off);
      if (v > bestV) { bestV = v; best = i; }
    });
    // at the very bottom the last section wins even when the footer shares the screen
    if (window.pageYOffset + vh >= document.documentElement.scrollHeight - 2) best = secs.length - 1;
    var act = secs[best];
    document.documentElement.setAttribute('data-ui-section', act.id || String(best));
    if (dots) Array.prototype.forEach.call(dots.querySelectorAll('a'), function (a) {
      var on = a.getAttribute('href') === '#' + act.id;
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    links.forEach(function (a) {
      var id = a.hash && a.hash.length > 1 && decodeURIComponent(a.hash.slice(1)), t = id && document.getElementById(id);
      var on = !!t && act.contains(t);
      if (on) { a.setAttribute('aria-current', 'location'); a.setAttribute('data-active', 'true'); }
      else { if (a.getAttribute('aria-current') === 'location') a.removeAttribute('aria-current'); a.removeAttribute('data-active'); }
    });
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);

  /* ---------- halo pointer ---------- */
  function halo() {
    if (cfg.cursor === false || reduce.matches || !finePointer.matches) return;
    var el = document.createElement('div');
    el.className = 'ui-halo';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="d"><i></i></div><div class="r"><i><b></b></i></div>';
    document.body.appendChild(el);
    var dot = el.querySelector('.d'), ring = el.querySelector('.r'), lab = el.querySelector('b');
    var mx = -100, my = -100, rx = -100, ry = -100, started = false, loop = 0;
    var INTERACTIVE = 'a[href],button:not([disabled]),[role="button"],summary,label[for],select,[data-cursor]';
    var TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),textarea,[contenteditable="true"]';
    var html = document.documentElement;

    function dialogOpen() { return !!document.querySelector('dialog[open]'); }
    function sync() {
      var off = dialogOpen();
      el.classList.toggle('hide', off);
      html.classList.toggle('ui-cursor-on', started && !off);
    }
    function tick() {
      rx += (mx - rx) * 0.2; ry += (my - ry) * 0.2;
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      loop = (Math.abs(mx - rx) > 0.1 || Math.abs(my - ry) > 0.1) ? requestAnimationFrame(tick) : 0;
    }
    function state(t) {
      var text = t.closest && t.closest(TEXT);
      var label = '', hit = null;
      for (var sel in CURSOR_LABELS) { if (t.closest && t.closest(sel)) { label = CURSOR_LABELS[sel]; hit = sel; break; } }
      var dl = t.closest && t.closest('[data-cursor]');
      if (dl) label = dl.getAttribute('data-cursor');
      var link = !!(t.closest && t.closest(INTERACTIVE));
      el.classList.toggle('hide', !!text || dialogOpen());
      el.classList.toggle('label', !!label);
      el.classList.toggle('link', link && !label);
      if (label) lab.textContent = label;
    }
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (!started) { started = true; rx = mx = e.clientX; ry = my = e.clientY; el.classList.add('on'); }
      mx = e.clientX; my = e.clientY;
      sync();
      state(e.target instanceof Element ? e.target : document.body);
      if (!loop) loop = requestAnimationFrame(tick);
    }, { passive: true });
    window.addEventListener('pointerdown', function () { el.classList.add('down'); });
    window.addEventListener('pointerup', function () { el.classList.remove('down'); });
    document.addEventListener('pointerleave', function () { el.classList.remove('on'); });
    document.addEventListener('pointerenter', function () { if (started) el.classList.add('on'); });
    new MutationObserver(sync).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  }

  function start() { init(); halo(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.__siteUI = { update: update, refresh: init };
})();
