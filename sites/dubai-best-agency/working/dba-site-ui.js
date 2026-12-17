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
 *  5. Project map (only when configured) a pin on every card; the map opens in the right-hand column of the card grid
 *                  (right column slides away; a right-hand card first slides left); a bottom sheet on one-column layouts.
 *  6. Guide popup (only when configured) a link opens the linked page's <main> content in a themed <dialog>, with a themed scrollbar.
 *
 *  4. List paging (only when configured) the card list slides to the next/previous page: the old page glides out, the new one
 *                  staggers in from the travel direction; filter/sort changes get a soft rise. WAAPI, no markup changes.
 *
 * Config (optional, BEFORE the script):
 *   window.SITE_UI = {
 *     sections: 'main > section',           // what the dots / spy treat as sections
 *     nav:      'header a[href*="#"]',      // header links to mark
 *     labels:   ['Home', 'Properties'],     // dot labels by section index (fallback: first heading)
 *     cursor: true, dots: true, spy: true,
 *     list: { container: '.dba-cards', item: '.dba-property', pager: '.dba-pages button' },  // omit = no list transition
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
    '.ui-halo.link .d i{transform:scale(.8)}' +                                   /* the centre dot stays (4px) while the ring blooms around it */
    '.ui-halo.label .r i{width:76px;height:76px;margin:-38px 0 0 -38px;transform:none;background:var(--ui-label-bg,#0b2434);border-color:transparent}' +
    '.ui-halo.label{mix-blend-mode:normal}' +
    '.ui-halo.label .d i{transform:scale(0)}' +
    '.ui-halo.label .r b{opacity:1;transform:none}' +
    '.ui-halo.label.long .r i{width:96px;height:96px;margin:-48px 0 0 -48px}' +        /* longer labels ("View on map") wrap on two lines */
    '.ui-halo.label.long .r b{max-width:62px;text-align:center;line-height:1.18;letter-spacing:.03em}' +
    '.ui-halo.label.pin .r i{background:var(--ui-pin-bg,#0a7d74)}' +
    '.ui-halo.down .r i{transform:scale(.8)}' +
    '.ui-halo.link.down .r i{transform:scale(1.3)}' +
    '.ui-halo.hide{opacity:0!important}' +
    'html.ui-cursor-on,html.ui-cursor-on *{cursor:none!important}' +
    'html.ui-cursor-on :is(input,textarea,select,[contenteditable="true"]){cursor:auto!important}';

  var css2 = [
    /* ---- 5. map pins + sliding map column ---- */
    '.ui-map-layer{position:absolute;z-index:6;pointer-events:none;transition:opacity .25s}',
    '.ui-map-layer.wait .ui-pin{opacity:0;pointer-events:none}',
    '.ui-pin{position:absolute;display:grid;place-items:center;width:24px;height:24px;min-width:0;min-height:0;margin:0;padding:0;border-radius:50%;pointer-events:auto;cursor:pointer;',
    'color:var(--ui-pin-fg,#fff)!important;background:var(--ui-pin-bg,#0a7d74);border:2px solid var(--ui-pin-rim,rgba(255,255,255,.92));box-shadow:0 6px 16px rgba(5,20,30,.32);',
    'transition:translate .4s cubic-bezier(.2,.9,.2,1),scale .25s cubic-bezier(.2,.9,.2,1),opacity .3s,background-color .2s,box-shadow .2s}',
    '.ui-pin::before{content:"";position:absolute;inset:-9px}',
    '.ui-pin svg{width:13px;height:13px;fill:none!important;stroke:currentColor!important;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}',
    '.ui-pin.lift{translate:0 -4px}',
    '.ui-pin:hover,.ui-pin:focus-visible{scale:1.12;box-shadow:0 10px 22px rgba(5,20,30,.4)}',
    '.ui-pin:focus-visible{outline:2px solid var(--ui-pin-bg,#0a7d74);outline-offset:3px}',
    '.ui-pin[aria-pressed="true"]{background:var(--ui-pin-on,#e1b24a);color:var(--ui-pin-on-fg,#0b2434)!important}',
    '.ui-pin::after{content:"";position:absolute;inset:-2px;border-radius:50%;border:2px solid var(--ui-pin-bg,#0a7d74);opacity:0;pointer-events:none}',
    '.ui-pin:hover::after{animation:ui-ping 1.1s cubic-bezier(.2,.7,.2,1) infinite}',
    '@keyframes ui-ping{from{opacity:.7;transform:scale(1)}to{opacity:0;transform:scale(1.9)}}',
    '@media (max-width:700px){.ui-pin{width:28px;height:28px;min-height:0}.ui-pin svg{width:15px;height:15px}}',
    '.ui-map{position:absolute;display:flex;flex-direction:column;overflow:hidden;pointer-events:auto;box-sizing:border-box;',
    'color:var(--ui-sheet-fg,#112e3e);background:var(--ui-sheet-bg,#fff);border:1px solid var(--ui-sheet-line,rgba(17,46,62,.14));border-radius:var(--ui-radius,12px);box-shadow:var(--ui-sheet-shadow,0 24px 60px rgba(16,44,57,.22))}',
    '.ui-map-head{display:flex;align-items:center;gap:12px;padding:14px 16px 12px 18px;border-bottom:1px solid var(--ui-sheet-line,rgba(17,46,62,.14))}',
    '.ui-map-head>div{flex:1 1 auto;min-width:0}',
    '.ui-map-kicker{display:block;font:700 11px/1 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--ui-accent,#a8802d);margin:0 0 5px}',
    '.ui-map-title{margin:0;font:var(--ui-title-font,700 20px/1.15 Georgia,serif);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ui-map-sub{margin:3px 0 0;font:500 13px/1.3 system-ui,sans-serif;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ui-x{flex:0 0 auto;display:grid;place-items:center;width:36px;height:36px;min-width:0;min-height:0;border-radius:50%;border:1px solid var(--ui-sheet-line,rgba(17,46,62,.2));background:transparent;color:inherit;cursor:pointer;padding:0;transition:background-color .2s,transform .3s}',
    '.ui-x:hover{background:var(--ui-hover,rgba(17,46,62,.08));transform:rotate(90deg)}',
    '.ui-x:focus-visible{outline:2px solid var(--ui-accent,#a8802d);outline-offset:2px}',
    '.ui-x svg{width:16px;height:16px;stroke:currentColor;stroke-width:2.2;fill:none;stroke-linecap:round}',
    '.ui-map-body{position:relative;flex:1 1 0;min-height:0;overflow:hidden;background:var(--ui-map-bg,#dfe9e8)}',
    '.ui-map-grid{position:absolute;inset:0;background:linear-gradient(var(--ui-map-line,rgba(17,46,62,.1)) 1px,transparent 1px) 0 0/44px 44px,linear-gradient(90deg,var(--ui-map-line,rgba(17,46,62,.1)) 1px,transparent 1px) 0 0/44px 44px,radial-gradient(60% 60% at 50% 50%,var(--ui-map-glow,rgba(255,255,255,.6)),transparent)}',
    '.ui-map-body iframe{position:absolute;inset:0;width:100%;height:100%;border:0;opacity:0;transition:opacity .6s .15s;filter:var(--ui-map-filter,none)}',
    '.ui-map-body iframe.on{opacity:1}',
    '.ui-map-note{position:absolute;left:12px;right:12px;bottom:10px;margin:0;padding:7px 10px;border-radius:8px;font:500 12px/1.3 system-ui,sans-serif;text-align:center;background:var(--ui-sheet-bg,#fff);border:1px solid var(--ui-sheet-line,rgba(17,46,62,.14));opacity:.92}',
    '.ui-map-mark{position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none}',
    '.ui-map-mark i{position:absolute;left:-23px;top:-52px;width:46px;height:52px;display:block;filter:drop-shadow(0 6px 8px rgba(5,20,30,.4));animation:ui-drop .7s .3s cubic-bezier(.2,1.3,.4,1) backwards}',
    '.ui-map-mark i svg{width:46px;height:52px;fill:var(--ui-pin-bg,#0a7d74);stroke:#fff;stroke-width:1.4}',
    '.ui-map-mark b{position:absolute;left:-26px;top:-26px;width:52px;height:52px;border-radius:50%;border:2px solid var(--ui-pin-bg,#0a7d74);opacity:0;animation:ui-ping 2.2s 1s cubic-bezier(.2,.7,.2,1) infinite}',
    '@keyframes ui-drop{from{transform:translateY(-34px);opacity:0}to{transform:none;opacity:1}}',
    '.ui-map-foot{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;padding:11px 16px 13px 18px;border-top:1px solid var(--ui-sheet-line,rgba(17,46,62,.14));font:500 12.5px/1.3 system-ui,sans-serif}',
    '.ui-map-foot .ui-coord{flex:1 1 auto;opacity:.7;font-variant-numeric:tabular-nums}',
    '.ui-map-foot a,.ui-map-foot button{color:inherit;font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px;background:none;border:0;padding:0;cursor:pointer}',
    '.ui-map-foot a:hover,.ui-map-foot button:hover{color:var(--ui-accent,#a8802d)}',
    '.ui-map-scrim{position:fixed;inset:0;z-index:2147482000;background:rgba(5,15,25,.46)}',
    '.ui-map.sheet{position:fixed;left:0;right:0;bottom:0;top:auto;width:auto;height:min(74svh,600px);z-index:2147482100;border-radius:20px 20px 0 0;border-bottom:0}',
    '.ui-map.sheet::before{content:"";position:absolute;left:50%;top:6px;width:38px;height:4px;margin-left:-19px;border-radius:9px;background:var(--ui-sheet-line,rgba(17,46,62,.3));z-index:2}',
    '.ui-map.sheet .ui-map-head{padding-top:20px}',
    '[data-ui-selected]{outline:3px solid var(--ui-pin-on,#e1b24a);outline-offset:-3px}',
    /* ---- 6. guide popup (<dialog>) ---- */
    'dialog.ui-guide{margin:auto;padding:0;border:1px solid var(--ui-sheet-line,rgba(17,46,62,.14));border-radius:var(--ui-radius,14px);width:min(94vw,880px);max-width:none;height:min(88svh,780px);max-height:none;',
    'color:var(--ui-sheet-fg,#112e3e);background:var(--ui-sheet-bg,#fff);box-shadow:var(--ui-sheet-shadow,0 30px 80px rgba(5,20,30,.4));overflow:hidden;flex-direction:column}',
    'dialog.ui-guide[open]{display:flex;animation:ui-pop .42s cubic-bezier(.2,.9,.2,1)}',
    'dialog.ui-guide::backdrop{background:rgba(5,15,25,.55);animation:ui-fade .3s}',
    '@keyframes ui-pop{from{opacity:0;transform:translateY(18px) scale(.975)}to{opacity:1;transform:none}}',
    '@keyframes ui-fade{from{opacity:0}to{opacity:1}}',
    '.ui-guide-bar{flex:0 0 auto;display:flex;align-items:center;gap:12px;padding:14px 16px 12px 24px;border-bottom:1px solid var(--ui-sheet-line,rgba(17,46,62,.14))}',
    '.ui-guide-bar>span{flex:1 1 auto;font:700 12px/1 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--ui-accent,#a8802d)}',
    '.ui-guide-body{flex:1 1 0;min-height:0;overflow:auto;overscroll-behavior:contain;padding:22px 28px 28px;outline:0}',
    '.ui-guide-foot{flex:0 0 auto;padding:11px 24px 13px;border-top:1px solid var(--ui-sheet-line,rgba(17,46,62,.14));font:500 12.5px/1.3 system-ui,sans-serif;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}',
    '.ui-guide-foot a{color:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px}',
    '.ui-guide-wait{display:flex;align-items:center;gap:12px;padding:30px 4px;font:600 14px/1.3 system-ui,sans-serif;opacity:.8}',
    '.ui-guide-wait i{width:18px;height:18px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:ui-spin .8s linear infinite}',
    '@keyframes ui-spin{to{transform:rotate(360deg)}}',
    '.ui-guide-table{overflow-x:auto;max-width:100%}',
    /* themed scrollbars (also used by the site's other scrolling panels) */
    '.ui-map-body,.ui-guide-body{scrollbar-width:thin;scrollbar-color:var(--ui-thumb,#8fb0ad) var(--ui-track,transparent)}',
    '@supports not (scrollbar-color:auto){.ui-guide-body::-webkit-scrollbar{width:10px}.ui-guide-body::-webkit-scrollbar-track{background:var(--ui-track,transparent)}.ui-guide-body::-webkit-scrollbar-thumb{background:var(--ui-thumb,#8fb0ad);border-radius:9px;border:2px solid transparent;background-clip:padding-box}}',
    '@media (prefers-reduced-motion:reduce){.ui-pin,.ui-x,.ui-map-body iframe{transition:none}.ui-pin::after,.ui-map-mark b{animation:none}dialog.ui-guide[open],dialog.ui-guide::backdrop,.ui-map-mark i{animation:none}}'
  ].join('');

  var style = document.createElement('style');
  style.setAttribute('data-site-ui', '');
  style.textContent = css + css2;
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
      // over an embedded map the iframe swallows pointer events, so the halo steps aside and the native cursor takes over
      var native = !!(t.closest && t.closest('iframe,[data-ui-native]'));
      el.classList.toggle('hide', !!text || native || dialogOpen());
      el.classList.toggle('label', !!label);
      el.classList.toggle('long', !!label && label.length > 6);
      el.classList.toggle('pin', !!(t.closest && t.closest('[data-ui-pin]')));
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

  /* ---- 4. List paging transition ------------------------------------------------------------------------------ */
  function listTransition() {
    var L = cfg.list;
    if (!L || !L.container || !window.Element || !Element.prototype.animate) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var ITEM = L.item || ':scope > *', PAGER = L.pager || '.dba-pages button';
    var pending = null, lastInteract = 0, raf = 0, obs = null, watched = null;
    function box() { return document.querySelector(L.container); }

    function currentPage(btn) {
      var nav = btn.closest('nav') || document, cur = nav.querySelector('[aria-current="page"]');
      var n = cur ? parseInt(cur.textContent, 10) : NaN;
      return isNaN(n) ? 1 : n;
    }
    function direction(btn) {                       // +1 forward, -1 back, 0 unknown
      var lab = (btn.getAttribute('aria-label') || btn.textContent || '').toLowerCase();
      if (/next/.test(lab)) return 1;
      if (/prev|back/.test(lab)) return -1;
      var m = lab.match(/(\d+)/);
      if (m) { var d = parseInt(m[1], 10) - currentPage(btn); return d > 0 ? 1 : d < 0 ? -1 : 0; }
      return 0;
    }

    // Capture phase = runs before the app's own click handler re-renders the list, so we can still photograph the old page.
    document.addEventListener('click', function (e) {
      lastInteract = Date.now();
      var b = e.target instanceof Element ? e.target.closest(PAGER) : null;
      var c = box();
      if (!b || b.disabled || !c || reduce.matches) return;
      var d = direction(b);
      if (!d) return;
      var ghost = c.cloneNode(true);
      ghost.removeAttribute('id'); ghost.setAttribute('aria-hidden', 'true'); ghost.setAttribute('inert', '');
      ghost.classList.add('ui-ghost');
      pending = { dir: d, ghost: ghost, at: Date.now() };
    }, true);
    ['input', 'change', 'keydown', 'pointerdown'].forEach(function (t) { document.addEventListener(t, function () { lastInteract = Date.now(); }, true); });

    function run() {
      raf = 0;
      var c = box(); if (!c) return;
      var user = Date.now() - lastInteract < 1500;          // ignore the first render / hydration
      var p = pending && Date.now() - pending.at < 1500 ? pending : null; pending = null;
      if (!user || reduce.matches) return;
      var items = Array.prototype.slice.call(ITEM.indexOf(':scope') === 0 ? c.children : c.querySelectorAll(ITEM));
      var dir = p ? p.dir : 0, ease = 'cubic-bezier(.2,.8,.2,1)';
      if (p) {
        var g = p.ghost, r0 = c.getBoundingClientRect();
        g.style.cssText += ';position:absolute;grid-area:auto;margin:0;left:0;top:0;width:' + r0.width + 'px;height:' + r0.height + 'px;pointer-events:none;z-index:2';
        c.parentNode.insertBefore(g, c.nextSibling);
        var r1 = g.getBoundingClientRect();
        g.style.left = (r0.left - r1.left) + 'px'; g.style.top = (r0.top - r1.top) + 'px';
        var out = g.animate([{ opacity: 1, transform: 'none', offset: 0 }, { opacity: 0, offset: .65 }, { opacity: 0, transform: 'translateX(' + (-dir * 64) + 'px) scale(.985)', offset: 1 }], { duration: 300, easing: 'cubic-bezier(.4,0,.8,.5)', fill: 'forwards' });
        out.onfinish = out.oncancel = function () { if (g.parentNode) g.parentNode.removeChild(g); };
      }
      items.forEach(function (el, i) {
        var from = dir ? 'translateX(' + (dir * 72) + 'px) scale(.97)' : 'translateY(18px)';
        el.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }], { duration: dir ? 600 : 480, delay: (dir ? 170 : 0) + Math.min(i, 8) * 50, easing: ease, fill: 'backwards' });
      });
    }
    function schedule() { if (!raf) raf = requestAnimationFrame(run); }
    function watch() {
      var c = box();
      if (!c || c === watched) return;
      if (obs) obs.disconnect();
      watched = c; obs = new MutationObserver(schedule); obs.observe(c, { childList: true });
    }
    watch();
    // the list container itself may be re-created by the app: re-attach when the DOM around it changes
    new MutationObserver(function () { watch(); }).observe(document.body, { childList: true, subtree: true });
  }

  /* ---- 5. Project map: a pin per card, the map opens in the RIGHT column of the card grid ------------------------------
     Pins are real <button>s in an overlay layer next to the card list (never inside the cards, which are <button>s managed by the app).
     Click -> the right column slides out, the map slides in. A card that sits in the right column first slides to the left column.
     One-column layouts (phones) get a bottom sheet instead. Config: window.SITE_UI.map = {
       container, item, photo, name, project, area,
       locations: { 'Project name': [lat, lng, 'Label'] }   // per project (matched on the card's project / name text)
       areas:     { 'Dubai South': [lat, lng] }              // fallback per area
       span: 0.03,                                           // map width in degrees of longitude (zoom)
       labels: { open: 'Show {name} on map', title: 'Project location' } } */
  function mapFeature() {
    var M = cfg.map;
    if (!M || !M.container || !window.Element || !Element.prototype.animate) return;
    var ITEM = M.item || ':scope > *', PHOTO = M.photo || '.dba-photo', NAME = M.name || '.dba-list-name', PROJ = M.project || '.dba-project', AREA = M.area || '.dba-area';
    var L = M.labels || {}, ICONSEL = M.icon || (M.area || '.dba-area') + ' svg';
    function pinSize() { return window.innerWidth > 700 ? 24 : 28; }
    var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
    var SOLID = '<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M12 1C6 1 1.5 5.4 1.5 11c0 7.4 10.5 16 10.5 16s10.5-8.6 10.5-16C22.5 5.4 18 1 12 1Z"/><circle cx="12" cy="11" r="4" fill="#fff" stroke="none"/></svg>';
    var CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
    var root = document.querySelector(M.root || cfg.root || 'body') || document.body;
    var layer = document.createElement('div'); layer.className = 'ui-map-layer wait'; layer.setAttribute('data-ui-layer', '');
    var panel = null, scrim = null, pins = [], anims = [], faded = [], sel = null, selPin = null, mode = '', busy = false, hideTimer = 0, lastW = window.innerWidth, openPin = null;
    var rafPlace = 0, probeSeq = 0;

    function norm(o) { var r = {}; for (var k in (o || {})) r[k.toLowerCase().trim()] = o[k]; return r; }
    var LOC = norm(M.locations), AREAS = norm(M.areas);
    function box() { return document.querySelector(M.container); }
    function itemsOf(c) { return Array.prototype.slice.call(ITEM.indexOf(':scope') === 0 ? c.children : c.querySelectorAll(ITEM)); }
    function txt(el, sel) { var e = el.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }
    function pick(map, text) {
      text = text.toLowerCase(); if (!text) return null;
      if (map[text]) return map[text];
      for (var k in map) if (text.indexOf(k) > -1 || k.indexOf(text) > -1) return map[k];
      return null;
    }
    function locate(item) {
      var v = pick(LOC, txt(item, PROJ)) || pick(LOC, txt(item, NAME)) || pick(AREAS, txt(item, AREA));
      if (!v) return null;
      return Array.isArray(v) ? { lat: v[0], lng: v[1], label: v[2] || '' } : v;
    }
    function titleOf(item) { return txt(item, PROJ) || txt(item, NAME); }

    function parent() { var c = box(); return c && c.parentNode; }
    function attach() {
      var c = box(); if (!c) return false;
      var p = c.parentNode;
      if (layer.parentNode !== p) { if (getComputedStyle(p).position === 'static') p.style.position = 'relative'; p.appendChild(layer); }
      return true;
    }
    function place() {
      var c = box(); if (!c || !attach()) return;
      var pr = layer.parentNode.getBoundingClientRect(), cr = c.getBoundingClientRect(), p = layer.parentNode;
      layer.style.left = (cr.left - pr.left - p.clientLeft) + 'px'; layer.style.top = (cr.top - pr.top - p.clientTop) + 'px';
      layer.style.width = cr.width + 'px'; layer.style.height = cr.height + 'px';
      var lr = layer.getBoundingClientRect(), PIN = pinSize(), used = [];
      itemsOf(c).forEach(function (item) {
        var rec = null; for (var i = 0; i < pins.length; i++) if (pins[i].item === item) rec = pins[i];
        var loc = locate(item);
        if (!loc) { if (rec) rec.btn.hidden = true; return; }
        if (!rec) { rec = makePin(item); pins.push(rec); layer.appendChild(rec.btn); }
        rec.loc = loc; rec.btn.hidden = false; used.push(rec);
        var ic = item.querySelector(ICONSEL) || item.querySelector(AREA) || item, r = ic.getBoundingClientRect();
        rec.btn.style.left = (r.left + r.width / 2 - lr.left - PIN / 2) + 'px'; rec.btn.style.top = (r.top + r.height / 2 - lr.top - PIN / 2) + 'px';
        var name = titleOf(item);
        rec.btn.setAttribute('aria-label', (L.open || 'Show {name} on map').replace('{name}', name));
        var hidden = faded.indexOf(item) > -1;
        rec.btn.style.visibility = hidden ? 'hidden' : '';
        rec.btn.setAttribute('aria-pressed', item === sel ? 'true' : 'false');
      });
      pins = pins.filter(function (r) { if (used.indexOf(r) > -1 || !r.item.isConnected) { if (!r.item.isConnected) r.btn.remove(); return r.item.isConnected; } return true; });
    }
    function makePin(item) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ui-pin'; b.setAttribute('data-ui-pin', ''); b.setAttribute('data-cursor', L.cursor || 'View on map'); b.innerHTML = ICON;
      var rec = { item: item, btn: b, loc: null };
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggle(rec); });
      b.addEventListener('pointerenter', function () { item.setAttribute('data-ui-hover', ''); b.classList.add('lift'); });
      b.addEventListener('pointerleave', function () { item.removeAttribute('data-ui-hover'); b.classList.remove('lift'); });
      item.addEventListener('pointerenter', function () { b.classList.add('lift'); });
      item.addEventListener('pointerleave', function () { b.classList.remove('lift'); });
      return rec;
    }
    function schedulePlace() { if (!rafPlace) rafPlace = requestAnimationFrame(function () { rafPlace = 0; place(); }); }

    /* the list is re-rendered by the app (filter, sort, page): drop the map, hide pins until the list transition ended */
    var cObs = null, watched = null;
    function onList() {
      if (sel && !sel.isConnected) closeNow();
      layer.classList.add('wait'); clearTimeout(hideTimer);
      hideTimer = setTimeout(function () { place(); layer.classList.remove('wait'); }, 1150);
      schedulePlace();
    }
    function watch() {
      var c = box(); if (!c || c === watched) return;
      if (cObs) cObs.disconnect(); watched = c; cObs = new MutationObserver(onList); cObs.observe(c, { childList: true });
      if (window.ResizeObserver) new ResizeObserver(schedulePlace).observe(c);
      place(); setTimeout(function () { place(); layer.classList.remove('wait'); }, 400);
    }
    watch();
    new MutationObserver(function () { watch(); }).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', function () {
      if (sel && window.innerWidth !== lastW) closeNow();
      lastW = window.innerWidth; schedulePlace();
    });
    window.addEventListener('load', schedulePlace);

    /* ---- panel ---- */
    function build() {
      if (panel) return panel;
      panel = document.createElement('section'); panel.className = 'ui-map'; panel.setAttribute('role', 'region'); panel.setAttribute('data-ui-native', '');
      panel.innerHTML = '<div class="ui-map-head"><div><span class="ui-map-kicker"></span><h3 class="ui-map-title"></h3><p class="ui-map-sub"></p></div>' +
        '<button type="button" class="ui-x" aria-label="Close map">' + CLOSE + '</button></div>' +
        '<div class="ui-map-body"><div class="ui-map-grid"></div><iframe title="Map" loading="lazy" referrerpolicy="no-referrer"></iframe><p class="ui-map-note" hidden>Live map unavailable right now – use “Google Maps” below.</p><div class="ui-map-mark"><b></b><i>' + SOLID + '</i></div></div>' +
        '<div class="ui-map-foot"><span class="ui-coord"></span><button type="button" class="ui-details">' + (L.details || 'Project details') + '</button><a class="ui-gm" target="_blank" rel="noopener">Google Maps ↗</a></div>';
      panel.querySelector('.ui-x').addEventListener('click', function () { closeMap(); });
      panel.querySelector('.ui-details').addEventListener('click', function () { var it = sel; if (it) it.click(); });
      var f = panel.querySelector('iframe');
      f.addEventListener('load', function () { if (f.getAttribute('src')) f.classList.add('on'); });
      return panel;
    }
    function fill(item, loc) {
      var P = build(), name = titleOf(item) || (L.title || 'Project location');
      P.setAttribute('aria-label', name + ' – ' + (L.title || 'location'));
      P.querySelector('.ui-map-kicker').textContent = L.title || 'Project location';
      P.querySelector('.ui-map-title').textContent = name;
      P.querySelector('.ui-map-sub').textContent = [loc.label, txt(item, AREA)].filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' · ');
      var lat = +loc.lat, lng = +loc.lng;
      P.querySelector('.ui-coord').textContent = Math.abs(lat).toFixed(4) + '° ' + (lat >= 0 ? 'N' : 'S') + ', ' + Math.abs(lng).toFixed(4) + '° ' + (lng >= 0 ? 'E' : 'W');
      P.querySelector('.ui-gm').href = 'https://www.google.com/maps/search/?api=1&query=' + lat + ',' + lng;
      var body = P.querySelector('.ui-map-body'), w = body.clientWidth || 440, h = body.clientHeight || 380;
      var dx = (loc.span || M.span || 0.03), dy = dx * (h / w) * Math.cos(lat * Math.PI / 180);
      var f = P.querySelector('iframe'), note = P.querySelector('.ui-map-note'), seq = ++probeSeq;
      f.classList.remove('on'); f.removeAttribute('src'); note.hidden = true;
      var url = 'https://www.openstreetmap.org/export/embed.html?bbox=' + [lng - dx / 2, lat - dy / 2, lng + dx / 2, lat + dy / 2].map(function (n) { return n.toFixed(5); }).join(',') + '&layer=mapnik';
      // only embed the live map when its server is reachable (offline / blocked networks keep the drawn placeholder instead of a browser error page)
      fetch(url, { mode: 'no-cors', cache: 'force-cache' }).then(function () { if (seq === probeSeq && sel) f.src = url; }, function () { if (seq === probeSeq) note.hidden = false; });
    }

    function A(el, kf, opt) {
      var a = el.animate(kf, Object.assign({ duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }, opt || {}));
      anims.push(a); return a;
    }
    function geometry(c, items) {
      var cs = getComputedStyle(c), tr = cs.gridTemplateColumns.split(' ').map(parseFloat).filter(function (n) { return !isNaN(n); });
      var gap = parseFloat(cs.columnGap) || 0;
      return { tracks: tr, gap: gap, w: c.clientWidth, h: c.clientHeight };
    }
    function toggle(rec) {
      if (busy) return;
      if (sel === rec.item) return closeMap();
      if (sel) { swap(rec); return; }
      openMap(rec);
    }
    function swap(rec) {
      sel.removeAttribute('data-ui-selected'); sel = rec.item; sel.setAttribute('data-ui-selected', ''); selPin = rec;
      fill(rec.item, rec.loc);
      panel.querySelector('.ui-map-head').animate([{ opacity: .2, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' });
      place();
    }
    function openMap(rec) {
      var c = box(); if (!c) return;
      var items = itemsOf(c), g = geometry(c, items), item = rec.item;
      var P = build(); sel = item; selPin = rec; openPin = rec.btn; busy = true;
      item.setAttribute('data-ui-selected', '');
      var column = g.tracks.length === 2 && window.innerWidth > 700;
      mode = column ? 'column' : 'sheet';
      anims = []; faded = [];
      if (column) {
        layer.appendChild(P); P.classList.remove('sheet');
        var x2 = g.tracks[0] + g.gap;
        P.style.cssText = 'left:' + x2 + 'px;top:0;width:' + g.tracks[1] + 'px;height:' + g.h + 'px';
        var cr = c.getBoundingClientRect();
        var col = function (it) { return (it.getBoundingClientRect().left - cr.left) > g.tracks[0] / 2 ? 1 : 0; };
        var sc = col(item);
        fill(item, rec.loc);
        var right = items.filter(function (it) { return col(it) === 1; }), left = items.filter(function (it) { return col(it) === 0; });
        var out = sc === 0 ? right : left, outDir = sc === 0 ? 1 : -1;
        out.forEach(function (it, i) {
          A(it, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(' + (outDir * 56) + 'px) scale(.97)' }], { delay: i * 55 });
          it.setAttribute('inert', ''); faded.push(it);
        });
        if (sc === 1) right.forEach(function (it, i) { A(it, [{ transform: 'none' }, { transform: 'translateX(' + (-x2) + 'px)' }], { duration: 680, delay: 120 + i * 40 }); });
        A(P, [{ opacity: 0, transform: 'translateX(70px) scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 640, delay: 160 });
      } else {
        root.appendChild(P); P.classList.add('sheet'); P.style.cssText = '';
        scrim = document.createElement('div'); scrim.className = 'ui-map-scrim'; scrim.addEventListener('click', function () { closeMap(); }); root.appendChild(scrim);
        fill(item, rec.loc);
        A(scrim, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
        A(P, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 520 });
      }
      layer.classList.add('wait'); place();
      Promise.all(anims.map(function (a) { return a.finished.catch(function () {}); })).then(function () { busy = false; layer.classList.remove('wait'); if (sel) { place(); var x = P.querySelector('.ui-x'); x && x.focus({ preventScroll: true }); } });
    }
    function cleanup() {
      anims.forEach(function (a) { try { a.cancel(); } catch (e) {} }); anims = [];
      faded.forEach(function (it) { it.removeAttribute('inert'); }); faded = [];
      if (sel) sel.removeAttribute('data-ui-selected');
      if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
      if (scrim && scrim.parentNode) scrim.parentNode.removeChild(scrim); scrim = null;
      var f = panel && panel.querySelector('iframe'); if (f) { f.removeAttribute('src'); f.classList.remove('on'); }
      sel = null; selPin = null; busy = false; mode = '';
      place();
    }
    function closeNow() { cleanup(); }
    function closeMap() {
      if (!sel || busy) return;
      busy = true; var back = openPin; layer.classList.add('wait');
      var list = anims.slice();
      list.forEach(function (a) { a.playbackRate = 1.6; a.reverse(); });
      Promise.all(list.map(function (a) { return a.finished.catch(function () {}); })).then(function () {
        cleanup(); layer.classList.remove('wait'); if (back && back.isConnected) back.focus({ preventScroll: true });
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sel && !document.querySelector('dialog[open]')) { e.preventDefault(); closeMap(); }
    });
    ['input', 'change'].forEach(function (t) { document.addEventListener(t, function (e) { if (sel && e.target.closest && !e.target.closest('.ui-map')) closeNow(); }, true); });
    window.__siteUIMap = { close: closeMap, place: place };
  }

  /* ---- 6. Guide popup: a link opens its page's content inside a themed <dialog> ----------------------------------
     window.SITE_UI.guide = { link: 'a.dba-guide-link', root: '.dba-home', select: 'main', drop: ['header','footer','.rg-check'], html: '<snapshot>' (optional, otherwise fetched same-origin),
       title: 'How rankings are calculated', text: [['flower', 'bar']] (optional wording fixes) }. Without JS (or when the fetch fails) the link keeps working as a normal link. */
  function guideFeature() {
    var G = cfg.guide;
    if (!G || !G.link || !window.HTMLDialogElement) return;
    var dlg = null, body = null, loaded = false, loading = false, lastLink = null;
    var CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
    function clean(node, base) {
      Array.prototype.forEach.call(node.querySelectorAll('script,style,link,iframe,object,embed,form,input,select,textarea,noscript' + (G.drop && G.drop.length ? ',' + G.drop.join(',') : '')), function (n) { n.remove(); });
      Array.prototype.forEach.call(node.querySelectorAll('*'), function (n) {
        Array.prototype.slice.call(n.attributes).forEach(function (a) {
          if (/^on/i.test(a.name) || /^(style|id)$/i.test(a.name) && a.name !== 'id' || /javascript:/i.test(a.value)) n.removeAttribute(a.name);
        });
        if (n.tagName === 'A') { var h = n.getAttribute('href'); if (h && h.charAt(0) !== '#') { try { n.href = new URL(h, base).href; } catch (e) {} n.target = '_blank'; n.rel = 'noopener'; } }
      });
      Array.prototype.forEach.call(node.querySelectorAll('table'), function (t) { var w = document.createElement('div'); w.className = 'ui-guide-table'; t.parentNode.insertBefore(w, t); w.appendChild(t); });
      return node;
    }
    function make(link) {
      if (dlg) return;
      dlg = document.createElement('dialog'); dlg.className = 'ui-guide'; dlg.setAttribute('aria-label', G.title || link.textContent.trim());
      dlg.innerHTML = '<div class="ui-guide-bar"><span></span><button type="button" class="ui-x" aria-label="Close">' + CLOSE + '</button></div>' +
        '<div class="ui-guide-body" tabindex="0"><div class="ui-guide-wait"><i></i>Loading…</div></div><div class="ui-guide-foot"><span></span><a target="_blank" rel="noopener">Open the full page ↗</a></div>';
      dlg.querySelector('.ui-guide-bar span').textContent = G.kicker || document.title.split(/[|\-–]/)[0].trim();
      dlg.querySelector('.ui-guide-foot a').href = link.href;
      dlg.querySelector('.ui-guide-foot span').textContent = G.note || '';
      body = dlg.querySelector('.ui-guide-body');
      dlg.querySelector('.ui-x').addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });     // click on the dimmed backdrop
      (document.querySelector(G.root || cfg.root || 'body') || document.body).appendChild(dlg);
    }
    function show(doc, base) {
      var m = doc.querySelector(G.select || 'main') || doc.body;
      var node = clean(m.cloneNode(true), base);
      if (G.text && G.text.length) {                // optional wording fixes, e.g. when the page's icons were re-drawn: [['flower', 'bar'], …]
        var w = document.createTreeWalker(node, NodeFilter.SHOW_TEXT), t;
        while ((t = w.nextNode())) G.text.forEach(function (r) { t.nodeValue = t.nodeValue.split(r[0]).join(r[1]); });
      }
      body.innerHTML = ''; body.appendChild(node); loaded = true; body.scrollTop = 0;
    }
    function load(link) {
      if (loaded || loading) return;
      if (G.html) { var d = new DOMParser().parseFromString('<body>' + G.html + '</body>', 'text/html'); show(d, link.href); return; }
      loading = true;
      fetch(link.href, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function (t) { show(new DOMParser().parseFromString(t, 'text/html'), link.href); })
        .catch(function () { body.innerHTML = '<p>The guide could not be loaded here. <a href="' + link.href + '" target="_blank" rel="noopener">Open the full page ↗</a></p>'; })
        .then(function () { loading = false; });
    }
    document.addEventListener('click', function (e) {
      var a = e.target instanceof Element ? e.target.closest(G.link) : null;
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); e.stopImmediatePropagation(); lastLink = a;
      make(a); load(a);
      if (!dlg.open) dlg.showModal();
      body.scrollTop = 0;
    }, true);
  }

  function start() { init(); halo(); listTransition(); mapFeature(); guideFeature(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.__siteUI = { update: update, refresh: init };
})();
