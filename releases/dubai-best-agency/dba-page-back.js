/*! page-back.js - a plain round "Back" button for inner pages (join, register, visit ...).
 *  Optional and standalone: no dependency on site-ui.js. One <script defer src=".../page-back.js"></script> in the site layout.
 *  What it does: puts a 40px glass circle with a chevron at the start of <main> (above the first card). Click = browser Back when the
 *  visitor came from this site, otherwise it goes to `home`. It never shows on the home page, never on pages listed in `skip`.
 *  Config (all optional), set BEFORE the script: window.PAGE_BACK = { paths: [/^\/(join|firms\/register|visit)/], mount: 'main', home: '/', label: 'Back', skip: '.zen-landing' }
 *  `paths` = which URLs get the button (default: public inner pages). Text is only the accessible name (aria-label); the circle has no visible text.
 *  Turn it off: remove the <script>. Reduced motion respected. Works in light and dark (uses currentColor + translucent fill).
 */
(function () {
  'use strict';
  if (window.__pageBack) return; window.__pageBack = 1;
  var C = window.PAGE_BACK || {};
  var paths = C.paths || [/^\/(join|firms\/register|visit|apply|browse|firms)(\/|$)/];
  var mount = C.mount || 'main', home = C.home || '/', skip = C.skip || '.zen-landing, .dba-home';
  var rtl = function () { return (document.documentElement.getAttribute('dir') || getComputedStyle(document.documentElement).direction) === 'rtl'; };
  var LABELS = { en: 'Back', ar: 'رجوع', fa: 'بازگشت', ru: 'Назад', ur: 'واپس', zh: '返回' };
  function label() { if (C.label) return C.label; var l = (document.documentElement.lang || 'en').slice(0, 2).toLowerCase(); return LABELS[l] || LABELS.en; }
  function wanted() { return paths.some(function (r) { return r.test(location.pathname); }) && !document.querySelector(skip); }
  var css = document.createElement('style');
  css.textContent =
    '.pb-back{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;margin:0 0 12px;padding:0;border:0;border-radius:50%;cursor:pointer;color:inherit;background:rgba(127,127,127,.14);box-shadow:inset 0 0 0 1px rgba(127,127,127,.38);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transition:translate .25s,background-color .25s,scale .2s}' +
    '.pb-back svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;transition:translate .25s}' +
    '.pb-back[data-rtl] svg{scale:-1 1}' +
    '.pb-back:hover{translate:0 -1px;background:rgba(127,127,127,.24)}.pb-back:hover svg{translate:-2px 0}.pb-back[data-rtl]:hover svg{translate:2px 0}' +
    '.pb-back:active{scale:.94}.pb-back:focus-visible{outline:2px solid currentColor;outline-offset:3px}' +
    '@media (prefers-reduced-motion:reduce){.pb-back,.pb-back svg{transition:none}}' +
    '@media (forced-colors:active){.pb-back{border:1px solid CanvasText}}';
  document.head.appendChild(css);
  var btn = null;
  function make() {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'pb-back';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
    b.addEventListener('click', function () {
      var same = false; try { same = document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) { }
      if (same && history.length > 1) history.back(); else location.href = home;
    });
    return b;
  }
  function ensure() {
    var m = document.querySelector(mount);
    if (!wanted() || !m) { if (btn && btn.parentNode) btn.remove(); return; }
    if (!btn) btn = make();
    btn.setAttribute('aria-label', label()); if (rtl()) btn.setAttribute('data-rtl', ''); else btn.removeAttribute('data-rtl');
    if (m.firstChild !== btn) m.insertBefore(btn, m.firstChild);
  }
  var q = 0; function soon() { if (q) return; q = requestAnimationFrame(function () { q = 0; ensure(); }); }
  ensure(); new MutationObserver(soon).observe(document.body, { childList: true, subtree: true });   // client-side route changes re-render <main>
})();
