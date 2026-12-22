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
 *  7. Section entrance (only when configured) items of a section rise in one after another when its screen arrives.
 *
 *  4. List paging (only when configured) the card list slides to the next/previous page: the old page glides out, the new one
 *                  staggers in from the travel direction; filter/sort changes get a soft rise. WAAPI, no markup changes.
 *
 *  9. Mobile filters (only when configured) phones: search bar + one "Filters" button, the other controls in a bottom sheet, active filters as chips.
 *
 * 10. Phone menu (only when configured) header = brand + menu button; the site's own nav becomes a panel under the header.
 * 11. Phone view toggle (only when configured) Grid (image tiles) / List (thumbnail rows) switch for the property list; the choice is remembered.
 * 12. Phone tab bar (only when configured) floating bottom bar that jumps to the page sections, with scroll-spy.
 * 17. Dialog actions (only when configured) listings without a map link get a "Find on map" search button so every dialog has the same actions.
 * 15. Hero (only when configured) purpose line + floating search that drives the real filter bar.
 * 16. Role chooser (only when configured) a CTA opens a themed dialog: "who are you?" -> one card per audience.
 * 14. Photo backdrop (only when configured) a blurred copy of a photo behind a letter-boxed (object-fit: contain) photo: sets --ui-photo on the
 *     photo wrapper and keeps it in sync when the gallery swaps the image. CSS draws the blur.
 * 13. Refraction (only when configured; Chromium only) real light bending at the edge of chosen glass pieces: an SVG displacement filter
 *     (optionally with RGB dispersion) generated per element size and handed to CSS as --ui-refract (used inside backdrop-filter).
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
    'html.ui-scan .ui-ghost{display:none!important}' +
    '.ui-dots a:hover::before,.ui-dots a:focus-visible::before{opacity:1}' +
    '.ui-dots a span{position:absolute;right:20px;white-space:nowrap;font:600 12px/1 system-ui,sans-serif;letter-spacing:.04em;opacity:0;transform:translateX(6px);transition:opacity .25s,transform .35s cubic-bezier(.7,0,.2,1);pointer-events:none}' +
    '.ui-dots a:hover span,.ui-dots a:focus-visible span{opacity:1;transform:none}' +
    '@media (max-width:700px){.ui-dots{display:none}}' +
    'html:has(dialog[open]) .ui-dots{display:none}' +
    '.ui-halo{position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:2147483000;opacity:0;transition:opacity .25s;mix-blend-mode:difference}' +
    '.ui-halo.on{opacity:1}' +
    '.ui-halo .d,.ui-halo .r{position:absolute;left:0;top:0;will-change:transform}' +
    '.ui-halo .d i{display:block;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:99px;background:var(--ui-fg,#fff);transition:transform .25s cubic-bezier(.7,0,.2,1)}' +
    '.ui-halo .r i{display:flex;align-items:center;justify-content:center;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:99px;border:1px solid var(--ui-fg,#fff);opacity:.5;' +
    'transition:transform .45s cubic-bezier(.2,.9,.2,1),background-color .3s,border-color .3s,width .3s,height .3s,margin .3s,opacity .3s}' +
    '.ui-halo .r b{font:600 12px/1 system-ui,sans-serif;letter-spacing:.06em;color:var(--ui-label-fg,#fff);opacity:0;transform:scale(.6);transition:opacity .2s,transform .35s cubic-bezier(.2,.9,.2,1)}' +
    '.ui-halo.link .r i{transform:scale(1.3);background:rgba(255,255,255,.07);border-width:1px;opacity:.65}' +
    '.ui-halo.link .d i{transform:scale(.8)}' +                                   /* the centre dot stays (4px) while the ring blooms around it */
    '.ui-halo.label .r i{width:76px;height:76px;margin:-38px 0 0 -38px;transform:none;background:var(--ui-label-bg,#0b2434);border-color:transparent;opacity:1}' +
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
    '.ui-map-layer{position:absolute;z-index:6;pointer-events:none;transition:opacity .5s .5s}',
    '.ui-armed .ui-map-layer,.ui-armed .ui-map-bar{opacity:0;transition:none}',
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
    /* compact header (round 7): ONE row = title + subtitle side by side (was 3 stacked lines, ~84px; now ~46px); the kicker stays for screen readers only */
    '.ui-map-head{display:flex;align-items:center;gap:10px;padding:7px 10px 7px 16px;border-bottom:1px solid var(--ui-sheet-line,rgba(17,46,62,.14))}',
    '.ui-map-head>div{flex:1 1 auto;min-width:0;display:flex;align-items:baseline;gap:10px}',
    '.ui-map-kicker{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}',
    '.ui-map .ui-map-head .ui-map-title{margin:0;flex:0 1 auto;min-width:0;font:var(--ui-title-font,700 20px/1.15 Georgia,serif);font-size:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ui-map .ui-map-head .ui-map-sub{margin:0;flex:1 1 0;min-width:0;font:500 12.5px/1.3 system-ui,sans-serif;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ui-map-head .ui-x{width:30px;height:30px}.ui-map-head .ui-x svg{width:14px;height:14px}',
    '.ui-x{flex:0 0 auto;display:grid;place-items:center;width:36px;height:36px;min-width:0;min-height:0;border-radius:50%;border:1px solid var(--ui-sheet-line,rgba(17,46,62,.2));background:transparent;color:inherit;cursor:pointer;padding:0;transition:background-color .2s,transform .3s}',
    '.ui-x:hover{background:var(--ui-hover,rgba(17,46,62,.08));transform:rotate(90deg)}',
    '.ui-x:focus-visible{outline:2px solid var(--ui-accent,#a8802d);outline-offset:2px}',
    '.ui-x svg{width:16px;height:16px;stroke:currentColor;stroke-width:2.2;fill:none;stroke-linecap:round}',
    '.ui-map-body{position:relative;flex:1 1 0;min-height:0;overflow:hidden;background:var(--ui-map-bg,#dfe9e8)}',
    '.ui-map-grid{position:absolute;inset:0;background:linear-gradient(var(--ui-map-line,rgba(17,46,62,.1)) 1px,transparent 1px) 0 0/44px 44px,linear-gradient(90deg,var(--ui-map-line,rgba(17,46,62,.1)) 1px,transparent 1px) 0 0/44px 44px,radial-gradient(60% 60% at 50% 50%,var(--ui-map-glow,rgba(255,255,255,.6)),transparent)}',
    /* map internals */
    '.ui-map-vp{position:absolute;inset:0;overflow:hidden;touch-action:none;cursor:grab;user-select:none}',
    '.ui-map-vp.drag{cursor:grabbing}',
    '.ui-tiles{position:absolute;left:0;top:0;width:0;height:0;filter:var(--ui-map-filter,none)}',
    '.ui-tile{position:absolute;left:0;top:0;width:256px;height:256px;max-width:none;opacity:0;transition:opacity .35s;pointer-events:none}',
    '.ui-tile.on{opacity:1}',
    '.ui-mpins{position:absolute;left:0;top:0;width:0;height:0}',
    '.ui-mpin{position:absolute;left:0;top:0;width:0;height:0;padding:0;margin:0;border:0;background:none;min-width:0;min-height:0;cursor:pointer;color:var(--ui-sheet-fg,#112e3e)}',
    '.ui-mpin[hidden]{display:none}',
    '.ui-mpin i{position:absolute;left:-14px;top:-32px;width:28px;height:32px;display:block;transform-origin:50% 100%;transition:transform .3s cubic-bezier(.2,.9,.2,1);filter:drop-shadow(0 4px 5px rgba(5,20,30,.4))}',
    '.ui-mpin i svg{display:block;width:28px;height:32px;fill:var(--ui-pin-bg,#0a7d74);stroke:#fff;stroke-width:1.4}',
    '.ui-mpin:hover i,.ui-mpin:focus-visible i{transform:scale(1.18)}',
    '.ui-mpin:focus-visible{outline:none}.ui-mpin:focus-visible i svg{stroke:var(--ui-pin-on,#e1b24a);stroke-width:2.4}',
    '.ui-mpin.sel{z-index:2}.ui-mpin.sel i{transform:scale(1.4)}.ui-mpin.sel i svg{fill:var(--ui-pin-on,#e1b24a)}',
    '.ui-mpin.sel::after{content:"";position:absolute;left:-18px;top:-18px;width:36px;height:36px;border-radius:50%;border:2px solid var(--ui-pin-on,#e1b24a);opacity:0;animation:ui-ping 2.2s .6s cubic-bezier(.2,.7,.2,1) infinite;pointer-events:none}',
    '.ui-mpin span{position:absolute;left:0;bottom:36px;transform:translate(-50%,6px);white-space:nowrap;padding:5px 9px;border-radius:8px;font:600 12px/1 system-ui,sans-serif;background:var(--ui-sheet-bg,#fff);color:var(--ui-sheet-fg,#112e3e);border:1px solid var(--ui-sheet-line,rgba(17,46,62,.14));box-shadow:0 6px 16px rgba(5,20,30,.25);opacity:0;pointer-events:none;transition:opacity .2s,transform .25s}',
    '.ui-mpin:hover span,.ui-mpin:focus-visible span,.ui-mpin.sel span{opacity:1;transform:translate(-50%,0)}',
    '.ui-mpin.sel span{bottom:48px}',
    '.ui-zoom{position:absolute;right:12px;top:12px;display:flex;flex-direction:column;border-radius:10px;overflow:hidden;border:1px solid var(--ui-sheet-line,rgba(17,46,62,.2));box-shadow:0 4px 12px rgba(5,20,30,.2)}',
    '.ui-zoom button{width:34px;height:34px;min-width:0;min-height:0;padding:0;border:0;background:var(--ui-sheet-bg,#fff);color:var(--ui-sheet-fg,#112e3e);font:600 18px/1 system-ui,sans-serif;cursor:pointer}',
    '.ui-zoom button+button{border-top:1px solid var(--ui-sheet-line,rgba(17,46,62,.2))}',
    '.ui-zoom button:hover{background:var(--ui-hover,rgba(17,46,62,.08))}',
    '.ui-attr{position:absolute;right:0;bottom:0;padding:2px 7px;font:500 10.5px/1.5 system-ui,sans-serif;background:rgba(255,255,255,.75);color:#33414a;border-radius:6px 0 0 0}',
    '.ui-attr a{color:inherit}',
    /* all-projects button */
    '.ui-map-bar{position:absolute;inset:0;z-index:6;pointer-events:none;transition:opacity .5s .5s}',
    '.ui-mapbtn{position:absolute;display:inline-flex;align-items:center;gap:8px;height:36px;min-height:0;min-width:0;padding:0 16px 0 13px;border-radius:99px;pointer-events:auto;cursor:pointer;white-space:nowrap;',
    'font:600 14px/1 system-ui,sans-serif;color:var(--ui-pin-fg,#fff)!important;background:var(--ui-pin-bg,#0a7d74);border:2px solid var(--ui-pin-rim,rgba(255,255,255,.9));box-shadow:0 6px 16px rgba(5,20,30,.25);transition:scale .25s cubic-bezier(.2,.9,.2,1),background-color .2s,box-shadow .2s}',
    '.ui-mapbtn[hidden]{display:none}',
    '.ui-mapbtn svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
    '.ui-mapbtn:hover,.ui-mapbtn:focus-visible{scale:1.05;box-shadow:0 10px 22px rgba(5,20,30,.32)}',
    '.ui-mapbtn:focus-visible{outline:2px solid var(--ui-pin-bg,#0a7d74);outline-offset:3px}',
    '.ui-mapbtn[aria-pressed="true"]{background:var(--ui-pin-on,#e1b24a);color:var(--ui-pin-on-fg,#0b2434)!important}',
    '.ui-mapbtn.icon{width:36px;padding:0;justify-content:center}.ui-mapbtn.icon span{display:none}',
    '.ui-map-foot{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;padding:11px 16px 13px 18px;border-top:1px solid var(--ui-sheet-line,rgba(17,46,62,.14));font:500 12.5px/1.3 system-ui,sans-serif}',
    '.ui-map-foot .ui-coord{flex:1 1 auto;opacity:.7;font-variant-numeric:tabular-nums}',
    '.ui-map-foot a[hidden],.ui-map-foot button[hidden]{display:none}',
    '.ui-map-foot a,.ui-map-foot button{color:inherit;font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px;background:none;border:0;padding:0;cursor:pointer}',
    '.ui-map-foot a:hover,.ui-map-foot button:hover{color:var(--ui-accent,#a8802d)}',
    '.ui-map-scrim{position:fixed;inset:0;z-index:2147482000;background:rgba(5,15,25,.46)}',
    '.ui-map.sheet{position:fixed;left:0;right:0;bottom:0;top:auto;width:auto;height:min(74svh,600px);z-index:2147482100;border-radius:20px 20px 0 0;border-bottom:0}',
    '.ui-map.sheet::before{content:"";position:absolute;left:50%;top:6px;width:38px;height:4px;margin-left:-19px;border-radius:9px;background:var(--ui-sheet-line,rgba(17,46,62,.3));z-index:2}',
    '.ui-map.sheet .ui-map-head{padding-top:18px}',
    '[data-ui-selected]{outline:3px solid var(--ui-pin-on,#e1b24a);outline-offset:-3px}',
    /* ---- 7. section entrance (reveal) ---- */
    'html.ui-reveal .ui-rv{opacity:0}',
    '@media print{html.ui-reveal .ui-rv{opacity:1!important}}',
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
    'dialog.ui-guide.has-frame{width:min(96vw,1080px);height:min(92svh,900px)}',
    '.ui-guide-body.is-frame{padding:0;overflow:hidden;position:relative}',
    '.ui-guide-frame{display:block;width:100%;height:100%;border:0;background:transparent;color-scheme:normal;opacity:0;transition:opacity .35s}',
    '.ui-guide-frame.ready{opacity:1}',
    '.ui-guide-body.is-frame .ui-guide-wait{position:absolute;left:24px;top:8px}',
    '@keyframes ui-spin{to{transform:rotate(360deg)}}',
    '.ui-guide-table{overflow-x:auto;max-width:100%}',
    /* themed scrollbars (also used by the site's other scrolling panels) */
    '.ui-map-body,.ui-guide-body{scrollbar-width:thin;scrollbar-color:var(--ui-thumb,#8fb0ad) var(--ui-track,transparent)}',
    '@supports not (scrollbar-color:auto){.ui-guide-body::-webkit-scrollbar{width:10px}.ui-guide-body::-webkit-scrollbar-track{background:var(--ui-track,transparent)}.ui-guide-body::-webkit-scrollbar-thumb{background:var(--ui-thumb,#8fb0ad);border-radius:9px;border:2px solid transparent;background-clip:padding-box}}',
    '@media (prefers-reduced-motion:reduce){.ui-pin,.ui-x,.ui-tile,.ui-mapbtn{transition:none}.ui-pin::after,.ui-mpin.sel::after{animation:none}dialog.ui-guide[open],dialog.ui-guide::backdrop{animation:none}}'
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
      rx += (mx - rx) * 0.26; ry += (my - ry) * 0.26;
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

    /* The app scrolls L.anchor (e.g. the toolbar) to the top of the screen after a page change, which pushes the search + filters out of view.
       A scroll-margin on that element makes the SAME call stop lower: with the margin = (anchor's offset inside its section) + header height,
       the top of the whole section lands right under the sticky header, so filters, toolbar and cards stay on one screen. Needs no change to the app. */
    function keepSectionInView() {
      var a = document.querySelector(L.anchor), sec = a && a.closest(L.section || 'section'); if (!a || !sec) return;
      var hd = document.querySelector(L.header || 'header'), hh = 0;
      if (hd) { var cs = getComputedStyle(hd); if (cs.position === 'sticky' || cs.position === 'fixed') hh = Math.max(0, hd.getBoundingClientRect().bottom); }
      a.style.scrollMarginTop = Math.round(a.getBoundingClientRect().top - sec.getBoundingClientRect().top + hh) + 'px';
    }

    // Capture phase = runs before the app's own click handler re-renders the list, so we can still photograph the old page.
    document.addEventListener('click', function (e) {
      lastInteract = Date.now();
      var b = e.target instanceof Element ? e.target.closest(PAGER) : null;
      var c = box();
      if (b && !b.disabled && L.anchor) keepSectionInView();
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

  /* ---- 5. Project map -----------------------------------------------------------------------------------------------------
     * a pin on every card (the card's own location icon): opens the map in the RIGHT column of the card grid
       (right column slides away; a card of the right column first slides to the left column; one-column layouts get a bottom sheet)
     * a "Map" button next to the filter chips opens the same panel with ALL projects as pins
     * the map is a small built-in slippy map (OpenStreetMap-style tiles as <img>, drag / wheel / buttons; no library, no iframe)
     Pins live in an overlay layer next to the card list (never inside the cards, which are <button>s managed by the app).
     window.SITE_UI.map = {
       container, item, photo, name, project, area,
       locations: { 'Project name': [lat, lng, 'Label'] }     // fallback table: one entry per project (matched on the card's project / name text)
       source:    '/api/project-locations'                    // optional: JSON [{name, lat, lng, place}] of ALL projects (or set window.SITE_PROJECTS)
       // and/or data-lat / data-lng / data-place on each card element - those win over everything else
       areas:     { 'Dubai South': [lat, lng] }                // fallback per area (card pins only)
       button:    { anchor: '.dba-chips', before: '.dba-sort' } // where the "all projects" button sits; omit = no button
       tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attribution: '© …', zoom: 15, labels: {…} } */
  function mapFeature() {
    var M = cfg.map;
    if (!M || !M.container || !window.Element || !Element.prototype.animate) return;
    var ITEM = M.item || ':scope > *', NAME = M.name || '.dba-list-name', PROJ = M.project || '.dba-project', AREA = M.area || '.dba-area';
    var L = M.labels || {}, ICONSEL = M.icon || AREA + ' svg', TILES = M.tiles || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', ZOOM1 = M.zoom || 15;
    var ATTR = M.attribution || '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
    var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
    var ICONMAP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.1 5.55a2 2 0 0 0 1.8 0l3.66-1.83A1 1 0 0 1 21 4.62v12.76a1 1 0 0 1-.55.9l-4.55 2.27a2 2 0 0 1-1.79 0l-4.21-2.1a2 2 0 0 0-1.79 0l-3.66 1.83A1 1 0 0 1 3 19.38V6.62a1 1 0 0 1 .55-.9l4.55-2.28a2 2 0 0 1 1.79 0z"/><path d="M15 5.76v15M9 3.24v15"/></svg>';
    var SOLID = '<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M12 1C6 1 1.5 5.4 1.5 11c0 7.4 10.5 16 10.5 16s10.5-8.6 10.5-16C22.5 5.4 18 1 12 1Z"/><circle cx="12" cy="11" r="4" fill="#fff" stroke="none"/></svg>';
    var CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
    var root = document.querySelector(M.root || cfg.root || 'body') || document.body;
    var layer = document.createElement('div'); layer.className = 'ui-map-layer wait'; layer.setAttribute('data-ui-layer', '');
    var bar = document.createElement('div'); bar.className = 'ui-map-bar';
    var btn = null;
    var panel = null, scrim = null, pins = [], anims = [], faded = [], sel = null, opened = false, mode = '', busy = false, hideTimer = 0, lastW = window.innerWidth, openPin = null;
    var rafPlace = 0, view = 'one', curProj = null, mm = null, mmPins = [];
    var colInfo = null, revealing = false;   // column layout bookkeeping: {offs: x offset of every grid column, n: number of columns, sc: the ONE card column that stays next to the map}

    function norm(o) { var r = {}; for (var k in (o || {})) r[k.toLowerCase().trim()] = o[k]; return r; }
    var LOC = norm(M.locations), AREAS = norm(M.areas);
    function asObj(v) { return Array.isArray(v) ? { lat: v[0], lng: v[1], label: v[2] || '' } : Object.assign({}, v); }
    var PROJECTS = [], pSeen = {};                      // one entry per distinct place (aliases of the same project collapse to the shortest name)
    function addProject(o, title) {
      o = Object.assign({}, o); o.id = o.lat + ',' + o.lng;
      var q = pSeen[o.id];
      if (q) { if (title && (!q.title || title.length < q.title.length)) q.title = title; return q; }
      o.title = title || o.label || ''; pSeen[o.id] = o; PROJECTS.push(o); return o;
    }
    for (var lk in (M.locations || {})) addProject(asObj(M.locations[lk]), lk);   // 3rd choice: the table in the site config (fallback / placeholders)
    /* 2nd choice: a project list from the site: window.SITE_PROJECTS = [{name, lat, lng, place}] or map.source = 'url of a JSON list'
       (the list covers ALL projects, so the "all projects" map is complete even when the card list shows only one page of them) */
    function takeList(list) {
      if (list && !Array.isArray(list)) list = list.projects || list.items || list.data;
      if (!Array.isArray(list)) return;
      list.forEach(function (r) {
        var lat = parseFloat(r.lat != null ? r.lat : r.latitude), lng = parseFloat(r.lng != null ? r.lng : (r.lon != null ? r.lon : r.longitude)), name = r.name || r.title || '';
        if (!isFinite(lat) || !isFinite(lng) || !name) return;
        var o = addProject({ lat: lat, lng: lng, label: r.place || r.area || r.label || '' }, name);
        LOC[name.toLowerCase().trim()] = o;
      });
      if (typeof schedulePlace === 'function') schedulePlace();
    }
    function num(v) { v = parseFloat(v); return isFinite(v) ? v : null; }
    /* 1st choice: the card itself says where it is: <article class="dba-property" data-lat="25.06" data-lng="55.21" data-place="Jumeirah Village Circle"> */
    function attrLoc(item) {
      var el = item.hasAttribute('data-lat') ? item : item.querySelector('[data-lat]'); if (!el) return null;
      var lat = num(el.getAttribute('data-lat')), lng = num(el.getAttribute('data-lng')); if (lat == null || lng == null) return null;
      return { lat: lat, lng: lng, label: el.getAttribute('data-place') || txt(item, AREA) };
    }
    function projById(id) { for (var i = 0; i < PROJECTS.length; i++) if (PROJECTS[i].id === id) return PROJECTS[i]; return null; }
    function box() { return document.querySelector(M.container); }
    if (Array.isArray(window.SITE_PROJECTS)) takeList(window.SITE_PROJECTS);
    if (M.source && window.fetch) fetch(M.source, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(takeList).catch(function () {});
    function itemsOf(c) { return Array.prototype.slice.call(ITEM.indexOf(':scope') === 0 ? c.children : c.querySelectorAll(ITEM)); }
    function txt(el, sel) { var e = el.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }
    function pick(map, text) {
      text = text.toLowerCase(); if (!text) return null;
      if (map[text]) return map[text];
      for (var k in map) if (text.indexOf(k) > -1 || k.indexOf(text) > -1) return map[k];
      return null;
    }
    function locate(item) {
      var a = attrLoc(item); if (a) return addProject(a, txt(item, PROJ) || txt(item, NAME));
      var v = pick(LOC, txt(item, PROJ)) || pick(LOC, txt(item, NAME)) || pick(AREAS, txt(item, AREA));
      if (!v) return null;
      if (v.id && pSeen[v.id]) return v;                // already a project entry (from the site list)
      var o = asObj(v); o.id = o.lat + ',' + o.lng; return projById(o.id) || o;
    }
    function titleOf(item) { return txt(item, PROJ) || txt(item, NAME); }
    function cardFor(p) { var c = box(), its = c ? itemsOf(c) : []; for (var i = 0; i < its.length; i++) { var l = locate(its[i]); if (l && l.id === p.id) return its[i]; } return null; }

    function attach() {
      var c = box(); if (!c) return false;
      var p = c.parentNode;
      if (layer.parentNode !== p) { if (getComputedStyle(p).position === 'static') p.style.position = 'relative'; p.appendChild(layer); p.appendChild(bar); }
      return true;
    }
    function place() {
      var c = box(); if (!c || !attach()) return;
      var p = layer.parentNode, pr = p.getBoundingClientRect(), cr = c.getBoundingClientRect();
      layer.style.left = (cr.left - pr.left - p.clientLeft) + 'px'; layer.style.top = (cr.top - pr.top - p.clientTop) + 'px';
      layer.style.width = cr.width + 'px'; layer.style.height = cr.height + 'px';
      var lr = layer.getBoundingClientRect(), PIN = window.innerWidth > 700 ? 24 : 28, used = [];
      itemsOf(c).forEach(function (item) {
        var rec = null; for (var i = 0; i < pins.length; i++) if (pins[i].item === item) rec = pins[i];
        var loc = locate(item);
        if (!loc) { if (rec) rec.btn.hidden = true; return; }
        if (!rec) { rec = makePin(item); pins.push(rec); layer.appendChild(rec.btn); }
        rec.loc = loc; rec.btn.hidden = false; used.push(rec);
        var ic = item.querySelector(ICONSEL) || item.querySelector(AREA) || item, r = ic.getBoundingClientRect();
        rec.btn.style.left = (r.left + r.width / 2 - lr.left - PIN / 2) + 'px'; rec.btn.style.top = (r.top + r.height / 2 - lr.top - PIN / 2) + 'px';
        rec.btn.setAttribute('aria-label', (L.open || 'Show {name} on map').replace('{name}', titleOf(item)));
        rec.btn.style.visibility = faded.indexOf(item) > -1 ? 'hidden' : '';
        rec.btn.setAttribute('aria-pressed', (opened && item === sel) ? 'true' : 'false');
      });
      pins = pins.filter(function (r) { if (!r.item.isConnected) { r.btn.remove(); return false; } return true; });
      placeButton(pr);
    }
    /* the "all projects" button sits right of the filter chips (icon only when there is little room) */
    function placeButton(pr) {
      if (!M.button) return;
      var a = document.querySelector(M.button.anchor || '.dba-chips'); if (!a) return;
      if (!btn) {
        btn = document.createElement('button'); btn.type = 'button'; btn.className = 'ui-mapbtn';
        btn.setAttribute('aria-label', L.allAria || 'Show all projects on map'); btn.setAttribute('aria-pressed', 'false');
        btn.innerHTML = ICONMAP + '<span>' + (L.all || 'Map') + '</span>';
        btn.addEventListener('click', function (e) { e.preventDefault(); toggleAll(); });
        bar.appendChild(btn);
      }
      var ar = a.getBoundingClientRect(), tb = a.parentNode.getBoundingClientRect(), bf = M.button.before && document.querySelector(M.button.before), limit = tb.right;
      if (bf) { var br = bf.getBoundingClientRect(); limit = br.top >= ar.bottom - 2 ? tb.right : br.left; }
      var free = limit - ar.right - 24, full = 96, icon = 36;
      btn.classList.toggle('icon', free < full);
      btn.hidden = free < icon;
      var h = btn.offsetHeight || 36;
      btn.style.left = (ar.right + 12 - pr.left) + 'px'; btn.style.top = (ar.top + ar.height / 2 - h / 2 - pr.top) + 'px';
    }
    function makePin(item) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ui-pin'; b.setAttribute('data-ui-pin', ''); b.innerHTML = ICON;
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
      if (opened && sel && !sel.isConnected && !revealing) return closeNow();
      if (opened && colInfo) setTimeout(function () { if (opened && colInfo) arrange(colInfo.sc); }, 120);   // new cards of a new page: keep the same column visible
      layer.classList.add('wait'); clearTimeout(hideTimer);
      hideTimer = setTimeout(function () { place(); layer.classList.remove('wait'); }, 1150);
      schedulePlace();
    }
    function watch() {
      var c = box(); if (!c || c === watched) return;
      if (cObs) cObs.disconnect(); watched = c; cObs = new MutationObserver(onList); cObs.observe(c, { childList: true });
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(schedulePlace); ro.observe(c);
        /* the siblings above the list (search bar, rank filters, chips) can change height after the first placement (fonts, new live markup) and shift the list inside a parent of unchanged size: watch them too */
        if (c.parentNode) { ro.observe(c.parentNode); for (var k = 0; k < c.parentNode.children.length; k++) ro.observe(c.parentNode.children[k]); }
      }
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedulePlace);
      place(); setTimeout(function () { place(); layer.classList.remove('wait'); }, 400);
    }
    watch();
    new MutationObserver(function () { watch(); }).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', function () {
      if (opened && window.innerWidth !== lastW) closeNow();
      lastW = window.innerWidth; schedulePlace();
    });
    window.addEventListener('load', schedulePlace);
    var revN = 0;
    window.addEventListener('ui:reveal', function (e) {
      if (!e.detail) return;
      if (e.detail.state === 'start') { revN++; if (!opened) layer.classList.add('wait'); }
      else { revN = Math.max(0, revN - 1); if (!revN) { place(); if (!opened && !busy) layer.classList.remove('wait'); } }
    });

    /* ---- the slippy map ---- */
    function MiniMap(vp) {
      var tilesEl = vp.querySelector('.ui-tiles'), pinsEl = vp.querySelector('.ui-mpins');
      var z = ZOOM1, cx = 0, cy = 0, W = 0, H = 0, tiles = {}, list = [], raf = 0, gone = false, drag = null, lastWheel = 0;
      function T() { return 256 * Math.pow(2, z); }
      function px(lng) { return (lng + 180) / 360 * T(); }
      function py(lat) { var s = Math.sin(lat * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * T(); }
      function render() {
        raf = 0; if (gone || !W || !H) return;
        var n = Math.pow(2, z), x0 = Math.floor((cx - W / 2) / 256), x1 = Math.floor((cx + W / 2) / 256);
        var y0 = Math.max(0, Math.floor((cy - H / 2) / 256)), y1 = Math.min(n - 1, Math.floor((cy + H / 2) / 256)), need = {};
        for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) {
          var key = z + '/' + tx + '/' + ty, im = tiles[key];
          if (!im) {
            im = new Image(); im.alt = ''; im.draggable = false; im.className = 'ui-tile';
            im.onload = function () { this.classList.add('on'); };
            im.src = TILES.replace('{z}', z).replace('{x}', ((tx % n) + n) % n).replace('{y}', ty);
            tilesEl.appendChild(im); tiles[key] = im;
          }
          im.style.transform = 'translate(' + Math.round(tx * 256 - cx + W / 2) + 'px,' + Math.round(ty * 256 - cy + H / 2) + 'px)';
          need[key] = 1;
        }
        for (var k in tiles) if (!need[k]) { tiles[k].remove(); delete tiles[k]; }
        list.forEach(function (p) { p.el.style.transform = 'translate(' + (px(p.lng) - cx + W / 2).toFixed(1) + 'px,' + (py(p.lat) - cy + H / 2).toFixed(1) + 'px)'; });
      }
      function ask() { if (!raf) raf = requestAnimationFrame(render); }
      function clampZ(v) { return Math.max(3, Math.min(18, v)); }
      var api = {
        resize: function () { W = vp.clientWidth; H = vp.clientHeight; ask(); },
        view: function (lat, lng, zoom) { z = clampZ(zoom); cx = px(lng); cy = py(lat); ask(); },
        fit: function (pts, pad) {
          if (!pts.length) return; pad = pad || 56;
          for (var zz = 17; zz >= 3; zz--) {
            z = zz; var x = pts.map(function (p) { return px(p.lng); }), y = pts.map(function (p) { return py(p.lat); });
            var w = Math.max.apply(null, x) - Math.min.apply(null, x), h = Math.max.apply(null, y) - Math.min.apply(null, y);
            if (w <= W - 2 * pad && h <= H - 2 * pad) { cx = (Math.max.apply(null, x) + Math.min.apply(null, x)) / 2; cy = (Math.max.apply(null, y) + Math.min.apply(null, y)) / 2; break; }
          }
          ask();
        },
        zoomBy: function (d, mx, my) {
          var z2 = clampZ(z + d); if (z2 === z) return;
          mx = mx == null ? W / 2 : mx; my = my == null ? H / 2 : my;
          var k = Math.pow(2, z2 - z); cx = (cx + mx - W / 2) * k - (mx - W / 2); cy = (cy + my - H / 2) * k - (my - H / 2); z = z2; ask();
        },
        setPins: function (arr) { list = arr; ask(); },
        pinsEl: pinsEl, ask: ask,
        destroy: function () { gone = true; tilesEl.textContent = ''; tiles = {}; ro && ro.disconnect(); }
      };
      var ro = window.ResizeObserver ? new ResizeObserver(function () { api.resize(); }) : null; ro && ro.observe(vp);
      vp.addEventListener('pointerdown', function (e) {
        if (e.button || e.target.closest('.ui-mpin')) return;
        drag = { x: e.clientX, y: e.clientY }; try { vp.setPointerCapture(e.pointerId); } catch (x) {} vp.classList.add('drag');
      });
      vp.addEventListener('pointermove', function (e) { if (!drag) return; cx -= e.clientX - drag.x; cy -= e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; ask(); });
      function up() { drag = null; vp.classList.remove('drag'); }
      vp.addEventListener('pointerup', up); vp.addEventListener('pointercancel', up);
      vp.addEventListener('wheel', function (e) {
        e.preventDefault(); if (Date.now() - lastWheel < 240) return; lastWheel = Date.now();
        var r = vp.getBoundingClientRect(); api.zoomBy(e.deltaY < 0 ? 1 : -1, e.clientX - r.left, e.clientY - r.top);
      }, { passive: false });
      vp.addEventListener('dblclick', function (e) { if (e.target.closest('.ui-mpin')) return; var r = vp.getBoundingClientRect(); api.zoomBy(1, e.clientX - r.left, e.clientY - r.top); });
      return api;
    }

    /* ---- panel ---- */
    function build() {
      if (panel) return panel;
      panel = document.createElement('section'); panel.className = 'ui-map'; panel.setAttribute('role', 'region');
      panel.innerHTML = '<div class="ui-map-head"><div><span class="ui-map-kicker"></span><h3 class="ui-map-title"></h3><p class="ui-map-sub"></p></div>' +
        '<button type="button" class="ui-x" aria-label="Close map">' + CLOSE + '</button></div>' +
        '<div class="ui-map-body"><div class="ui-map-grid"></div><div class="ui-map-vp" data-glide="off" role="application" aria-label="Map"><div class="ui-tiles"></div><div class="ui-mpins"></div></div>' +
        '<div class="ui-zoom"><button type="button" data-z="1" aria-label="Zoom in">+</button><button type="button" data-z="-1" aria-label="Zoom out">−</button></div>' +
        '<div class="ui-attr">' + ATTR + '</div></div>' +
        '<div class="ui-map-foot"><span class="ui-coord"></span><button type="button" class="ui-viewtoggle"></button><button type="button" class="ui-details">' + (L.details || 'Project details') + '</button><a class="ui-gm" target="_blank" rel="noopener">Google Maps ↗</a></div>';
      panel.querySelector('.ui-x').addEventListener('click', function () { closeMap(); });
      panel.querySelector('.ui-details').addEventListener('click', function () { if (sel) sel.click(); });
      panel.querySelector('.ui-viewtoggle').addEventListener('click', function () { setView(view === 'one' ? 'all' : 'one'); });
      Array.prototype.forEach.call(panel.querySelectorAll('.ui-zoom button'), function (b) { b.addEventListener('click', function () { mm && mm.zoomBy(+b.getAttribute('data-z')); }); });
      return panel;
    }
    function startMap() {
      var vp = panel.querySelector('.ui-map-vp'); vp.querySelector('.ui-tiles').textContent = ''; vp.querySelector('.ui-mpins').textContent = '';
      if (mm) mm.destroy();
      mm = MiniMap(vp); mm.resize();
      mmPins = PROJECTS.map(function (p) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'ui-mpin'; b.innerHTML = '<i>' + SOLID + '</i><span></span>';
        b.querySelector('span').textContent = p.title; b.setAttribute('aria-label', p.title + (p.label ? ' – ' + p.label : ''));
        b.addEventListener('click', function (e) { e.stopPropagation(); if (revealing) return; setProject(p); focusCard(p); });
        vp.querySelector('.ui-mpins').appendChild(b);
        return { id: p.id, lat: p.lat, lng: p.lng, el: b };
      });
      mm.setPins(mmPins);
    }
    function setView(v, instant) {
      view = v;
      mmPins.forEach(function (q) { q.el.hidden = view === 'one' && !(curProj && curProj.id === q.id); q.el.classList.toggle('sel', !!curProj && curProj.id === q.id); });
      if (view === 'one' && curProj) mm.view(curProj.lat, curProj.lng, curProj.zoom || ZOOM1);
      else mm.fit(PROJECTS, 64);
      paintHead();
    }
    function paintHead() {
      var P = panel, p = curProj;
      P.querySelector('.ui-map-kicker').textContent = view === 'all' ? (L.allKicker || 'Project map') : (L.title || 'Project location');
      P.querySelector('.ui-map-title').textContent = p ? p.title : (L.allTitle || 'All projects');
      var area = sel ? txt(sel, AREA) : '';
      P.querySelector('.ui-map-sub').textContent = p ? [p.label, area].filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' · ') : (PROJECTS.length + ' ' + (L.projects || 'projects') + ' · ' + (L.hint || 'drag to move, scroll to zoom'));
      var co = P.querySelector('.ui-coord');
      if (p) { co.textContent = Math.abs(p.lat).toFixed(4) + '° ' + (p.lat >= 0 ? 'N' : 'S') + ', ' + Math.abs(p.lng).toFixed(4) + '° ' + (p.lng >= 0 ? 'E' : 'W'); } else co.textContent = L.pickHint || 'Click a pin for details';
      var gm = P.querySelector('.ui-gm'); gm.hidden = !p; if (p) gm.href = 'https://www.google.com/maps/search/?api=1&query=' + p.lat + ',' + p.lng;
      P.querySelector('.ui-details').hidden = !sel;
      var tg = P.querySelector('.ui-viewtoggle');
      tg.hidden = view === 'one' ? false : !p; tg.textContent = view === 'one' ? (L.showAll || 'All projects') : (L.showOne || 'This project');
      P.setAttribute('aria-label', p ? p.title + ' – ' + (L.title || 'location') : (L.allTitle || 'All projects'));
      if (btn) btn.setAttribute('aria-pressed', opened && view === 'all' && !openPin ? 'true' : 'false');
    }
    function setProject(p) {
      if (sel) sel.removeAttribute('data-ui-selected');
      curProj = p; sel = p ? cardFor(p) : null; if (sel) sel.setAttribute('data-ui-selected', '');
      mmPins.forEach(function (q) { q.el.classList.toggle('sel', !!p && p.id === q.id); if (view === 'one') q.el.hidden = !(p && p.id === q.id); });
      if (view === 'one' && p) mm.view(p.lat, p.lng, p.zoom || ZOOM1);
      paintHead(); place();
    }

    function A(el, kf, opt) {
      var a = el.animate(kf, Object.assign({ duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }, opt || {}));
      anims.push(a); return a;
    }
    function toggle(rec) {
      if (busy) return;
      if (opened && curProj && rec.loc && curProj.id === rec.loc.id && view === 'one') return closeMap();
      if (opened) { var p = projById(rec.loc.id) || rec.loc; panel.querySelector('.ui-map-head').animate([{ opacity: .2, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' }); openPin = rec.btn; setProject(p); focusCard(p); return; }
      openMap(rec);
    }
    function toggleAll() {
      if (busy) return;
      if (opened) { if (view === 'all' && !openPin) return closeMap(); view = 'all'; openPin = null; setView('all'); return; }
      openMap(null);
    }
    function openMap(rec) {
      var c = box(); if (!c) return;
      var items = itemsOf(c), cs = getComputedStyle(c);
      var tracks = cs.gridTemplateColumns.split(' ').map(parseFloat).filter(function (n) { return !isNaN(n); }), gap = parseFloat(cs.columnGap) || 0, h = c.clientHeight;
      var P = build(); opened = true; busy = true; anims = []; faded = [];
      openPin = rec ? rec.btn : null; view = rec ? 'one' : 'all';
      var column = (tracks.length === 2 || tracks.length === 3) && window.innerWidth > 700, item = rec ? rec.item : null;   // 2 columns: map takes the right one; 3 columns (large screens): map takes the right TWO
      mode = column ? 'column' : 'sheet';
      if (column) {
        layer.appendChild(P); P.classList.remove('sheet');
        var offs = [], acc = 0; tracks.forEach(function (w) { offs.push(acc); acc += w + gap; });
        var x2 = offs[1], mapW = acc - gap - x2;
        P.style.cssText = 'left:' + x2 + 'px;top:0;width:' + mapW + 'px;height:' + h + 'px';
        var cr = c.getBoundingClientRect();
        var col = function (it) { var r = it.getBoundingClientRect(), mid = r.left + r.width / 2 - cr.left, k = 0; offs.forEach(function (o, j) { if (o <= mid) k = j; }); return k; };
        var sc = item ? col(item) : 0;
        items.forEach(function (it) { it.__uiCol = col(it); it.__uiShown = it.__uiCol === sc; });
        colInfo = { offs: offs, n: tracks.length, sc: sc };
        var out = items.filter(function (it) { return it.__uiCol !== sc; });
        out.forEach(function (it, i) {
          A(it, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(' + (it.__uiCol > sc ? 56 : -56) + 'px) scale(.97)' }], { delay: i * 55 });
          it.setAttribute('inert', ''); faded.push(it);
        });
        if (sc > 0) items.filter(function (it) { return it.__uiCol === sc; }).forEach(function (it, i) { A(it, [{ transform: 'none' }, { transform: 'translateX(' + (-offs[sc]) + 'px)' }], { duration: 680, delay: 120 + i * 40 }); });
        A(P, [{ opacity: 0, transform: 'translateX(70px) scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 640, delay: 160 });
      } else {
        root.appendChild(P); P.classList.add('sheet'); P.style.cssText = '';
        scrim = document.createElement('div'); scrim.className = 'ui-map-scrim'; scrim.addEventListener('click', function () { closeMap(); }); root.appendChild(scrim);
        A(scrim, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
        A(P, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 520 });
      }
      startMap();
      curProj = null; sel = null;
      if (rec) setProject(projById(rec.loc.id) || rec.loc); else { setView('all'); }
      layer.classList.add('wait'); place();
      Promise.all(anims.map(function (a) { return a.finished.catch(function () {}); })).then(function () {
        busy = false; layer.classList.remove('wait');
        if (opened) { place(); mm && mm.resize(); var x = P.querySelector('.ui-x'); x && x.focus({ preventScroll: true }); }
      });
    }
    /* Which column of cards is visible next to the map. A pin that belongs to a card in the hidden column (or on another page of the list)
       brings that card in: the visible cards fade out, the card's column slides into the left column (same motion as opening from a card pin),
       then the page scrolls just enough to show it. */
    function stKF(it, shown) {
      var c = it.__uiCol | 0;
      if (shown) return c > 0 ? { opacity: 1, transform: 'translateX(' + (-colInfo.offs[c]) + 'px)' } : { opacity: 1, transform: 'none' };
      return { opacity: 0, transform: 'translateX(' + (c > 0 ? 56 : -56) + 'px) scale(.97)' };
    }
    function arrange(sc2) {
      if (mode !== 'column' || !colInfo) return;
      var c = box(); if (!c) return;
      var its = itemsOf(c), n = 0, run = []; colInfo.sc = sc2;
      faded = faded.filter(function (it) { return it.isConnected; });
      its.forEach(function (it, i) {
        if (it.__uiCol == null) it.__uiCol = i % colInfo.n;
        var want = it.__uiCol === sc2, had = it.__uiShown;
        if (had === want) return;
        var fresh = had === undefined, from = fresh ? { opacity: 1, transform: 'none' } : stKF(it, had);
        run.push(A(it, [from, stKF(it, want)], fresh ? { duration: 1 } : { duration: 620, delay: (n++) * 45 }));
        it.__uiShown = want;
        if (want) { it.removeAttribute('inert'); var k = faded.indexOf(it); if (k > -1) faded.splice(k, 1); }
        else { it.setAttribute('inert', ''); if (faded.indexOf(it) < 0) faded.push(it); }
      });
      place();
      if (n) {                                     // card pins stay hidden while the cards move, then sit on their final spot
        layer.classList.add('wait');
        Promise.all(run.map(function (a) { return a.finished.catch(function () {}); })).then(function () { if (opened) { place(); layer.classList.remove('wait'); } });
      }
    }
    function showCard(card) {                        // scroll the page just enough for the card to be inside the window (below the sticky header)
      if (!card || !card.isConnected) return;
      var hs = cfg.list && cfg.list.header, hd = hs ? document.querySelector(hs) : null, top = (hd ? hd.getBoundingClientRect().bottom : 0) + 10;
      var r = card.getBoundingClientRect(), d = 0;
      if (r.top < top) d = r.top - top; else if (r.bottom > window.innerHeight - 10) d = Math.min(r.bottom - window.innerHeight + 10, r.top - top);
      if (Math.abs(d) > 2) window.scrollBy({ top: d, behavior: window.matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    }
    function cardCol(card) { if (card.__uiCol == null) card.__uiCol = Math.max(0, itemsOf(box()).indexOf(card)) % (colInfo ? colInfo.n : 2); return card.__uiCol; }
    function bringIn(card) {
      if (cardCol(card) !== colInfo.sc) { arrange(cardCol(card)); setTimeout(function () { showCard(card); }, 700); } else showCard(card);
    }
    var pageOf = {};                                    // project id -> list page where its card was last seen
    function focusCard(p) {
      if (!opened || mode !== 'column' || !colInfo) return;
      var card = cardFor(p);
      if (card) return bringIn(card);
      /* the card is on another page of the list. The visitor must see ONE move, not a flip through every page: the list is hidden while
         we look, pages are tried without waiting for animations (a React click re-renders synchronously; if the list has not changed yet we poll
         for a short moment), the page of every project seen on the way is remembered (pageOf), and only the page that holds the card is shown. */
      var PS = (cfg.list && cfg.list.pager) || '.dba-pages button', first = document.querySelector(PS), nav = first && first.closest('nav');
      if (!nav) return;
      var nums = Array.prototype.map.call(nav.querySelectorAll('button'), function (b) { return /^\d+$/.test(b.textContent.trim()) ? +b.textContent.trim() : 0; }).filter(Boolean);
      var curB = nav.querySelector('button[aria-current]'), cur = curB ? +curB.textContent.trim() : 1;
      noteCurrent(cur);
      var known = pageOf[p.id], order = nums.filter(function (n) { return n !== cur && n !== known; }).sort(function (a, b) { return Math.abs(a - cur) - Math.abs(b - cur) || a - b; });
      if (known && known !== cur && nums.indexOf(known) >= 0) order.unshift(known);
      if (sel) sel.removeAttribute('data-ui-selected'); sel = null; revealing = true;
      var list = box(), pageNow = cur;
      var hide = [list, document.querySelector((cfg.list && cfg.list.anchor) || '.dba-toolbar')].filter(Boolean);   // the cards AND the toolbar (status line + page buttons) stay hidden while we look
      hide.forEach(function (e) { e.style.transition = 'none'; e.style.opacity = '0'; }); document.documentElement.classList.add('ui-scan');
      function show() { document.documentElement.classList.remove('ui-scan'); hide.forEach(function (e) { e.style.transition = 'opacity .28s'; e.style.opacity = ''; }); setTimeout(function () { hide.forEach(function (e) { e.style.transition = ''; }); }, 320); }
      function sig() { var c = box(), s = document.querySelector((cfg.list && cfg.list.status) || '.dba-sort [role="status"]'); return (s ? s.textContent.trim() : '') + '#' + (c ? itemsOf(c).map(function (it) { return it.textContent.slice(0, 40); }).join('|') : ''); }   // the status line ("7-12 of 34") changes first, ~100 ms after the click
      function go(n) {
        var nv = document.querySelector(PS), nn = nv && nv.closest('nav'), tgt = nn && Array.prototype.filter.call(nn.querySelectorAll('button'), function (b) { return b.textContent.trim() === String(n) && !b.disabled; })[0];
        if (tgt) { pageNow = n; tgt.click(); } return !!tgt;
      }
      function finish(c) { setTimeout(function () { revealing = false; setProject(p); arrange(colInfo.sc); var cc = cardFor(p) || c; bringIn(cc); show(); }, 220); }
      (function next(i) {
        if (!opened) { revealing = false; show(); return; }
        if (i >= order.length) { var back = pageNow !== cur && go(cur); setTimeout(function () { noteCurrent(cur); revealing = false; arrange(colInfo.sc); show(); }, back ? 260 : 0); return; }
        var before = sig();
        if (!go(order[i])) return next(i + 1);
        var tries = 0;
        (function look() {
          var c = cardFor(p), changed = sig() !== before;
          if (changed || tries >= 20) { if (changed) setTimeout(function () { var c2 = cardFor(p); noteCurrent(order[i]); if (c2) finish(c2); else next(i + 1); }, 30); else next(i + 1); return; }
          tries++; setTimeout(look, 25);
        })();
      })(0);
    }
    function noteCurrent(n) { var c = box(); if (!c) return; itemsOf(c).forEach(function (it) { var l = locate(it); if (l) pageOf[l.id] = n; }); }
    function cleanup() {
      anims.forEach(function (a) { try { a.cancel(); } catch (e) {} }); anims = [];
      faded.forEach(function (it) { it.removeAttribute('inert'); }); faded = [];
      if (sel) sel.removeAttribute('data-ui-selected');
      if (mm) { mm.destroy(); mm = null; }
      if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
      if (scrim && scrim.parentNode) scrim.parentNode.removeChild(scrim); scrim = null;
      sel = null; curProj = null; opened = false; busy = false; mode = ''; view = 'one'; colInfo = null; revealing = false;
      if (btn) btn.setAttribute('aria-pressed', 'false');
      place();
    }
    function closeNow() { cleanup(); }
    function closeMap() {
      if (!opened || busy) return;
      busy = true; var back = openPin || btn; layer.classList.add('wait');
      var list = anims.slice();
      list.forEach(function (a) { a.playbackRate = 1.6; a.reverse(); });
      Promise.all(list.map(function (a) { return a.finished.catch(function () {}); })).then(function () {
        var hid = faded.slice();
        cleanup(); layer.classList.remove('wait'); if (back && back.isConnected) back.focus({ preventScroll: true });
        hid.forEach(function (it) { if (it.isConnected) it.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }); });
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && opened && !document.querySelector('dialog[open]')) { e.preventDefault(); closeMap(); }
    });
    ['input', 'change'].forEach(function (t) { document.addEventListener(t, function (e) { if (opened && e.target.closest && !e.target.closest('.ui-map')) closeNow(); }, true); });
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
      if (G.frame) dlg.classList.add('has-frame');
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
    /* Frame mode (G.frame): the REAL page is shown in an iframe (same origin), so everything on it keeps working (e.g. a calculator).
       The theme is carried over by loading some of the parent's own stylesheets into the frame (G.frame.styles = regex on href),
       marking its <body> with G.frame.bodyClass and its main element with .ui-guide-body, and copying html[data-theme]. */
    function frameLoad(link) {
      var F = G.frame === true ? {} : G.frame, wait = body.querySelector('.ui-guide-wait');
      body.classList.add('is-frame');
      var ifr = document.createElement('iframe'); ifr.className = 'ui-guide-frame'; ifr.title = G.title || link.textContent.trim();
      ifr.addEventListener('load', function () {
        var d; try { d = ifr.contentDocument; if (!d || !d.body || !d.head) throw 0; } catch (e) {
          /* the frame is not readable (page opened from file://, or another origin): we cannot theme it, so show the cleaned copy instead */
          ifr.remove(); body.classList.remove('is-frame'); loaded = false; inline(link); return;
        }
        var nodes = [], pend = 0, shown = false, t0 = Date.now(), root = document.documentElement, mainSel = F.main || 'main';
        function show() { if (shown) return; shown = true; ifr.classList.add('ready'); if (wait) wait.remove(); }
        function done() { if (--pend <= 0) setTimeout(function () { fix(true); show(); }, Math.max(0, 1300 - (Date.now() - t0))); }
        if (F.styles) Array.prototype.forEach.call(document.querySelectorAll('link[rel~="stylesheet"]'), function (l) {
          if (!new RegExp(F.styles).test(l.getAttribute('href') || '')) return;
          var c = d.createElement('link'); c.rel = 'stylesheet'; c.href = l.href; pend++; c.onload = c.onerror = done; nodes.push(c);
        });
        var st = d.createElement('style'); st.textContent = (F.css || '') + 'html{scrollbar-width:thin;scrollbar-color:var(--ui-thumb,#8fb0ad) transparent}'; nodes.push(st);
        /* The framed page is a React app that hydrates after it loads; if what we changed no longer matches it recovers by re-rendering and
           drops our classes/nodes. So everything here is idempotent and re-applied when the page changes; the wording fix waits until the
           page has had time to hydrate (changing text earlier would itself cause that recovery). */
        function fix(withText) {
          if (!d.body) return;
          nodes.forEach(function (n) { if (!n.isConnected) d.head.appendChild(n); });
          d.body.classList.add(F.bodyClass || 'ui-framed');
          var m = d.querySelector(mainSel); if (m) m.classList.add('ui-guide-body');
          var th = root.getAttribute('data-theme'); if (th) d.documentElement.setAttribute('data-theme', th); else d.documentElement.removeAttribute('data-theme');
          Array.prototype.forEach.call(d.querySelectorAll('a[href]'), function (a) { if (!/^#/.test(a.getAttribute('href')) && a.target !== '_blank') { a.target = '_blank'; a.rel = 'noopener'; } });   // links leave the popup, never navigate the frame
          if (withText && G.text && G.text.length) { var w = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT), t; while ((t = w.nextNode())) G.text.forEach(function (r) { if (t.nodeValue.indexOf(r[0]) > -1) t.nodeValue = t.nodeValue.split(r[0]).join(r[1]); }); }
        }
        fix(false);
        nodes.forEach(function (n) { d.head.appendChild(n); });
        var tm = 0, mo = new MutationObserver(function () { clearTimeout(tm); tm = setTimeout(function () { fix(Date.now() - t0 > 1300); }, 80); });
        mo.observe(d.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-theme'] });
        new MutationObserver(function () { fix(false); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
        if (!pend) { pend = 1; done(); } else setTimeout(function () { fix(true); show(); }, 3500);
      });
      ifr.src = F.url || link.href; body.appendChild(ifr); loaded = true;
    }
    function load(link) {
      if (loaded || loading) return;
      if (G.frame) { frameLoad(link); return; }
      inline(link);
    }
    function inline(link) {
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


  /* ---- 7. Section entrance: the items of a section arrive one after another when its screen comes into view ----------------
     window.SITE_UI.reveal = { items: 'css selector list (inside the sections)', stagger: 55, duration: 650, rise: 26, at: .35 }
     Items are hidden (class .ui-rv, only while this script runs) until their section is at least `at` visible, then rise in with a
     stagger; once a section has left the screen completely it is re-armed, so every visit plays again. Off for prefers-reduced-motion. */
  function revealFeature() {
    var R = cfg.reveal;
    if (!R || !R.items || reduce.matches || !window.Element || !Element.prototype.animate) return;
    var STAG = R.stagger || 55, DUR = R.duration || 650, RISE = R.rise == null ? 26 : R.rise, AT = R.at || .35;
    var states = [], ease = 'cubic-bezier(.2,.8,.2,1)', rafR = 0;
    function items(sec) { return Array.prototype.slice.call(sec.querySelectorAll(R.items)); }
    function arm(st) { st.out = true; st.sec.classList.add('ui-armed'); items(st.sec).forEach(function (el) { el.classList.add('ui-rv'); }); }
    function play(st) {
      st.out = false; st.sec.classList.remove('ui-armed');
      var runs = [];
      items(st.sec).forEach(function (el, i) {
        var was = el.classList.contains('ui-rv'); el.classList.remove('ui-rv');
        runs.push(el.animate([{ opacity: 0, transform: 'translateY(' + RISE + 'px) scale(.985)' }, { opacity: 1, transform: 'none' }],
          { duration: DUR, delay: Math.min(i * STAG, 720) + (was ? 0 : 120), easing: ease, fill: 'backwards' }));
      });
      /* tell the map layer: pins are measured from the cards, so they must wait until the cards stopped moving */
      window.dispatchEvent(new CustomEvent('ui:reveal', { detail: { state: 'start', section: st.sec } }));
      Promise.all(runs.map(function (a) { return a.finished.catch(function () {}); })).then(function () {
        window.dispatchEvent(new CustomEvent('ui:reveal', { detail: { state: 'end', section: st.sec } }));
      });
    }
    function check() {
      rafR = 0; var vh = window.innerHeight;
      states.forEach(function (st) {
        var r = st.sec.getBoundingClientRect(), vis = Math.min(r.bottom, vh) - Math.max(r.top, 0), ratio = vis / Math.max(1, Math.min(r.height, vh));
        if (st.out && ratio >= AT) play(st);
        else if (!st.out && vis <= 0) arm(st);
      });
    }
    function ask() { if (!rafR) rafR = requestAnimationFrame(check); }
    function start2() {
      document.querySelectorAll(SECTIONS).forEach(function (sec) { states.push({ sec: sec, out: false }); });
      if (!states.length) return;
      document.documentElement.classList.add('ui-reveal');
      states.forEach(arm);
      window.addEventListener('scroll', ask, { passive: true }); window.addEventListener('resize', ask);
      check(); setTimeout(check, 400); setTimeout(check, 1500);
    }
    if (document.readyState === 'complete') start2(); else window.addEventListener('load', start2);
  }

  /* ---- 8. Photo gallery on the cards (prev / next arrows already built by the site): transition + position indicator ------
     window.SITE_UI.gallery = { photo: '.dba-photo', controls: '.dba-gallery-controls', duration: 520 }
     The site swaps the <img src> on its own, with no animation. We (a) remember the image that was showing when the user pressed
     an arrow / swiped, (b) put it back as a "ghost" under the new image, (c) wait until the new one is decoded and (d) reveal the
     new image with a directional wipe while both pictures pan inside their frame (object-position, so nothing leaves the photo).
     We also draw a segmented position bar (one segment per photo, read from the site's own "2 / 11" counter).
     Off for prefers-reduced-motion (the bar stays). Nothing here changes the site's behaviour: it only decorates it. */
  function galleryFeature() {
    var G = cfg.gallery;
    if (!G || !G.photo || !G.controls || !window.Element || !Element.prototype.animate) return;
    var DUR = G.duration || 520, EASE = 'cubic-bezier(.22,.8,.2,1)';
    var st = document.createElement('style');
    st.textContent = [
      '.ui-gal-ghost{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;user-select:none}',
      '.ui-gal-bar{position:absolute;left:0;right:0;bottom:0;height:4px;display:flex;gap:2px;padding:0 6px 6px;box-sizing:content-box;pointer-events:none;z-index:2}',
      '.ui-gal-bar i{flex:1 1 0;min-width:0;height:3px;border-radius:3px;background:rgba(255,255,255,.38);box-shadow:0 0 0 .5px rgba(0,0,0,.28);transition:background-color .35s,flex-grow .45s cubic-bezier(.22,.8,.2,1)}',
      '.ui-gal-bar i.on{background:#fff;flex-grow:2.6}',
      '.ui-gal-bar.track i{flex:1 1 auto}.ui-gal-bar.track i.on{flex-grow:1}',
      '.ui-gal-bar.few i{height:3px}',
      '@media (prefers-reduced-motion:reduce){.ui-gal-bar i{transition:none}}'
    ].join('');
    document.head.appendChild(st);
    var intent = new WeakMap(), BAR_MAX = 12;

    function imgOf(photo) { return photo.querySelector(':scope > img'); }
    function srcOf(img) { return img ? (img.currentSrc || img.getAttribute('src') || '') : ''; }
    function parse(controls) {
      var m = /(\d+)\s*\/\s*(\d+)/.exec(controls.textContent || '');
      return m ? { i: +m[1], n: +m[2] } : null;
    }
    function bar(photo, controls) {
      var c = parse(controls), b = photo.querySelector(':scope > .ui-gal-bar');
      if (!c || c.n < 2) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('span'); b.className = 'ui-gal-bar'; b.setAttribute('aria-hidden', 'true'); photo.appendChild(b); }
      var count = Math.min(c.n, BAR_MAX), idx = c.n > BAR_MAX ? Math.round((c.i - 1) / (c.n - 1) * (count - 1)) : c.i - 1;
      if (b.children.length !== count) { b.innerHTML = new Array(count + 1).join('<i></i>'); }
      for (var k = 0; k < b.children.length; k++) b.children[k].classList.toggle('on', k === idx);
    }
    function scan() {
      document.querySelectorAll(G.photo).forEach(function (photo) {
        var controls = photo.querySelector(G.controls);
        if (!controls) { var o = photo.querySelector(':scope > .ui-gal-bar'); if (o) o.remove(); return; }
        if (!controls.__uiGal) {
          controls.__uiGal = true;
          new MutationObserver(function () { bar(photo, controls); }).observe(controls, { childList: true, characterData: true, subtree: true });
        }
        bar(photo, controls);
      });
    }
    var rafScan = 0;
    function askScan() { if (!rafScan) rafScan = requestAnimationFrame(function () { rafScan = 0; scan(); }); }
    new MutationObserver(askScan).observe(document.body, { childList: true, subtree: true });
    scan();

    function photoOf(t) { return t && t.closest ? t.closest(G.photo) : null; }
    function begin(photo, dir) {
      var img = imgOf(photo); if (!img) return;
      var cur = intent.get(photo);
      if (!cur || performance.now() - cur.t > 700) cur = { t: performance.now(), src: srcOf(img), dir: 0, running: false };
      cur.t = performance.now(); if (dir) cur.dir = dir;
      intent.set(photo, cur);
      if (!cur.running) { cur.running = true; poll(photo, cur, 0); }
    }
    function poll(photo, cur, n) {
      var img = imgOf(photo);
      if (img && srcOf(img) && srcOf(img) !== cur.src) { cur.running = false; play(photo, img, cur); return; }
      if (n > 40) { cur.running = false; return; }                       // ~650 ms: nothing changed (edge of a non-looping gallery, or the press was not an arrow)
      requestAnimationFrame(function () { poll(photo, cur, n + 1); });
    }
    function play(photo, img, cur) {
      intent.delete(photo);
      if (reduce.matches) return;
      var dir = cur.dir || 1, ghost = document.createElement('img');
      ghost.className = 'ui-gal-ghost'; ghost.alt = ''; ghost.setAttribute('aria-hidden', 'true'); ghost.draggable = false;
      ghost.style.objectFit = getComputedStyle(img).objectFit || 'cover';
      ghost.src = cur.src;
      photo.insertBefore(ghost, img);
      var done = false;
      function go() {
        if (done) return; done = true;
        var from = dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', opts = { duration: DUR, easing: EASE };
        var pan = 12;
        var a = img.animate([
          { clipPath: from, objectPosition: (50 + dir * pan) + '% 50%', filter: 'brightness(1.12)' },
          { clipPath: 'inset(0 0 0 0)', objectPosition: '50% 50%', filter: 'brightness(1)' }
        ], opts);
        ghost.animate([
          { objectPosition: '50% 50%', filter: 'brightness(1)' },
          { objectPosition: (50 - dir * pan) + '% 50%', filter: 'brightness(.62)' }
        ], { duration: DUR, easing: EASE, fill: 'forwards' });
        a.finished.catch(function () {}).then(function () { ghost.remove(); });
        setTimeout(function () { ghost.remove(); }, DUR + 400);
      }
      if (img.complete && img.naturalWidth) go();
      else { img.addEventListener('load', go, { once: true }); img.addEventListener('error', go, { once: true }); setTimeout(go, 2500); }
    }

    var down = null;
    document.addEventListener('pointerdown', function (e) {
      var ph = photoOf(e.target); if (!ph || !ph.querySelector(G.controls)) return;
      down = { ph: ph, x: e.clientX, y: e.clientY, id: e.pointerId };
      var img = imgOf(ph); if (img) { var cur = intent.get(ph); if (!cur || performance.now() - cur.t > 700) intent.set(ph, { t: performance.now(), src: srcOf(img), dir: 0, running: false }); }
    }, true);
    document.addEventListener('pointerup', function (e) {
      var ph = photoOf(e.target) || (down && down.ph); if (!ph || !down || down.ph !== ph) { down = null; return; }
      var dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
      begin(ph, Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : -1) : 0);
    }, true);
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest(G.controls + ' button'); if (!b) return;
      var ph = photoOf(b); if (!ph) return;
      var btns = b.parentNode.querySelectorAll('button');
      begin(ph, btns.length > 1 && b === btns[0] ? -1 : 1);
    }, true);
    document.addEventListener('keydown', function (e) {
      var b = e.target.closest && e.target.closest(G.controls + ' button'); if (!b || (e.key !== 'Enter' && e.key !== ' ')) return;
      var ph = photoOf(b); if (!ph) return;
      var img = imgOf(ph); if (img) intent.set(ph, { t: performance.now(), src: srcOf(img), dir: b === b.parentNode.querySelector('button') ? -1 : 1, running: false });
    }, true);
  }

  /* ---- 9. Mobile search + filters (phones): one search bar + a "Filters" button, the rest in a bottom sheet ------------------------
     window.SITE_UI.filters = { mq: '(max-width:700px)', section: '.dba-market', bar: '.dba-filters', fields: ':scope > label:not(.dba-location)',
                                extra: ['.dba-rank-filters'], count: '.dba-sort [role="status"]', countRoot: '.dba-toolbar', labels: {…} }
     Pattern used by the big property / marketplace apps: the search box is always visible (and sticky), every other control lives behind ONE
     "Filters" button (with a count badge) that opens a bottom sheet; the sheet ends with a "Show N properties" button and a "Reset" link; the
     filters that are on are shown as removable chips under the search bar. The site's own controls are MOVED into the sheet (not copied), so
     its own code keeps working (filters apply as soon as a control changes; the sheet only closes). Everything is put back when the screen
     becomes wider. The markup is only touched on phones. Nothing here is needed on desktop/tablet. */
  function filtersFeature() {
    var F = cfg.filters; if (!F || !window.matchMedia) return;
    var mq = window.matchMedia(F.mq || '(max-width:700px)');
    var L = { title: 'Filters', button: 'Filters', reset: 'Reset', show: 'Show {n} properties', showAny: 'Show results', none: 'No matches - change filters', close: 'Close filters', remove: 'Remove filter', active: 'active' };
    for (var k in (F.labels || {})) L[k] = F.labels[k];
    var S, bar, holders = [], root, sheet, panel, body, grid, extra, fbtn, badge, chips, goBtn, resetBtn, xBtn, opener, obs, on = false, count = null, lastFocus;
    var ICON_F = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>';
    var ICON_X = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
    function hold(node, into) { var ph = document.createComment('ui-fs'); node.parentNode.insertBefore(ph, node); holders.push({ node: node, ph: ph }); node.classList.remove('ui-rv'); into.appendChild(node); }
    function setVal(c, v) {
      var proto = c.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      var d = Object.getOwnPropertyDescriptor(proto, 'value'); if (d && d.set) d.set.call(c, v); else c.value = v;
      c.dispatchEvent(new Event('input', { bubbles: true })); c.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function controls() { return sheet ? Array.prototype.slice.call(sheet.querySelectorAll('select')) : []; }
    function nameOf(c) {
      var rk = c.closest('.dba-rank-field,[data-rank]');
      var t = rk && rk.querySelector('.dba-rank-name'); return t ? t.textContent.split('&')[0].replace(/\s+/g, ' ').trim() : '';
    }
    function readCount() {
      var st = S.querySelector(F.count), t = st ? st.textContent : '', m = /of\s+([\d,]+)/i.exec(t) || /([\d,]+)\s+(result|propert)/i.exec(t);
      count = m ? parseInt(m[1].replace(/,/g, ''), 10) : (/\bno\b/i.test(t) ? 0 : null);
    }
    function sync() {
      if (!on) return;
      if (!S.isConnected) { off(); return; }
      readCount();
      var cs = controls().filter(function (c) { return c.value !== ''; });
      chips.textContent = '';
      cs.forEach(function (c) {
        var o = c.options[c.selectedIndex], nm = nameOf(c), b = el('button', 'ui-fchip'); b.type = 'button';
        b.setAttribute('aria-label', L.remove + ': ' + (nm ? nm + ' ' : '') + o.textContent);
        b.innerHTML = '<span></span>' + ICON_X; b.firstChild.textContent = (nm ? nm + ': ' : '') + o.textContent.replace(/\s+/g, ' ').trim();
        b.addEventListener('click', function () { setVal(c, ''); });
        chips.appendChild(b);
      });
      chips.hidden = !cs.length;
      badge.hidden = !cs.length; badge.textContent = cs.length; fbtn.setAttribute('aria-label', L.button + (cs.length ? ', ' + cs.length + ' ' + L.active : ''));
      goBtn.textContent = count == null ? L.showAny : count === 0 ? L.none : L.show.replace('{n}', count.toLocaleString('en-US'));
      goBtn.classList.toggle('is-empty', count === 0); resetBtn.disabled = !cs.length;
    }
    var raf = 0; function ask() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; sync(); }); }
    function focusables() { return Array.prototype.slice.call(panel.querySelectorAll('button:not([disabled]),select,input,a[href],[tabindex="0"]')).filter(function (e) { return e.offsetParent !== null; }); }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = focusables(); if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
    function open() {
      if (sheet.classList.contains('is-open')) return;
      opener = document.activeElement; sheet.hidden = false; void sheet.offsetWidth;
      sheet.classList.add('is-open'); document.documentElement.classList.add('ui-fs-lock'); fbtn.setAttribute('aria-expanded', 'true');
      document.addEventListener('keydown', onKey, true); setTimeout(function () { xBtn.focus({ preventScroll: true }); }, 30); sync();
    }
    function close() {
      if (!sheet || !sheet.classList.contains('is-open')) return;
      sheet.classList.remove('is-open'); panel.style.transform = ''; document.documentElement.classList.remove('ui-fs-lock'); fbtn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('keydown', onKey, true);
      var sh = sheet, done = function () { if (sh && !sh.classList.contains('is-open')) sh.hidden = true; };
      if (reduce.matches) done(); else setTimeout(done, 340);
      try { (opener && opener.isConnected ? opener : fbtn).focus({ preventScroll: true }); } catch (e) {}
      /* the filters apply live and may have shortened the list while the user was far down it: bring the results back into view */
      var tb = S.querySelector(F.countRoot || '.dba-toolbar'); if (!tb) return;
      var stick = (parseFloat(getComputedStyle(bar).top) || 0) + bar.offsetHeight + 8, r = tb.getBoundingClientRect();
      if (r.top < stick) window.scrollTo({ top: Math.max(0, r.top + window.pageYOffset - stick - 6), behavior: reduce.matches ? 'auto' : 'smooth' });
    }
    function drag() {
      var y0 = null, dy = 0, head = panel.querySelector('.ui-fs-head'), grab = panel.querySelector('.ui-fs-grab');
      function down(e) { if (e.target.closest('button')) return; y0 = e.clientY; dy = 0; panel.style.transition = 'none'; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) {} }
      function move(e) { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); panel.style.transform = 'translateY(' + dy + 'px)'; }
      function up() { if (y0 == null) return; y0 = null; panel.style.transition = ''; if (dy > 90) close(); else panel.style.transform = ''; }
      [head, grab].forEach(function (h) { h.addEventListener('pointerdown', down); h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up); });
    }
    function build() {
      S = document.querySelector(F.section); if (!S) return false;
      bar = S.querySelector(':scope > ' + F.bar) || S.querySelector(F.bar); if (!bar) return false;
      root = document.querySelector(cfg.root || 'body') || document.body;
      var fields = Array.prototype.slice.call(bar.querySelectorAll(F.fields)), ex = (F.extra || []).map(function (q) { return S.querySelector(q); }).filter(Boolean);
      if (!fields.length && !ex.length) return false;
      sheet = el('div', 'ui-fs'); sheet.hidden = true; sheet.setAttribute('data-glide', 'off');
      sheet.innerHTML = '<div class="ui-fs-bg"></div><div class="ui-fs-panel" role="dialog" aria-modal="true" aria-labelledby="ui-fs-t" tabindex="-1">' +
        '<div class="ui-fs-grab" aria-hidden="true"></div><div class="ui-fs-head"><h2 id="ui-fs-t"></h2><button type="button" class="ui-fs-x">' + ICON_X + '</button></div>' +
        '<div class="ui-fs-body"><div class="ui-fs-grid"></div><div class="ui-fs-extra"></div></div>' +
        '<div class="ui-fs-foot"><button type="button" class="ui-fs-reset"></button><button type="button" class="ui-fs-go"></button></div></div>';
      panel = sheet.querySelector('.ui-fs-panel'); body = sheet.querySelector('.ui-fs-body'); grid = sheet.querySelector('.ui-fs-grid'); extra = sheet.querySelector('.ui-fs-extra');
      xBtn = sheet.querySelector('.ui-fs-x'); goBtn = sheet.querySelector('.ui-fs-go'); resetBtn = sheet.querySelector('.ui-fs-reset');
      sheet.querySelector('#ui-fs-t').textContent = L.title; xBtn.setAttribute('aria-label', L.close); resetBtn.textContent = L.reset;
      fields.forEach(function (f) { hold(f, grid); }); ex.forEach(function (f) { hold(f, extra); });
      fbtn = el('button', 'ui-fbtn', ICON_F + '<span></span><b class="ui-fbadge" hidden></b>'); fbtn.type = 'button';
      fbtn.setAttribute('aria-haspopup', 'dialog'); fbtn.setAttribute('aria-expanded', 'false'); fbtn.querySelector('span').textContent = L.button; badge = fbtn.querySelector('.ui-fbadge');
      bar.appendChild(fbtn);
      chips = el('div', 'ui-fchips'); chips.hidden = true; bar.parentNode.insertBefore(chips, bar.nextSibling);
      root.appendChild(sheet);
      fbtn.addEventListener('click', open); xBtn.addEventListener('click', function () { close(); });
      sheet.querySelector('.ui-fs-bg').addEventListener('click', function () { close(); });
      goBtn.addEventListener('click', function () { close(); });
      resetBtn.addEventListener('click', function () { controls().forEach(function (c) { if (c.value !== '') setVal(c, ''); }); });
      sheet.addEventListener('change', ask); sheet.addEventListener('input', ask);
      drag();
      var tb = S.querySelector(F.countRoot || '.dba-toolbar'); obs = new MutationObserver(ask); if (tb) obs.observe(tb, { childList: true, characterData: true, subtree: true });
      return true;
    }
    function turnOn() { if (on) return; if (!build()) return; on = true; S.classList.add('ui-fs-on'); sync(); setTimeout(sync, 600); }
    function off() {
      if (!on) return; on = false; close();
      holders.forEach(function (h) { if (h.ph.parentNode) { h.ph.parentNode.insertBefore(h.node, h.ph); h.ph.parentNode.removeChild(h.ph); } }); holders = [];
      if (obs) obs.disconnect(); [fbtn, chips, sheet].forEach(function (n) { if (n && n.parentNode) n.parentNode.removeChild(n); });
      document.documentElement.classList.remove('ui-fs-lock'); if (S) S.classList.remove('ui-fs-on'); sheet = null;
    }
    function check() { if (mq.matches) turnOn(); else off(); }
    if (mq.addEventListener) mq.addEventListener('change', check); else mq.addListener(check);
    if (document.readyState === 'complete') check(); else window.addEventListener('load', check);
    setTimeout(check, 800);
  }

  /* ---- 10. Phone menu (hamburger) ----------------------------------------------------------------------------------------
     window.SITE_UI.menu = { mq: '(max-width:700px)', header: '.zen-nav', nav: '.zen-nav nav', labels: { open: 'Open menu', close: 'Close menu' } }
     On phones the header keeps only the brand and a menu button; the site's own <nav> (links, portal button, theme toggle) becomes a panel
     under the header (CSS, class .ui-menu-on on the header = feature active; .ui-menu-open = panel shown). Nothing is moved or copied:
     the links keep working, scroll-spy keeps marking the current one. Closes on link tap, Esc, outside tap, and when the screen grows. */
  function menuFeature() {
    var M = cfg.menu; if (!M || !window.matchMedia) return;
    var mq = window.matchMedia(M.mq || '(max-width:700px)'), L = { open: 'Open menu', close: 'Close menu' };
    for (var k in (M.labels || {})) L[k] = M.labels[k];
    var hdr, nav, btn, scrim, active = false, isOpen = false;
    function setOpen(v) {
      if (v === isOpen || !active) return; isOpen = v;
      hdr.classList.toggle('ui-menu-open', v); scrim.classList.toggle('on', v); document.documentElement.classList.toggle('ui-menu-lock', v);
      btn.setAttribute('aria-expanded', v ? 'true' : 'false'); btn.setAttribute('aria-label', v ? L.close : L.open);
      if (v) document.addEventListener('keydown', onKey, true); else document.removeEventListener('keydown', onKey, true);
      if (v) { var a = nav.querySelector('a'); if (a) setTimeout(function () { a.focus({ preventScroll: true }); }, 60); } else if (document.activeElement && nav.contains(document.activeElement)) btn.focus({ preventScroll: true });
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); setOpen(false); btn.focus(); return; }
      if (e.key !== 'Tab') return;
      var f = Array.prototype.slice.call(nav.querySelectorAll('a[href],button:not([disabled])')).filter(function (n) { return n.offsetParent !== null; }); f.push(btn);
      var i = f.indexOf(document.activeElement); if (i < 0) return;
      var j = e.shiftKey ? (i === 0 ? f.length - 1 : i - 1) : (i === f.length - 1 ? 0 : i + 1);
      e.preventDefault(); f[j].focus();
    }
    function turnOn() {
      if (active) return; hdr = document.querySelector(M.header); nav = document.querySelector(M.nav); if (!hdr || !nav) return;
      if (!nav.id) nav.id = 'ui-menu';
      btn = document.createElement('button'); btn.type = 'button'; btn.className = 'ui-burger'; btn.setAttribute('aria-controls', nav.id); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', L.open);
      btn.innerHTML = '<i></i><i></i><i></i>'; hdr.appendChild(btn);
      scrim = document.createElement('div'); scrim.className = 'ui-menu-scrim'; (document.querySelector(cfg.root || 'body') || document.body).appendChild(scrim);
      btn.addEventListener('click', function () { setOpen(!isOpen); });
      scrim.addEventListener('click', function () { setOpen(false); });
      nav.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a[href]')) setOpen(false); });
      active = true; hdr.classList.add('ui-menu-on');
    }
    function turnOff() {
      if (!active) return; setOpen(false); active = false;
      [btn, scrim].forEach(function (n) { if (n && n.parentNode) n.parentNode.removeChild(n); }); hdr.classList.remove('ui-menu-on', 'ui-menu-open'); document.documentElement.classList.remove('ui-menu-lock');
    }
    function check() { if (mq.matches) turnOn(); else turnOff(); }
    if (mq.addEventListener) mq.addEventListener('change', check); else mq.addListener(check);
    check(); window.addEventListener('load', check);
  }

  /* ---- 11. Phone view toggle (Grid / List) -------------------------------------------------------------------------------
     Config: view: { mq, section, host } - section gets .ui-view-on + .ui-view-grid|.ui-view-list (CSS does the layout); the two-button
     switch is appended to `host` (a direct child of the section, outside the site's own React-rendered lists). */
  function viewFeature() {
    var V = cfg.view; if (!V || !window.matchMedia) return;
    var mq = window.matchMedia(V.mq || '(max-width:700px)'), key = 'ui-view', sec, host, box, active = false;
    var ICON = {
      grid: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></svg>',
      list: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4" width="5" height="5" rx="1.2"/><rect x="3.5" y="15" width="5" height="5" rx="1.2"/><path d="M12 6.5h8.5M12 17.5h8.5"/></svg>'
    };
    function get() { var m = null; try { m = localStorage.getItem(key); } catch (e) { } return m === 'list' ? 'list' : 'grid'; }
    function set(m) {
      sec.classList.remove('ui-view-grid', 'ui-view-list'); sec.classList.add('ui-view-' + m);
      if (box) Array.prototype.forEach.call(box.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-view') === m ? 'true' : 'false'); });
    }
    function turnOn() {
      if (active) return; sec = document.querySelector(V.section); host = sec && document.querySelector(V.host); if (!sec || !host) return;
      box = document.createElement('div'); box.className = 'ui-view'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', (V.labels && V.labels.group) || 'Layout');
      ['grid', 'list'].forEach(function (m) {
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-view', m); b.innerHTML = ICON[m];
        b.setAttribute('aria-label', (V.labels && V.labels[m]) || (m === 'grid' ? 'Grid view' : 'List view'));
        b.addEventListener('click', function () { try { localStorage.setItem(key, m); } catch (e) { } set(m); });
        box.appendChild(b);
      });
      host.appendChild(box); sec.classList.add('ui-view-on'); active = true; set(get());
    }
    function turnOff() {
      if (!active) return; active = false; if (box && box.parentNode) box.parentNode.removeChild(box);
      sec.classList.remove('ui-view-on', 'ui-view-grid', 'ui-view-list'); box = null;
    }
    function check() { if (mq.matches) turnOn(); else turnOff(); }
    if (mq.addEventListener) mq.addEventListener('change', check); else mq.addListener(check);
    check(); window.addEventListener('load', check);
  }

  /* ---- 12. Phone tab bar --------------------------------------------------------------------------------------------------
     Config: tabbar: { mq, header, items: [{ label, href: '#section-id', icon: 'home'|'grid'|'tag'|'users'|'info' }] }
     A floating pill fixed to the bottom of the screen. It only scrolls to the existing section ids and highlights the one in view. */
  function tabbarFeature() {
    var T = cfg.tabbar; if (!T || !T.items || !window.matchMedia) return;
    var mq = window.matchMedia(T.mq || '(max-width:700px)'), bar, lens, links = [], active = false, ticking = false, root, forced = null, forcedUntil = 0, lensAt = null, curLink = null;
    var P = {
      home: '<path d="M4 11.2 12 4l8 7.2V19a1.6 1.6 0 0 1-1.6 1.6H15v-5.4H9v5.4H5.6A1.6 1.6 0 0 1 4 19z"/>',
      grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
      tag: '<path d="M3.5 12.2V4.6a1.1 1.1 0 0 1 1.1-1.1h7.6l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.4 6.4a1.5 1.5 0 0 1-2.1 0z"/><circle cx="8" cy="8" r="1.4"/>',
      users: '<circle cx="9" cy="8.5" r="3.3"/><path d="M3 19.5c.4-3.3 2.8-5.2 6-5.2s5.6 1.9 6 5.2"/><path d="M16 5.6a3.2 3.2 0 0 1 0 5.8M18 14.6c1.8.7 2.8 2.3 3 4.4"/>',
      info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.4M12 7.7v.1"/>'
    };
    function hdrH() { var h = document.querySelector(T.header || '.zen-nav'); return h ? h.getBoundingClientRect().height + 16 : 72; }
    function reduced() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
    /* the sliding "glass lens" behind the active tab: it travels to the new tab, stretching in the middle and settling with a small overshoot */
    function placeLens(animate) {
      if (!lens || !curLink) return; var a = curLink.a, to = a.offsetLeft, w = a.offsetWidth; if (!w) return;
      lens.style.width = w + 'px';
      var from = lensAt == null ? to : lensAt; lensAt = to;
      lens.style.transform = 'translateX(' + to + 'px)';
      if (!animate || reduced() || from === to || !lens.animate) return;
      var d = Math.abs(to - from), k = Math.min(.55, d / (bar.offsetWidth || 1) * 1.6) + .1, mid = (from + to) / 2;
      lens.animate([
        { transform: 'translateX(' + from + 'px) scale(1,1)', easing: 'cubic-bezier(.4,0,.2,1)' },
        { transform: 'translateX(' + mid + 'px) scale(' + (1 + k) + ',' + (1 - k * .22) + ')', offset: .42, easing: 'cubic-bezier(.3,1.5,.5,1)' },
        { transform: 'translateX(' + to + 'px) scale(1,1)' }
      ], { duration: 620 });
    }
    function go(id) {
      var l0 = links.filter(function (l) { return l.id === id; })[0]; if (l0) { forced = l0; forcedUntil = Date.now() + 1100; spy(); }
      var el = id === 'home' ? null : document.getElementById(id), reduce = reduced();
      var top = el ? el.getBoundingClientRect().top + window.pageYOffset - hdrH() : 0;
      window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
    }
    function spy() {
      ticking = false; var y = hdrH() + window.innerHeight * .25, cur = links[0], was = curLink;
      links.forEach(function (l) { var e = l.id === 'home' ? document.documentElement : document.getElementById(l.id); if (l.id === 'home') { if (window.pageYOffset < window.innerHeight * .5) cur = l; return; } if (e && e.getBoundingClientRect().top <= y) cur = l; });
      if (window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 4) cur = links[links.length - 1];
      if (forced && Date.now() < forcedUntil) cur = forced; else forced = null;
      links.forEach(function (l) { var on = l === cur; l.a.classList.toggle('on', on); if (on) l.a.setAttribute('aria-current', 'true'); else l.a.removeAttribute('aria-current'); });
      curLink = cur; if (cur !== was) placeLens(was != null);
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }
    function onResize() { lensAt = null; placeLens(false); onScroll(); }
    function turnOn() {
      if (active) return; root = document.querySelector(cfg.root || 'body') || document.body;
      bar = document.createElement('nav'); bar.className = 'ui-tabbar'; bar.setAttribute('aria-label', T.label || 'Quick navigation');
      T.items.forEach(function (it) {
        var id = String(it.href || '').replace(/^#/, ''); if (id !== 'home' && !document.getElementById(id)) return;
        var a = document.createElement('a'); a.href = it.href; a.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[it.icon] || P.grid) + '</svg><span>' + it.label + '</span>';
        a.addEventListener('click', function (e) { e.preventDefault(); go(id); });
        bar.appendChild(a); links.push({ id: id, a: a });
      });
      if (links.length < 2) { bar = null; links = []; return; }
      lens = document.createElement('i'); lens.className = 'ui-tab-lens'; lens.setAttribute('aria-hidden', 'true'); bar.insertBefore(lens, bar.firstChild);
      root.appendChild(bar); root.classList.add('ui-tabbar-on'); if (window.SITE_UI_REFRACT) setTimeout(window.SITE_UI_REFRACT, 0); window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onResize); active = true; lensAt = null; curLink = null; spy(); placeLens(false); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { placeLens(false); });
    }
    function turnOff() {
      if (!active) return; active = false; window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onResize);
      if (bar && bar.parentNode) bar.parentNode.removeChild(bar); root.classList.remove('ui-tabbar-on'); bar = null; lens = null; links = []; curLink = null; lensAt = null;
    }
    function check() { if (mq.matches) turnOn(); else turnOff(); }
    if (mq.addEventListener) mq.addEventListener('change', check); else mq.addListener(check);
    check(); window.addEventListener('load', check);
  }


  /* ---- 13. Refraction (Chromium only) -------------------------------------------------------------------------------------
     Config: refract: { items: [{ sel, edge: [zoneX, zoneY] (px, the bezel where the light bends), scale (px, max shift), chroma: true|false (RGB split) }] }
     For every matching element a filter <filter id="ui-rf-N"> is built in the element's own pixel size (and rebuilt when it resizes):
     a displacement map (neutral in the middle, strong at the edges) pulls the picture behind the glass sideways like a convex lens.
     The element gets --ui-refract: url(#ui-rf-N); CSS puts it inside backdrop-filter (the variable is simply not defined in other browsers,
     so Safari/Firefox keep the plain blur). Skipped in html.gl-lite (software rendering) and with prefers-reduced-transparency. */
  function refractFeature() {
    var R = cfg.refract; if (!R || !R.items) return;
    var ua = navigator.userAgent || '', chromium = /Chrome\/|Chromium\/|Edg\//.test(ua) && !/OPR\/|Firefox\//.test(ua);
    if (!chromium || !window.ResizeObserver) return;
    var NS = 'http://www.w3.org/2000/svg', svg, defs, seq = 0, seen = typeof WeakMap === 'function' ? new WeakMap() : null, ro, root;
    function lite() { return document.documentElement.classList.contains('gl-lite'); }
    function ramp(len, zone, mirror) {   // gradient stops for one axis: value 0..255 (128 = no shift), strong at both edges
      var f = [0, .2, .45, .75, 1], st = [1, .55, .22, .05, 0], out = [], z = Math.min(.5, zone / len), i;
      for (i = 0; i < f.length; i++) out.push([f[i] * z, 128 - 128 * st[i]]);
      for (i = f.length - 1; i >= 0; i--) out.push([1 - f[i] * z, 128 + 127 * st[i]]);
      return out.map(function (o) { return '%3Cstop offset=\'' + o[0].toFixed(4) + '\' stop-color=\'rgb(' + (mirror ? '0,' + Math.round(o[1]) : Math.round(o[1]) + ',0') + ',0)\'/%3E'; }).join('');
    }
    function mapURI(w, h, ex, ey) {
      return 'data:image/svg+xml;utf8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'' + w + '\' height=\'' + h + '\' viewBox=\'0 0 ' + w + ' ' + h + '\'%3E%3Cdefs%3E' +
        '%3ClinearGradient id=\'x\' x1=\'0\' x2=\'1\' y1=\'0\' y2=\'0\'%3E' + ramp(w, ex, false) + '%3C/linearGradient%3E' +
        '%3ClinearGradient id=\'y\' x1=\'0\' x2=\'0\' y1=\'0\' y2=\'1\'%3E' + ramp(h, ey, true) + '%3C/linearGradient%3E%3C/defs%3E' +
        '%3Crect width=\'' + w + '\' height=\'' + h + '\' fill=\'%23000\'/%3E%3Crect width=\'' + w + '\' height=\'' + h + '\' fill=\'url(%23x)\'/%3E' +
        '%3Crect width=\'' + w + '\' height=\'' + h + '\' fill=\'url(%23y)\' style=\'mix-blend-mode:screen\'/%3E%3C/svg%3E';
    }
    function build(rec) {
      var w = Math.round(rec.el.offsetWidth), h = Math.round(rec.el.offsetHeight); if (!w || !h) return;
      if (rec.w === w && rec.h === h) return; rec.w = w; rec.h = h;
      var it = rec.it, ex = (it.edge && it.edge[0]) || 18, ey = (it.edge && it.edge[1]) || 18, sc = it.scale || 24, f = rec.f, x = '';
      function disp(k, res) { return '<feDisplacementMap in="SourceGraphic" in2="m" scale="' + (sc * k).toFixed(1) + '" xChannelSelector="R" yChannelSelector="G"' + (res ? ' result="' + res + '"' : '') + '/>'; }
      function chan(src, m, res) { return '<feColorMatrix in="' + src + '" type="matrix" values="' + m + '" result="' + res + '"/>'; }
      f.setAttribute('width', w); f.setAttribute('height', h);
      x = '<feImage href="' + mapURI(w, h, ex, ey) + '" x="0" y="0" width="' + w + '" height="' + h + '" preserveAspectRatio="none" result="m"/>';
      if (it.chroma) {
        x += disp(1, 'dr') + chan('dr', '1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0', 'r') +
             disp(.9, 'dg') + chan('dg', '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0', 'g') +
             disp(.8, 'db') + chan('db', '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0', 'b') +
             '<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>';
      } else x += disp(1);
      f.innerHTML = x; rec.el.style.setProperty('--ui-refract', 'url(#' + f.id + ')');
    }
    function attach(el, it) {
      if (seen && seen.get(el)) return; if (!svg) {
        svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true'); svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
        defs = document.createElementNS(NS, 'defs'); svg.appendChild(defs); (document.querySelector(cfg.root || 'body') || document.body).appendChild(svg);
        ro = new ResizeObserver(function (es) { es.forEach(function (e) { var r = seen.get(e.target); if (r) { build(r); } }); });
      }
      var f = document.createElementNS(NS, 'filter'); f.setAttribute('id', 'ui-rf-' + (++seq)); f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('x', '0'); f.setAttribute('y', '0'); f.setAttribute('color-interpolation-filters', 'sRGB');
      defs.appendChild(f); var rec = { el: el, it: it, f: f, w: 0, h: 0 }; if (seen) seen.set(el, rec); build(rec); ro.observe(el);
    }
    function scan() {
      if (lite() || (window.matchMedia && window.matchMedia('(prefers-reduced-transparency: reduce)').matches)) return;
      R.items.forEach(function (it) { Array.prototype.forEach.call(document.querySelectorAll(it.sel), function (el) { attach(el, it); }); });
    }
    window.SITE_UI_REFRACT = scan;
    scan(); window.addEventListener('load', scan); setTimeout(scan, 1200); setTimeout(scan, 3500);
  }

  /* ---- 14. Photo backdrop ---------------------------------------------------------------------------------------------------
     config: photoBg: { sel: '.dba-dialog .dba-photo' } - for each match, copies its <img> src to --ui-photo (CSS: blurred ::before behind
     a contain-fitted picture, so landscape photos in a tall column are shown whole without ugly bars). Observes src changes (gallery). */
  function photoBgFeature() {
    var pb = cfg.photoBg; if (!pb || !pb.sel || !window.MutationObserver) return;
    var queued = false;
    function sync() {
      queued = false;
      var els = document.querySelectorAll(pb.sel);
      for (var i = 0; i < els.length; i++) {
        var img = els[i].querySelector('img'); if (!img) continue;
        var src = img.currentSrc || img.getAttribute('src'); if (!src || els[i].getAttribute('data-ui-bg') === src) continue;
        els[i].setAttribute('data-ui-bg', src); els[i].style.setProperty('--ui-photo', 'url(' + JSON.stringify(src) + ')');
      }
    }
    function q() { if (!queued) { queued = true; requestAnimationFrame(sync); } }
    new MutationObserver(q).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'srcset'] });
    q();
  }

  /* ---- 15. Hero: purpose line + floating search ---------------------------------------------------------------------------
     config: hero: { copy: '.zen-hero-copy', after: 'h1', sub: 'one sentence about what the site does',
                     search: { section: '#properties', filters: '.dba-filters', button: 'Search properties', status: '.dba-sort [role=status]', quickLabel: 'Popular',
                               fields: [{ label: 'Location or project', from: 'Location or project', placeholder: 'Community or project' }, { label: 'Property type', from: 'Property type' }, ...],
                               quick: [{ label: 'Off-plan', chip: 'Off-plan' }, { label: 'Pool investment', href: '/?opportunity=pool#properties' }] } }
     The search is a SECOND front door to the real filter bar: select options are cloned from the real controls (always in sync), and on submit the
     values are written into the real controls (native setter + input/change events, so React state follows) and the page glides to the list. */
  function heroFeature() {
    var H = cfg.hero; if (!H) return;
    var hero = document.querySelector(H.section || '.zen-hero'); if (!hero || hero.querySelector('.ui-hero-sub, .ui-hsearch')) return;
    var copy = hero.querySelector(H.copy || '.zen-hero-copy');
    if (copy && H.sub) {
      var p = document.createElement('p'); p.className = 'ui-hero-sub'; p.textContent = H.sub;
      var h1 = copy.querySelector(H.after || 'h1'); if (h1) h1.insertAdjacentElement('afterend', p); else copy.appendChild(p);
    }
    /* round 28: what the site IS, who it is for, and one clear next step. Everything below is config-driven (title, primary, areas). */
    function status() { var st = document.querySelector((H.search && H.search.status) || '.dba-sort [role="status"]'), m = st && /\bof\s+([\d,]+)/i.exec(st.textContent); return m ? m[1] : ''; }
    function jump(sel) { var t = document.querySelector(sel || '#properties'); if (t) t.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' }); }
    if (copy && H.title) { var h1t = copy.querySelector(H.after || 'h1'); if (h1t && !h1t.__uiTitle) { h1t.__uiTitle = true; h1t.innerHTML = H.title; } }
    var trig = copy && copy.querySelector(H.secondary || '.zen-explore');
    if (trig && H.primary && !copy.querySelector('.ui-hcta')) {
      var pa = document.createElement('a'); pa.className = 'zen-explore ui-hcta'; pa.href = H.primary.href || '#properties';
      var psp = document.createElement('span'); psp.textContent = H.primary.fallback || 'Browse properties'; pa.appendChild(psp);
      var parr = trig.querySelector('svg'); if (parr) pa.appendChild(parr.cloneNode(true));
      trig.insertAdjacentElement('beforebegin', pa);
      pa.addEventListener('click', function (e) { if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); jump(H.primary.href); });
      var pn = 0, pt = setInterval(function () { var n = status(); if (n && H.primary.label) { psp.textContent = H.primary.label.replace('{n}', n); clearInterval(pt); } else if (++pn > 20) clearInterval(pt); }, 400);
    }
    if (trig && H.areas && !copy.querySelector('.ui-hero-areas')) {
      var an = 0, at = setInterval(function () {
        var seen = [], cs = document.querySelectorAll(H.areas.card || '.dba-property'), i, e, t;
        for (i = 0; i < cs.length && seen.length < (H.areas.max || 3); i++) { e = cs[i].querySelector(H.areas.area || '.dba-area'); t = e && e.textContent.replace(/\s+/g, ' ').trim(); if (t && t === t.toUpperCase()) t = t.toLowerCase().replace(/(^|\s)(\S)/g, function (m, a, b) { return a + b.toUpperCase(); });
          if (t && t.toLowerCase() !== 'dubai' && t.length <= 26 && seen.indexOf(t) < 0) seen.push(t); }   /* a bare city name says nothing */
        if (seen.length) {
          clearInterval(at);
          var ap = document.createElement('p'); ap.className = 'ui-hero-areas'; ap.appendChild(document.createTextNode((H.areas.label || 'Now listing in') + ' '));
          seen.forEach(function (a, k) { if (k) ap.appendChild(document.createTextNode(' \u00b7 ')); var b = document.createElement('b'); b.textContent = a; ap.appendChild(b); });
          trig.insertAdjacentElement('afterend', ap);
        } else if (++an > 20) clearInterval(at);
      }, 400);
    }
    var S = H.search; if (!S) return;
    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function realField(from) {
      var ls = document.querySelectorAll((S.filters || '.dba-filters') + ' > label'), i, t;
      for (i = 0; i < ls.length; i++) { t = ls[i].querySelector('span'); if (t && t.textContent.trim().toLowerCase().indexOf(from.toLowerCase()) === 0) return ls[i].querySelector('select,input'); }
      return null;
    }
    function setVal(el, v) {
      var proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v);
      el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
    }
    function go() { var t = document.querySelector(S.section || '#properties'); if (t) t.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' }); }
    function build() {
      if (hero.querySelector('.ui-hsearch')) return true;
      var real = (S.fields || []).map(function (f) { return realField(f.from); });
      if (!real.length || real.some(function (r) { return !r; })) return false;
      var f = document.createElement('form'); f.className = 'ui-hsearch'; f.setAttribute('role', 'search'); f.setAttribute('aria-label', S.aria || 'Search properties'); f.noValidate = true;
      var html = '<div class="ui-hs-row">';
      (S.fields || []).forEach(function (fd, i) {
        var r = real[i], id = 'ui-hs-' + i;
        html += '<label class="ui-hs-f' + (r.tagName === 'INPUT' ? ' ui-hs-text' : '') + '" for="' + id + '"><span>' + esc(fd.label) + '</span>';
        if (r.tagName === 'SELECT') {
          html += '<select id="' + id + '">';
          Array.prototype.forEach.call(r.options, function (o) { html += '<option value="' + esc(o.value) + '">' + esc(o.textContent) + '</option>'; });
          html += '</select>';
        } else html += '<input id="' + id + '" type="search" autocomplete="off" placeholder="' + esc(fd.placeholder || r.placeholder || '') + '">';
        html += '</label>';
      });
      html += '<button type="submit" class="ui-hs-go"><span class="ui-hs-label">' + esc(S.button || 'Search') + '</span></button></div>';
      if (S.quick && S.quick.length) {
        html += '<div class="ui-hs-quick"><span>' + esc(S.quickLabel || 'Popular') + '</span>';
        S.quick.forEach(function (q, i) { html += q.href ? '<a href="' + esc(q.href) + '">' + esc(q.label) + '</a>' : '<button type="button" data-q="' + i + '">' + esc(q.label) + '</button>'; });
        html += '</div>';
      }
      f.innerHTML = html; hero.appendChild(f);
      if (copy && S.mobile) {                                   // phones: the same form lives inside the title sheet (CSS reduces it to one search pill)
        var mqm = window.matchMedia(S.mobile), place = function () {
          var t = copy.querySelector(H.secondary || '.zen-explore:not(.ui-hcta)');
          if (mqm.matches && t) copy.insertBefore(f, t); else if (f.parentNode !== hero) hero.appendChild(f);
        };
        place(); if (mqm.addEventListener) mqm.addEventListener('change', place); else if (mqm.addListener) mqm.addListener(place);
      }
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        (S.fields || []).forEach(function (fd, i) { var v = f.elements[i]; if (real[i] && v) setVal(real[i], v.value); });
        go();
      });
      f.addEventListener('click', function (e) {
        var b = e.target instanceof Element ? e.target.closest('button[data-q]') : null; if (!b) return;
        var q = S.quick[+b.getAttribute('data-q')];
        if (q.chip) { var btns = document.querySelectorAll('.dba-chips button'), k; for (k = 0; k < btns.length; k++) if (btns[k].textContent.trim() === q.chip) { btns[k].click(); break; } }
        go();
      });
      count(f);
      return true;
    }
    function count(f) {                                  // "Search 10 properties": the number is read from the list's own status line, never typed in
      var st = document.querySelector(S.status || ''), m = st && /\bof\s+([\d,]+)/i.exec(st.textContent), lab = f.querySelector('.ui-hs-label');
      if (m && lab && S.countLabel) lab.textContent = S.countLabel.replace('{n}', m[1]);
    }
    if (!build()) { var tries = 0, iv = setInterval(function () { if (build() || ++tries > 20) clearInterval(iv); }, 400); }
    else { setTimeout(function () { var f = hero.querySelector('.ui-hsearch'); if (f) count(f); }, 1500); }
  }

  /* ---- 16. Role chooser ("Who are you?") --------------------------------------------------------------------------------------
     config: roles: { trigger: '.zen-explore', label: 'Get started', title, lead, items: [{ icon, title, text, action, href }], foot: { text, link, href } }
     The trigger keeps its href as a no-script fallback; JS turns it into a button that opens a themed <dialog> with one card per audience. */
  function rolesFeature() {
    var R = cfg.roles; if (!R || !R.items) return;
    var trig = document.querySelector(R.trigger); if (!trig || trig.__uiRoles) return; trig.__uiRoles = true;
    var CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
    var ICONS = {
      search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
      building: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M10 21v-4h4v4"/>',
      key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8m-3 3 2 2m-5 1 2 2"/>',
      user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>'
    };
    function svg(n) { return '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || ICONS.user) + '</svg>'; }
    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    if (R.label) { var sp = trig.querySelector('span'); if (sp) sp.textContent = R.label; }
    trig.setAttribute('aria-haspopup', 'dialog');
    var dlg;
    function make() {
      if (dlg) return;
      dlg = document.createElement('dialog'); dlg.className = 'ui-role'; dlg.setAttribute('aria-labelledby', 'ui-role-title');
      var h = '<button type="button" class="ui-x ui-role-x" aria-label="Close">' + CLOSE + '</button>' +
        '<div class="ui-role-head"><h2 id="ui-role-title">' + esc(R.title || 'Who are you?') + '</h2>' + (R.lead ? '<p>' + esc(R.lead) + '</p>' : '') + '</div><ul class="ui-role-list">';
      R.items.forEach(function (it) {
        h += '<li><a class="ui-role-card" href="' + esc(it.href) + '">' + svg(it.icon) + '<h3>' + esc(it.title) + '</h3><p>' + esc(it.text || '') + '</p><strong>' + esc(it.action || 'Continue') + ' <i aria-hidden="true">→</i></strong></a></li>';
      });
      h += '</ul>';
      if (R.foot) h += '<p class="ui-role-foot">' + esc(R.foot.text || '') + ' <a href="' + esc(R.foot.href) + '">' + esc(R.foot.link) + '</a></p>';
      dlg.innerHTML = h;
      dlg.querySelector('.ui-role-x').addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('click', function (e) {
        if (e.target === dlg) { dlg.close(); return; }
        var a = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
        if (a) { e.preventDefault(); dlg.close(); var t = document.querySelector(a.getAttribute('href')); if (t) t.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' }); }
      });
      (document.querySelector(cfg.root || 'body') || document.body).appendChild(dlg);
    }
    trig.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); make(); if (!dlg.open) dlg.showModal();
    });
  }

  /* ---- 17. Dialog actions: every listing gets the same two buttons -------------------------------------------------------------
     config: dialogActions: { dialog: '.dba-dialog', info: 'article > div', title: 'h2', area: '.dba-area', button: 'a.dba-button', mapRe: 'map|location',
                              fallbackMap: { label: 'Find on map', hint: '...', city: 'Dubai' } }
     Some listings carry a "View location map" link and some do not (the site only renders it when the project has one). When it is missing, a
     "Find on map" button is ADDED in the same place: a Google Maps SEARCH for "<title> <area> <city>" (not a verified pin - the label and tooltip say so).
     It is added next to the existing buttons (nothing is moved or removed, so React's own nodes stay untouched). Delete fallbackMap to turn it off. */
  function dialogActionsFeature() {
    var D = cfg.dialogActions; if (!D || !D.fallbackMap || !window.MutationObserver) return;
    var F = D.fallbackMap, mapRe = new RegExp(D.mapRe || 'map|location', 'i'), queued = false;
    function fix(dlg) {
      var info = dlg.querySelector(D.info || 'article > div'); if (!info || info.getAttribute('data-ui-actions')) return;
      var btns = info.querySelectorAll(D.button || 'a.dba-button'); if (!btns.length) return;      // not rendered yet
      info.setAttribute('data-ui-actions', '1');
      var i, has = false; for (i = 0; i < btns.length; i++) if (mapRe.test(btns[i].textContent)) has = true;
      if (has) return;
      var h = dlg.querySelector(D.title || 'h2'), a = dlg.querySelector(D.area || '.dba-area');
      var at = a ? a.textContent.trim() : '', city = F.city && at.toLowerCase().indexOf(F.city.toLowerCase()) < 0 ? F.city : '';
      var q = [h && h.textContent.trim(), at, city].filter(Boolean).join(', '); if (!q) return;
      var n = btns[0].cloneNode(true); n.classList.add('ui-derived');
      n.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q); n.target = '_blank'; n.rel = 'noopener';
      n.title = F.hint || 'Searches the project name on Google Maps'; n.removeAttribute('data-ui-hover');
      var sp = n.querySelector('span'); if (sp) sp.textContent = F.label || 'Find on map'; else { var tn = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), t; while ((t = tn.nextNode())) { if (t.nodeValue.trim()) { t.nodeValue = F.label || 'Find on map'; break; } } }
      btns[0].parentNode.insertBefore(n, btns[0]);
    }
    function scan() { queued = false; var ds = document.querySelectorAll(D.dialog || '.dba-dialog'), i; for (i = 0; i < ds.length; i++) fix(ds[i]); }
    new MutationObserver(function () { if (!queued) { queued = true; requestAnimationFrame(scan); } }).observe(document.body, { childList: true, subtree: true });
    scan();
  }

  /* ---- 18. Hero showcase: live property cards + a live count (desktop) ----------------------------------------------------------
     config: showcase: { section, copy, title, card, photo, area, project, name, price, stage, open, max, status, live, chips: [text...] }
     Reads the first <max> real cards of the list (the default "Featured" order) ONCE and draws compact glass rows in the hero, so the first
     screen shows what the site sells without reading. A row opens the real property dialog (it clicks the real card's photo button); if the
     list has changed by then, it scrolls to the list instead. The headline number ("11 properties live") comes from the list's own status line
     ("1-7 of 11"), never typed in; the chips are plain labels from the config. Nothing React owns is moved. */
  function showcaseFeature() {
    var C = cfg.showcase; if (!C) return;
    var hero = document.querySelector(C.section || '.zen-hero'); if (!hero || hero.querySelector('.ui-hshow')) return;
    function txt(root, sel) { var e = sel && root.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }
    function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
    function find(key) {
      var cs = document.querySelectorAll(C.card || '.dba-property'), i;
      for (i = 0; i < cs.length; i++) if (txt(cs[i], C.project) + '|' + txt(cs[i], C.name) === key) return cs[i];
      return null;
    }
    function build() {
      if (hero.querySelector('.ui-hshow')) return true;
      var cards = document.querySelectorAll(C.card || '.dba-property'), rows = [], i, c, im;
      for (i = 0; i < cards.length && rows.length < (C.max || 3); i++) {
        c = cards[i]; im = c.querySelector(C.photo || 'img');
        if (!im || !(im.currentSrc || im.getAttribute('src'))) continue;
        rows.push({ src: im.currentSrc || im.getAttribute('src'), area: txt(c, C.area), project: txt(c, C.project), name: txt(c, C.name), price: txt(c, C.price), stage: txt(c, C.stage) });
      }
      if (!rows.length) return false;
      var box = el('aside', 'ui-hshow'); box.setAttribute('aria-label', C.title || 'Featured properties');
      var head = el('div', 'ui-hshow-head'), st = document.querySelector(C.status || ''), m = st && /\bof\s+([\d,]+)/i.exec(st.textContent);
      if (m && C.live) { head.appendChild(el('span', 'ui-hshow-dot')); head.appendChild(el('b', '', m[1])); head.appendChild(el('span', '', ' ' + C.live)); }
      else head.appendChild(el('span', '', C.title || 'Featured now'));
      box.appendChild(head);
      var list = el('div', 'ui-hshow-list'); box.appendChild(list);
      rows.forEach(function (r) {
        var b = el('button', 'ui-hshow-row'); b.type = 'button';
        b.setAttribute('aria-label', 'View ' + (r.name || r.project) + ', ' + r.price + (r.area ? ', ' + r.area : ''));
        var ph = el('span', 'ui-hshow-ph'), img = document.createElement('img'); img.src = r.src; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.draggable = false; ph.appendChild(img);
        if (r.stage) ph.appendChild(el('i', '', r.stage));
        var tx = el('span', 'ui-hshow-tx');
        tx.appendChild(el('strong', '', r.price)); tx.appendChild(el('span', 'ui-hshow-nm', r.project || r.name));
        tx.appendChild(el('span', 'ui-hshow-ar', [r.name, r.area].filter(Boolean).join(' · ')));
        b.appendChild(ph); b.appendChild(tx);
        b.addEventListener('click', function () {
          var real = find(r.project + '|' + r.name), btn = real && real.querySelector(C.open || '.dba-open-photo');
          if (btn) btn.click(); else { var t = document.querySelector('#properties'); if (t) t.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' }); }
        });
        list.appendChild(b);
      });
      if (C.chips && C.chips.length) { var ch = el('div', 'ui-hshow-chips'); C.chips.forEach(function (t) { ch.appendChild(el('span', '', t)); }); box.appendChild(ch); }
      hero.appendChild(box);
      var copy = hero.querySelector(C.copy || '.zen-hero-copy');            // phones: only a one-line live chip inside the title sheet (CSS shows it <= 700px)
      if (copy && m && C.live && !copy.querySelector('.ui-hchip')) {
        var chip = el('div', 'ui-hchip'); chip.appendChild(el('span', 'ui-hshow-dot')); chip.appendChild(el('b', '', m[1])); chip.appendChild(el('span', '', ' ' + C.live));
        copy.insertBefore(chip, copy.firstChild);
      }
      return true;
    }
    if (!build()) { var tries = 0, iv = setInterval(function () { if (build() || ++tries > 20) clearInterval(iv); }, 400); }
  }

  /* ---- 19. Empty-state shortcut ------------------------------------------------------------------------------------------------
     config: emptyCta: { sel: '.dba-opportunities > .dba-empty', label: 'Become a partner', href: '#pathways' }
     An empty list ("No public partner offers...") gets a link as its next sibling, so the dead end points somewhere useful. */
  function emptyCtaFeature() {
    var E = cfg.emptyCta; if (!E || !E.sel) return;
    function add() {
      var e = document.querySelector(E.sel); if (!e || e.__uiCta || !e.parentNode) return;
      e.__uiCta = true; var a = document.createElement('a'); a.className = 'ui-empty-cta'; a.href = E.href || '#'; a.textContent = E.label || 'Learn more';
      e.insertAdjacentElement('afterend', a);
    }
    add(); setTimeout(add, 1200);
  }

  /* ---- 20. Intro: language -> big title -> "who are you?" -> a panel for that visitor (round 29) -----------------------------------------
     config: intro: { section, copy, storeKey, hold, langs: [{ code, name, dir }], text: { en: {...}, ar: {...} }, roles: [{ key, icon }],
                      actions: { developer: [{ key, href, primary? }], agency: [...] }, sell: { href }, search: {...}, showcase: {...} }
     1. a first-time visitor picks a language (remembered in localStorage; ?lang=xx skips it). Only the strings in `text` are translated - the rest of the page keeps its language.
     2. the title is big and centred over the photo, then glides to the top-left corner (FLIP, one transform).
     3. three cards: Developer / Real estate agency / Buyer or seller. A pick turns them into tabs and opens a panel:
        buyer = search + the first real listings, seller = a call to action, developer / agency = their next steps.
     The search drives the page's REAL filters (same as the old hero search); listing cards are read from the real cards. Reduced motion: no animation. */
  /* ---- 23. Role art: a small particle sculpture inside each square role card (intro hero, ≥921px) ----
     Raw WebGL (no library), ~7000 soft additive points per card. What makes it read as a *volume* and not as dots:
       - every sample carries a normal whose LENGTH is its exposure (1 on the skin, less deeper in), so a key light + rim light + "facing" term
         shade the form and the inside glows dimly through the shell;
       - surfaces are thin shells (points pushed a little under the surface), edges and columns are soft tubes (fuzz);
       - sprites are round with a squared falloff and add light where they overlap (additive blending; normal blending in light theme);
       - colour is not fixed: a slow noise field drifts blue → gold through the volume;
       - particles assemble out of dust with a random delay each, and the cloud "breathes" (spreads, swells) during the hover turn;
       - near the pointer points are pushed off the surface and swell.
     Idle: slow sway + float. Hover/focus: ONE quick full turn (~1.1 s, easeInOut) that lands exactly where it began.
     Shapes (all generated from a few parameters): 'tower' = twisting tower, 'rings' = two interlocked rings (partnership), 'pin' = map pin on ripples (buy / sell), 'key' = key (rent), 'house'.
     prefers-reduced-motion: one still frame. CSS hides the canvas below 921px / forced-colors. No WebGL: no art, nothing else changes.
     Config: intro.art = { kinds: { <roleKey>: 'tower' | 'rings' | 'pin' | 'key' | 'house' } }  (delete the key to switch off). */
  var RoleArt = (function () {
    var TAU = Math.PI * 2, items = [], raf = 0, io = null, prev = 0, geo = {}, FOV = 38 * Math.PI / 180, ZCAM = 7.6, VIS = 2 * Math.tan(FOV / 2) * ZCAM;
    function mulberry(seed) { return function () { seed = (seed + 0x6d2b79f5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    function gauss(r) { return (r() + r() + r() + r() - 2) / 2; }
    function unitV(r) { var u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u); return [Math.cos(a) * s, u, Math.sin(a) * s]; }
    function fuzz(r, p, rad, tag) { var d = unitV(r), k = .35 + .65 * Math.cbrt(r()), ex = .45 + .55 * k; return [p[0] + d[0] * rad * k, p[1] + d[1] * rad * k, p[2] + d[2] * rad * k, d[0] * ex, d[1] * ex, d[2] * ex, tag || 0]; }
    function shell(r, p, n, th, tag) { var depth = Math.min(th * 3, -Math.log(1 - r() * .97) * th), ex = Math.max(.24, Math.exp(-depth / (th * 1.6))); return [p[0] - n[0] * depth, p[1] - n[1] * depth, p[2] - n[2] * depth, n[0] * ex, n[1] * ex, n[2] * ex, tag || 0]; }
    function halo(r, a, b, y) { var ang = r() * TAU, rad = a + Math.sqrt(r()) * (b - a); return [Math.cos(ang) * rad, y, Math.sin(ang) * rad, 0, .55, 0, 2]; }
    function weighted(items, w) { var cum = [], tot = 0; items.forEach(function (it) { cum.push(tot += w(it)); }); return function (r) { var g = r() * tot, lo = 0, hi = cum.length - 1; while (lo < hi) { var m = (lo + hi) >> 1; if (cum[m] < g) lo = m + 1; else hi = m; } return items[lo]; }; }
    function boxPick(box) { var w = box.w, h = box.h, d = box.d; return weighted([{ k: 'z', a: w * h * (box.front || 1) }, { k: '-z', a: w * h * .6 }, { k: 'x', a: h * d }, { k: '-x', a: h * d }, { k: 'y', a: w * d * (box.top == null ? .7 : box.top) }], function (f) { return f.a; }); }
    function onBox(r, box, pick) {
      var f = pick(r).k, u = r() - .5, v = r() - .5, cx = box.cx, cy = box.cy, cz = box.cz, w = box.w, h = box.h, d = box.d;
      switch (f) { case 'z': return [[cx + u * w, cy + v * h, cz + d / 2], [0, 0, 1]]; case '-z': return [[cx + u * w, cy + v * h, cz - d / 2], [0, 0, -1]]; case 'x': return [[cx + w / 2, cy + v * h, cz + u * d], [1, 0, 0]]; case '-x': return [[cx - w / 2, cy + v * h, cz + u * d], [-1, 0, 0]]; default: return [[cx + u * w, cy + h / 2, cz + v * d], [0, 1, 0]]; }
    }

    /* ---- "constellation" sculptures (from the supplied reference study): a silver-white wire-frame core + a halo of slowly orbiting stars ----
       developer = scaffold + crane, agency = city blocks, buy/sell = cottage ringed by two arrows, rent = key-ring with a key outline.
       Built once as a finished point list (core points sit on lines/faces, like the study) -> geometry() uses every point, `mono` shader mode draws them silver. */
    function constScene(idx) {
      var SP = .072, pts = [], col = 0;
      function seg(a, b) { var n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / SP)), i; for (i = 0; i < n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, a[2] + (b[2] - a[2]) * i / n, col]); }
      function line(a, b) { seg(a, b); }
      function face(a, b, c) { var n = Math.ceil(Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) / .084), j, o; for (j = 0; j <= n; j++) { o = [(c[0] - a[0]) * j / n, (c[1] - a[1]) * j / n, (c[2] - a[2]) * j / n]; line([a[0] + o[0], a[1] + o[1], a[2] + o[2]], [b[0] + o[0], b[1] + o[1], b[2] + o[2]]); } }
      function box(x, y, z, w, h, d) { var a = [x, y, z], b = [x + w, y, z], c = [x, y + h, z], e = [x, y, z + d]; face(a, b, c); face(e, [x + w, y, z + d], [x, y + h, z + d]); face(a, e, c); face(b, [x + w, y, z + d], [x + w, y + h, z]); face(c, [x + w, y + h, z], [x, y + h, z + d]); }
      function building(x, y, z, w, h, d) { var lv, cl; col = 1; box(x, y, z, w, h, d); col = 0; for (lv = y + .10; lv < y + h - .03; lv += .20) { line([x, lv, z + d + .008], [x + w, lv, z + d + .008]); line([x, lv, z], [x, lv, z + d]); } for (cl = x + .13; cl < x + w - .05; cl += .21) line([cl, y, z + d + .012], [cl, y + h, z + d + .012]); }
      function cottage(x, y, z, s) {
        function at(a, b, c) { return [x + a * s, y + b * s, z + c * s]; } function ht(u) { return 1.09 - .65 * Math.abs(u); }
        var us = [-.6, 0], i, dp, v, u, deps = [-.54, .54], sides = [-.6, .6];
        for (i = 0; i < 2; i++) { u = us[i]; face(at(u, ht(u), -.57), at(u + .6, ht(u + .6), -.57), at(u, ht(u), .57)); }
        for (i = 0; i < 2; i++) { dp = deps[i]; for (v = .025; v < 1.06; v += .076) for (u = -.58; u < .6; u += .068) { if (v > ht(u) || (dp > 0 && Math.abs(u) > .2 && Math.abs(u) < .46 && v > .29 && v < .52)) continue; pts.push(at(u, v, dp).concat([col])); } }
        for (i = 0; i < 2; i++) { u = sides[i]; face(at(u, 0, -.54), at(u, 0, .54), at(u, ht(u), -.54)); }
      }
      if (idx === 0) {                                  // developer: stacked floor slabs on posts + lattice mast + crane (trolley at rest)
        var m, base = -.82, i, z, x, y, xs, zs;
        col = 1; for (i = 0; i < 4; i++) box(-.13, base + i * .31, -.51, 1.13, .067, .97);
        xs = [-.1, .44, .96]; zs = [-.48, .43]; for (x = 0; x < 3; x++) for (z = 0; z < 2; z++) line([xs[x], base, zs[z]], [xs[x], .26, zs[z]]);
        col = 0; box(-1.05, base - .05, -.28, .43, .08, .56);
        [-.92, -.73].forEach(function (px) { var yy, q; [-.13, .13].forEach(function (pz) { line([px, base, pz], [px, .98, pz]); }); for (yy = base; yy < .76; yy += .25) { line([px, yy, -.13], [px, yy + .25, .13]); line([px, yy, .13], [px, yy + .25, -.13]); } });
        [-.12, .12].forEach(function (pz) { var xx; line([-1.17, .78, pz], [1.10, .78, pz]); line([-1.17, .98, pz], [1.10, .98, pz]); for (xx = -1.17; xx < .88; xx += .23) line([xx, .78, pz], [xx + .23, .98, pz]); });
        line([-.83, .98, 0], [-.83, 1.19, 0]); line([-.83, 1.19, 0], [.87, .98, 0]);
        x = .64; line([x, .78, 0], [x, .40, 0]); line([x, .40, 0], [x + .08, .36, 0]); line([x + .08, .36, 0], [x + .13, .44, 0]);
      } else if (idx === 1) {                           // agency: a plinth with five towers
        col = 1; box(-1.08, -.89, -.66, 2.15, .065, 1.30);
        building(-.94, -.825, -.48, .45, .86, .45); building(-.29, -.825, -.43, .52, 1.73, .50); building(.49, -.825, -.48, .45, 1.26, .46); building(-.76, -.825, .25, .43, .58, .30); building(.14, -.825, .23, .55, .73, .33);
        col = 0; line([-.03, .905, -.18], [-.03, 1.09, -.18]);
      } else if (idx === 2) {                           // buy / sell: a cottage inside two curved arrows
        var R = 1.12, k, j, st, en, rr, tip;
        function ar(a, r) { return [r * Math.cos(a), -.68, r * Math.sin(a)]; }
        cottage(0, -.56, 0, 1.01);
        for (k = 0; k < 2; k++) {
          col = k; st = k * Math.PI; en = st + 2.50;
          [R - .049, R + .049].forEach(function (r) { for (j = 0; j < 36; j++) line(ar(st + 2.50 * j / 36, r), ar(st + 2.50 * (j + 1) / 36, r)); });
          tip = ar(en + .23); line(ar(en - .05, R - .20), tip); line(tip, ar(en - .05, R + .20)); line(ar(en - .05, R - .20), ar(en - .05, R - .049)); line(ar(en - .05, R + .20), ar(en - .05, R + .049));
        }
      } else if (idx === 4) {                           // real estate: a slim twisting tower and a shorter one beside it (small gap); square floor plates taper and turn, lit corner edges, spire
        SP = .05;
        function twr(cx, cz, W0, base, top, twist, N, spire, flip) {
          var tt, k, pod = .1;
          function corner(tq, sx, sz) { var w2 = W0 * (1 - .24 * tq) / 2, a3 = flip * tq * twist, c3 = Math.cos(a3), s3 = Math.sin(a3), x3 = sx * w2, z3 = sz * w2; return [cx + x3 * c3 + z3 * s3, base + pod + tq * (top - base - pod), cz - x3 * s3 + z3 * c3]; }
          col = 1; box(cx - W0 * .62, base - .02, cz - W0 * .62, W0 * 1.24, pod + .02, W0 * 1.24);
          for (tt = 0; tt <= N; tt += 2) { var tq = tt / N, cs4 = [corner(tq, 1, 1), corner(tq, 1, -1), corner(tq, -1, -1), corner(tq, -1, 1)]; col = tt % 6 === 0 ? 1 : 0; for (k = 0; k < 4; k++) line(cs4[k], cs4[(k + 1) % 4]); }
          col = 1; [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(function (sg) { for (tt = 0; tt < N; tt++) line(corner(tt / N, sg[0], sg[1]), corner((tt + 1) / N, sg[0], sg[1])); });
          col = 1; line([cx, top, cz], [cx, top + spire, cz]);
        }
        twr(-.3, 0, .62, -1.12, 1.12, 1.35, 34, .42, 1);                  // the tall one
        twr(.4, .05, .5, -1.12, .3, 1.0, 22, .16, -1);                    // the shorter neighbour, turning the other way
      } else if (idx === 6) {                           // buy / sell: two arrows spiral up around one axis (an exchange: one goes in, one goes out) to a roof on top - tall and the same from every side
        var RR = .56, ar, sa, ea, hn, hk, hp, hq, hy0 = -.95, hy1 = .42, TURN = 1.35 * TAU;
        function hel(ar2, u) { var a = ar2 * Math.PI + u * TURN; return [RR * Math.cos(a), hy0 + (hy1 - hy0) * u, RR * Math.sin(a)]; }
        SP = .03; col = 0;
        for (ar = 0; ar < 2; ar++) {
          hn = 330; for (hk = 0; hk < hn; hk++) line(hel(ar, hk / hn * .94), hel(ar, (hk + 1) / hn * .94));
          col = 1; hp = hel(ar, .94); hq = hel(ar, .85);
          [-1, 1].forEach(function (sd) { var q = hel(ar, .85); q = [q[0] * (1 + sd * .3), q[1], q[2] * (1 + sd * .3)]; line(hp, q); });
          col = 0;
        }
        col = 1; SP = .034;
        [-.34, -.17, 0, .17, .34].forEach(function (zz) { line([-.62, .5, zz], [0, 1.02, zz]); line([0, 1.02, zz], [.62, .5, zz]); });
        line([-.62, .5, -.34], [-.62, .5, .34]); line([.62, .5, -.34], [.62, .5, .34]); line([0, 1.02, -.34], [0, 1.02, .34]);
        line([-.62, .5, -.34], [.62, .5, -.34]); line([-.62, .5, .34], [.62, .5, .34]);
      } else if (idx === 5) {                           // buy / sell: a map pin made of stacked rings, a small house inside it, ripples under its tip
        var tipY = -.95, cyH = .36, RH = .6, dd = cyH - tipY, ytg = cyH - RH * RH / dd, rtg = RH * Math.sqrt(1 - (RH / dd) * (RH / dd)), prof = [], yy, rr2, az, kk, j5;
        for (yy = tipY + .02; yy <= cyH + RH - .01; yy += .045) { rr2 = yy >= ytg ? Math.sqrt(Math.max(0, RH * RH - (yy - cyH) * (yy - cyH))) : rtg * (yy - tipY) / (ytg - tipY); prof.push([yy, rr2]); }
        col = 0;
        prof.forEach(function (pr, i) { if (i % 2) return; var n5 = Math.max(6, Math.round(TAU * pr[1] / SP)); for (j5 = 0; j5 < n5; j5++) { az = TAU * j5 / n5; pts.push([pr[1] * Math.cos(az), pr[0], pr[1] * Math.sin(az), col]); } });
        col = 1; for (kk = 0; kk < 8; kk++) { az = TAU * kk / 8 + .2; for (j5 = 0; j5 < prof.length; j5 += 1) { if (j5 % 2) continue; pts.push([prof[j5][1] * Math.cos(az), prof[j5][0], prof[j5][1] * Math.sin(az), col]); } }
        SP = .04; col = 1;
        function hp(x, y, z) { return [x, cyH - .02 + y, z]; }
        [.12, -.12].forEach(function (z) { var o = [[-.3, -.2], [.3, -.2], [.3, .06], [0, .3], [-.3, .06]], i; for (i = 0; i < 5; i++) line(hp(o[i][0], o[i][1], z), hp(o[(i + 1) % 5][0], o[(i + 1) % 5][1], z)); });
        [[-.3, -.2], [.3, -.2], [.3, .06], [-.3, .06], [0, .3]].forEach(function (c) { line(hp(c[0], c[1], .12), hp(c[0], c[1], -.12)); });
        col = 0; line(hp(-.07, -.2, .125), hp(-.07, -.02, .125)); line(hp(.07, -.2, .125), hp(.07, -.02, .125)); line(hp(-.07, -.02, .125), hp(.07, -.02, .125));
        SP = .072; col = 1;
        [.5, .86].forEach(function (rad, i) { col = i; var n6 = Math.round(TAU * rad / SP), j6; for (j6 = 0; j6 < n6; j6++) pts.push([rad * Math.cos(TAU * j6 / n6), tipY, rad * Math.sin(TAU * j6 / n6), col]); });
      } else {                                          // rent: a ringed bow and a key outline, laid diagonally
        var L, rad, a2, b2, ol = [[-.14, .13], [1.03, .13], [1.14, .035], [1.14, -.29], [.91, -.29], [.91, -.12], [.73, -.12], [.73, -.32], [.50, -.32], [.50, -.13], [-.14, -.13]];
        function at2(x, y, z) { return [x * .83 + y * .56, y * .83 - x * .56, z]; }
        for (L = 0; L < 4; L++) {
          var zz = -.135 + .09 * L; col = L < 2 ? 1 : 0;
          [.29, .37, .45, .53].forEach(function (rd) { for (var j2 = 0; j2 < 48; j2++) { var aa = TAU * j2 / 48, bb = TAU * (j2 + 1) / 48; line(at2(-.62 + rd * Math.cos(aa), rd * Math.sin(aa), zz), at2(-.62 + rd * Math.cos(bb), rd * Math.sin(bb), zz)); } });
          ol.forEach(function (q, n) { var nx = ol[(n + 1) % ol.length]; line(at2(q[0], q[1], zz), at2(nx[0], nx[1], zz)); });
          line(at2(-.12, .035, zz), at2(1.03, .035, zz));
        }
      }
      return pts;
    }
    function constellation(idx) {
      return function (r) {
        var core = constScene(idx), out = [], i, c, sp, n = 690, la, ra, sh, sf, sc = idx >= 4 ? 1.12 : .81;
        for (i = 0; i < core.length; i++) { c = core[i]; sp = r(); out.push([c[0] * sc, c[1] * sc, c[2] * sc, .35 + .62 * sp, sp, 0, c[3]]); }
        for (i = 0; i < n; i++) { la = Math.asin(r() * 2 - 1); ra = 1.26 + Math.pow(r(), .65) * .6; sh = r(); sf = Math.cos(la) * ra; var an = r() * TAU; out.push([Math.cos(an) * sf, Math.sin(la) * ra, Math.sin(an) * sf, .07 + .45 * Math.pow(sh, 6), sh, 0, 3]); }
        var f = function () { return out[0]; }; f.pts = out; f.fit = 3.72; return f;
      };
    }
    var GEN = {
      /* a slim twisting tower: square floor plates that taper and turn as they rise, on a low podium, with a lit spire */
      tower: function (r) {
        var base = -2.4, pod = .4, top = 2.1, N = 30, box = { cx: 0, cy: base + pod / 2, cz: 0, w: 3.5, h: pod, d: 3.5, top: .8 }, bp = boxPick(box);
        function W(t) { return 2.1 * (1 - .22 * t); }
        function plate(t, side, u) {
          var w = W(t), a = t * 1.3, hh = w / 2, x, z, nx, nz;
          if (side === 0) { x = u * w; z = hh; nx = 0; nz = 1; } else if (side === 1) { x = hh; z = -u * w; nx = 1; nz = 0; } else if (side === 2) { x = -u * w; z = -hh; nx = 0; nz = -1; } else { x = -hh; z = u * w; nx = -1; nz = 0; }
          var c = Math.cos(a), s = Math.sin(a); return [[x * c + z * s, base + pod + t * (top - base - pod), -x * s + z * c], [nx * c + nz * s, 0, -nx * s + nz * c]];
        }
        return function () {
          var roll = r(), t, pn, side = Math.floor(r() * 4), u = r() - .5, k;
          if (roll < .38) { t = r(); if (r() < .55) t = Math.min(1, Math.max(0, (Math.round(t * N) + (r() - .5) * .3) / N)); pn = plate(t, side, u); return shell(r, pn[0], pn[1], .05); }
          if (roll < .60) { t = Math.floor(r() * (N + 1)) / N; pn = plate(t, side, u); return fuzz(r, pn[0], .028); }
          if (roll < .74) { t = r(); var w = W(t), a = t * 1.3, sx = r() < .5 ? -1 : 1, sz = r() < .5 ? -1 : 1, c = Math.cos(a), s = Math.sin(a), x = sx * w / 2, z = sz * w / 2; return fuzz(r, [x * c + z * s, base + pod + t * (top - base - pod), -x * s + z * c], .034); }
          if (roll < .80) { t = .06 + r() * .9; pn = plate(t, side, (r() - .5) * .8); return [pn[0][0] + pn[1][0] * .01, pn[0][1], pn[0][2] + pn[1][2] * .01, pn[1][0], 0, pn[1][2], 1]; }
          if (roll < .86) { k = r(); return fuzz(r, [0, top + k * 1.05, 0], .02 * (1 - k * .5), k > .8 ? 1 : 0); }
          if (roll < .94) { var q = onBox(r, box, bp); return shell(r, q[0], q[1], .06); }
          return halo(r, 1.8, 3.0, base);
        };
      },
      /* two rings, each passing through the other: partnership. Gold hubs sit on the rings, one "deal" bead where they meet. */
      rings: function (r) {
        var R = 2.0, tube = .19, off = .72, tilt = .4, ct = Math.cos(tilt), st = Math.sin(tilt), tx = .62, cx = Math.cos(tx), sx = Math.sin(tx), hubs = [];
        for (var i = 0; i < 5; i++) { hubs.push([0, i / 5 * TAU + .3]); hubs.push([1, i / 5 * TAU + .9]); }
        function onRing(which, a) { var ca = Math.cos(a), sa = Math.sin(a); return which ? { c: [off + R * ca, 0, R * sa], rad: [ca, 0, sa], ax: [0, 1, 0] } : { c: [-off + R * ca, R * sa, 0], rad: [ca, sa, 0], ax: [0, 0, 1] }; }
        function tiltP(p) { var y = p[1] * cx - p[2] * sx, z = p[1] * sx + p[2] * cx; return [p[0] * ct - y * st, p[0] * st + y * ct, z]; }
        function out(s) { var p = tiltP(s), n = tiltP([s[3], s[4], s[5]]); return [p[0], p[1], p[2], n[0], n[1], n[2], s[6]]; }
        return function () {
          var roll = r(), which = r() < .5 ? 0 : 1, a = r() * TAU, rg = onRing(which, a), th = r() * TAU, dir, p, h, k;
          if (roll < .62) { dir = [rg.rad[0] * Math.cos(th) + rg.ax[0] * Math.sin(th), rg.rad[1] * Math.cos(th) + rg.ax[1] * Math.sin(th), rg.rad[2] * Math.cos(th) + rg.ax[2] * Math.sin(th)]; p = [rg.c[0] + dir[0] * tube, rg.c[1] + dir[1] * tube, rg.c[2] + dir[2] * tube]; return out(shell(r, p, dir, .06)); }
          if (roll < .78) return out(fuzz(r, rg.c, tube * .55));                                    // the dim core of the tube
          if (roll < .88) { h = hubs[Math.floor(r() * hubs.length)]; rg = onRing(h[0], h[1]); k = fuzz(r, rg.c, .27, 1); return out(k); }   // gold hubs
          if (roll < .93) { k = fuzz(r, [0, 0, 0], .2, 1); return out(k); }                          // the bead where they meet
          return halo(r, 1.4, 2.6, -R * .98);
        };
      },
      /* a gabled house: shell walls, roof planes with tile rows, a lit door and windows, a chimney and a short path */
      house: function (r) {
        var W = 3.3, D = 2.2, y0 = -2.35, y1 = -.55, ridge = 1.1, hw = W / 2, hd = D / 2, ov = .3, zr = hd + .18, y = y1;
        var wall = { cx: 0, cy: (y0 + y1) / 2, cz: 0, w: W, h: y1 - y0, d: D, top: 0, front: 1.3 }, wp = boxPick(wall), chim = { cx: .75, cy: .55, cz: -.25, w: .34, h: .9, d: .34, top: .5 }, cp = boxPick(chim);
        function roofPt(side, s, z) { var ex = side * (hw + ov); return [ex * (1 - s), y1 - .05 + (ridge - y1 + .05) * s, z]; }
        var rn = [[-.72, .7, 0], [.72, .7, 0]];
        function pane(cx, cy, w, h) { return function () { var u, v; do { u = r() - .5; v = r() - .5; } while (Math.abs(u) < .035 || Math.abs(v) < .035); return [cx + u * w, cy + v * h]; }; }
        var win1 = pane(.55, -1.35, .85, .75), win2 = pane(-.15, -1.35, .75, .75);
        var E = [], Z = zr, eh = y1 - .05;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c, i, all) { var n2 = all[(i + 1) % 4]; E.push([[c[0] * hw, y0, c[1] * hd], [c[0] * hw, y1, c[1] * hd]]); E.push([[c[0] * hw, y0, c[1] * hd], [n2[0] * hw, y0, n2[1] * hd]]); E.push([[c[0] * hw, y1, c[1] * hd], [n2[0] * hw, y1, n2[1] * hd]]); });
        E.push([[0, ridge + .02, -Z], [0, ridge + .02, Z]]); E.push([[-hw - ov, eh, -Z], [-hw - ov, eh, Z]]); E.push([[hw + ov, eh, -Z], [hw + ov, eh, Z]]);
        [-Z, Z].forEach(function (zz) { E.push([[-hw - ov, eh, zz], [0, ridge + .02, zz]]); E.push([[hw + ov, eh, zz], [0, ridge + .02, zz]]); });
        var pickE = weighted(E, function (s) { return Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1], s[1][2] - s[0][2]); });
        return function () {
          var roll = r(), q, s, side, z, p, n, a, b, t;
          if (roll < .20) { q = onBox(r, wall, wp); return shell(r, q[0], q[1], .045); }
          if (roll < .30) { b = 1 - Math.sqrt(r()); z = r() < .5 ? hd : -hd; return shell(r, [(r() - .5) * 2 * hw * (1 - b), y1 + (ridge - y1) * b * .9, z], [0, 0, z > 0 ? 1 : -1], .05); }   // gable triangle
          if (roll < .42) { side = r() < .5 ? -1 : 1; s = Math.sqrt(r()); if (r() < .5) s = Math.round(s * 9) / 9 + (r() - .5) * .03; s = Math.min(1, Math.max(0, s)); z = (r() - .5) * 2 * zr; p = roofPt(side, s, z); n = rn[side < 0 ? 0 : 1]; return shell(r, p, n, .05); }
          if (roll < .68) { var sg = pickE(r), u2 = r(); return fuzz(r, [sg[0][0] + (sg[1][0] - sg[0][0]) * u2, sg[0][1] + (sg[1][1] - sg[0][1]) * u2, sg[0][2] + (sg[1][2] - sg[0][2]) * u2], .026); }   // edges: corners, eaves, ridge, rakes
          if (roll < .78) { var w1 = r() < .62 ? win1() : null; if (w1) return [w1[0], w1[1], hd + .012, 0, 0, 1, 1]; w1 = win2(); return [hw + .012, w1[1], w1[0] * .9, 1, 0, 0, 1]; }
          if (roll < .83) { return [-.75 + (r() - .5) * .62, y0 + r() * .9, hd + .012, 0, 0, 1, r() < .55 ? 1 : 0]; }   // door
          if (roll < .86) { var e = r(); if (e < .5) return fuzz(r, [-.75 + (r() < .5 ? -.33 : .33), y0 + r() * .95, hd + .02], .022); return fuzz(r, [-.75 + (r() - .5) * .7, y0 + .95, hd + .02], .022); }
          if (roll < .91) { q = onBox(r, chim, cp); return shell(r, q[0], q[1], .06); }
          if (roll < .93) return fuzz(r, [-.75 + (r() - .5) * .34, y0, hd + .15 + r() * 1.9], .03, r() < .12 ? 1 : 0);   // path
          return halo(r, 1.6, 2.7, y0);
        };
      },
      /* a map pin standing on two ripple rings: "find a property / sell yours" (replaces the house). Teardrop shell with a front hole, a warm bead inside it. */
      pin: function (r) {
        var R = 1.2, cy = .8, ty = -1.9, d = cy - ty, yt = cy - R * R / d, rt = R * Math.sqrt(1 - (R / d) * (R / d)), H = yt - ty, sl = Math.hypot(rt, H), hole = .5, zr = Math.sqrt(R * R - hole * hole);
        return function () {
          var roll = r(), a = r() * TAU, ca = Math.cos(a), sa = Math.sin(a), y, rho, p, n, u, k, ring;
          if (roll < .34) {                                                    // head: sphere cap above the tangent circle (uniform in height = uniform in area)
            for (var g = 0; g < 8; g++) { y = yt + r() * (cy + R - yt); rho = Math.sqrt(Math.max(0, R * R - (y - cy) * (y - cy))); p = [rho * ca, y, rho * sa]; if (!(p[2] > 0 && p[0] * p[0] + (y - cy) * (y - cy) < hole * hole)) break; }
            return shell(r, p, [p[0] / R, (y - cy) / R, p[2] / R], .05);
          }
          if (roll < .62) { u = Math.sqrt(r()); rho = rt * u; y = ty + H * u; return shell(r, [rho * ca, y, rho * sa], [H * ca / sl, -rt / sl, H * sa / sl], .05); }   // cone down to the tip
          if (roll < .70) { a = r() * TAU; return [Math.cos(a) * hole, cy + Math.sin(a) * hole, zr + .02, 0, 0, 1, 1]; }                                     // lit rim of the hole
          if (roll < .76) return fuzz(r, [0, cy, 0], .36, 1);                                                                                              // the bead inside
          if (roll < .90) { ring = r() < .5 ? 1.5 : 2.4; a = r() * TAU; return fuzz(r, [Math.cos(a) * ring, ty - .08, Math.sin(a) * ring], .045, 0); }       // ripples
          return halo(r, 1.2, 2.9, ty - .08);
        };
      },
      /* a key: ring bow, shaft, three teeth, warm lit studs (rent) */
      key: function (r) {
        var bowY = 2.1, R = .8, tube = .2, sr = .17, top = bowY - R - .05, bot = -2.4, tilt = .28, ct = Math.cos(tilt), st = Math.sin(tilt);
        var teeth = [[-2.4, -2.0, .62], [-1.75, -1.35, .5], [-1.1, -.72, .62]].map(function (q) { var b = { cx: sr + q[2] / 2 - .02, cy: (q[0] + q[1]) / 2, cz: 0, w: q[2], h: q[1] - q[0], d: .3, top: .8 }; return { b: b, p: boxPick(b) }; });
        function T(s) { return [s[0] * ct - s[1] * st, s[0] * st + s[1] * ct, s[2], s[3] * ct - s[4] * st, s[3] * st + s[4] * ct, s[5], s[6]]; }
        return function () {
          var roll = r(), a = r() * TAU, th = r() * TAU, ca = Math.cos(a), sa = Math.sin(a), d, p, y, q, k;
          if (roll < .34) { d = [ca * Math.cos(th), sa * Math.cos(th), Math.sin(th)]; p = [R * ca + d[0] * tube, bowY + R * sa + d[1] * tube, d[2] * tube]; return T(shell(r, p, d, .05)); }
          if (roll < .42) return T(fuzz(r, [R * ca, bowY + R * sa, 0], tube * .5));
          if (roll < .64) { y = bot + r() * (top - bot); d = [ca, 0, sa]; return T(shell(r, [d[0] * sr, y, d[2] * sr], d, .05)); }
          if (roll < .70) return T(fuzz(r, [0, bot + r() * (top - bot), 0], sr * .5));
          if (roll < .88) { k = teeth[Math.floor(r() * 3)]; q = onBox(r, k.b, k.p); return T(shell(r, q[0], q[1], .05, r() < .15 ? 1 : 0)); }
          if (roll < .93) return T(fuzz(r, [(R + tube) * ca, bowY + (R + tube) * sa, 0], .05, 1));
          return halo(r, 1.2, 2.3, bot);
        };
      }
    };
    GEN.towers = GEN.tower; GEN.globe = GEN.rings;
    GEN.cDev = constellation(0); GEN.cCity = constellation(1); GEN.cHome = constellation(2); GEN.cRent = constellation(3); GEN.cTower = constellation(4); GEN.cPin = constellation(5); GEN.cSign = constellation(6);
    function geometry(kind, count) {
      var key = kind + ':' + count; if (geo[key]) return geo[key];
      var seed = { tower: 11, rings: 41, house: 59, pin: 73, key: 83, cDev: 101, cCity: 103, cHome: 107, cRent: 109, cTower: 113, cPin: 127, cSign: 131 }[kind] || 11, r = mulberry(seed), sample = (GEN[kind] || GEN.tower)(r), rr = mulberry(7), S = [], i, j, s, minY = 1e9, maxY = -1e9;
      if (sample.pts) {                                   // finished constellation: every point, centred on the halo sphere, normal.x = brightness, rand.y = size
        S = sample.pts; var kk = 4.7 / sample.fit, np = S.length, ps = new Float32Array(np * 3), nr = new Float32Array(np * 3), rd = new Float32Array(np * 4), tg = new Float32Array(np);
        for (i = 0; i < np; i++) { s = S[i]; ps[i * 3] = s[0] * kk; ps[i * 3 + 1] = s[1] * kk; ps[i * 3 + 2] = s[2] * kk; nr[i * 3] = s[3]; tg[i] = s[6]; for (j = 0; j < 4; j++) rd[i * 4 + j] = rr(); rd[i * 4 + 1] = s[4]; }
        return (geo[key] = { pos: ps, nor: nr, rnd: rd, tag: tg, n: np, mono: true });
      }
      for (i = 0; i < count; i++) { s = sample(); S.push(s); if (s[6] !== 2) { minY = Math.min(minY, s[1]); maxY = Math.max(maxY, s[1]); } }
      var k = 4.7 / (maxY - minY), cy = (maxY + minY) / 2, pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), rnd = new Float32Array(count * 4), tag = new Float32Array(count);
      for (i = 0; i < count; i++) {
        s = S[i]; var halo = s[6] === 2;
        pos[i * 3] = s[0] * k; pos[i * 3 + 1] = halo ? (minY - cy) * k - .02 : (s[1] - cy) * k; pos[i * 3 + 2] = s[2] * k;
        nor[i * 3] = s[3]; nor[i * 3 + 1] = s[4]; nor[i * 3 + 2] = s[5]; tag[i] = s[6];
        for (j = 0; j < 4; j++) rnd[i * 4 + j] = rr();
      }
      return (geo[key] = { pos: pos, nor: nor, rnd: rnd, tag: tag, n: count });
    }
    var VS = 'attribute vec3 aPos;attribute vec3 aNor;attribute vec4 aRand;attribute float aTag;uniform mat4 uMV;uniform mat4 uProj;uniform mat3 uNM;uniform float uTime,uAsm,uBurst,uPull,uSize,uDpr,uLight,uHover,uMotion,uRadius,uPush,uMono;uniform vec2 uCursor;uniform vec3 uWarm,uCool;varying vec3 vColor;varying float vAlpha;' +
      'float hash(float x){return fract(sin(x*127.1)*43758.5453);}float h3(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}' +
      'float vnoise(vec3 x){vec3 i=floor(x);vec3 f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}' +
      'void main(){float fp=smoothstep(aRand.x*0.35,0.65+aRand.x*0.35,uAsm);' +
      'vec3 rv=vec3(hash(aRand.w*91.3+aRand.x*17.0),hash(aRand.w*53.7+aRand.y*29.0+1.3),hash(aRand.w*37.1+aRand.z*41.0+2.1))-0.5;' +
      'vec3 p=aPos*(1.0+uBurst*(0.05+0.18*aRand.y))+rv*uBurst*0.9;' +
      'if(uMono>0.5){if(aTag>2.5){float oa=uTime*(0.11+aRand.z*0.24)*uMotion;float oc=cos(oa),os=sin(oa);p=vec3(p.x*oc+p.z*os,p.y,p.z*oc-p.x*os);}else{float w=uTime*1.14+aRand.w*6.28;p+=uMotion*(0.022+0.1*pow(aRand.x,7.0))*vec3(cos(w),sin(w*1.1),sin(w));}}p=mix(rv*vec3(9.0,6.5,5.0),p,fp);' +
      'p+=0.012*uMotion*vec3(sin(uTime*0.7+aRand.w*6.28),cos(uTime*0.6+aRand.w*17.0),sin(uTime*0.5+aRand.w*9.0));' +
      'vec4 mv=uMV*vec4(p,1.0);vec2 diff=mv.xy-uCursor;float near=(1.0-smoothstep(0.0,uRadius,length(diff)))*uPull;' +
      'mv.xyz+=normalize(vec3(diff,uRadius*0.25))*near*uPush*(0.55+0.9*aRand.z);' +
      'float pct=vnoise((mv.xyz+vec3(uTime*0.3,uTime*0.15,0.0))*0.85)*2.0-0.5;vec3 hue=clamp(mix(uCool,uWarm,pct),0.0,1.6);' +
      'float ex=clamp(length(aNor),0.0,1.0);vec3 N=normalize(uNM*(aNor/max(ex,0.001)));' +
      'float key=max(dot(N,normalize(vec3(-0.55,0.65,0.55))),0.0);float rim=max(dot(N,normalize(vec3(0.75,-0.45,0.25))),0.0);float facing=smoothstep(-0.35,0.45,N.z);' +
      'vec3 col=hue*(0.5+0.75*key+0.35*rim)+vec3(1.0,0.93,0.8)*pow(key,12.0)*0.5;col*=1.6*(0.45+0.55*facing)*ex*(0.7+0.6*aRand.z);' +
      'if(aTag>0.5&&aTag<1.5){col=mix(col,uWarm*1.7,0.8);col*=1.15;}if(aTag>1.5&&aTag<2.5){col*=0.55;}' +
      'if(uMono>0.5){vec3 mc=(aTag>0.5&&aTag<1.5)?vec3(0.86,0.92,1.0):vec3(1.0,0.98,0.98);mc=mix(mc,(aTag>0.5&&aTag<1.5)?vec3(0.04,0.1,0.32):vec3(0.07,0.1,0.22),uLight);col=mc*(0.5+1.0*aNor.x);}' +
      'col=mix(col,col*0.72,uLight);' +
      'gl_Position=uProj*mv;float glow=uMono>0.5?clamp(0.45+aNor.x,0.0,1.5)*1.15:clamp(length(col),0.0,1.5);' +
      'gl_PointSize=(uSize*uDpr*(0.55+aRand.y*0.7+glow*0.45)*(1.0+0.12*uHover)*(1.0+0.35*uLight)+near*uDpr*3.2)*(7.6/-mv.z)*((aTag>1.5&&aTag<2.5)?0.7:1.0)*(uMono>0.5?0.78:1.0);' +
      'float tw=0.8+0.2*sin(uTime*1.7+aRand.w*60.0);' +
      'vAlpha=clamp(0.38+glow*0.8,0.0,1.0)*mix(1.0,tw,uMotion)*fp*((aTag>1.5&&aTag<2.5)?0.6:1.0)*mix(1.0,1.5,uLight)*(1.0+0.08*uHover);vColor=col;}';
    var FS = 'precision mediump float;varying vec3 vColor;varying float vAlpha;void main(){float d=length(gl_PointCoord-0.5);if(d>0.5)discard;float s=smoothstep(0.5,0.0,d);gl_FragColor=vec4(vColor,s*s*1.6*vAlpha);}';
    function mul(a, b) { var o = new Array(16), c, r; for (c = 0; c < 4; c++) for (r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
    function rotY(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
    function rotX(a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
    function persp(asp) { var t = 1 / Math.tan(FOV / 2), n = .1, f = 60; return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; }
    function lum(css) { var m = /rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/.exec(css || ''); return m ? (0.2126 * m[1] + 0.7152 * m[2] + 0.0722 * m[3]) / 255 : 1; }
    function shader(gl, type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.console) console.warn('role art shader:', gl.getShaderInfoLog(s)); return null; } return s; }
    function setup(it) {
      var gl = it.gl = it.cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!gl) return false;
      var vs = shader(gl, gl.VERTEX_SHADER, VS), fs = shader(gl, gl.FRAGMENT_SHADER, FS); if (!vs || !fs) return false;
      var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
      gl.useProgram(pr); it.pr = pr; it.U = {};
      ['uMV', 'uProj', 'uNM', 'uTime', 'uAsm', 'uBurst', 'uPull', 'uSize', 'uDpr', 'uLight', 'uHover', 'uMotion', 'uRadius', 'uPush', 'uMono', 'uCursor', 'uWarm', 'uCool'].forEach(function (n) { it.U[n] = gl.getUniformLocation(pr, n); });
      var g = it.g; [['aPos', g.pos, 3], ['aNor', g.nor, 3], ['aRand', g.rnd, 4], ['aTag', g.tag, 1]].forEach(function (a) { var b = gl.createBuffer(), loc = gl.getAttribLocation(pr, a[0]); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a[1], gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, a[2], gl.FLOAT, false, 0, 0); });
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); return true;
    }
    var REST = { tower: -.5, rings: -.35, house: -.2, pin: -.3, key: -.4, cDev: -.58, cCity: -.58, cHome: -.58, cRent: -.58, cTower: -.3, cPin: -.4, cSign: -.5 };
    function build(card, kind, seed, pillar) {
      var cv = document.createElement('canvas'); cv.className = 'ui-art'; cv.setAttribute('aria-hidden', 'true'); cv.setAttribute('role', 'presentation');
      var low = document.documentElement.classList.contains('gl-lite') || (navigator.hardwareConcurrency || 8) <= 4,
        it = { cv: cv, card: card, g: geometry(GEN[kind] ? kind : 'tower', pillar ? (low ? 4200 : 7600) : (low ? 5500 : 11000)), w: 0, h: 0, dpr: 1, on: false, spin: -1, hov: 0, pull: 0, mx: 0, my: 0, tx: 0, ty: 0, px: 0, py: 0, time: seed * 13, asmT: -1, asm: 0, over: false, dead: false, rest: REST[GEN[kind] ? kind : 'tower'] || -.4, theme: null, tc: 0, pillar: !!pillar, kind: kind, cx: null, cy: 0, hs: 0, dim: .6, mxp: 0, myp: 0, delay: (seed - 1) * 140 };
      if (!setup(it)) return null;
      function enter() { var nw = performance.now(); if (reduce.matches || it.spin >= 0 || nw < (it.spinOk || 0)) return; it.spin = nw; kick(); }
      card.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { it.over = true; if (!pillar) { it.px = it.tx; it.py = it.ty; } enter(); } });
      card.addEventListener('pointerleave', function () { it.over = false; kick(); });
      card.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; var r = (pillar ? cv : card).getBoundingClientRect(); it.mxp = e.clientX - r.left; it.myp = e.clientY - r.top; it.tx = ((e.clientX - r.left) / r.width - .5) * 2; it.ty = ((e.clientY - r.top) / r.height - .5) * 2; kick(); });
      var fe = pillar ? (card.querySelector('.ui-p-hit') || card) : card; fe.addEventListener('focus', function () { if (fe.matches(':focus-visible')) { it.over = true; enter(); } }); fe.addEventListener('blur', function () { it.over = false; });
      if (pillar && window.ResizeObserver) new ResizeObserver(function () { kick(); }).observe(cv);
      cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); it.dead = true; cv.style.display = 'none'; });
      if (!io && window.IntersectionObserver) io = new IntersectionObserver(function (es) { es.forEach(function (e) { for (var i = 0; i < items.length; i++) if (items[i].cv === e.target) items[i].on = e.isIntersecting; }); kick(); }, { threshold: 0.01 });
      if (io) io.observe(cv); else it.on = true;
      items.push(it); return cv;
    }
    function size(it) {
      var w = it.cv.clientWidth, h = it.cv.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2);
      if (!w || !h) return false;
      if (it.pillar) d = Math.min(d, 2200 / Math.max(w, h));
      if (w !== it.w || h !== it.h || d !== it.dpr) { it.w = w; it.h = h; it.dpr = d; it.cv.width = Math.round(w * d); it.cv.height = Math.round(h * d); }
      return true;
    }
    function ease(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
    function draw(it, now, dt) {
      if (it.dead || !size(it)) return false;
      var gl = it.gl, U = it.U, still = reduce.matches, p = 0, spin = 0, burst = 0;
      if (it.asmT < 0) { if (it.pillar && !still && !it.card.classList.contains('is-in')) return true; it.asmT = now + (it.pillar ? it.delay : 0); }
      it.asm = still ? 1 : Math.max(0, Math.min(1, (now - it.asmT) / 2200)); var asm = 1 - Math.pow(1 - it.asm, 3);
      if (!still) it.time += dt;
      if (it.spin >= 0) { p = (now - it.spin) / (it.g.mono ? 1700 : 1100); if (p >= 1) { it.spin = -1; it.spinOk = now + 2500; } else { spin = TAU * ease(p); burst = Math.sin(Math.PI * p); } }
      var k = 1 - Math.exp(-dt * 4);
      it.hov += ((it.over && !still ? 1 : 0) - it.hov) * k; it.pull += ((it.over && !still ? 1 : 0) - it.pull) * k; it.mx += (it.tx - it.mx) * k; it.my += (it.ty - it.my) * k; if (!it.pillar) { it.px += (it.tx - it.px) * k; it.py += (it.ty - it.py) * k; }
      if (!it.theme || (it.tc++ % 60) === 0) { var cs = getComputedStyle(it.card); it.theme = { light: lum(cs.color) < .5 }; }
      var t = it.time, light = it.theme.light, W = it.w, H = it.h, asp = W / H, tilx = it.mx, tily = it.my, f = 1, dim = 1, ox = 0, oy = (.5 - .365) * VIS, sc0 = .47;
      if (it.pillar) {                                    // a tall pillar: the sculpture sits inside it, grows when the pillar is hot and moves aside when the pillar opens
        var cl = it.card.classList, open = cl.contains('is-open'), hot = it.over || cl.contains('is-hot'), tcx, tcy, ths, gap = open ? it.card.querySelector('.ui-p-gap') : null, snap = it.cx == null || still;
        if (open) { var gr = gap ? gap.getBoundingClientRect() : null, cr = it.cv.getBoundingClientRect(); tcx = gr && gr.width ? gr.left + gr.width / 2 - cr.left : W * .47; tcy = H * .5; ths = it.g.mono ? Math.min(H * .78, (gr && gr.width ? gr.width : W * .27) * 1.45) : Math.min(H * .62, (gr && gr.width ? gr.width : W * .27) * .9); dim = 1; }
        else { tcx = W / 2; tcy = H * .5; ths = (it.g.mono ? Math.min(W * 1.12, H * .72) : Math.min(W * .9, H * .44)) * (hot ? (it.g.mono ? 1.16 : 1.08) : 1); dim = hot || it.g.mono ? 1 : .62; }
        var k2 = snap ? 1 : 1 - Math.exp(-dt * 5);
        var tp = hot ? ths / (it.g.mono ? 1.16 : 1.08) : ths; if (it.cx == null) { it.cx = tcx; it.cy = tcy; it.hs = ths; it.hp = tp; it.dim = dim; } else { it.hp += (tp - it.hp) * k2; it.cx += (tcx - it.cx) * k2; it.cy += (tcy - it.cy) * k2; it.hs += (ths - it.hs) * k2; it.dim += (dim - it.dim) * k2; }
        dim = it.dim; sc0 = it.hs / H * VIS / 4.7; f = (it.hs / H) / .42; ox = (it.cx / W - .5) * VIS * asp; oy = (.5 - it.cy / H) * VIS;
        tilx = Math.max(-1, Math.min(1, (it.mxp - it.cx) / (it.hs / 2))); tily = Math.max(-1, Math.min(1, (it.myp - it.cy) / (it.hs / 2)));
        it.px += ((it.mxp - W / 2) * VIS / H - it.px) * k; it.py += (-(it.myp - H / 2) * VIS / H - it.py) * k;
      }
      var mono = it.g.mono, ang = it.rest + (still ? 0 : (mono ? t * .12 : Math.sin(t * .52) * .4 + Math.sin(t * .21) * .15)) + spin + (over(it) ? tilx * (mono ? .1 : .32) : 0), pit = (mono ? .3 : .22) + (still ? 0 : Math.sin(t * .37 + 1.2) * .05) + (over(it) ? tily * (mono ? .08 : .2) : 0);
      var sc = sc0 * (1 + (mono ? 0 : .06) * it.hov), R = mul(rotX(pit), rotY(ang)), mv = [R[0] * sc, R[1] * sc, R[2] * sc, 0, R[4] * sc, R[5] * sc, R[6] * sc, 0, R[8] * sc, R[9] * sc, R[10] * sc, 0, ox, oy, -ZCAM, 1];
      gl.viewport(0, 0, it.cv.width, it.cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (light) gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE);
      gl.uniformMatrix4fv(U.uMV, false, mv); gl.uniformMatrix4fv(U.uProj, false, persp(it.w / it.h)); gl.uniformMatrix3fv(U.uNM, false, [R[0], R[1], R[2], R[4], R[5], R[6], R[8], R[9], R[10]]);
      gl.uniform1f(U.uMono, it.g.mono ? 1 : 0); gl.uniform1f(U.uTime, t); gl.uniform1f(U.uAsm, asm); gl.uniform1f(U.uBurst, burst); gl.uniform1f(U.uPull, it.pull); gl.uniform1f(U.uSize, 1.3 * (.55 + .45 * dim)); gl.uniform1f(U.uDpr, it.pillar ? Math.max(.5, it.dpr * (it.g.mono ? it.hp : it.hs) / 214) : it.dpr); gl.uniform1f(U.uLight, light ? 1 : 0); gl.uniform1f(U.uHover, it.g.mono ? 0 : it.hov * (.5 + .5 * dim)); gl.uniform1f(U.uMotion, still ? 0 : 1);
      gl.uniform1f(U.uRadius, VIS * .29 * f); gl.uniform1f(U.uPush, VIS * .028 * f); if (it.pillar) gl.uniform2f(U.uCursor, it.px, it.py); else gl.uniform2f(U.uCursor, it.px * VIS * .5 * (it.w / it.h), -it.py * VIS * .5);
      if (light) { gl.uniform3f(U.uWarm, .66, .36, .0); gl.uniform3f(U.uCool, .08, .17, .46); } else { gl.uniform3f(U.uWarm, 1, .7, .2); gl.uniform3f(U.uCool, .5, .66, .98); }
      gl.drawArrays(gl.POINTS, 0, it.g.n);
      return it.asm < 1 || burst > 0 || !still;
    }
    function over(it) { return it.over || it.hov > .02; }
    var fno = 0;
    function frame(now) {
      raf = 0; var any = false, i, dt = Math.min(.05, (now - (prev || now)) / 1000); prev = now; fno++;
      for (i = items.length - 1; i >= 0; i--) {
        if (!items[i].card.isConnected) { var gl = items[i].gl, ext = gl && gl.getExtension('WEBGL_lose_context'); if (io) io.unobserve(items[i].cv); if (ext) ext.loseContext(); items.splice(i, 1); continue; }
        var itm = items[i];
        if (!itm.on) continue;
        if (itm.pillar && !itm.hov && !itm.over && itm.asm >= 1 && ((fno + i) & 1)) { any = true; continue; }   // idle pillars draw every other frame (4 canvases at once are the heaviest thing on the page)
        var dti = itm.pillar ? Math.min(.05, (now - (itm.lt || now - 16)) / 1000) : dt; itm.lt = now;
        if (draw(itm, now, dti) !== false) any = true;
      }
      if (any && !reduce.matches) raf = requestAnimationFrame(frame);
      else if (any) { for (i = 0; i < items.length; i++) if (items[i].on && items[i].asm < 1) { raf = requestAnimationFrame(frame); break; } }
    }
    function kick() { if (!raf && !document.hidden) { prev = 0; raf = requestAnimationFrame(frame); } }
    document.addEventListener('visibilitychange', kick); window.addEventListener('resize', kick);
    return { build: build, kick: kick };
  })();

  function introFeature() {
    var I = cfg.intro; if (!I) return;
    var hero = document.querySelector(I.section || '.zen-hero'); if (!hero || hero.classList.contains('ui-intro-on')) return;
    if (getComputedStyle(hero).getPropertyValue('--ui-intro-css').trim() !== '1' && I.needsCss !== false) return;   // the intro is styled by the option-B glass CSS (it sets --ui-intro-css); without it leave the original hero alone
    var copy = hero.querySelector(I.copy || '.zen-hero-copy'), h1 = copy && copy.querySelector('h1'); if (!h1) return;
    var T = I.text || {}, LANGS = I.langs || [], KEY = I.storeKey || 'ui-lang', cur = 'en', role = null, sub = 'buy', moved = false, phone = window.matchMedia('(max-width:700px)');
    var ICONS = {
      home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5.5h4V20"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
      building: '<path d="M4 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16"/><path d="M14 9h5a1 1 0 0 1 1 1v11"/><path d="M8 8h2M8 12h2M8 16h2M17 13h0M17 17h0"/><path d="M3 21h18"/>',
      key: '<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 8-8M16 7l3 3M14 9l2 2"/>',
      user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
      globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.5 4 5.6 4 9s-1.4 6.5-4 9c-2.6-2.5-4-5.6-4-9s1.4-6.5 4-9z"/>',
      arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', tag: '<path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8.5" r="1.2"/>', door: '<path d="M14 3h5v18h-5M3 12h11M10 8l4 4-4 4"/>', doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>'
    };
    function svg(n) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || '') + '</svg>'; }
    function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function tr(k) { var d = T[cur]; return d && d[k] != null ? d[k] : ((T.en || {})[k] != null ? T.en[k] : k); }
    function langOf(c) { for (var i = 0; i < LANGS.length; i++) if (LANGS[i].code === c) return LANGS[i]; return null; }
    function jump(sel) { var t = document.querySelector(sel || '#properties'); if (t) t.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' }); }
    function realField(from) {
      var S = I.search || {}, ls = document.querySelectorAll((S.scope || 'body') + ' label'), i, t;      // wide on purpose: on phones the filters feature moves some labels into its own sheet
      for (i = 0; i < ls.length; i++) { if (ls[i].closest('.ui-intro')) continue; t = ls[i].querySelector('span'); if (t && t.textContent.trim().toLowerCase().indexOf(from.toLowerCase()) === 0) return ls[i].querySelector('select,input'); }
      return null;
    }
    function setVal(e, v) { var proto = e.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(e, v); e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }
    function total() { var st = document.querySelector(((I.search || {}).status) || '.dba-sort [role="status"]'), m = st && /\bof\s+([\d,]+)/i.exec(st.textContent); return m ? m[1] : ''; }

    hero.classList.add('ui-intro-on'); hero.setAttribute('data-intro', 'wait');
    var box = el('div', 'ui-intro'), lead = el('p', 'ui-lead'), roles = el('div', 'ui-roles'), tabs = el('div', 'ui-rtabs'), panel = el('div', 'ui-panel'), chip = el('button', 'ui-langchip');
    var pillarsOn = !!I.pillars, pillarsChecked = false, wideMQ = window.matchMedia('(min-width:921px)'), pills = el('div', 'ui-pillars'), pback = el('button', 'ui-pback');   // desktop: four full-height pillars instead of the role cards
    pback.type = 'button'; pills.setAttribute('role', 'group');
    function pillarsReady() {                           // the pillars need their CSS (option B glass file sets --ui-pillars-css); without it keep the old cards
      if (pillarsChecked || !pillarsOn) return pillarsOn; pillarsChecked = true;
      if (getComputedStyle(pills).getPropertyValue('--ui-pillars-css').trim() !== '1') { pillarsOn = false; pills.remove(); pback.remove(); box.classList.remove('has-pillars'); }
      return pillarsOn;
    }
    function usePillars() { return pillarsReady() && wideMQ.matches; }
    roles.setAttribute('role', 'group'); tabs.setAttribute('role', 'tablist'); panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-live', 'polite'); chip.type = 'button';
    var ind = el('i', 'ui-ind'); ind.setAttribute('aria-hidden', 'true');
    box.appendChild(lead); box.appendChild(roles); if (pillarsOn) { box.appendChild(pills); box.classList.add('has-pillars'); hero.appendChild(pback); } box.appendChild(tabs); box.appendChild(panel); hero.appendChild(box); hero.appendChild(chip);
    box.setAttribute('data-s', 'wait'); tabs.hidden = true; panel.hidden = true;
    var mnav = document.querySelector(((cfg.menu || {}).nav) || '.zen-nav nav'), mlang = null;       // phones: the language switch lives in the menu panel (the corner chip is hidden there)
    if (mnav) { mlang = el('button', 'ui-menu-lang'); mlang.type = 'button'; mnav.appendChild(mlang); mlang.addEventListener('click', function () { var sc = document.querySelector('.ui-menu-scrim'); if (sc) sc.click(); openLang(false); }); }

    /* ---- texts / direction ---- */
    function applyLang() {
      var L = langOf(cur) || {}, rtl = L.dir === 'rtl';
      hero.setAttribute('lang', cur); hero.setAttribute('dir', rtl ? 'rtl' : 'ltr'); document.documentElement.setAttribute('data-ui-lang', cur);
      h1.innerHTML = tr('title'); lead.textContent = tr('lead');
      chip.innerHTML = svg('globe') + '<span>' + esc(L.name || cur) + '</span>'; chip.setAttribute('aria-label', tr('language'));
      if (mlang) { mlang.innerHTML = '<span>' + esc(I.menuLabel || 'Language') + '</span><b>' + svg('globe') + esc(L.name || cur) + '</b>'; mlang.setAttribute('aria-label', (I.menuLabel || 'Language') + ': ' + (L.name || cur)); }
      roles.innerHTML = ''; tabs.innerHTML = ''; tabs.appendChild(ind);
      (I.roles || []).forEach(function (r, i) {
        var b = el('button', 'ui-rcard', '<i>' + svg(r.icon) + '</i><span class="ui-rt">' + esc(tr(r.key + '.t')) + '</span><span class="ui-rd">' + esc(tr(r.key + '.d')) + '</span><b>' + svg('arrow') + '</b>');
        if (I.art && !pillarsReady()) { var artCv = RoleArt.build(b, ((I.art.kinds || {})[r.key]) || 'tower', i + 1); if (artCv) b.insertBefore(artCv, b.firstChild); }
        b.type = 'button'; b.style.setProperty('--i', i); b.setAttribute('data-role', r.key); b.addEventListener('click', function () { pick(r.key); }); roles.appendChild(b);
        var t = el('button', 'ui-rtab', svg(r.icon) + '<span>' + esc(tr(r.key + '.t')) + '</span>'); t.type = 'button'; t.setAttribute('role', 'tab'); t.setAttribute('data-role', r.key); t.setAttribute('aria-selected', String(r.key === role));
        t.addEventListener('click', function () { if (r.key !== role) swap(r.key); }); tabs.appendChild(t);
      });
      if (pillarsReady()) { buildPillars(); pback.innerHTML = svg('back') + '<span>' + esc(tr('back')) + '</span>'; }
      if (role && !usePillars()) renderPanel();
      fitTitle(); placeInd(true); placeTop(); if (I.art) RoleArt.kick();
    }

    /* ---- desktop pillars (concept A): four full-height columns, a particle sculpture in each; hover widens one, a click opens it into its services ---- */
    function setU() { var u = Math.min(Math.max(Math.min(window.innerWidth / 1920, window.innerHeight / 1080), .8), 4.5); hero.style.setProperty('--ui-u', u.toFixed(3)); return u; }
    function placeTop() {                              // the pillars start right under the title once the title has reached its corner
      if (!pillarsOn || hero.getAttribute('data-intro') !== 'pick') return;
      var hb = h1.getBoundingClientRect(), hr = hero.getBoundingClientRect(), u = setU();
      hero.style.setProperty('--ui-pt', Math.round(hb.bottom - hr.top + Math.max(18, 26 * u)) + 'px');
    }
    function svcClick(a, e) {
      if (a.href.charAt(0) !== '#') return;
      e.preventDefault(); jump(a.href);
      if (a.map) setTimeout(function () { var m = document.querySelector('.ui-mapbtn'); if (m && m.getAttribute('aria-pressed') !== 'true') m.click(); }, 1000);
      if (a.rent) setTimeout(function () { var bs = document.querySelectorAll('.dba-market button'), i; for (i = 0; i < bs.length; i++) if (/^rent$/i.test(bs[i].textContent.trim()) && !bs[i].disabled && bs[i].getAttribute('aria-pressed') !== 'true') { bs[i].click(); break; } }, 800);
    }
    function pillarEls() { return pills.querySelectorAll('.ui-pillar'); }
    function syncOpen() {
      var ps = pillarEls(), i, on = usePillars() && role;
      for (i = 0; i < ps.length; i++) {
        var open = !!on && ps[i].getAttribute('data-role') === role, d = ps[i].querySelector('.ui-p-detail');
        ps[i].classList.toggle('is-open', open); if (open) ps[i].classList.remove('is-hot'); if (d) { if (open) d.removeAttribute('inert'); else d.setAttribute('inert', ''); }
      }
      pills.classList.toggle('is-deep', !!on); pills.classList.remove('has-hot');
      if (usePillars() && pillarsOn) hero.setAttribute('data-intro', role ? 'deep' : (moved ? 'pick' : hero.getAttribute('data-intro')));
    }
    function setHot(p) {
      var ps = pillarEls(), i; if (pills.classList.contains('is-deep')) return;
      for (i = 0; i < ps.length; i++) ps[i].classList.toggle('is-hot', ps[i] === p);
      pills.classList.toggle('has-hot', !!p);
    }
    function buildPillars() {
      pills.innerHTML = ''; var kinds = (I.art || {}).kinds || {};
      (I.roles || []).forEach(function (r, i) {
        var acts = (I.actions || {})[r.key] || [], p = el('div', 'ui-pillar'), n = '0' + (i + 1);
        p.setAttribute('data-role', r.key); p.style.setProperty('--i', i);
        p.innerHTML = '<span class="ui-p-shade"></span><span class="ui-p-spot"></span>' +
          '<div class="ui-p-top"><div class="ui-p-lab"><span>' + n + '</span><b>' + esc(tr(r.key + '.t')) + '</b>' + (r.badge ? '<em class="ui-p-badge">' + esc(tr('new')) + '</em>' : '') + '</div><span class="ui-p-arrow">' + svg('arrow') + '</span></div>' +
          '<div class="ui-p-bot"><p class="ui-p-ask">' + esc(tr(r.key + '.d')) + '</p>' +
          '<div class="ui-p-more"><div class="ui-p-chips">' + acts.map(function (a) { return '<span>' + esc(tr(r.key + '.' + a.key + '.t')) + '</span>'; }).join('') + '</div></div></div>' +
          '<div class="ui-p-detail" inert><div class="ui-p-intro"><h2 class="ui-p-title">' + esc(tr(r.key + '.t')) + '</h2><p class="ui-p-lead">' + esc(tr(r.key + '.lead')) + '</p></div><span class="ui-p-gap"></span><div class="ui-p-svc"></div></div>' +
          '<button type="button" class="ui-p-hit" aria-label="' + esc(tr(r.key + '.t') + '. ' + tr(r.key + '.d')) + '"></button>';
        var svc = p.querySelector('.ui-p-svc');
        if (r.listing) p.querySelector('.ui-p-detail').classList.add('has-listing');
        else acts.forEach(function (a, k) {
          var x = el('a', 'ui-p-row' + (a.primary ? ' is-primary' : ''), '<b>0' + (k + 1) + '</b><span><strong>' + esc(tr(r.key + '.' + a.key + '.t')) + '</strong><em>' + esc(tr(r.key + '.' + a.key + '.d')) + '</em></span><i>' + svg('arrow') + '</i>');
          x.href = a.href; x.addEventListener('click', function (e) { svcClick(a, e); }); svc.appendChild(x);
        });
        var hit = p.querySelector('.ui-p-hit');
        p.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') setHot(p); });
        p.addEventListener('pointerleave', function () { if (p.classList.contains('is-hot')) setHot(null); });
        p.addEventListener('pointermove', function (e) { var rc = p.getBoundingClientRect(); p.style.setProperty('--mx', (e.clientX - rc.left) + 'px'); p.style.setProperty('--my', (e.clientY - rc.top) + 'px'); });
        hit.addEventListener('focus', function () { if (hit.matches(':focus-visible')) setHot(p); }); hit.addEventListener('blur', function () { if (p.classList.contains('is-hot')) setHot(null); });
        hit.addEventListener('click', function () { pick(r.key); });
        if (hero.getAttribute('data-s-in')) p.classList.add('is-in');
        if (I.art) { var cv = RoleArt.build(p, kinds[r.key] || 'tower', i + 1, true); if (cv) p.insertBefore(cv, p.querySelector('.ui-p-top')); }
        pills.appendChild(p);
      });
      syncOpen();
    }
    /* buyer / seller and rent: the opened pillar shows the search panel, three real listing cards and, below them, the "sell / list" row */
    function fillListing(key) {
      var p = pills.querySelector('.ui-pillar[data-role="' + key + '"]'), svc = p && p.querySelector('.ui-p-svc'); if (!svc) return;
      var acts = (I.actions || {})[key] || [], sellA = acts[acts.length - 1], mapA = null, i;
      for (i = 0; i < acts.length; i++) if (acts[i].map) mapA = acts[i];
      function build() {
        var form = searchForm(key), sh = listings(key), row = null, hd = sh.querySelector('.ui-ishow-h');
        if (mapA && hd) { var mb = el('button', 'ui-p-map', svg('globe') + '<span>' + esc(tr(key + '.' + mapA.key + '.t')) + '</span>'); mb.type = 'button'; mb.addEventListener('click', function () { svcClick(mapA, { preventDefault: function () {} }); }); hd.appendChild(mb); }
        if (sellA) { row = el('a', 'ui-p-row ui-p-sell', '<b>' + svg('tag') + '</b><span><strong>' + esc(tr(key + '.' + sellA.key + '.t')) + '</strong><em>' + esc(tr(key + '.' + sellA.key + '.d')) + '</em></span><i>' + svg('arrow') + '</i>'); row.href = sellA.href; row.addEventListener('click', function (e) { svcClick(sellA, e); }); }
        return { form: form, sh: sh, row: row, wait: form.classList.contains('is-wait') || !!sh.querySelector('.ui-wait') };
      }
      function put(b) { svc.innerHTML = ''; svc.appendChild(b.form); svc.appendChild(b.sh); if (b.row) svc.appendChild(b.row); }
      var b0 = build(); put(b0);
      if (b0.wait) { var tries = 0, iv = setInterval(function () { if (role !== key || !svc.isConnected || ++tries > 20) { clearInterval(iv); return; } var b1 = build(); if (!b1.wait) { put(b1); clearInterval(iv); } }, 400); }
    }
    function openPillar(key) {
      role = key; box.setAttribute('data-s', 'deep'); box.setAttribute('data-role', key); syncOpen();
      var rr = (I.roles || []).filter(function (x) { return x.key === key; })[0]; if (rr && rr.listing) fillListing(key);
      setTimeout(function () { var a = pills.querySelector('.ui-pillar.is-open .ui-p-row, .ui-pillar.is-open .ui-igo'); if (a && role === key) a.focus({ preventScroll: true }); }, reduce.matches ? 0 : 900);
    }
    function closePillar() {
      if (!role) return; var was = role; role = null; box.setAttribute('data-s', 'pick'); box.removeAttribute('data-role'); syncOpen();
      var h = pills.querySelector('.ui-pillar[data-role="' + was + '"] .ui-p-hit'); if (h) h.focus({ preventScroll: true });
    }
    pback.addEventListener('click', closePillar);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && role && usePillars() && !document.querySelector('dialog[open], .ui-lang')) closePillar(); });
    window.addEventListener('resize', function () { setU(); placeTop(); fitTitle(); });
    function placeInd(now) {                          // the gold pill slides under the selected tab
      var t = tabs.querySelector('.ui-rtab[aria-selected="true"]'); if (!t || tabs.hidden) return;
      if (now) ind.style.transition = 'none'; ind.style.width = t.offsetWidth + 'px'; ind.style.height = t.offsetHeight + 'px'; ind.style.transform = 'translate(' + t.offsetLeft + 'px,' + t.offsetTop + 'px)';
      if (now) { void ind.offsetWidth; ind.style.transition = ''; }
    }
    function fitTitle() {                             // the big title always keeps its two lines: shrink it if a language is too wide for the screen
      hero.style.removeProperty('--ui-fit'); var st = hero.getAttribute('data-intro'); if (st !== 'wait' && st !== 'title') return;
      var cs = getComputedStyle(hero), avail = hero.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), need; h1.style.whiteSpace = 'nowrap'; need = h1.scrollWidth; h1.style.whiteSpace = '';
      if (need > avail && avail > 0) hero.style.setProperty('--ui-fit', Math.max(.5, avail / need * .98).toFixed(3));
    }

    /* ---- panels ---- */
    function actions(key) {
      var list = (I.actions || {})[key] || [], p = el('div', 'ui-acts');
      list.forEach(function (a) {
        var x = el('a', 'ui-act' + (a.primary ? ' is-primary' : ''), '<i>' + svg(a.icon || 'arrow') + '</i><span class="ui-at">' + esc(tr(key + '.' + a.key + '.t')) + '</span><span class="ui-ad">' + esc(tr(key + '.' + a.key + '.d')) + '</span><b>' + svg('arrow') + '</b>');
        x.href = a.href;
        if (a.href.charAt(0) === '#') x.addEventListener('click', function (e) { e.preventDefault(); jump(a.href); });
        p.appendChild(x);
      });
      return p;
    }
    function searchForm(ns) {
      var S = I.search || {}, real = (S.fields || []).map(function (f) { return realField(f.from); });
      var f = el('form', 'ui-isearch'); f.setAttribute('role', 'search'); f.setAttribute('aria-label', tr('buy.search')); f.noValidate = true;
      if (!real.length || real.some(function (r) { return !r; })) { f.className += ' is-wait'; f.innerHTML = '<p>' + esc(tr('loading')) + '</p>'; return f; }
      var h = '';
      (S.fields || []).forEach(function (fd, i) {
        var r = real[i], id = 'ui-is-' + i;
        h += '<label class="ui-if' + (r.tagName === 'INPUT' ? ' ui-it' : '') + '" for="' + id + '"><span>' + esc(tr(fd.key)) + '</span>';
        if (r.tagName === 'SELECT') { h += '<select id="' + id + '">'; Array.prototype.forEach.call(r.options, function (o) { h += '<option value="' + esc(o.value) + '"' + (o.value === r.value ? ' selected' : '') + '>' + esc(o.textContent) + '</option>'; }); h += '</select>'; }
        else h += '<input id="' + id + '" type="search" autocomplete="off" placeholder="' + esc(tr(fd.key + '.ph')) + '" value="' + esc(r.value || '') + '">';
        h += '</label>';
      });
      var n = total();
      h += '<button type="submit" class="ui-igo">' + svg('search') + '<span>' + esc(ns === 'rent' ? tr('rent.go') : (n ? tr('buy.go').replace('{n}', n) : tr('buy.go0'))) + '</span></button>';
      h += '<div class="ui-iq"><span>' + esc(tr('buy.popular')) + '</span>' + (S.quick || []).map(function (q, i) { return '<button type="button" data-q="' + i + '">' + esc(tr(q.key)) + '</button>'; }).join('') + '</div>';
      f.innerHTML = h;
      f.addEventListener('submit', function (e) { e.preventDefault(); (S.fields || []).forEach(function (fd, i) { var v = f.elements[i]; if (real[i] && v) setVal(real[i], v.value); }); jump(S.section || '#properties'); });
      f.addEventListener('click', function (e) {
        var b = e.target instanceof Element ? e.target.closest('button[data-q]') : null; if (!b) return;
        var q = S.quick[+b.getAttribute('data-q')], btns = document.querySelectorAll('.dba-chips button'), k;
        for (k = 0; k < btns.length; k++) if (btns[k].textContent.trim() === q.chip) { btns[k].click(); break; }
        jump(S.section || '#properties');
      });
      return f;
    }
    function listings(ns) {
      var C = I.showcase || {}, cards = document.querySelectorAll(C.card || '.dba-property'), rows = [], i, c, im;
      function tx(root, sel) { var e = sel && root.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }
      for (i = 0; i < cards.length && rows.length < (C.max || 3); i++) {
        c = cards[i]; im = c.querySelector(C.photo || 'img'); if (!im || !(im.currentSrc || im.getAttribute('src'))) continue;
        rows.push({ card: c, src: im.currentSrc || im.getAttribute('src'), area: tx(c, C.area), project: tx(c, C.project), name: tx(c, C.name), price: tx(c, C.price), stage: tx(c, C.stage) });
      }
      var s = el('aside', 'ui-ishow'); s.setAttribute('aria-label', tr('buy.featured'));
      var n = total(); s.appendChild(el('div', 'ui-ishow-h', ns === 'rent' ? '<span>' + esc(tr('rent.featured')) + '</span>' : n ? '<i></i><b>' + esc(n) + '</b> <span>' + esc(tr('buy.live')) + '</span>' : '<span>' + esc(tr('buy.featured')) + '</span>'));
      var l = el('div', 'ui-ishow-l'); s.appendChild(l);
      if (!rows.length) { l.appendChild(el('p', 'ui-wait', esc(tr('loading')))); return s; }
      rows.forEach(function (r) {
        var b = el('button', 'ui-irow', '<span class="ui-iph"><img alt="" decoding="async" draggable="false" src="' + esc(r.src) + '">' + (r.stage ? '<em>' + esc(r.stage) + '</em>' : '') + '</span><span class="ui-itx"><strong>' + esc(r.price) + '</strong><span class="ui-inm">' + esc(r.project || r.name) + '</span><span class="ui-iar">' + esc([r.name, r.area].filter(Boolean).join(' \u00b7 ')) + '</span></span>');
        b.type = 'button'; b.setAttribute('aria-label', (r.name || r.project) + ', ' + r.price);
        b.addEventListener('click', function () { var o = r.card.querySelector(C.open || '.dba-open-photo'); if (o) o.click(); else jump('#properties'); });
        l.appendChild(b);
      });
      return s;
    }
    function renderPanel() {
      panel.innerHTML = ''; var key = role; if (!key) return;
      panel.setAttribute('data-p', key);
      if (key === 'person') {
        var st = el('div', 'ui-sub'); st.setAttribute('role', 'tablist');
        ['buy', 'sell'].forEach(function (k) { var b = el('button', '', esc(tr('sub.' + k))); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(k === sub)); b.addEventListener('click', function () { if (sub !== k) { sub = k; renderPanel(); } }); st.appendChild(b); });
        panel.appendChild(st);
        if (sub === 'buy') {
          var g = el('div', 'ui-pgrid'), form = searchForm(), sh = listings(); g.appendChild(form); g.appendChild(sh); panel.appendChild(g);
          if (form.classList.contains('is-wait') || sh.querySelector('.ui-wait')) {                   // the real filters / cards are not in the page yet: try again for a few seconds
            var tries = 0, iv = setInterval(function () { if (!form.isConnected || role !== 'person' || sub !== 'buy') { clearInterval(iv); return; } if (++tries > 20) { clearInterval(iv); return; } var f2 = searchForm(), s2 = listings(); if (!f2.classList.contains('is-wait') && !s2.querySelector('.ui-wait')) { clearInterval(iv); form.replaceWith(f2); sh.replaceWith(s2); } }, 500);
          }
        } else {
          var sl = el('div', 'ui-sell', '<i>' + svg('tag') + '</i><div><h3>' + esc(tr('sell.t')) + '</h3><p>' + esc(tr('sell.d')) + '</p></div>'), sa = el('a', 'ui-act is-primary', '<span class="ui-at">' + esc(tr('sell.a')) + '</span><b>' + svg('arrow') + '</b>');
          sa.href = (I.sell && I.sell.href) || '/join'; sl.appendChild(sa); panel.appendChild(sl);
        }
      } else {
        panel.appendChild(el('p', 'ui-plead', esc(tr(key + '.lead')))); panel.appendChild(actions(key));
        var alt = (I.alt || {})[key]; if (alt) { var a = el('a', 'ui-alt', esc(tr(key + '.alt')) + ' ' + svg('arrow')); a.href = alt; panel.appendChild(a); }
      }
    }

    /* ---- flow ---- */
    function setTabs(key) { var t = tabs.querySelectorAll('.ui-rtab'), j; for (j = 0; j < t.length; j++) t[j].setAttribute('aria-selected', String(t[j].getAttribute('data-role') === key)); }
    function pick(key) {
      if (role) return; if (usePillars()) { openPillar(key); return; }
      role = key; sub = 'buy'; box.setAttribute('data-s', 'role'); box.setAttribute('data-role', key);
      var cards = roles.querySelectorAll('.ui-rcard'), sel = null, i, rtl = hero.getAttribute('dir') === 'rtl', n = 0;
      for (i = 0; i < cards.length; i++) if (cards[i].getAttribute('data-role') === key) sel = cards[i];
      function show() {                                    // tabs + panel take the place of the cards
        var from = sel ? sel.getBoundingClientRect() : null;
        roles.hidden = true; lead.hidden = true; tabs.hidden = false; panel.hidden = false; setTabs(key); renderPanel(); placeInd(true);
        if (!reduce.matches && from && tabs.animate) {     // the chosen card melts into the tab bar: it grows from the card's box to the bar's box
          var to = tabs.getBoundingClientRect(), r = getComputedStyle(tabs).borderRadius, cut = Math.max(0, to.width - from.width);
          tabs.animate([{ clipPath: 'inset(0 ' + (rtl ? 0 : cut) + 'px 0 ' + (rtl ? cut : 0) + 'px round 24px)', opacity: .2 }, { clipPath: 'inset(0 round ' + r + ')', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
      }
      if (reduce.matches) { show(); return; }
      for (i = 0; i < cards.length; i++) if (cards[i] !== sel) { cards[i].style.setProperty('--o', n++); cards[i].classList.add('is-out'); }
      if (sel) { sel.classList.add('is-sel'); var rr = roles.getBoundingClientRect(), sr = sel.getBoundingClientRect(), top = rr.top - sr.top, left = rtl ? rr.right - sr.right : rr.left - sr.left; sel.animate([{ transform: 'none' }, { transform: 'translate(' + left + 'px,' + top + 'px)' }], { duration: 480, delay: 140, easing: 'cubic-bezier(.65,0,.2,1)', fill: 'forwards' }); }
      lead.classList.add('is-out'); setTimeout(show, 560);
    }
    function swap(key) {
      var keys = (I.roles || []).map(function (r) { return r.key; }), dir = keys.indexOf(key) > keys.indexOf(role) ? 1 : -1, back = hero.getAttribute('dir') === 'rtl' ? -1 : 1;
      role = key; sub = 'buy'; box.setAttribute('data-role', key); setTabs(key); placeInd();
      panel.style.setProperty('--sx', (dir * -back * 18) + 'px'); panel.classList.add('is-swap');
      setTimeout(function () { renderPanel(); panel.classList.add('is-jump'); panel.style.setProperty('--sx', (dir * back * 18) + 'px'); void panel.offsetWidth; panel.classList.remove('is-jump'); panel.classList.remove('is-swap'); }, reduce.matches ? 0 : 190);
    }
    function moveTitle() {
      if (moved) return; moved = true;
      var first = h1.getBoundingClientRect(); hero.setAttribute('data-intro', 'pick'); hero.style.removeProperty('--ui-fit'); var last = h1.getBoundingClientRect(); placeTop();
      if (!reduce.matches && last.width && h1.animate) {
        var s = first.width / last.width;
        h1.style.transformOrigin = '0 0'; if (hero.getAttribute('dir') === 'rtl') h1.style.transformOrigin = '100% 0';
        var dx = (hero.getAttribute('dir') === 'rtl' ? first.right - last.right : first.left - last.left), dy = first.top - last.top;
        h1.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')' }, { transform: 'none' }], { duration: 1000, easing: 'cubic-bezier(.65,0,.2,1)' });
      }
      setTimeout(function () { box.setAttribute('data-s', 'pick'); hero.setAttribute('data-s-in', '1'); var ps = pillarEls(), i; for (i = 0; i < ps.length; i++) ps[i].classList.add('is-in'); if (I.art) RoleArt.kick(); }, reduce.matches ? 0 : (usePillars() ? 880 : 520));
    }
    function begin(delay) { setU(); applyLang(); hero.setAttribute('data-intro', 'title'); setTimeout(moveTitle, reduce.matches ? 0 : (delay != null ? delay : (I.hold || 1300))); }

    /* ---- language splash ---- */
    function openLang(first) {
      var L0 = el('div', 'ui-lang'), brand = document.querySelector('.zen-brand'), list = el('div', 'ui-lang-list');
      L0.setAttribute('role', 'dialog'); L0.setAttribute('aria-modal', 'true'); L0.setAttribute('aria-label', 'Choose your language'); L0.setAttribute('data-glide', 'off');
      if (brand) L0.appendChild(el('div', 'ui-lang-brand', brand.innerHTML));
      L0.appendChild(el('h2', '', 'Choose your language'));
      L0.appendChild(el('p', '', LANGS.filter(function (l) { return l.hint && l.code !== 'en'; }).map(function (l) { return esc(l.hint); }).join(' \u00b7 ')));
      LANGS.forEach(function (l, i) {
        var b = el('button', 'ui-lang-b' + (l.code === cur && !first ? ' is-cur' : ''), '<span>' + esc(l.name) + '</span><small>' + esc(l.code.toUpperCase()) + '</small>');
        b.type = 'button'; b.setAttribute('lang', l.code); b.setAttribute('dir', l.dir || 'ltr'); b.style.setProperty('--i', i); b.addEventListener('click', function () { choose(l.code); }); list.appendChild(b);
      });
      L0.appendChild(list); document.body.appendChild(L0); document.documentElement.classList.add('ui-lang-open'); document.documentElement.classList.remove('ui-lang-pending');
      var f = list.querySelector('.is-cur') || list.firstChild; if (f) f.focus({ preventScroll: true });
      function close() { document.removeEventListener('keydown', esc2); L0.classList.add('is-out'); document.documentElement.classList.remove('ui-lang-open'); setTimeout(function () { L0.remove(); }, reduce.matches ? 0 : 520); }
      function esc2(e) { if (e.key === 'Escape' && !first) close(); }
      document.addEventListener('keydown', esc2);
      function choose(code) { cur = code; try { localStorage.setItem(KEY, code); } catch (e) {} close(); if (first) begin(); else applyLang(); }
    }
    chip.addEventListener('click', function () { openLang(false); });

    var qs = /[?&]lang=([a-z]{2})/.exec(location.search), saved = qs && qs[1]; try { saved = saved || localStorage.getItem(KEY); } catch (e) {}
    if (saved && langOf(saved)) { cur = saved; begin(); } else { applyLang(); openLang(true); }
  }

  /* ---- 21. Rename: the site's name changes (new domain / brand) --------------------------------------------------------------
     Config: rename: { from: 'Dubai Best Agency', to: 'NEW NAME' }. Replaces the name in every visible text node, in aria-label / alt / title
     attributes and in document.title, now and for anything the page renders later (dialogs, route changes). ALL-CAPS matches stay ALL-CAPS.
     This is a stopgap that works without touching the site's source; the proper fix is the brand constant in the source (see CHANGES.md). */
  function renameFeature() {
    var R = cfg.rename; if (!R || !R.from || !R.to) return;
    var re = new RegExp(R.from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), ATTR = ['aria-label', 'alt', 'title'];
    function sub(s) { return s.replace(re, function (m) { return m === m.toUpperCase() && m !== m.toLowerCase() ? R.to.toUpperCase() : R.to; }); }
    function text(n) { var v = n.nodeValue; if (v && re.test(v)) { re.lastIndex = 0; n.nodeValue = sub(v); } re.lastIndex = 0; }
    function walk(root) {
      if (root.nodeType === 3) { text(root); return; }
      if (root.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(root.tagName)) return;
      var w = document.createTreeWalker(root, 4 | 1, { acceptNode: function (n) { return n.nodeType === 1 && /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/.test(n.tagName) ? 2 : 1; } }), n, els = [root];
      while ((n = w.nextNode())) { if (n.nodeType === 3) text(n); else els.push(n); }
      els.forEach(function (e) { ATTR.forEach(function (a) { var v = e.getAttribute && e.getAttribute(a); if (v && re.test(v)) { e.setAttribute(a, sub(v)); } re.lastIndex = 0; }); });
    }
    function all() { walk(document.body); if (re.test(document.title)) document.title = sub(document.title); re.lastIndex = 0; }
    all();
    if (window.MutationObserver) {
      var q = [], raf = 0;
      new MutationObserver(function (ms) {
        ms.forEach(function (m) { if (m.type === 'characterData') q.push(m.target); else if (m.type === 'childList') Array.prototype.forEach.call(m.addedNodes, function (n) { q.push(n); }); else if (m.type === 'attributes') q.push(m.target); });
        if (!raf) raf = requestAnimationFrame(function () { raf = 0; var l = q; q = []; l.forEach(function (n) { if (n.isConnected) walk(n); }); if (re.test(document.title)) document.title = sub(document.title); re.lastIndex = 0; });
      }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
    }
  }

  /* ---- 22. Home link in the desktop header: smooth scroll back to the top (the hero). Config: homeLink: { nav, label, href }.
     The link has href="#home" (the first section's id), so the scroll-spy marks it while the hero is on screen. Phones have it in the tab bar instead (CSS hides it there). */
  function homeFeature() {
    var H = cfg.homeLink; if (!H) return;
    var nav = document.querySelector(H.nav || '.zen-nav nav'); if (!nav || nav.querySelector('.ui-home')) return;
    var a = document.createElement('a'); a.className = 'ui-home'; a.href = H.href || '#home'; a.setAttribute('aria-label', H.label || 'Home');
    a.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5.5h4V20"/></svg><span>' + (H.label || 'Home') + '</span>';
    a.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' }); });
    nav.insertBefore(a, nav.firstChild);
    if (cfg.spy !== false) links.push(a);                  // the spy collected its links before this one existed
    update();
  }

  /* ---- big screens: --ui-z = how many "1920x1080 screens" fit the window (1 below that). A CSS file can scale a block with `zoom: var(--ui-z)` so a 4K/8K window at 100% looks like a full-HD page, not a small column in a sea of space. */
  function zoomFeature() {
    if (cfg.bigScreenZoom === false) return;
    function set() { var z = Math.min(Math.max(Math.min(window.innerWidth / 1920, window.innerHeight / 1080), 1), 4.5); document.documentElement.style.setProperty('--ui-z', z.toFixed(3)); }
    set(); window.addEventListener('resize', set);
  }

  /* ---- first-paint guard release: option-B CSS hides the ORIGINAL hero content until this script has built the intro (`.ui-intro-on`), so the old title never flashes before the new hero.
     If the intro is not built (no config, no glass CSS, error) the hero is released here at once; if this script never loads, the CSS releases it by itself after 4 s. */
  function heroReveal() {
    var h = document.querySelector((cfg.intro && cfg.intro.section) || '.zen-hero');
    if (h && !h.classList.contains('ui-intro-on')) h.classList.add('ui-intro-off');
  }

  function start() { zoomFeature(); init(); halo(); listTransition(); mapFeature(); guideFeature(); revealFeature(); galleryFeature(); filtersFeature(); menuFeature(); viewFeature(); tabbarFeature(); refractFeature(); photoBgFeature(); heroFeature(); rolesFeature(); dialogActionsFeature(); showcaseFeature(); emptyCtaFeature(); introFeature(); heroReveal(); renameFeature(); homeFeature(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.__siteUI = { update: update, refresh: init };
})();
