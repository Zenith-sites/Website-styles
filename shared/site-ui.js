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
    '.ui-pin.is-card{width:auto;height:26px;padding:0 10px;gap:6px;border-radius:99px;grid-auto-flow:column;place-items:center;font:700 11.5px/1 system-ui,sans-serif;white-space:nowrap}',
    '.ui-pin.is-card svg{width:15px;height:15px;stroke-width:2}',
    '.ui-pin.is-card.icon{width:28px;padding:0}.ui-pin.is-card.icon .ui-pt{display:none}',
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
  function removeSections() {                      // config `remove: ['#partner-offers', ...]`: sections the page does not show (hidden by CSS, markup untouched, React keeps working); their header links go too and they leave the dots / scroll-spy
    var R = cfg.remove; if (!R || !R.length) return;
    if (!document.querySelector('style[data-ui-removed]')) { var st = document.createElement('style'); st.setAttribute('data-ui-removed', ''); st.textContent = '[data-ui-removed]{display:none!important}'; document.head.appendChild(st); }
    R.forEach(function (sel) {
      var els; try { els = document.querySelectorAll(sel); } catch (e) { return; }
      Array.prototype.forEach.call(els, function (e) {
        e.setAttribute('data-ui-removed', ''); e.setAttribute('aria-hidden', 'true');
        if (e.id) Array.prototype.forEach.call(document.querySelectorAll('a[href$="#' + e.id + '"]'), function (l) { if (!e.contains(l)) l.setAttribute('data-ui-removed', ''); });
      });
    });
  }
  function init() {
    removeSections();
    secs = Array.prototype.slice.call(document.querySelectorAll(SECTIONS)).filter(function (e) { return !e.hasAttribute('data-ui-removed'); });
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

  var raf = 0, propsFlag = false;
  /* merged page: the list is part of the hero, the real "#properties" section is collapsed. A click on a "#properties" link (header, tab bar, footer) scrolls the hero so the search strip sits just under the header with the list below it (and never auto-loads more because of that jump). */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var mk = document.documentElement.hasAttribute('data-ui-merged'), st = mk && document.querySelector('.ui-dsearch');
    if (a.closest('.ui-tabbar')) return;                                          // the phone tab bar does this itself (go())
    if (!a.hash && a.pathname === '/' && !a.search && a.closest('header') && (a.host === location.host ? location.pathname === '/' : true)) {      // the logo: back to the top of THIS page (no reload; on the real site only when already on the home page)
      e.preventDefault(); propsFlag = false; window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); setTimeout(schedule, 60); return;
    }
    if (!a.hash) return;
    if (a.hash !== '#properties') { propsFlag = false; return; }
    if (!st || !(a.pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '') || location.protocol === 'file:')) return;
    e.preventDefault(); propsFlag = true; window.__uiNoAuto = Date.now() + 1800;
    var y = Math.max(0, Math.round(st.getBoundingClientRect().top + window.pageYOffset - headerBottom() - 16));
    window.scrollTo({ top: y, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    setTimeout(schedule, 60); setTimeout(schedule, 700);
  }, true);
  window.addEventListener('scroll', function () { if (propsFlag && window.pageYOffset < 4) { propsFlag = false; } }, { passive: true });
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
    var mg = document.documentElement.hasAttribute('data-ui-merged') && !!document.querySelector('.ui-dsearch'), po = mg && (window.pageYOffset > 40 || propsFlag);      // merged page: the list lives in the hero, so "Properties" = the search + list part of it
    links.forEach(function (a) {
      var id = a.hash && a.hash.length > 1 && decodeURIComponent(a.hash.slice(1)), t = id && document.getElementById(id);
      var on = !!t && act.contains(t);
      if (mg && id === 'properties') on = po; else if (mg && on && id === 'home') on = !po;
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
    var BASE = { c: M.container, item: ITEM, name: NAME, proj: PROJ, area: AREA, icon: ICONSEL };
    function box() {                                   // merged list: the hero cards are the list, so the map works on them (same behaviour as on the Properties section)
      var d = M.deck, m = d && document.documentElement.hasAttribute('data-ui-merged');
      ITEM = m ? d.item : BASE.item; NAME = m ? d.name : BASE.name; PROJ = m ? d.project : BASE.proj; AREA = m ? d.area : BASE.area; ICONSEL = m ? (d.icon || d.area + ' svg') : BASE.icon;
      return document.querySelector(m ? d.container : BASE.c);
    }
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
        if (!r.width && !r.height) { var ir = item.getBoundingClientRect(); r = { left: ir.right - 26, top: ir.bottom - 34, width: 0, height: 0 }; }          // the card shows no place line (phones): the pin sits in the photo's top corner
        if (rec.btn.classList.contains('is-card')) {          // bottom corner (inline-end) of the card, centred on the credit line when there is one
          var ir2 = item.getBoundingClientRect(), pt = rec.btn.firstChild, txt2 = pinText(), small = ir2.width < 360 || window.innerWidth <= 920, rtl2 = getComputedStyle(item).direction === 'rtl';
          if (pt.textContent !== txt2) pt.textContent = txt2; rec.btn.classList.toggle('icon', small);
          var du = parseFloat(getComputedStyle((function () { var v = item.querySelector('.ui-dv2'); return v && v.offsetParent ? v : (item.querySelector('.ui-dwd') || item); })()).fontSize) || 12.5; if (window.innerWidth > 920 || item.closest('.ui-deck[data-view="list"]')) { var us = Math.max(1, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui-z')) || 1); rec.btn.style.fontSize = Math.max(10.5 * us, Math.min(15.5 * us, du * .92)).toFixed(2) + 'px'; } else rec.btn.style.fontSize = '';          // the pill follows the card's type unit
          var bw = rec.btn.offsetWidth || 28, bh = rec.btn.offsetHeight || 26, cr2 = item.querySelector('.ui-dv2 .ui-v2m') || item.querySelector('.ui-dcr .ui-dcp-ag'), crr = cr2 && cr2.getBoundingClientRect(), ins = 10, ty;
          ty = crr && crr.height && window.innerWidth > 920 ? crr.top + crr.height / 2 - bh / 2 : ir2.bottom - ins - bh; ty = Math.min(ty, ir2.bottom - 6 - bh);
          rec.btn.style.left = ((rtl2 ? ir2.left + ins : ir2.right - ins - bw) - lr.left) + 'px'; rec.btn.style.top = (ty - lr.top) + 'px';
        } else {
        rec.btn.style.left = (r.left + r.width / 2 - lr.left - PIN / 2) + 'px'; rec.btn.style.top = (r.top + r.height / 2 - lr.top - PIN / 2 + (!r.width ? PIN / 2 : 0)) + 'px';
        }
        rec.btn.setAttribute('aria-label', (L.open || 'Show {name} on map').replace('{name}', titleOf(item)));
        rec.btn.style.visibility = faded.indexOf(item) > -1 ? 'hidden' : '';
        rec.btn.setAttribute('aria-pressed', (opened && item === sel) ? 'true' : 'false');
      });
      pins = pins.filter(function (r) { if (!r.item.isConnected || !c.contains(r.item)) { r.btn.remove(); return false; } return true; });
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
    function cardPin(item) { return !!(item.classList && item.classList.contains('ui-dc')); }          // the deck's cards: the pin is a small "Map" pill in the card's bottom corner (icon only on small cards)
    function pinText() { var t = window.SITE_UI_TR && window.SITE_UI_TR('tb.map'); return t && t !== 'tb.map' ? t : (L.all || 'Map'); }
    function makePin(item) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ui-pin'; b.setAttribute('data-ui-pin', ''); b.innerHTML = cardPin(item) ? '<span class="ui-pt"></span>' + ICONMAP : ICON; if (cardPin(item)) b.classList.add('is-card');
      var rec = { item: item, btn: b, loc: null };
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggle(rec); });
      b.addEventListener('pointerenter', function () { item.setAttribute('data-ui-hover', ''); b.classList.add('lift'); });
      b.addEventListener('pointerleave', function () { item.removeAttribute('data-ui-hover'); b.classList.remove('lift'); });
      item.addEventListener('pointerenter', function () { b.classList.add('lift'); });
      item.addEventListener('pointerleave', function () { b.classList.remove('lift'); });
      return rec;
    }
    function schedulePlace() { if (!rafPlace) rafPlace = requestAnimationFrame(function () { rafPlace = 0; place(); }); }
    window.SITE_UI_PLACE = function () { schedulePlace(); setTimeout(schedulePlace, 450); setTimeout(schedulePlace, 1400); };          // the hero list asks for a re-measure after it changed or finished its entrance animation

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
      lastW = window.innerWidth; if (opened && mode === 'column' && panel) panel.style.top = stickTop() + 'px'; schedulePlace();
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
    function stickTop() {                              // the sticky header's bottom edge (+ a small gap): where the map stays while the list scrolls
      var hs = cfg.list && cfg.list.header, hd = hs ? document.querySelector(hs) : document.querySelector('header'), pos = hd ? getComputedStyle(hd).position : '';
      return Math.round((hd && (pos === 'sticky' || pos === 'fixed') ? Math.max(0, hd.getBoundingClientRect().bottom) : 0) + 12);
    }
    function openMap(rec) {
      var R = window.__siteUIRail;          // list view: first turn the rows into a column of cards (the deck does it with an animation), then open the map beside them
      if (R && !openMap.r && R.need()) { openMap.r = 1; R.on(function () { openMap.r = 0; openMap(rec); }); return; }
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
        var railOn = !!document.querySelector('.ui-deck[data-rail="1"]');          // list view + map: ONE column of cards (the first track) beside the map; in RTL the cards are on the right, so the map takes the left
        if (railOn && getComputedStyle(c).direction === 'rtl') x2 = 0;
        var stTop = stickTop(), capH = Math.min(h, Math.max(380, window.innerHeight - stTop - 16));        // a long list (more cards loaded): the map is one screen high (below the sticky header), not as tall as the list
        /* sticky, not absolute: the layer is exactly as tall as the list, so the map follows the page scroll under the header and stops at the end of the list (only the card column moves) */
        P.style.cssText = 'position:sticky;left:auto;top:' + stTop + 'px;margin:0 auto 0 ' + x2 + 'px;width:' + mapW + 'px;height:' + capH + 'px';
        var gt = c.getBoundingClientRect().top; if (gt < 90 || gt > window.innerHeight - 200) window.scrollBy({ top: gt - 100, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        var cr = c.getBoundingClientRect();
        var col = function (it) { var r = it.getBoundingClientRect(), mid = r.left + r.width / 2 - cr.left, k = 0; offs.forEach(function (o, j) { if (o <= mid) k = j; }); return k; };
        var sc = item && !railOn ? col(item) : 0;
        items.forEach(function (it) { it.__uiCol = railOn ? 0 : col(it); it.__uiShown = it.__uiCol === sc; });
        colInfo = { offs: offs, n: railOn ? 1 : tracks.length, sc: sc };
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
      if (card) {
        if (card.__uiShown === undefined) { arrange(cardCol(card)); showCard(card); return; }
        return bringIn(card);
      }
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
      if (window.__siteUIRail) window.__siteUIRail.off();          // list view: the cards turn back into rows
      if (document.querySelector('#properties[data-map-listing-page]')) {
        document.dispatchEvent(new Event('dba:close-map-listing-page'));
        var deck = document.querySelector('.ui-deck[data-dba-map-page-bridge]');
        if (deck) deck.dispatchEvent(new Event('dba:render-map-listing-page'));
      }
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
    /* While the map is open, a click on ANOTHER card moves the map to that card's location instead of opening its details (the owner's rule).
       Clicking the card that is already shown on the map still opens its details (same as the "Details" button), and so do the card's own controls
       (rating chips, the Map pin, links). Capture phase, before the app's own handler. Cards without a known location behave as before. */
    document.addEventListener('click', function (e) {
      if (!opened || busy || revealing || !mm || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var t = e.target instanceof Element ? e.target : null;
      if (!t || t.closest('.ui-map, .ui-pin, [data-ui-pin], .ui-rt, a[href], dialog')) return;
      var c = box(), its = c ? itemsOf(c) : [], item = null, i;
      for (i = 0; i < its.length; i++) if (its[i].contains(t)) { item = its[i]; break; }
      if (!item) return;
      var p = locate(item); if (!p) return;
      if (item === sel) return;                                  // already on the map: this click is the "open details" one
      e.preventDefault(); e.stopImmediatePropagation();
      var rec = null; for (i = 0; i < pins.length; i++) if (pins[i].item === item) rec = pins[i];
      if (view === 'one' && rec) openPin = rec.btn;
      p = projById(p.id) || p;
      panel.querySelector('.ui-map-head').animate([{ opacity: .2, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' });
      setProject(p);
      if (view === 'all') mm.view(p.lat, p.lng, p.zoom || ZOOM1);          // overview: keep every pin, centre on this one
    }, true);
    window.__siteUIMap = { close: closeMap, place: place, now: closeNow };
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
      info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.4M12 7.7v.1"/>',
      door: '<path d="M6.5 20.5V5.4A1.4 1.4 0 0 1 7.9 4h8.2a1.4 1.4 0 0 1 1.4 1.4v15.1"/><path d="M4 20.5h16"/><path d="M14.2 12.3v.1"/>'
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
    function propsRef(id) { var st = id === 'properties' && document.documentElement.hasAttribute('data-ui-merged') && document.querySelector('.ui-dsearch'); return st || document.getElementById(id); }
    function go(id) {
      var l0 = links.filter(function (l) { return l.id === id; })[0]; if (l0) { forced = l0; forcedUntil = Date.now() + 1100; spy(); }
      var el = id === 'home' ? null : propsRef(id), reduce = reduced(), pad = el && el.classList.contains('ui-dsearch') ? 16 : 0;      // merged page: "Properties" = the search strip of the hero
      var top = el ? el.getBoundingClientRect().top + window.pageYOffset - hdrH() - pad : 0; if (pad) window.__uiNoAuto = Date.now() + 1800;
      window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
    }
    function spy() {
      ticking = false; var y = hdrH() + window.innerHeight * .25, cur = links[0], was = curLink;
      links.forEach(function (l) { var e = l.id === 'home' ? document.documentElement : propsRef(l.id); if (l.id === 'home') { if (window.pageYOffset < window.innerHeight * .5 && !(propsRef('properties') !== document.getElementById('properties') && window.pageYOffset > 40)) cur = l; return; } if (e && e.getBoundingClientRect().top <= y + (e.classList && e.classList.contains('ui-dsearch') ? hdrH() : 0)) cur = l; });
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
        var ext = it.href && String(it.href).charAt(0) !== '#', id = String(it.href || '').replace(/^#/, ''); if (!ext && id !== 'home' && (!document.getElementById(id) || document.getElementById(id).hasAttribute('data-ui-removed'))) return;      // an href without # is a plain link to another page (no scroll-spy)
        var a = document.createElement('a'); a.href = it.href; a.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[it.icon] || P.grid) + '</svg><span>' + it.label + '</span>';
        if (ext) { bar.appendChild(a); return; }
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

  function introFeature() {
    var I = cfg.intro; if (!I) return;
    var hero = document.querySelector(I.section || '.zen-hero'); if (!hero || hero.classList.contains('ui-intro-on')) return;
    if (getComputedStyle(hero).getPropertyValue('--ui-intro-css').trim() !== '1' && I.needsCss !== false) return;   // the intro is styled by the option-B glass CSS (it sets --ui-intro-css); without it leave the original hero alone
    var copy = hero.querySelector(I.copy || '.zen-hero-copy'), h1 = copy && copy.querySelector('h1'); if (!h1) return;
    var T = I.text || {}, LANGS = I.langs || [], KEY = I.storeKey || 'ui-lang', cur = 'en', role = null, moved = false, phone = window.matchMedia('(max-width:700px)');
    var ICONS = {
      home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5.5h4V20"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', chevl: '<path d="M15 5l-7 7 7 7"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>',
      building: '<path d="M4 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16"/><path d="M14 9h5a1 1 0 0 1 1 1v11"/><path d="M8 8h2M8 12h2M8 16h2M17 13h0M17 17h0"/><path d="M3 21h18"/>',
      key: '<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 8-8M16 7l3 3M14 9l2 2"/>',
      user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
      mapf: '<path d="M14.1 5.55a2 2 0 0 0 1.8 0l3.66-1.83A1 1 0 0 1 21 4.62v12.76a1 1 0 0 1-.55.9l-4.55 2.27a2 2 0 0 1-1.79 0l-4.21-2.1a2 2 0 0 0-1.79 0l-3.66 1.83A1 1 0 0 1 3 19.38V6.62a1 1 0 0 1 .55-.9l4.55-2.28a2 2 0 0 1 1.79 0z"/><path d="M15 5.76v15M9 3.24v15"/>',
      globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.5 4 5.6 4 9s-1.4 6.5-4 9c-2.6-2.5-4-5.6-4-9s1.4-6.5 4-9z"/>',
      sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.4c2.2.6 3.5 2.5 3.5 5.6"/>',
      gridv: [3.4, 9.4, 15.4].map(function (x) { return [3.4, 9.4, 15.4].map(function (y) { return '<rect x="' + x + '" y="' + y + '" width="5.2" height="5.2" rx="1.2"/>'; }).join(''); }).join(''),
      gridl: [3.4, 9.4, 15.4].map(function (x) { return [3.4, 12.9].map(function (y) { return '<rect x="' + x + '" y="' + y + '" width="5.2" height="7.7" rx="1.3"/>'; }).join(''); }).join(''), listv: '<rect x="4" y="4" width="16" height="6" rx="1.8"/><rect x="4" y="14" width="16" height="6" rx="1.8"/>',
      chevd: '<path d="m6 9 6 6 6-6"/>', bed: '<path d="M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M3 15h18M7 9V6h4v3"/>', wallet: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H19v3"/><path d="M4 7.5V17a2 2 0 0 0 2 2h13V8H6.5A2.5 2.5 0 0 1 4 7.5z"/><path d="M16 13.5h.1"/>', home2: '<path d="M3 20h18M5 20V9l7-5 7 5v11M10 20v-5h4v5"/>', sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
      chart: '<path d="M4 4v16h16"/><path d="m7.5 15 3.5-4 3 3 5-6.5"/><path d="M16 7.5h3.5V11"/>', chat: '<path d="M20.5 12a8 8 0 0 1-11.6 7.1L4 20.3l1.3-4.5A8 8 0 1 1 20.5 12Z"/>', ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', chev: '<path d="m6 9 6 6 6-6"/>', pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', tag: '<path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8.5" r="1.2"/>', door: '<path d="M14 3h5v18h-5M3 12h11M10 8l4 4-4 4"/>', doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>'
    };
    function svg(n) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || '') + '</svg>'; }
    function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function trs(k) { var s = tr(k + '.s'); return s === k + '.s' ? tr(k + '.t') : s; }          // short label (tabs); falls back to the card title
    function tr(k) { var d = T[cur]; return d && d[k] != null ? d[k] : ((T.en || {})[k] != null ? T.en[k] : k); }
    window.SITE_UI_TR = tr;
    function langOf(c) { for (var i = 0; i < LANGS.length; i++) if (LANGS[i].code === c) return LANGS[i]; return null; }
    function toList() {                                // the list lives in the hero now (merged): close any role panel, fold the cards into the bar, show the top of the hero
      if (role) closeRole(); if (sel) selectRole(null); if (G && deckOn && dockUp && !miniOn) toMini();
      window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' });
    }
    function jump(sel) {
      if (merged && (!sel || sel === '#properties' || sel === (I.list || {}).section)) { toList(); return; }
      var t = document.querySelector(sel || '#properties'); if (t) t.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
    }
    function realField(from) {
      var S = I.search || {}, ls = document.querySelectorAll((S.scope || 'body') + ' label'), i, t;      // wide on purpose: on phones the filters feature moves some labels into its own sheet
      for (i = 0; i < ls.length; i++) { if (ls[i].closest('.ui-intro, .ui-deck')) continue; t = ls[i].querySelector('span'); if (t && t.textContent.trim().toLowerCase().indexOf(from.toLowerCase()) === 0) return ls[i].querySelector('select,input'); }
      return null;
    }
    function setVal(e, v) { var proto = e.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(e, v); e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }
    function total() { var st = document.querySelector(((I.search || {}).status) || '.dba-sort [role="status"]'), m = st && /\bof\s+([\d,]+)/i.exec(st.textContent); return m ? m[1] : ''; }

    if (I.photo === false || /[?&]bg=none\b/.test(location.search)) hero.classList.add('ui-nophoto');      // intro.photo:false (or ?bg=none in a preview) = hero without its photograph
    if (I.calm || hero.classList.contains('ui-nophoto')) { var cb = el('div', 'ui-calm-bg'); cb.setAttribute('aria-hidden', 'true'); hero.insertBefore(cb, hero.firstChild); }   // quiet backdrop (navy at night, light grey by day) under the photo: intro.calm fades the photo out onto it
    hero.classList.add('ui-intro-on'); hero.setAttribute('data-intro', 'wait');
    var box = el('div', 'ui-intro'), lead = el('p', 'ui-lead'), roles = el('div', 'ui-roles'), tabs = el('div', 'ui-rtabs'), panel = el('div', 'ui-panel'), chip = el('button', 'ui-langchip');
    var D = I.deck || null, deckOn = !!D, deckChecked = false, wideMQ = window.matchMedia('(min-width:921px)'), deck = el('section', 'ui-deck'), xbtn = el('button', 'ui-pclose'), dockTimer = 0, dockUp = false, deckIv = 0;   // >= 921px: the real listings fill the hero, the role cards rise from the bottom after a few seconds
    var sel = null, flowEl = el('section', 'ui-flow');      // inline mode (config intro.inline): a click on a role card highlights it and opens ONE interactive sentence + a live shortlist under the cards, on the same screen
    var V = I.invest || null, LD = I.leads || {}, IK = 'ui-intent', trust = el('ul', 'ui-trust'), ibar = null;      // V = the investor path (config intro.invest): a role whose panel asks two short questions and shows where to start; LD = lead links (advisor, brochure); the visitor's answers are remembered in localStorage (IK)
    var G = I.groups || null, mini = el('div', 'ui-mini'), veil = el('div', 'ui-veil'), miniOn = false, miniTimer = 0, uid = 0;      // G: the role cards come in groups (config intro.groups); mini = the same roles as small chips beside the title once the visitor dismisses the cards
    xbtn.type = 'button'; var noTabs = I.tabs === false;      // intro.tabs:false = no tab bar inside a role; a Back button returns to the role cards
    function deckReady() {                              // the deck needs its CSS (option B glass file sets --ui-deck-css); without it keep the plain role cards
      if (deckChecked || !deckOn) return deckOn; deckChecked = true;
      if (getComputedStyle(deck).getPropertyValue('--ui-deck-css').trim() !== '1') { deckOn = false; deck.remove(); box.classList.remove('has-deck'); }
      return deckOn;
    }
    function useDeck() { return deckReady(); }                         // the deck now runs on every width (3 x 3 wide, 2 x 3 narrow); without its CSS the plain role cards stay
    function deckMax() { return wideMQ.matches ? (D.max || 9) : (D.maxSmall || 6); }
    roles.setAttribute('role', 'group'); tabs.setAttribute('role', 'tablist'); panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-live', 'polite'); chip.type = 'button';
    var ind = el('i', 'ui-ind'); ind.setAttribute('aria-hidden', 'true');
    box.appendChild(lead); box.appendChild(roles); box.appendChild(tabs); box.appendChild(xbtn); box.appendChild(panel); if (deckOn) { box.classList.add('has-deck'); hero.appendChild(deck); } hero.appendChild(box); hero.appendChild(chip);
    if (G && deckOn) { box.classList.add('has-groups'); veil.setAttribute('aria-hidden', 'true'); mini.setAttribute('role', 'group'); box.insertBefore(veil, box.firstChild); hero.appendChild(mini); }
    if (V && V.trust && deckOn) { trust.setAttribute('aria-label', 'Zenith'); hero.appendChild(trust); }
    box.setAttribute('data-s', 'wait'); tabs.hidden = true; panel.hidden = true;
    var mnav = document.querySelector(((cfg.menu || {}).nav) || '.zen-nav nav'), mlang = null;       // phones: the language switch lives in the menu panel (the corner chip is hidden there)
    var hlang = null;                                   // tablets / desktop: the language switch sits in the header (before the portal button); the corner chip in the hero is hidden by CSS then
    if (mnav && cfg.langHeader !== false) { hlang = el('button', 'ui-hlang'); hlang.type = 'button'; var hp = mnav.querySelector('.zen-portal'); if (hp) mnav.insertBefore(hlang, hp); else mnav.appendChild(hlang); hlang.addEventListener('click', function () { openLang(false); }); }
    if (mnav) { mlang = el('button', 'ui-menu-lang'); mlang.type = 'button'; mnav.appendChild(mlang); mlang.addEventListener('click', function () { var sc = document.querySelector('.ui-menu-scrim'); if (sc) sc.click(); openLang(false); }); }

    function inl() { return !!(I.inline && G && deckOn); }
    /* ---- texts / direction ---- */
    function applyLang() {
      var L = langOf(cur) || {}, rtl = L.dir === 'rtl';
      if (V) { headerCta(); showBar(); }
      if (lback) { lback.setAttribute('aria-label', tr('back')); }
      if (V && V.trust) { trust.innerHTML = V.trust.map(function (k) { return '<li>' + svg('ok') + '<span>' + esc(tr(k)) + '</span></li>'; }).join(''); }
      hero.setAttribute('lang', cur); hero.setAttribute('dir', rtl ? 'rtl' : 'ltr'); document.documentElement.setAttribute('data-ui-lang', cur);
      h1.innerHTML = tr('title'); lead.textContent = tr('lead');
      chip.innerHTML = svg('globe') + '<span>' + esc(L.name || cur) + '</span>'; chip.setAttribute('aria-label', tr('language'));
      if (hlang) { hlang.innerHTML = svg('globe') + '<span>' + esc(L.name || cur) + '</span>'; hlang.setAttribute('aria-label', tr('language') + ': ' + (L.name || cur)); hlang.setAttribute('aria-haspopup', 'dialog'); }
      if (mlang) { mlang.innerHTML = '<span>' + esc(I.menuLabel || 'Language') + '</span><b>' + svg('globe') + esc(L.name || cur) + '</b>'; mlang.setAttribute('aria-label', (I.menuLabel || 'Language') + ': ' + (L.name || cur)); }
      deckReady(); var useG = !!(G && deckOn), gbox = {}, gmini = {};
      roles.innerHTML = ''; mini.innerHTML = ''; tabs.innerHTML = ''; tabs.appendChild(ind);
      if (useG) G.forEach(function (g) {                 // one glass panel per group (title + its role cards) and, in the mini bar, one block per group
        var sec = el('section', 'ui-grp'), cs = el('div', 'ui-gc'), mg = el('div', 'ui-mg'), mc = el('div', 'ui-mgc'), mt = el('button', 'ui-mgt', '<span>' + esc(tr('group.' + g.key + '.s')) + '</span>' + svg('chev'));
        sec.setAttribute('data-g', g.key); sec.setAttribute('role', 'group'); sec.setAttribute('aria-label', tr('group.' + g.key + '.t'));
        sec.appendChild(el('header', 'ui-gh', inl() ? '<h3 class="ui-gt">' + esc(tr('group.' + g.key + '.s')) + '</h3>' : '<h3 class="ui-gt">' + esc(tr('group.' + g.key + '.t')) + '</h3><p class="ui-gd">' + esc(tr('group.' + g.key + '.d')) + '</p>')); sec.appendChild(cs); roles.appendChild(sec);
        mg.setAttribute('data-g', g.key); mt.type = 'button'; mt.setAttribute('aria-label', tr('group.' + g.key + '.t') + ' \u2013 ' + tr('group.more')); mt.addEventListener('click', function () { viaTop(fromMini); }); mg.appendChild(mt); mg.appendChild(mc); mini.appendChild(mg);
        gbox[g.key] = cs; gmini[g.key] = mc;
      });
      (I.roles || []).forEach(function (r, i) {
        var b = el('button', 'ui-rcard', '<i>' + svg(r.icon) + '</i><span class="ui-rt">' + esc(inl() ? trs(r.key) : tr(r.key + '.t')) + '</span>' + (inl() ? '' : '<span class="ui-rd">' + esc(tr(r.key + '.d')) + '</span>') + (r.badge ? '<em class="ui-rbadge">' + esc(tr('new')) + '</em>' : '') + (inl() ? '' : '<b>' + svg('arrow') + '</b>'));
        function act() { if (inl()) selectRole(r.key); else if (r.go) goProps(r.go); else pick(r.key); }
        function actMini() { viaTop(function () { if (inl()) { fromMini(); setTimeout(function () { selectRole(r.key, true); }, 520); } else act(); }); }
        if (inl()) b.setAttribute('aria-pressed', 'false');
        b.type = 'button'; b.style.setProperty('--i', i); b.setAttribute('data-role', r.key); b.addEventListener('click', act); (useG && gbox[r.group] || roles).appendChild(b);
        if (useG && gmini[r.group]) { var mb = el('button', 'ui-mc', '<i>' + svg(r.icon) + '</i><span>' + esc(trs(r.key)) + '</span>' + (r.badge ? '<em class="ui-mdot" title="' + esc(tr('new')) + '"></em>' : '')); mb.type = 'button'; mb.setAttribute('data-role', r.key); mb.setAttribute('aria-label', tr(r.key + '.t')); mb.setAttribute('title', trs(r.key)); mb.addEventListener('click', actMini); gmini[r.group].appendChild(mb); }
        var t = el('button', 'ui-rtab', svg(r.icon) + '<span>' + esc(trs(r.key)) + '</span>'); t.type = 'button'; t.setAttribute('role', 'tab'); t.setAttribute('data-role', r.key); t.setAttribute('aria-selected', String(r.key === role));
        t.addEventListener('click', function () { if (r.key !== role) swap(r.key); }); tabs.appendChild(t);
      });
      if (useG) { Array.prototype.forEach.call(roles.querySelectorAll('.ui-gc'), function (c) { c.style.setProperty('--n', c.children.length); }); Array.prototype.forEach.call(mini.querySelectorAll('.ui-mgc'), function (c) { c.parentNode.style.setProperty('--n', c.children.length); }); }
      mini.setAttribute('aria-label', tr('group.nav'));
      var oh = mini.querySelector('.ui-mhint'); if (oh) oh.remove(); if (I.miniHint !== false && tr('mini.hint') !== 'mini.hint' && tr('mini.hint')) { var mh = el('div', 'ui-mhint'); mh.setAttribute('aria-hidden', 'true'); mh.textContent = tr(floatOn && tr('mini.fhint') !== 'mini.fhint' ? 'mini.fhint' : 'mini.hint'); mini.appendChild(mh); }
      var xf = el('button', 'ui-mfx', '<span aria-hidden="true">\u00d7</span>'); xf.type = 'button'; xf.setAttribute('aria-label', tr('mini.close') !== 'mini.close' ? tr('mini.close') : 'Close'); xf.addEventListener('click', function () { floatSet(false); }); mini.appendChild(xf);          // only visible while the bar floats      // the speech bubble under the bar (shown on the first folds only)
      if (inl()) { roles.classList.add('is-inline'); roles.appendChild(flowEl); flowEl.hidden = true; if (sel) selectRole(sel, true); } else roles.classList.remove('is-inline');
      xbtn.innerHTML = svg('back') + '<span>' + esc(tr('back')) + '</span>'; deck.setAttribute('aria-label', tr('buy.featured')); if (deck.firstChild) deckHead();
      if (role) renderPanel();
      fitTitle(); placeInd(true);
    }

    /* ---- desktop deck: the real listings fill the hero (3 x 3, 3 x 2 on short windows); ~5 s later the role cards rise from the bottom ("I'm a developer", ...) ---- */
    function setU() { var u = Math.min(Math.max(Math.min(window.innerWidth / 1920, window.innerHeight / 1080), .8), 4.5); hero.style.setProperty('--ui-u', u.toFixed(3)); return u; }
    function placeTop() {                                // the deck starts right under the title once the title has reached its corner
      if (!deckOn || hero.getAttribute('data-intro') !== 'pick') return;
      var cb = copy.getBoundingClientRect(), hr = hero.getBoundingClientRect(), u = Math.max(1, setU());
      var gap = Math.max(14, Math.min(28, window.innerHeight * .022)) * u;
      hero.style.setProperty('--ui-pt', Math.round(cb.bottom - hr.top + gap) + 'px');
      if (G && deckOn) placeMini(cb, hr, gap);
    }
    function placeMini(cb, hr, gap) {                    // the role bar always sits opposite the title: normal (labels) -> .ui-mini-c (icon chips, tablets / narrow windows) -> .ui-mini-s (groups stacked, the title wraps in the rest: phones); under the title (.ui-mini-low) only if even that does not fit
      var cr = chip.offsetWidth ? chip.getBoundingClientRect() : { width: 0, left: 1e5, right: -1e5 }, rtl = hero.getAttribute('dir') === 'rtl', cs = getComputedStyle(hero), px = parseFloat(cs.paddingLeft) || 0, pxr = parseFloat(cs.paddingRight) || 0, eL = hr.left + px, eR = hr.right - pxr, c = cb, need = 0, t, ok = false, mh, nat;
      function room() { return cr.width ? (rtl ? c.left - cr.right : cr.left - c.right) : (rtl ? c.left - eL : eR - c.right); }
      hero.classList.remove('ui-mini-low', 'ui-mini-c', 'ui-mini-s'); hero.style.removeProperty('--ui-cmax');
      hero.style.setProperty('--ui-cw', Math.round(cr.width) + 'px'); if (cr.width) hero.style.removeProperty('--ui-cg'); else hero.style.setProperty('--ui-cg', '0px');          // no language chip (it lives in the header now): the bar ends exactly on the content's right edge, like the search strip and the cards
      for (t = 0; t < 3 && !ok; t++) {
        if (t === 1) hero.classList.add('ui-mini-c');
        if (t === 2) { hero.classList.remove('ui-mini-c'); hero.classList.add('ui-mini-s'); hero.style.setProperty('--ui-cmax', Math.max(120, Math.floor(eR - eL - mini.offsetWidth - Math.max(12, gap * .5))) + 'px'); c = copy.getBoundingClientRect(); }          // phones: the bar is a narrow column, the title wraps ("property / network.") in what is left
        need = mini.offsetWidth; ok = need > 0 && room() >= need + (t === 2 ? 8 : 24) && (t > 0 || window.innerWidth >= 921 || !Array.prototype.some.call(mini.querySelectorAll('.ui-mc > span:not(.ui-mdot)'), function (s) { return s.scrollWidth > s.clientWidth + 1; }));          // (tablets: labels cut with an ellipsis = too narrow, next size; desktop keeps its look)
      }
      if (!ok) { hero.classList.remove('ui-mini-c', 'ui-mini-s'); hero.style.removeProperty('--ui-cmax'); hero.classList.add('ui-mini-low'); var mt2 = cb.bottom - hr.top + gap * .5; hero.style.setProperty('--ui-mt2', Math.round(mt2) + 'px'); hero.style.setProperty('--ui-pt2', Math.round(mt2 + mini.offsetHeight + gap * .8) + 'px'); return; }
      mini.style.height = 'auto'; nat = mini.offsetHeight; mini.style.height = ''; mh = Math.max(Math.round(c.height), nat);          // never shorter than its own content: a short title (tablets) gives the bar a few px more, the deck moves down by the same amount
      hero.style.setProperty('--ui-mt', Math.round(c.top - hr.top) + 'px'); hero.style.setProperty('--ui-mh', mh + 'px');
      hero.style.setProperty('--ui-pt', Math.round(Math.max(c.bottom - hr.top, c.top - hr.top + mh) + gap) + 'px');
    }
    function chipRect(key) { var c = mini.querySelector('.ui-mc[data-role="' + key + '"]'); return c && c.getBoundingClientRect(); }
    function flyCards(toMiniBar, done) {                 // every role card flies between its place and its chip in the mini bar (translate + scale, one WAAPI animation each)
      var cs = roles.querySelectorAll('.ui-rcard'), i, c, a, b, dx, dy, k, anims = 0;
      for (i = 0; i < cs.length; i++) {
        c = cs[i]; a = c.getBoundingClientRect(); b = chipRect(c.getAttribute('data-role')); if (!b || !a.width || !c.animate) continue;
        dx = b.left + b.width / 2 - (a.left + a.width / 2); dy = b.top + b.height / 2 - (a.top + a.height / 2); k = Math.min(b.width / a.width, b.height / a.height);
        var to = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + k.toFixed(3) + ')', fr = [{ transform: 'none', opacity: 1 }, { transform: to, opacity: 0 }]; if (!toMiniBar) fr.reverse();
        c.getAnimations().forEach(function (an) { if (an.__ui) an.cancel(); });
        var an = c.animate(fr, { duration: 680, delay: i * 35, easing: 'cubic-bezier(.65,0,.2,1)', fill: 'both' }); an.__ui = 1; anims++;
        if (!toMiniBar) an.onfinish = function () { this.cancel(); };
      }
      return anims;
    }
    var arriveT = 0, arriveN = 0;
    function arrive() {                                // the cards just landed in the bar: gold ring pulse on each group + shimmer on the chips + (first MAX times) a short speech bubble, so nobody wonders where the cards went
      if (I.miniHint === false || !miniOn) return;
      var max = (I.miniHint && I.miniHint.times != null) ? I.miniHint.times : 2, bubble = mini.querySelector('.ui-mhint'), showB = !!bubble && arriveN++ < max;
      clearTimeout(arriveT); mini.classList.remove('ui-arrive', 'ui-arrive-b'); void mini.offsetWidth; mini.classList.add('ui-arrive'); if (showB) mini.classList.add('ui-arrive-b');
      arriveT = setTimeout(function () { mini.classList.remove('ui-arrive', 'ui-arrive-b'); }, showB ? 5200 : 3000);
    }
    function toMini() {                                // click on the empty space around the cards: the cards fly up beside the title, the listings come back clear
      if (miniOn || role || !G || !deckOn || !dockUp) return; if (sel) selectRole(null); miniOn = true; clearTimeout(miniTimer); placeTop();
      hero.classList.remove('ui-veil-on'); hero.classList.add('ui-leaving');
      if (reduce.matches || !flyCards(true)) { hero.classList.remove('ui-leaving', 'ui-ov'); hero.classList.add('ui-mini-on'); arrive(); return; }
      miniTimer = setTimeout(function () { hero.classList.add('ui-mini-on'); miniTimer = setTimeout(function () { hero.classList.remove('ui-ov', 'ui-leaving'); arrive(); roles.querySelectorAll('.ui-rcard').forEach(function (c) { c.getAnimations().forEach(function (an) { if (an.__ui) an.cancel(); }); }); }, 460); }, 240);
    }
    function fromMini() {                              // a click on a group name in the mini bar brings the big cards back
      if (!miniOn || role) return; miniOn = false; clearTimeout(miniTimer); clearTimeout(arriveT); mini.classList.remove('ui-arrive', 'ui-arrive-b');
      hero.classList.remove('ui-mini-on', 'ui-leaving'); hero.classList.add('ui-ov', 'ui-veil-on'); if (!reduce.matches) flyCards(false);
    }
    veil.addEventListener('click', toMini); roles.addEventListener('click', function (e) { if (e.target === roles && inl()) toMini(); });      // phones: the roles box scrolls, so its empty area folds the cards too
    function svcClick(a, e) {
      if (a.href.charAt(0) !== '#') return;
      e.preventDefault(); jump(a.href);
      if (a.map) setTimeout(function () { var m = document.querySelector('.ui-mapbtn'); if (m && m.getAttribute('aria-pressed') !== 'true') m.click(); }, 1000);
      if (a.rent) setTimeout(function () { var bs = document.querySelectorAll('.dba-market button'), i; for (i = 0; i < bs.length; i++) if (/^rent$/i.test(bs[i].textContent.trim()) && !bs[i].disabled && bs[i].getAttribute('aria-pressed') !== 'true') { bs[i].click(); break; } }, 800);
    }
    function goProps(g) {                              // a role with `go: { purpose: 'Buy'|'Rent' }` skips its panel: scroll to the listings and switch the list to that purpose
      jump(g.href || '#properties');
      if (G && deckOn && !miniOn) setTimeout(toMini, 900);              // the visitor left for the list: when they come back the cards are folded, the listings are clear
      if (!g.purpose) return; var re = new RegExp('^' + g.purpose + '$', 'i');
      setTimeout(function () { var bs = document.querySelectorAll(g.scope || '.dba-market button'), i; for (i = 0; i < bs.length; i++) if (re.test(bs[i].textContent.trim()) && !bs[i].disabled) { if (bs[i].getAttribute('aria-pressed') !== 'true') bs[i].click(); break; } }, 800);
    }
    function track(name, d) {                          // analytics hook without personal data: a DOM event, the optional config callback intro.track(name, data) and window.dataLayer when it exists
      d = d || {}; try { document.dispatchEvent(new CustomEvent('siteui:event', { detail: { name: name, data: d } })); if (typeof I.track === 'function') I.track(name, d); if (window.dataLayer && window.dataLayer.push && I.dataLayer !== false) { var o = { event: 'siteui_' + name }; for (var k in d) o[k] = d[k]; window.dataLayer.push(o); } } catch (e) { }
    }
    function intentGet() { var v = null; try { v = JSON.parse(localStorage.getItem(IK) || 'null'); } catch (e) { } return v && v.i ? v : null; }
    function intentSet(v) { try { if (v) localStorage.setItem(IK, JSON.stringify(v)); else localStorage.removeItem(IK); } catch (e) { } if (v) document.documentElement.setAttribute('data-intent', v.i); else document.documentElement.removeAttribute('data-intent'); headerCta(); showBar(); }
    function num(t) { var m = /([\d][\d,]*(?:\.\d+)?)/.exec(String(t).replace(/\s/g, '')); return m ? parseFloat(m[1].replace(/,/g, '')) : 0; }
    function isDirect(by) { return !!(V && V.direct && by && by.toLowerCase().indexOf(String(V.direct).toLowerCase()) >= 0); }
    function attr(card, re) { var sp = card.querySelectorAll('.dba-attribution > span'), i, l, b; for (i = 0; i < sp.length; i++) { l = sp[i].firstElementChild; if (l && re.test(l.textContent)) { b = sp[i].querySelector('strong'); return b ? b.textContent.replace(/\s+/g, ' ').trim() : ''; } } return ''; }
    function readCards(max, more, first, only) {                     // the page's own listing cards (photo, stage, price, project, area); `showcase.card` may be a getter (the site swaps buy / rent featured sets); `more` = a second selector appended after it (de-duplicated)
      var C = I.showcase || {}, sels = [only || C.card || '.dba-property'], rows = [], seen = {}, s, cards, i, c, im, r, k;
      if (more) { if (first) sels.unshift(more); else sels.push(more); }
      function tx(root, sel) { var e = sel && root.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }
      for (s = 0; s < sels.length && rows.length < max; s++) {
        cards = document.querySelectorAll(sels[s]);
        for (i = 0; i < cards.length && rows.length < max; i++) {
          c = cards[i]; im = c.querySelector(C.photo || 'img'); if (!im || !(im.currentSrc || im.getAttribute('src'))) continue;
          r = { card: c, src: im.currentSrc || im.getAttribute('src'), area: tx(c, C.area), project: tx(c, C.project), name: tx(c, C.name), price: tx(c, C.price), stage: tx(c, C.stage), plan: tx(c, C.plan || '.dba-payment:not(.dba-compact-plan)'), by: tx(c, C.by || '.dba-attribution strong, .dba-publisher'), facts: [], dev: (function () { var e = c.querySelector(C.dev || '.dba-publisher'); if (!e) return ''; e = e.cloneNode(true); Array.prototype.forEach.call(e.querySelectorAll('.sr-only'), function (x) { x.remove(); }); return e.textContent.replace(/\s+/g, ' ').replace(/^\s*developer\s+/i, '').trim(); })(), lby: attr(c, /listed by/i), cby: attr(c, /created by/i), rank: (function () { var e = c.querySelector(C.rank || '.dba-importance'); return e ? e.outerHTML : ''; })() }; r.direct = isDirect(r.by); r.prop = readProp(c, C); r.ev = readEval(c);          // rank = the importance pill (4 coloured 3-step bars) the card shows on its photo
          Array.prototype.forEach.call(c.querySelectorAll(C.facts || '.dba-facts > span'), function (f) { var t = f.textContent.replace(/\s+/g, ' ').trim(); if (t) r.facts.push(t); });
          if (/on request/i.test(r.project)) r.project = '';          // the site's placeholder "Project on request" says nothing: the listing name takes its place
          r.listingId = c.getAttribute('data-listing-id');
          k = r.listingId ? 'listing:' + r.listingId : r.price + '|' + r.name; r.key = k; if (seen[k]) continue; seen[k] = 1; rows.push(r);
        }
      }
      return rows;
    }
    /* a suggestion in the role overlay / funnel: open that property's real dialog and fold the overlay first, so the page behind the dialog is the clear listing page, not the frosted overlay.
       The funnel's rows are read from the site's featured cards; on the live site the button of such a card only filters the list to its project (no dialog), so the same listing is looked up in the real list (same listing id, or same price + name) and opened there.
       If it is not loaded yet: use the card's own button (it filters the list) and open the match as soon as the list shows it. */
    function openRes(r) {
      var op = (I.showcase || {}).open || '.dba-open-photo', li = (I.list || {}).item || '.dba-property', i, tgt = null, o;
      function same(y) { return r.listingId ? y.listingId === r.listingId : y.price === r.price && y.name === r.name; }
      if (hero.classList.contains('ui-ov') && !miniOn) toMini();
      var pg = readPage(); for (i = 0; i < pg.length && !tgt; i++) if (same(pg[i])) tgt = pg[i];
      if (tgt) { openCard(tgt); return; }
      if (merged) { var all = allRows(); for (i = 0; i < all.length; i++) if (same(all[i])) { openRow(all[i]); return; } }
      o = r.card && r.card.querySelector(op);
      if (!o) { openCard(r); return; }
      if (r.card.matches && r.card.matches(li)) { o.click(); return; }
      o.click();                                                                 // featured card: filters the list to its project
      var tries = 0, iv = setInterval(function () {
        var now = readPage(), k, m = null; tries++;
        for (k = 0; k < now.length && !m; k++) if (same(now[k])) m = now[k];
        if (m) { clearInterval(iv); openCard(m); } else if (tries > 16) clearInterval(iv);
      }, 250);
    }
    function openCard(r) { var o = r.card.querySelector((I.showcase || {}).open || '.dba-open-photo'); if (o) o.click(); else jump('#properties'); }
    function deckHead() {
      var n = total(), h = el('div', 'ui-dhd', n ? '<i></i><b>' + esc(n) + '</b> <span>' + esc(tr('buy.live')) + '</span>' : '<span>' + esc(tr('buy.featured')) + '</span>'), a = el('a', 'ui-dall', '<span>' + esc(tr('deck.all')) + '</span>' + svg('arrow'));
      a.href = (I.search || {}).section || '#properties'; a.addEventListener('click', function (e) { e.preventDefault(); jump(a.getAttribute('href')); }); h.appendChild(a);
      var old = deck.querySelector('.ui-dhd'); if (old) old.replaceWith(h); else deck.insertBefore(h, deck.firstChild);
      deckSearch(true); return h;
    }
    function deckSearch(force) {                            // the Properties-page search panel; in the merged list it applies live and is kept in sync with the real filters instead of being rebuilt
      var S = I.search || {}, old = deck.querySelector('.ui-dsearch'), grid = deck.querySelector('.ui-dgrid');
      if (old && merged && !old.classList.contains('is-wait') && !force) { syncSearch(old); toolsBuild(); return; }
      if (!force && old && !old.classList.contains('is-wait') && old.getAttribute('data-n') === total()) return;
      if (old && old.contains(document.activeElement)) return;                          // never replace a form while the visitor is typing in it
      var f = searchForm('', { fields: S.heroFields, quick: false, cls: 'ui-dsearch', live: merged });
      if (old) old.replaceWith(f); else deck.insertBefore(f, grid || null);
      if (merged && !f.classList.contains('is-wait')) { var b = f.querySelector('.ui-imore'); if (b) b.addEventListener('click', function () { mfToggle(); }); toolsBuild(); }
    }
    function syncSearch(f) {                                // real filter values -> the strip (never touches the field being typed in), the button says how many properties there are
      var S = I.search || {}, FL = S.heroFields || [], n = total();
      FL.forEach(function (fd, i) { var r = realField(fd.from), v = f.elements[i]; if (r && v && document.activeElement !== v && v.value !== r.value) v.value = r.value; });
      var sp = f.querySelector('.ui-igo span'); if (sp && f.getAttribute('data-n') !== n) { sp.textContent = n ? tr('buy.go').replace('{n}', n) : tr('buy.go0'); f.setAttribute('data-n', n); }
    }
    /* ---- tools under the strip: status chips, active filters (removable), count, sort, map; "Filters" opens the rest (importance ranking ...) ---- */
    var toolsEl = null, mfEl = null, mfScrim = null, mfOpen = false, toolsT = 0, toolsSig = '';
    function toolsSoon() { clearTimeout(toolsT); toolsT = setTimeout(function () { toolsSync(); }, 260); }
    function rankEls() { return Array.prototype.slice.call(document.querySelectorAll(((I.search || {}).rank) || '.dba-rank-filters select')); }
    function chipEls() { return Array.prototype.slice.call(document.querySelectorAll(((I.search || {}).chips) || '.dba-chips button')); }
    function sortEl() { return document.querySelector(((I.search || {}).sort) || '.dba-sort select'); }
    function optText(r) { if (r.tagName !== 'SELECT') return r.value; var o = r.options[r.selectedIndex]; return o ? o.textContent.trim() : r.value; }
    function allFields() {                                  // every real filter the panel mirrors: [{ el, label, strip }]
      var S = I.search || {}, out = [];
      (S.heroFields || []).forEach(function (fd) { var r = realField(fd.from); if (r) out.push({ el: r, label: tr(fd.key), strip: true }); });
      rankEls().forEach(function (r, i) { var l = r.closest('label'), nm = l && l.querySelector('.dba-rank-name'); out.push({ el: r, label: tr('rl.' + i) !== 'rl.' + i ? tr('rl.' + i) : (nm ? nm.textContent.trim() : 'Rank'), rank: true }); });
      return out;
    }
    function actives() { return allFields().filter(function (f) { return f.el.value !== '' && f.el.value != null; }); }
    function clearAll() { if (document.dispatchEvent(new CustomEvent('dba:clear-listing-filters', { cancelable: true }))) { allFields().forEach(function (f) { if (f.el.value !== '') setVal(f.el, ''); }); var cs = chipEls(); if (cs[0] && cs[0].getAttribute('aria-pressed') !== 'true') cs[0].click(); } toolsSoon(); setTimeout(function () { var f = deck.querySelector('.ui-dsearch'); if (f) syncSearch(f); mfFill(); }, 300); }
    function toolsBuild() {
      if (!merged) return; var f = deck.querySelector('.ui-dsearch'); if (!f || f.classList.contains('is-wait')) return;
      if (!toolsEl) {
        toolsEl = el('div', 'ui-dtb'); toolsEl.innerHTML = '<div class="ui-dst" role="group"></div><div class="ui-dac" aria-live="polite"></div><div class="ui-dtr"><span class="ui-dcnt"></span><label class="ui-dsort"><span class="sr-only"></span><select></select></label><button type="button" class="ui-dmap">' + svg('mapf') + '<span></span></button><div class="ui-dvw" role="group"><button type="button" data-v="grid">' + svg('gridv') + '</button><button type="button" data-v="large">' + svg('gridl') + '</button><button type="button" data-v="list">' + svg('listv') + '</button></div></div>';
        toolsEl.querySelector('.ui-dvw').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button'); if (b) setView(b.getAttribute('data-v')); });
        toolsEl.querySelector('.ui-dmap').addEventListener('click', function () { var b = document.querySelector('.ui-mapbtn'); if (b) b.click(); });
        toolsEl.querySelector('.ui-dsort select').addEventListener('change', function (e) { var r = sortEl(); if (r) setVal(r, e.target.value); toolsSoon(); });
        toolsEl.querySelector('.ui-dac').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-all')) { clearAll(); return; } var fl = allFields()[+b.getAttribute('data-i')]; if (fl) { setVal(fl.el, ''); var sf = deck.querySelector('.ui-dsearch'); if (sf) syncSearch(sf); toolsSoon(); } });
        toolsEl.querySelector('.ui-dst').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button'); if (!b) return; var cs = chipEls(), c = cs[+b.getAttribute('data-i')]; if (c) { c.click(); toolsSoon(); } });
      }
      if (toolsEl.previousElementSibling !== f) f.insertAdjacentElement('afterend', toolsEl);
      toolsSync();
    }
    function toolsSync() {
      if (!toolsEl || !merged) return;
      var cs = chipEls(), st = toolsEl.querySelector('.ui-dst'), sig0 = cs.map(function (c, i) { return i + ':' + c.getAttribute('aria-pressed') + ':' + c.textContent; }).join('|');
      if (st.getAttribute('data-sig') !== sig0) { st.setAttribute('data-sig', sig0); st.innerHTML = cs.map(function (c, i) { var t = tr('st.' + i); return '<button type="button" data-i="' + i + '" aria-pressed="' + (c.getAttribute('aria-pressed') === 'true') + '">' + esc(t !== 'st.' + i ? t : c.textContent.trim()) + '</button>'; }).join(''); }
      var all = allFields(), ac = all.filter(function (f) { return f.el.value !== '' && f.el.value != null; }), n = total(), box = toolsEl.querySelector('.ui-dac'),      // one list: the remove buttons carry the index of their field in it (a second allFields() call builds new objects, indexOf was -1 and the X did nothing)
        market = document.querySelector((I.list || {}).section || '#properties'), active = market && market.getAttribute('data-active-listing-filters'),
        stOn = active === null ? cs.some(function (c, i) { return i > 0 && c.getAttribute('aria-pressed') === 'true'; }) : active === 'true', sig = ac.map(function (f) { return f.label + '=' + optText(f.el); }).join('|') + (stOn ? '|st' : '');
      if (box.getAttribute('data-sig') !== sig) { box.setAttribute('data-sig', sig); box.innerHTML = ac.map(function (f) { var ix = all.indexOf(f); return '<button type="button" data-i="' + ix + '" aria-label="' + esc(tr('mf.remove').replace('{f}', f.label)) + '"><b>' + esc(f.label) + '</b>' + esc(optText(f.el)) + svg('x') + '</button>'; }).join('') + (ac.length + (stOn ? 1 : 0) ? '<button type="button" class="ui-dclr" data-all="1">' + esc(tr('mf.clear')) + '</button>' : ''); }
      toolsEl.querySelector('.ui-dcnt').textContent = n ? tr('tb.count').replace('{n}', n) : '';
      var sr = sortEl(), ss = toolsEl.querySelector('.ui-dsort select'), lab = toolsEl.querySelector('.ui-dsort .sr-only');
      if (sr && ss) { var sg = Array.prototype.map.call(sr.options, function (o) { return o.value + o.textContent; }).join('|'); if (ss.getAttribute('data-sig') !== sg) { ss.setAttribute('data-sig', sg); ss.innerHTML = Array.prototype.map.call(sr.options, function (o) { var t = tr('sort.' + o.value); return '<option value="' + esc(o.value) + '">' + esc(t !== 'sort.' + o.value ? t : o.textContent) + '</option>'; }).join(''); } ss.value = sr.value; lab.textContent = tr('f.sort'); } else toolsEl.querySelector('.ui-dsort').hidden = true;
      Array.prototype.forEach.call(toolsEl.querySelectorAll('.ui-dvw button'), function (b) { var v = b.getAttribute('data-v'); b.setAttribute('aria-pressed', String(v === viewMode)); b.setAttribute('aria-label', tr('vw.' + v)); b.title = tr('vw.' + v); });
      var mb = toolsEl.querySelector('.ui-dmap'); mb.querySelector('span').textContent = tr('tb.map'); mb.hidden = !document.querySelector('.ui-mapbtn');
      var f = deck.querySelector('.ui-dsearch'), badge = f && f.querySelector('.ui-imc'); if (badge) { var k = ac.filter(function (x) { return x.rank; }).length; badge.hidden = !k; badge.textContent = k || ''; }
    }
    function mfFill() {                                     // the "Filters" panel: the importance ranking (and, on phones, the strip's other fields), values read from the real filters now
      if (!mfEl) return; var body = mfEl.querySelector('.ui-mfb'), all = allFields(); body.innerHTML = '';
      var ph = el('div', 'ui-mfs ui-mf-ph', '<h4>' + esc(tr('mf.prop')) + '</h4>'), rk = el('div', 'ui-mfs', '<h4>' + esc(tr('mf.rank')) + '</h4>'), grid = el('div', 'ui-mfg');
      function fieldBox(fl) {
        var lb = el('label', 'ui-mff', '<span>' + esc(fl.label) + '</span>'), se = document.createElement('select'), real = fl.el;
        if (real.tagName === 'SELECT') { Array.prototype.forEach.call(real.options, function (o) { var op = document.createElement('option'); op.value = o.value; var t = tr('rk.' + (fl.rank ? (o.value || 'any') : 'x')); op.textContent = fl.rank && t !== 'rk.' + (o.value || 'any') ? t : o.textContent; se.appendChild(op); }); se.value = real.value; }
        else { se = document.createElement('input'); se.type = 'search'; se.value = real.value; se.placeholder = tr('f.loc.ph'); }
        se.addEventListener(se.tagName === 'SELECT' ? 'change' : 'input', function () { setVal(real, se.value); var sf = deck.querySelector('.ui-dsearch'); if (sf) syncSearch(sf); toolsSoon(); mfCount(); });
        lb.appendChild(se); return lb;
      }
      all.forEach(function (fl) { if (fl.rank) grid.appendChild(fieldBox(fl)); else ph.appendChild(fieldBox(fl)); });
      body.appendChild(ph); rk.appendChild(grid); var gl = document.querySelector('a.dba-guide-link'); if (gl) { var a = gl.cloneNode(true); a.removeAttribute('class'); a.className = 'dba-guide-link ui-mfguide'; a.textContent = tr('mf.how'); rk.appendChild(a); }
      if (all.some(function (fl) { return fl.rank; })) body.appendChild(rk); mfCount();
    }
    function mfCount() { if (!mfEl) return; var n = total(); mfEl.querySelector('.ui-mfshow span').textContent = n ? tr('mf.show').replace('{n}', n) : tr('mf.show0'); }
    function mfToggle(force) {
      var f = deck.querySelector('.ui-dsearch'); if (!f) return; var open = force != null ? force : !mfOpen;
      if (open && !mfEl) {
        mfEl = el('div', 'ui-mf'); mfEl.setAttribute('role', 'dialog'); mfEl.setAttribute('aria-label', tr('mf.title')); mfEl.hidden = true; mfEl.setAttribute('data-glide', 'off');
        mfEl.innerHTML = '<header><h3>' + esc(tr('mf.title')) + '</h3><button type="button" class="ui-mfx" aria-label="' + esc(tr('close') !== 'close' ? tr('close') : 'Close') + '">' + svg('x') + '</button></header><div class="ui-mfb"></div><footer><button type="button" class="ui-mfclr">' + esc(tr('mf.clear')) + '</button><button type="button" class="ui-mfshow"><span></span></button></footer>';
        mfEl.querySelector('.ui-mfx').addEventListener('click', function () { mfToggle(false); }); mfEl.querySelector('.ui-mfshow').addEventListener('click', function () { mfToggle(false); jump('#properties'); });
        mfEl.querySelector('.ui-mfclr').addEventListener('click', function () { clearAll(); });
        mfScrim = el('div', 'ui-mfscrim'); mfScrim.hidden = true; mfScrim.addEventListener('click', function () { mfToggle(false); });
        deck.appendChild(mfScrim); deck.appendChild(mfEl);
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mfOpen) { mfToggle(false); var b = deck.querySelector('.ui-imore'); if (b) b.focus(); } });
        document.addEventListener('pointerdown', function (e) { if (mfOpen && !mfEl.contains(e.target) && !(e.target.closest && e.target.closest('.ui-imore'))) mfToggle(false); }, true);
      }
      if (!mfEl) return;
      var host = window.innerWidth <= 700 ? (document.querySelector(cfg.root || 'body') || document.body) : deck;        // phones: a real bottom sheet above everything (the deck is its own stacking context)
      if (open && mfEl.parentNode !== host) { host.appendChild(mfScrim); host.appendChild(mfEl); }
      mfOpen = open; f.querySelector('.ui-imore').setAttribute('aria-expanded', String(open));
      if (open) { mfFill(); mfEl.style.setProperty('--ui-mf-top', (f.offsetTop + f.offsetHeight + 10) + 'px'); mfEl.hidden = false; mfScrim.hidden = false; void mfEl.offsetWidth; mfEl.classList.add('is-open'); mfScrim.classList.add('is-open'); document.documentElement.classList.toggle('ui-mf-lock', window.innerWidth <= 700); var fe = mfEl.querySelector('select,input'); if (fe && window.innerWidth > 700) setTimeout(function () { fe.focus({ preventScroll: true }); }, 60); }
      else { mfEl.classList.remove('is-open'); mfScrim.classList.remove('is-open'); document.documentElement.classList.remove('ui-mf-lock'); setTimeout(function () { if (!mfOpen) { mfEl.hidden = true; mfScrim.hidden = true; } }, 260); }
    }
    /* ---- one list: the hero deck is THE property list (config intro.deck.merge, default on). The page's own Properties section stays in the DOM (the site's React keeps filters, paging and the details dialog alive)
       but is collapsed; the deck mirrors it page by page, "Load more" fetches the next page through the real pager and the hero grows with the list. ---- */
    var merged = false, pageRows = [], visible = 0, lastTotal = null, moreBusy = false, listMO = null, moT = 0, footSig = '';
    function pageNo() { var c = document.querySelector('.dba-pages-bottom [aria-current="page"], .dba-pages [aria-current="page"]'), n = c ? parseInt(c.textContent, 10) : 1; return n > 0 ? n : 1; }
    function pagerBtn(re) { var bs = document.querySelectorAll((I.list || {}).pager || '.dba-pages button'), i, t; for (i = 0; i < bs.length; i++) { t = bs[i].getAttribute('aria-label') || bs[i].textContent; if (re.test(t) && !bs[i].disabled) return bs[i]; } return null; }
    var viewMode = (function () { var v = ''; try { v = localStorage.getItem('ui-view'); } catch (e) { } return v === 'list' || v === 'large' || v === 'grid' ? v : (D && (D.view === 'large' || D.view === 'list') ? D.view : 'grid'); })();      // 'grid' = compact 3 x 3, 'large' = 2 rows x 3 (bigger cards, room for more information), 'list' = one wide card per row (config intro.deck.view = the first-visit choice)
    function largeOn() { return merged && viewMode === 'large' && wideMQ.matches && !(D.card === 'tile'); }          // >= 921px only (below that the compact grid is used and the button is hidden)
    var rail = false;                                    // list view + map: the wide rows turn into ONE column of compact cards (like the 3x3 cards) beside the sticky map; closing the map turns them back
    function listOn() { return merged && viewMode === 'list' && !rail; }          // the "list" view: one wide card per row (all information has room), chosen with the grid / list switch in the tools row
    function initials(t) { var w = String(t || '').replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).filter(Boolean); return ((w[0] || '?').charAt(0) + (w.length > 1 ? w[1].charAt(0) : '')).toUpperCase(); }
    function hue(t) { var h = 0, i; t = String(t || ''); for (i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 360; return h; }
    /* "Direct" mark: a verified-style seal (scalloped, gold, dark tick). The word "Direct" stays in the tooltip / aria-label only. */
    var SEAL = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="s" d="M12 1.6l2.3 1.9 3-.1 1 2.8 2.6 1.5-.7 2.9 1.3 2.7-2 2.2-.4 3-3 .6-1.8 2.5-2.7-1.3-2.7 1.3-1.8-2.5-3-.6-.4-3-2-2.2 1.3-2.7-.7-2.9L4.7 6.2l1-2.8 3 .1z"/><path class="t" d="M8 12.3l2.7 2.7L16.2 9.4"/></svg>';
    function person(role, small, name) { var dr = / is-direct/.test(role); role = role.replace(' is-direct', ''); return '<span class="ui-dcp ui-dcp-' + role + '" title="' + esc(small + ': ' + name) + '"><i class="ui-av" style="--h:' + hue(name) + '" aria-hidden="true">' + esc(initials(name)) + '</i><span><small>' + esc(small) + '</small><b>' + esc(name) + '</b></span>' + (dr ? '<i class="ui-dchk" role="img" aria-label="' + esc(tr('direct')) + '" title="' + esc(tr('direct')) + '">' + SEAL + '</i>' : '') + '</span>'; }
    function shortDev(n) { var t = String(n || '').replace(/[,.]?\s*\b(L\.?L\.?C\.?|FZ-?LLC|FZE|FZCO|PJSC|P\.J\.S\.C|Ltd\.?|Limited)\s*$/i, '').replace(/\s+(Real Estate(\s+Development)?|Developments?)\s*$/i, '').trim(); return t || String(n || ''); }
    function devPill(r) { return r.dev ? '<span class="ui-ddv" title="' + esc(tr('cr.dev') + ': ' + r.dev) + '"><i class="ui-av" style="--h:' + hue(r.dev) + '" aria-hidden="true">' + esc(initials(shortDev(r.dev))) + '</i><b>' + esc(shortDev(r.dev)) + '</b></span>' : ''; }
    function chipsHTML(r) {                              // bed / size / plan chips: the same markup as the deck card (the CSS icons key on f-bed / f-area)
      return '<span class="ui-dchips">' + ((r.facts || []).length ? '<span class="ui-dfacts">' + r.facts.map(function (t) { return '<span class="' + (/\b(bed|studio)/i.test(t) ? 'f-bed' : /ft\u00b2|sq\.?\s?ft|m\u00b2|sqm/i.test(t) ? 'f-area' : '') + '">' + esc(t) + '</span>'; }).join('') + '</span>' : '') + (r.plan ? '<span class="ui-dplan' + (/roi/i.test(r.plan) ? ' is-roi' : '') + '" title="' + esc(r.plan) + '">' + esc(r.plan) + '</span>' : '') + '</span>';
    }
    function enrich(r) {                                 // the hero's featured cards carry less than the Properties list's cards (bedrooms, size, developer, agent): borrow the missing parts from the same listing (same price + name) when the deck has loaded it
      if (r.dev && r.facts && r.facts.length && r.plan) return r;
      var all = (merged ? allRows() : []).concat(readPage()), i, o = null; for (i = 0; i < all.length; i++) if (all[i] !== r && (r.listingId ? all[i].listingId === r.listingId : all[i].price === r.price && all[i].name === r.name)) { o = all[i]; break; }
      if (!o) return r;
      if (!r.cardFull && o.card) r.cardFull = o.card;                               // the fuller card of the same listing (ROI / yield / payment text)
      ['facts', 'dev', 'lby', 'cby', 'plan', 'by'].forEach(function (k) { var v = r[k]; if ((!v || !v.length) && o[k] && o[k].length) r[k] = o[k]; });
      return r;
    }
    function resHTML(r) {                                // (enriched, see above) the funnel's sample cards carry the same information as the deck cards: place + project, name, price, chips, plan, developer (pill on the photo) and the agent line
      r = enrich(r);
      return '<span class="ui-rsp"><img alt="" decoding="async" draggable="false" src="' + esc(r.src) + '">' + (r.stage ? '<em title="' + esc(r.stage) + '">' + esc(r.stage) + '</em>' : '') + (r.direct ? '<i class="ui-dd" title="' + esc(tr('direct')) + '">' + svg('ok') + esc(tr('direct')) + '</i>' : '') + devPill(r) + '</span>'
        + '<span class="ui-rsx"><strong>' + esc(r.price) + '</strong><span class="ui-rsn">' + esc(r.project ? r.name || r.project : r.name) + '</span>'
        + '<span class="ui-rsm"><span class="ui-rsl2">' + svg('pin') + '<span>' + esc(r.area) + '</span></span>' + (r.project && r.name ? '<span class="ui-rsj">' + esc(r.project) + '</span>' : '') + '</span>'
        + chipsHTML(r) + credits(r) + '</span>';
    }
    function credits(r) {                                // developer + whoever listed it; real person (Created by) when there is one, else the firm
      var out = '', off = r.cby && /official/i.test(r.cby), who = r.cby && !off ? r.cby : (r.lby || r.by || '');
      if (r.dev) out += person('dev', tr('cr.dev'), r.dev);
      if (who) out += person('ag' + (r.direct ? ' is-direct' : ''), r.cby && !off && r.lby ? tr('cr.lby').replace('{f}', r.lby) : (off ? r.cby : tr('cr.lby').replace('{f}', '').trim()), who);
      return out ? '<span class="ui-dcr">' + out + '</span>' : '';
    }
    /* ---- card v2 (desktop, >= 921px): identity first, price in the footer, two ratings in the top corner (config intro.deck.card2 = false keeps the older text block) ---- */
    var RT = D && D.rating || {};
    var STAR = '<svg class="ui-st" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"/></svg>';
    var FLOWER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7C8 0 3 3 6.5 9C-1 9 0 15 6.5 15C3 21 8 24 12 17C16 24 21 21 17.5 15C24 15 25 9 17.5 9C21 3 16 0 12 7Z"/></svg>';
    function tierName(n) { var t = tr('rk.' + n); return t && t !== 'rk.' + n ? t.replace(/^[\d\u06f0-\u06f9\u0660-\u0669]+\s*\u00b7\s*/, '') : String(n); }
    function readProp(c, C) {                          // the importance pill: one row per category, one flower per level
      var e = c.querySelector(C.rank || '.dba-importance'), rows = e ? e.querySelectorAll('.dba-importance-row') : [], cats = [], sum = 0, top = 0;
      Array.prototype.forEach.call(rows, function (row) {
        var lv = row.querySelectorAll('svg').length, nm = (row.getAttribute('title') || row.getAttribute('aria-label') || '').split(/\s*[\u00b7:]\s*/)[0].trim();
        if (lv) { cats.push({ n: nm, v: lv }); sum += lv; if (lv > top) top = lv; }
      });
      if (!cats.length) return null;
      return { cats: cats, level: Math.max(1, Math.min(3, RT.summary === 'max' ? top : Math.round(sum / cats.length))) };          // summary level of a card: the average of the categories (rounded) or, with rating.summary = 'max', the best one
    }
    function readEval(c) {                             // developer evaluation from the portal, as attributes the site puts on the card: data-developer-score (+ -score-max, -rank, -score-filtered, -criteria='[["True or False",20,20],...]', -key)
      var s = c.getAttribute('data-developer-score'); if (s == null || s === '' || isNaN(+s)) return null;
      var o = { score: +s, max: +(c.getAttribute('data-developer-score-max') || RT.max || 60) || 60, rank: +(c.getAttribute('data-developer-rank') || 0) || 0, filtered: c.getAttribute('data-developer-score-filtered') === 'true', key: c.getAttribute('data-developer-key') || '', crit: [] };
      try { (JSON.parse(c.getAttribute('data-developer-criteria') || '[]') || []).forEach(function (a) { if (a && a.length > 2) o.crit.push({ n: String(a[0]), v: +a[1], m: +a[2] }); }); } catch (e) { }
      return o;
    }
    function propChip(r) {
      if (!r.prop) return '';
      var n = r.prop.level, g = '', i; for (i = 1; i <= 3; i++) g += '<i class="' + (i <= n ? 'on' : '') + '">' + FLOWER + '</i>';
      return '<span class="ui-rt ui-rt-p" role="button" tabindex="0" data-rt="p" data-label="' + esc(tr('rt.prop')) + '" title="' + esc(tr('rt.prop') + ': ' + tierName(n)) + '" aria-label="' + esc(tr('rt.prop') + ': ' + tierName(n)) + '"><span class="ui-rg">' + g + '</span><b class="ui-rw">' + esc(tierName(n)) + '</b></span>';
    }
    function devChip(r) {                                // style: 'score' (star and 57/60: default) | 'rank' (star, 57/60 and the #1 badge) | 'ring' (progress ring and 57)
      var e = r.ev;
      if (!e) {                                          // developer without an evaluation yet: a quiet "No rating yet" chip (config rating.empty: 'hide' removes it)
        if (!r.dev || RT.empty === 'hide') return '';
        var tn = tr('rt.dev') + ': ' + tr('rt.none');
        return '<span class="ui-rt ui-rt-d is-none" role="button" tabindex="0" data-rt="d" data-label="' + esc(tr('rt.dev')) + '" title="' + esc(tn) + '" aria-label="' + esc(tn) + '">' + STAR + '<b>' + esc(tr('rt.none')) + '</b></span>';
      }
      var st = RT.style === 'rank' || RT.style === 'ring' ? RT.style : 'score', t = tr('rt.dev') + ': ' + e.score + '/' + e.max + (e.rank ? ' \u00b7 #' + e.rank : ''), ring = '';
      if (st === 'ring') { var rr = 7.5, cc = 2 * Math.PI * rr; ring = '<svg class="ui-rn" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5"/><circle class="v" cx="10" cy="10" r="7.5" stroke-dasharray="' + (cc * Math.max(0, Math.min(1, e.score / e.max))).toFixed(1) + ' ' + cc.toFixed(1) + '" transform="rotate(-90 10 10)"/></svg>'; }
      return '<span class="ui-rt ui-rt-d" role="button" tabindex="0" data-rt="d" data-label="' + esc(tr('rt.dev')) + '" title="' + esc(t) + '" aria-label="' + esc(t) + '">' + (st === 'ring' ? ring : STAR) + '<b>' + esc(String(e.score)) + '</b>' + (st === 'ring' ? '' : '<i class="ui-rm">/' + esc(String(e.max)) + '</i>') + (st === 'rank' && e.rank ? '<em class="ui-rk">#' + e.rank + '</em>' : '') + '</span>';
    }
    function agentHTML(r) {
      var off = r.cby && /official/i.test(r.cby), who = r.cby && !off ? r.cby : (r.lby || r.by || '');
      return who ? person('ag' + (r.direct ? ' is-direct' : ''), r.cby && !off && r.lby ? tr('cr.lby').replace('{f}', r.lby) : (off ? r.cby : tr('cr.lby').replace('{f}', '').trim()), who) : '';
    }
    function priceText(t) {                           // card price: no decimals (1,843,851.79 -> 1,843,852); the listing dialog keeps the full number. config intro.deck.priceRound:false = as on the page
      t = String(t || ''); return D.priceRound === false ? t : t.replace(/(\d[\d,]*)\.(\d+)/g, function (m, a, b) { return Math.round(parseFloat(a.replace(/,/g, '') + '.' + b)).toLocaleString('en-US'); });
    }
    function priceHTML(t) {                            // "AED 938,669" -> [dirham sign] 938,669 (CSS mask .ui-dh; intro.deck.dirham:false keeps the word AED)
      var m = D.dirham === false ? null : t.match(/^(.*?)\bAED\b\s*(.*)$/);
      return m ? (m[1].trim() ? '<small class="ui-pf">' + esc(m[1].trim()) + '</small>' : '') + '<i class="ui-dh" role="img" aria-label="AED"></i>' + esc(m[2]) : esc(t);
    }
    function unitOf(r) {                               // the unit number, only when the portal has one: a data attribute on the card (data-unit-number / data-unit) or "Unit 302" inside the listing name ("1-bedroom apartment \u00b7 Unit 302"); '' when there is none
      var d = r.card && r.card.dataset, v = d && (d.unitNumber || d.unit || ''), m;
      if (v) return /^(unit|apt|apartment|flat|villa|office|shop)\b/i.test(v) ? v : 'Unit ' + v;
      m = String(r.name || '').match(/\b(unit|apt\.?|apartment|flat|villa|office|shop)\s*(?:no\.?|number|#)?\s*([a-z]{0,2}\d[\w-]*)/i);
      return m ? m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase() + ' ' + m[2] : '';
    }
    function v2html(r) {
      var area = r.area; if (r.project && area && area.toLowerCase().indexOf(r.project.toLowerCase()) === 0) area = area.slice(r.project.length).replace(/^[\s,\u00b7\-\u2013\u2014]+/, '') || r.area;          // the project is the title now: "Ivy, Damac Riverside, Dubai Investment Park 2 ..." starts with it, so the line under it starts with the community
      var pt = priceText(r.price), chips = propChip(r) + devChip(r), pin = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>';
      return '<span class="ui-dv2"><span class="ui-v2t"><span class="ui-v2e"></span>' + (chips ? '<span class="ui-drts">' + chips + '</span>' : '') + '</span>'
        + '<strong class="ui-v2n">' + esc(r.project || r.name) + '</strong><span class="ui-v2l">' + pin + '<span>' + esc(area) + '</span>' + (r.project && unitOf(r) ? '<span class="ui-v2u">\u2014 ' + esc(unitOf(r)) + '</span>' : '') + '</span>'
        + chipsHTML(r) + '<span class="ui-v2f"><span class="ui-v2a">' + agentHTML(r) + '</span><span class="ui-v2m' + (pt.replace(/^.*?AED\s*/, '').length > 14 ? ' is-xl' : pt.replace(/^.*?AED\s*/, '').length > 11 ? ' is-long' : '') + '" title="' + esc(r.price) + '">' + priceHTML(pt) + '</span></span></span>';
    }
    var rpop = null;
    function wireRatings(g) {                          // rating chips live inside the card button: they open their own explanation and never open the listing
      function go(e) {
        var t = e.target instanceof Element ? e.target.closest('.ui-rt') : null; if (!t) return;
        if (e.type === 'keydown') { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); }
        e.stopPropagation(); if (e.type === 'click') e.preventDefault();
        var card = t.closest('.ui-dc'), k = card && card.getAttribute('data-k'), rows = merged ? allRows() : readPage(), row = null, i;
        for (i = 0; i < rows.length; i++) if (rows[i].key === k) row = rows[i];
        if (row) ratingPop(t.getAttribute('data-rt'), row);
      }
      g.addEventListener('click', go, true); g.addEventListener('keydown', go, true);
    }
    function devActions(r) {                           // the two exits of the developer dialog, like the property one: "How evaluation is calculated" (link) and "Vote" (button, goes to the portal). Empty URL in the config hides it.
      var key = encodeURIComponent((r.ev && r.ev.key) || r.dev || ''), ru = RT.rateUrl ? String(RT.rateUrl).replace('{key}', key) : '', gu = RT.guideUrl ? String(RT.guideUrl).replace('{key}', key) : '';
      return '<p class="ui-rp-a">' + (ru ? '<a class="ui-rp-btn" target="_blank" rel="noopener" href="' + esc(ru) + '">' + esc(tr('rt.rate')) + ' \u2192</a>' : '') + (gu ? '<a class="ui-rp-link" target="_blank" rel="noopener" href="' + esc(gu) + '">' + esc(tr('rt.hoe')) + ' \u2197</a>' : '') + '</p>';
    }
    function ratingPop(kind, r) {                      // the explanation of one rating: a themed <dialog> (same look as the ranking guide)
      if (!rpop) {
        rpop = document.createElement('dialog'); rpop.className = 'ui-guide ui-rpop';
        rpop.innerHTML = '<div class="ui-guide-bar"><span></span><button type="button" class="ui-x" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div><div class="ui-guide-body" tabindex="0"></div>';
        rpop.querySelector('.ui-x').addEventListener('click', function () { rpop.close(); });
        rpop.addEventListener('click', function (e) { if (e.target === rpop) rpop.close(); });
        document.body.appendChild(rpop);
      }
      rpop.setAttribute('dir', getComputedStyle(deck).direction === 'rtl' ? 'rtl' : 'ltr');            // the sheet sits on <body>: give it the page's reading direction
      var h = '', body = rpop.querySelector('.ui-guide-body'), i;
      if (kind === 'p' && r.prop) {
        rpop.querySelector('.ui-guide-bar span').textContent = tr('rt.prop');
        h += '<h3 class="ui-rp-h">' + esc(tierName(r.prop.level)) + '</h3><p class="ui-rp-s">' + esc(r.name) + '</p><div class="ui-rp-cats">';
        r.prop.cats.forEach(function (c) { var g = ''; for (i = 1; i <= 3; i++) g += '<i class="' + (i <= c.v ? 'on' : '') + '">' + FLOWER + '</i>'; h += '<div><span>' + esc(c.n) + '</span><span class="ui-rg">' + g + '</span><em>' + esc(tierName(c.v)) + '</em></div>'; });
        h += '</div>'; var gl = document.querySelector('a.dba-guide-link'); h += '<p class="ui-rp-a">' + (gl ? '<a class="dba-guide-link" href="' + esc(gl.getAttribute('href')) + '">' + esc(tr('rt.how')) + ' \u2197</a>' : '') + '</p>';
      } else if (kind === 'd' && !r.ev && r.dev) {
        var ru0 = RT.rateUrl ? String(RT.rateUrl).replace('{key}', encodeURIComponent(r.dev)) : '', gu0 = RT.guideUrl || '';
        rpop.querySelector('.ui-guide-bar span').textContent = tr('rt.dev');
        h += '<h3 class="ui-rp-h">' + esc(shortDev(r.dev)) + '</h3><p class="ui-rp-s">' + esc(tr('rt.none')) + '. ' + esc(tr('rt.nonehint')) + '</p>';
        h += devActions(r);
      } else if (kind === 'd' && r.ev) {
        var e = r.ev, ru = RT.rateUrl ? String(RT.rateUrl).replace('{key}', encodeURIComponent(e.key || r.dev || '')) : '', gu = RT.guideUrl || '';
        rpop.querySelector('.ui-guide-bar span').textContent = tr('rt.dev');
        h += '<h3 class="ui-rp-h">' + esc(shortDev(r.dev || '')) + '</h3><div class="ui-rp-big"><strong>' + e.score + '</strong><span>/ ' + e.max + '</span>' + (e.rank ? '<em class="ui-rk">' + esc(tr('rt.rank').replace('{n}', e.rank)) + '</em>' : '') + '</div>' + (e.filtered ? '<p class="ui-rp-s">' + esc(tr('rt.filt')) + '</p>' : '');
        if (e.crit.length) { h += '<div class="ui-rp-sub">' + esc(tr('rt.brk')) + '</div><div class="ui-rp-crit">'; e.crit.forEach(function (c) { h += '<div><span>' + esc(c.n) + '</span><i><b style="width:' + Math.max(0, Math.min(100, c.m ? c.v / c.m * 100 : 0)).toFixed(0) + '%"></b></i><em>' + c.v + ' / ' + c.m + '</em></div>'; }); h += '</div>'; }
        h += devActions(r);
      } else return;
      body.innerHTML = h; body.scrollTop = 0; if (!rpop.open) rpop.showModal(); track('rating_popup', { kind: kind });
    }
    function railNeed() { return merged && viewMode === 'list' && !rail && wideMQ.matches && !tileOn() && !!deck.querySelector('.ui-dgrid > .ui-dc'); }
    function railSet(on, cb, instant) {
      if (rail === on) { if (cb) cb(); return; }
      var cards = Array.prototype.slice.call(deck.querySelectorAll('.ui-dgrid > .ui-dc')), before = cards.map(function (c) { return c.getBoundingClientRect(); }), vh = window.innerHeight;
      var lay = document.querySelector('.ui-map-layer'), hold = instant ? 0 : 780;          // the card pins stay hidden while the cards move, then sit on their final spot
      if (lay && hold) { lay.classList.add('wait'); setTimeout(function () { lay.classList.add('wait'); }, 0); setTimeout(function () { lay.classList.remove('wait'); if (window.SITE_UI_PLACE) window.SITE_UI_PLACE(); }, hold); }
      rail = on; growFit();
      if (!instant && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        var k = 0;          // FLIP: every visible card starts where it was (corner + a gentle scale, cross-faded because a wide row and a narrow card cannot be stretched into each other)
        cards.forEach(function (c, i) {
          var a = before[i], b = c.getBoundingClientRect(); if (!c.animate || !b.width) return;
          if ((a.bottom < -40 || a.top > vh + 40) && (b.bottom < -40 || b.top > vh + 40)) return;
          var sx = Math.max(.6, Math.min(1.5, a.width / b.width)), sy = Math.max(.6, Math.min(1.5, a.height / b.height));
          c.animate([{ transform: 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + sx + ',' + sy + ')', opacity: 0, transformOrigin: '0 0' }, { opacity: 1, offset: .45 }, { transform: 'none', opacity: 1, transformOrigin: '0 0' }], { duration: 520, delay: Math.min(k++, 9) * 20, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
        });
      }
      if (cb) cb();
    }
    window.__siteUIRail = { need: railNeed, on: function (cb) { railSet(true, cb); }, off: function () { railSet(false); } };
    function setView(v) {
      if (v === viewMode) return;
      if (rail) { rail = false; if (window.__siteUIMap && window.__siteUIMap.now) window.__siteUIMap.now(); }          // another view chosen while the map is open: the map closes, the new view applies at once
      viewMode = v; try { localStorage.setItem('ui-view', v); } catch (e) { }
      deck.setAttribute('data-view', v === 'list' ? 'list' : 'grid'); visible = largeOn() ? firstN() : Math.max(visible || 0, firstN()); track('view_changed', { view: v });          // entering the large view starts again at its first screen (6)
      toolsSync(); fetchUntil(); growFit(); window.scrollTo({ top: Math.min(window.pageYOffset, Math.max(0, (deck.getBoundingClientRect().top + window.pageYOffset) - 90)), behavior: 'auto' });
    }
    function tileOn() { return merged && D.card === 'tile' && wideMQ.matches; }      // >= 921px: photo-on-top tiles (config intro.deck.card: 'row' = the older horizontal cards)
    function firstN() { return listOn() ? (wideMQ.matches ? (D.rowFirst || 6) : (D.rowFirstSmall || 4)) : largeOn() ? (D.largeFirst || 6) : tileOn() ? (D.tileFirst || 6) : deckMax(); }
    function totalN() { return parseInt(String(total() || '0').replace(/,/g, ''), 10) || 0; }
    function readPage() { return readCards(60, null, false, (I.list || {}).item || '.dba-property'); }
    function allRows() { var seen = {}, out = []; pageRows.forEach(function (pg, pi) { if (pg) pg.forEach(function (r) { if (seen[r.key]) return; seen[r.key] = 1; r.page = pi + 1; out.push(r); }); }); return out; }
    var loadedView, pagerRevision = 0;
    function mapListingPage() {
      return document.querySelector('#properties[data-map-listing-page]');
    }
    deck.setAttribute('data-dba-map-page-bridge', '');
    deck.addEventListener('dba:render-map-listing-page', function () {
      pagerRevision++; moreBusy = false; footSig = ''; buildDeck();
    });
    function listingView() {
      var market = document.querySelector((I.list || {}).section || '.dba-market');
      return market && market.getAttribute('data-listing-view');
    }
    function syncPages() {
      var view = listingView(), p = pageNo(), t = total(), first = pageRows[0], rows = readPage();
      var firstPageChanged = p === 1 && first && (t !== lastTotal || first.length !== rows.length ||
        first.some(function (row, i) { return row.key !== rows[i].key; }));
      if (loadedView !== view || firstPageChanged) {
        pageRows = [];
        visible = firstN();
        moreBusy = false;
        footSig = '';
        var grid = deck.querySelector('.ui-dgrid');
        if (grid) grid.replaceChildren();
      }
      loadedView = view;
      if (!rows.length) return false;
      rows.forEach(function (row) { row.listingView = view; });
      pageRows[p - 1] = rows;
      lastTotal = t;
      return true;
    }
    function hasNext() { return allRows().length < totalN() || (!totalN() && !!pagerBtn(/next/i)); }
    function goRealPage(n, cb) {                         // clicks the real pager until page n is shown and its cards are rendered
      var tries = 0, started = false, view = listingView(), revision = pagerRevision;
      (function step() {
        if (view !== listingView() || revision !== pagerRevision || mapListingPage()) return;
        var cur = pageNo(); if (cur === n && readPage().length) { cb(true); return; }
        if (++tries > 60) { cb(false); return; }
        if (!started || tries % 12 === 0) { var b = cur === n ? null : (pagerBtn(new RegExp('^\\s*(page\\s*)?' + n + '\\s*$', 'i')) || (cur < n ? pagerBtn(/next/i) : pagerBtn(/prev/i))); if (b) { b.click(); started = true; } }
        setTimeout(step, 130);
      })();
    }
    function fetchUntil() {                              // loads real pages until `visible` cards exist (or there are no more)
      if (allRows().length >= visible || !hasNext()) { moreBusy = false; buildDeck(); return; }
      moreBusy = true; footSig = ''; deckFoot(); var target = pageRows.length + 1;
      goRealPage(target, function (ok) { if (ok) syncPages(); if (!ok) { moreBusy = false; buildDeck(); return; } fetchUntil(); });
    }
    function loadMore() {
      if (mapListingPage()) return;
      if (loadedView !== listingView()) { buildDeck(); return; }
      if (moreBusy) return; var g = deck.querySelector('.ui-dgrid'); if (!g) return;
      visible += listOn() ? (wideMQ.matches ? 6 : 4) : largeOn() ? 6 : (wideMQ.matches ? 9 : 6); track('load_more', { shown: visible }); fetchUntil();
    }
    function openRow(r) {                                // a card of an earlier page: bring that page back in the real list, then open it there
      if (r.listingView !== listingView()) return;
      var cur = readPage().filter(function (x) { return x.key === r.key; })[0]; if (cur) { openCard(cur); return; }
      goRealPage(r.page || 1, function (ok) { if (!ok) return; var x = readPage().filter(function (y) { return y.key === r.key; })[0]; if (x) openCard(x); });
    }
    function deckFoot() {
      var f = hero.querySelector('.ui-dfoot'), g = deck.querySelector('.ui-dgrid'); if (!merged || !g) return;
      if (mapListingPage()) { if (f) f.hidden = true; hero.classList.remove('ui-hasfoot'); return; }
      var n = g.children.length, tn = totalN(), more = (tn ? n < tn : !!pagerBtn(/next/i)), sig = [n, tn, more, moreBusy].join('|'); if (f && footSig === sig) return;
      if (f && f.contains(document.activeElement) && !moreBusy && sig.split('|')[2] === footSig.split('|')[2]) { footSig = sig; }
      footSig = sig; if (!f) { f = el('div', 'ui-dfoot'); hero.appendChild(f); footWatch(f); }
      if (!more && n <= firstN()) { f.hidden = true; hero.classList.remove('ui-hasfoot'); return; } f.hidden = false; hero.classList.add('ui-hasfoot');
      var pct = tn ? Math.max(4, Math.min(100, Math.round(n / tn * 100))) : 100;
      f.innerHTML = '<span class="ui-dcount">' + esc(tr('deck.shown').replace('{a}', n).replace('{n}', tn || n)) + '</span><span class="ui-dbar" aria-hidden="true"><i style="width:' + pct + '%"></i></span>'
        + (more ? '<button type="button" class="ui-dmore' + (moreBusy ? ' is-busy' : '') + '"' + (moreBusy ? ' aria-busy="true"' : '') + '><span>' + esc(tr('deck.more')) + '</span>' + svg('chevd') + '</button>' : '<span class="ui-dend">' + esc(tr('deck.end').replace('{n}', tn || n)) + '</span>');
      var b = f.querySelector('.ui-dmore'); if (b) b.addEventListener('click', loadMore);
      if (footIO && more && !moreBusy) { footIO.unobserve(f); footIO.observe(f); }          // still on screen after a batch -> the observer reports it again
    }
    var footIO = null, footRaf = 0;
    function footWatch(f) {                              // "load more" happens by itself when the visitor scrolls to the end of the list (the button stays as the fallback)
      if (D.auto === false) return;
      function check() {
        footRaf = 0; if (moreBusy || f.hidden || !f.querySelector('.ui-dmore') || window.scrollY < 40) return;
        if (window.__uiNoAuto && Date.now() < window.__uiNoAuto) return;          // just jumped here from a nav link: the list is not asked for more
        if (f.getBoundingClientRect().top < window.innerHeight + 60) loadMore();
      }
      window.addEventListener('scroll', function () { if (!footRaf) footRaf = requestAnimationFrame(check); }, { passive: true });
      footIO = { unobserve: function () {}, observe: function () { if (!footRaf) footRaf = setTimeout(check, 250); } };      // after a batch: look again (the foot may still be on screen)
    }
    function mergeList() {                               // collapse the page's own list (kept alive for the site's logic) and let the deck take over
      if (merged || D.merge === false) return; var mk = document.querySelector((I.list || {}).section || '.dba-market'); if (!mk) return;
      merged = true; mk.setAttribute('data-ui-merged', ''); hero.classList.add('ui-merged'); document.documentElement.setAttribute('data-ui-merged', '');
      Array.prototype.forEach.call(document.querySelectorAll('.ui-dots a[href="#' + mk.id + '"]'), function (a) { var li = a.closest('li'); if (li) li.setAttribute('data-ui-removed', ''); });
      if (window.MutationObserver) { listMO = new MutationObserver(function () { clearTimeout(moT); moT = setTimeout(function () { if (deckReady()) buildDeck(); }, 140); }); listMO.observe(mk, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-listing-view'] }); }
      if (window.ResizeObserver) new ResizeObserver(function () { growFit(); }).observe(deck);
      if (window.MutationObserver) { var gf = 0; new MutationObserver(function () { cancelAnimationFrame(gf); gf = requestAnimationFrame(function () { growFit(); setTimeout(growFit, 700); }); }).observe(hero, { attributes: true, attributeFilter: ['class'] }); }   // the deck's top moves when the role cards fold into the mini bar
      window.addEventListener('resize', function () { growFit(); });
      document.addEventListener('click', function (e) {          // every link to the old list (header, footer, hero buttons) now lands on the hero list
        var l = e.target.closest && e.target.closest('a[href$="#' + mk.id + '"]'); if (!l || deck.contains(l) || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault(); toList();
      });
    }
    function growFit() {                                 // one screen (3x3, hero = 100svh) until "more" is loaded; taller only when the cards would otherwise lose information
      var gg = deck.querySelector('.ui-dgrid'), n = gg ? gg.children.length : 0, wide = wideMQ.matches;
      deck.setAttribute('data-card', tileOn() ? 'tile' : 'row'); deck.setAttribute('data-view', listOn() ? 'list' : 'grid'); deck.setAttribute('data-size', largeOn() ? 'lg' : 'sm'); if (rail) deck.setAttribute('data-rail', '1'); else deck.removeAttribute('data-rail'); deck.setAttribute('data-c2', D.card2 === false ? '0' : '1');
      var pr = hero.__uiPb || (hero.__uiPb = document.createElement('i')); pr.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:0;height:var(--ui-pb,24px)'; if (!pr.parentNode) hero.appendChild(pr);
      var pb = pr.offsetHeight || 24, grow = false, rowH = 0;
      if (merged && gg) {
        var lg = largeOn(), rowsN = lg ? 2 : 3, gap = parseFloat(getComputedStyle(gg).rowGap) || 12, minRow = tileOn() ? 0 : lg ? (D.minRowLarge || (window.innerWidth < 1250 ? 170 : 160)) : (wide ? (D.minRow || (window.innerWidth < 1250 ? 150 : 132)) : (D.minRowSmall || 124));
        var dac = toolsEl && toolsEl.querySelector('.ui-dac'), dst = toolsEl && toolsEl.querySelector('.ui-dst'), extra = 0;
        if (dac && dst && dac.offsetHeight > 0 && dac.offsetTop > dst.offsetTop + dst.offsetHeight / 2) extra = dac.offsetHeight + (parseFloat(getComputedStyle(toolsEl).rowGap) || 0);      // the active-filter chips sit on a line of their own (narrow screens): that line must not make the cards smaller
        var avail = window.innerHeight - deck.offsetTop - gg.offsetTop - pb + extra, fitRow = Math.floor((avail - (rowsN - 1) * gap) / rowsN);
        var short = minRow > 0 && fitRow < minRow;           // a short screen: rows keep their minimum height (nothing is cut or hidden), the page scrolls a little instead
        grow = tileOn() || listOn() || rail || n > (lg ? firstN() : deckMax()) || short || extra > 0; var us = Math.max(1, parseFloat(hero.style.getPropertyValue('--ui-u')) || 1); rowH = listOn() ? Math.round((D.rowH || (wide ? 136 : 158)) * us) : rail ? Math.round((D.railRowH || 150) * us) : Math.max(minRow, fitRow);          // list / rail rows are fixed heights: on 2K / 4K screens they scale like everything else (us = 1 up to 1920x1080)
      }
      hero.classList.toggle('ui-grow', !!grow);
      if (merged && rowH) hero.style.setProperty('--ui-cu', (rowH / 12).toFixed(2) + 'px'); else hero.style.removeProperty('--ui-cu');          // one type unit per card height: all sizes in a card are multiples of it, so the proportions never change with the screen
      if (grow) {
        if (rowH) hero.style.setProperty('--ui-row-h', rowH + 'px');
        hero.style.minHeight = Math.max(wide ? window.innerHeight : 0, Math.ceil(deck.offsetTop + gg.offsetTop + gg.offsetHeight + pb)) + 'px';          // (not deck.scrollHeight: the map's overlay layers live in the deck too)
      } else hero.style.removeProperty('min-height');
      if (window.SITE_UI_PLACE) window.SITE_UI_PLACE();
    }
    function deckEmpty(g) {                              // the real list found nothing: say so in the deck, with a way back
      var mk = document.querySelector((I.list || {}).section || '.dba-market'); if (!merged || !mk || !mk.querySelector('.dba-empty')) return false;
      g.innerHTML = ''; var e = el('div', 'ui-dempty', '<b>' + esc(tr('deck.empty')) + '</b>'), cl = mk.querySelector('.dba-empty button, .dba-filters button[type="reset"], .dba-toolbar button'), rb = null;
      Array.prototype.forEach.call(mk.querySelectorAll('button'), function (x) { if (!rb && /clear|reset/i.test(x.textContent)) rb = x; });
      if (rb) { var cb2 = el('button', 'ui-dclear', esc(tr('deck.clear'))); cb2.type = 'button'; cb2.addEventListener('click', function () { rb.click(); }); e.appendChild(cb2); }
      g.appendChild(e); g.setAttribute('data-r', '1'); return true;
    }
    function buildDeck() {                              // (re)reads the page's cards and appends the ones the deck does not show yet; returns how many it shows
      var rows, g, i, same = true, mapPage = merged && mapListingPage();
      if (mapPage) {
        rows = readPage();
        var page = pageNo(), revision = listingView();
        rows.forEach(function (r) { r.page = page; r.listingView = revision; });
      } else if (merged) {
        g = deck.querySelector('.ui-dgrid');
        if (!syncPages()) { if (g && deckEmpty(g)) { deckFoot(); return 0; } return g ? g.children.length : 0; }
        rows = allRows().slice(0, visible);
      } else rows = readCards(deckMax(), D.more === undefined ? '.dba-property' : D.more, D.listFirst !== false);      // the Properties list's own cards first (they carry bedrooms, size and payment plan), the hero's featured cards fill the rest
      if (!rows.length) return 0;
      g = deck.querySelector('.ui-dgrid');
      if (g) { var em = g.querySelector('.ui-dempty'); if (em) { g.innerHTML = ''; } for (i = 0; i < g.children.length && same; i++) if (!rows[i] || rows[i].key !== g.children[i].getAttribute('data-k')) same = false; if (!same) g.innerHTML = ''; }          // a richer card appeared for an earlier slot while the page was still rendering: draw the deck again
      if (!g) { deck.innerHTML = ''; deckHead(); g = el('div', 'ui-dgrid'); deck.appendChild(g); wireRatings(g); }
      function add(r, i) {
        var b = el('button', 'ui-dc', '<span class="ui-dph"><img alt="" decoding="async" draggable="false" src="' + esc(r.src) + '">' + (r.stage ? '<em title="' + esc(r.stage) + '">' + esc(r.stage) + '</em>' : '') + (r.direct ? '<i class="ui-dd" title="' + esc(tr('direct')) + '">' + svg('ok') + esc(tr('direct')) + '</i>' : (r.by ? '<i class="ui-dd ui-dpub" title="' + esc(r.by) + '">' + esc(r.by) + '</i>' : '')) + (r.rank || '') + devPill(r) + '</span>'
          + '<span class="ui-dtx"><strong>' + esc(r.price) + '</strong><span class="ui-dnm">' + esc(r.project || r.name) + '</span><span class="ui-dar">' + esc([r.project ? r.name : '', r.area].filter(Boolean).join(' \u00b7 ')) + '</span></span>'
          + '<span class="ui-dwd"><span class="ui-dmeta"><span class="ui-dloc">' + svg('pin') + '<span>' + esc(r.area) + '</span></span><span class="ui-dprj">' + esc(r.project) + '</span></span><strong class="ui-dname">' + esc(r.name) + '</strong><span class="ui-dprice">' + esc(r.price) + '</span>'
          + '<span class="ui-dchips">' + (r.facts.length ? '<span class="ui-dfacts">' + r.facts.map(function (t) { return '<span class="' + (/\b(bed|studio)/i.test(t) ? 'f-bed' : /ft\u00b2|sq\.?\s?ft|m\u00b2|sqm/i.test(t) ? 'f-area' : '') + '">' + esc(t) + '</span>'; }).join('') + '</span>' : '') + (r.plan ? '<span class="ui-dplan' + (/roi/i.test(r.plan) ? ' is-roi' : '') + '" title="' + esc(r.plan) + '">' + esc(r.plan) + '</span>' : '') + '</span>' + (r.by && !r.direct ? '<span class="ui-dby">' + esc(r.by) + '</span>' : '') + credits(r) + '</span>' + (D.card2 === false ? '' : v2html(r)));
        if (mapPage && r.card && r.card.dataset.lat && r.card.dataset.lng) {
          ['lat', 'lng', 'place', 'projectId'].forEach(function (key) {
            if (r.card.dataset[key] != null) b.dataset[key] = r.card.dataset[key];
          });
        }
        b.type = 'button'; b.style.setProperty('--i', merged ? i % 9 : i); b.setAttribute('data-k', r.key); if (r.listingId) b.setAttribute('data-listing-id', r.listingId); b.setAttribute('aria-label', (r.name || r.project) + ', ' + r.price); b.addEventListener('click', function (e) { e.stopPropagation(); setTimeout(function () { if (merged) openRow(r); else openCard(r); }, 0); }); g.appendChild(b);      // opened after the click finished: the site closes its dialog on an outside click that is still bubbling
      }
      for (i = g.children.length; i < rows.length; i++) add(rows[i], i);
      g.setAttribute('data-r', Math.min(3, Math.ceil(g.children.length / (wideMQ.matches ? 3 : 2)))); deckSearch(); if (merged) { deckFoot(); growFit(); }
      return g.children.length;
    }
    function fillDeck() {                               // the live page renders its list in steps: keep looking for ~16 s until the deck is full
      if (!deckReady() || deckIv) return; mergeList(); var n = buildDeck(), tries = 0;
      deckIv = setInterval(function () {
        n = buildDeck(); tries++;
        if (tries > 40 || n >= deckMax()) { clearInterval(deckIv); deckIv = 0; }
      }, 400);
    }
    /* The role cards come ~5 s after the page loaded. A visitor who already scrolled away would get them on the hero's first screen, out of sight: then the cards do not open as an
       overlay. The (folded) bar floats in the corner of the window instead, comes in with a bounce, shakes a few times and shows a bubble; a click scrolls back to the top and opens
       the normal flow, the x closes it. Back at the top the bar simply sits in its place beside the title. Windows >= 701px only (phones keep the old behaviour). */
    var floatOn = false, floatT = 0, nudgeN = 0;
    function awayFromTop() { return !!(G && deckOn) && window.innerWidth >= 701 && (window.pageYOffset || 0) > window.innerHeight * .35; }
    function floatSet(on) {
      if (on === floatOn) return; floatOn = on; clearTimeout(floatT); hero.classList.toggle('ui-mini-float', on); mini.classList.remove('ui-fin', 'ui-nudge');
      var h = mini.querySelector('.ui-mhint'); if (h) h.textContent = tr(on && tr('mini.fhint') !== 'mini.fhint' ? 'mini.fhint' : 'mini.hint');
      if (!on) return; nudgeN = 0; void mini.offsetWidth; if (!reduce.matches) { mini.classList.add('ui-fin'); floatT = setTimeout(function nudge() { if (!floatOn) return; mini.classList.remove('ui-fin', 'ui-nudge'); void mini.offsetWidth; mini.classList.add('ui-nudge'); if (++nudgeN < 4) floatT = setTimeout(nudge, 6500); }, 1500); }
    }
    function floatDock() {
      dockUp = true; clearTimeout(dockTimer); placeTop(); hero.classList.add('ui-docked', 'ui-mini-on'); box.setAttribute('data-s', 'pick'); miniOn = true;
      floatSet(true); arrive(); track('dock_floated', {});
    }
    function viaTop(fn) {                              // a click on the floating bar: first back to the top (smooth), then the normal flow
      if (!floatOn) return fn();
      clearTimeout(floatT); window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' }); var t0 = Date.now();
      (function wait() { if ((window.pageYOffset || 0) < 6 || Date.now() - t0 > 2000) { floatSet(false); setTimeout(fn, 80); return; } requestAnimationFrame(wait); })();
    }
    window.addEventListener('scroll', function () { if (floatOn && (window.pageYOffset || 0) < 40) floatSet(false); }, { passive: true });
    function showDock() { if (dockUp) return; if (awayFromTop() && !role) return floatDock(); dockUp = true; clearTimeout(dockTimer); hero.classList.add('ui-docked', 'ui-ov', 'ui-veil-on'); if (!role) box.setAttribute('data-s', 'pick'); }
    /* While the role-cards overlay is open the page must not scroll (it is a one-screen view over a blurred deck): lock the page and switch the section glide off, but only when the whole overlay fits the screen (on very short screens the funnel's last buttons would become unreachable). Phones keep their natural scroll. */
    var lockOn = false, lockT = 0;
    function lockSync() {
      var on = false;
      if (window.innerWidth >= 701 && (window.pageYOffset || 0) < 4 && hero.classList.contains('ui-ov') && !hero.classList.contains('ui-mini-on') && !hero.classList.contains('ui-leaving')) {
        var bottom = 0, nodes = hero.querySelectorAll('.ui-roles > *, .ui-roles .ui-flow, .ui-roles .ui-fo, .ui-roles .ui-fl, .ui-roles .ui-panel, .ui-roles .ui-iact, .ui-roles .ui-risk');
        Array.prototype.forEach.call(nodes, function (n) { if (n.offsetParent) bottom = Math.max(bottom, n.getBoundingClientRect().bottom); });
        on = bottom <= window.innerHeight + 2;
      }
      if (on === lockOn) return; lockOn = on;
      var h = document.documentElement; h.classList.toggle('ui-scroll-lock', on);
      if (on) h.setAttribute('data-glide', 'off'); else if (h.getAttribute('data-glide') === 'off') h.removeAttribute('data-glide');
    }
    function lockSoon() { clearTimeout(lockT); lockT = setTimeout(lockSync, 120); }
    if (window.MutationObserver) { new MutationObserver(lockSoon).observe(hero, { attributes: true, attributeFilter: ['class', 'data-ro'], subtree: false }); var lr = hero.querySelector('.ui-roles'); if (lr) new MutationObserver(lockSoon).observe(lr, { childList: true, subtree: true }); }
    window.addEventListener('resize', lockSoon);
    window.addEventListener('scroll', lockSoon, { passive: true });          // the overlay can open while the page is scrolled down (off screen): never lock then; lock when the visitor is back at the top
    function armDock() { clearTimeout(dockTimer); if (dockUp) return; dockTimer = setTimeout(showDock, reduce.matches ? 0 : (D.dockDelay != null ? D.dockDelay : 5000)); }
    document.addEventListener('keydown', function (e) { if (e.key === 'Tab' && !dockUp && box.getAttribute('data-s') === 'deck') showDock(); });
    function closeRole() {
      if (!role) return; var was = role, cs = roles.querySelectorAll('.ui-rcard'), i; role = null;
      panel.innerHTML = ''; tabs.hidden = true; panel.hidden = true; roles.hidden = false; lead.hidden = false; lead.classList.remove('is-out');
      for (i = 0; i < cs.length; i++) { cs[i].classList.remove('is-out', 'is-sel'); if (cs[i].getAnimations) cs[i].getAnimations().forEach(function (an) { an.cancel(); }); }
      hero.removeAttribute('data-ro'); box.setAttribute('data-s', 'pick'); box.removeAttribute('data-role');
      var b = roles.querySelector('.ui-rcard[data-role="' + was + '"]'); if (b) b.focus({ preventScroll: true });
    }
    xbtn.addEventListener('click', closeRole);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !document.querySelector('dialog[open], .ui-lang')) { if (role) closeRole(); else if (inl() && sel && dockUp && !miniOn) selectRole(null); else if (G && dockUp && !miniOn && box.getAttribute('data-s') === 'pick') toMini(); } });
    window.addEventListener('resize', function () { setU(); fitTitle(); placeTop(); });
    if (wideMQ.addEventListener) wideMQ.addEventListener('change', function () { if (deckOn && moved) { fillDeck(); placeTop(); buildDeck(); } });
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
        var x = el('a', 'ui-act' + (a.primary ? ' is-primary' : ''), '<i>' + svg(a.icon || 'arrow') + '</i><span class="ui-at">' + esc(tr((a.ns || key) + '.' + a.key + '.t')) + '</span><span class="ui-ad">' + esc(tr((a.ns || key) + '.' + a.key + '.d')) + '</span><b>' + svg('arrow') + '</b>');
        x.href = a.href;
        x.addEventListener('click', function (e) { svcClick(a, e); });
        p.appendChild(x);
      });
      return p;
    }
    function searchForm(ns, o) {                        // o = { fields, quick:false, cls }: the hero strip uses its own field list and has no "Popular" row
      o = o || {}; var S = I.search || {}, FL = o.fields || S.fields || [], real = FL.map(function (f) { return realField(f.from); }), fid = ++uid;
      var f = el('form', 'ui-isearch'); f.setAttribute('role', 'search'); f.setAttribute('aria-label', tr('buy.search')); f.noValidate = true;
      if (o.cls) f.className += ' ' + o.cls;
      if (!real.length || real.some(function (r) { return !r; })) { f.className += ' is-wait'; f.innerHTML = '<p>' + esc(tr('loading')) + '</p>'; return f; }
      var h = '';
      FL.forEach(function (fd, i) {
        var r = real[i], id = 'ui-is-' + fid + '-' + i;
        h += '<label class="ui-if' + (r.tagName === 'INPUT' ? ' ui-it' : '') + '" for="' + id + '">' + (o.live && fd.icon ? '<i class="ui-ifi" aria-hidden="true">' + svg(fd.icon) + '</i>' : '') + '<span>' + esc(tr(fd.key)) + '</span>';
        if (r.tagName === 'SELECT') { h += '<select id="' + id + '">'; Array.prototype.forEach.call(r.options, function (o) { h += '<option value="' + esc(o.value) + '"' + (o.value === r.value ? ' selected' : '') + '>' + esc(o.textContent) + '</option>'; }); h += '</select>'; }
        else h += '<input id="' + id + '" type="search" autocomplete="off" placeholder="' + esc(tr(fd.key + '.ph')) + '" value="' + esc(r.value || '') + '">';
        h += '</label>';
      });
      var n = total(); f.setAttribute('data-n', n);
      if (o.live) h += '<button type="button" class="ui-imore" aria-haspopup="dialog" aria-expanded="false">' + svg('sliders') + '<span>' + esc(tr('f.more')) + '</span><em class="ui-imc" hidden></em></button>';
      h += '<button type="submit" class="ui-igo">' + svg('search') + '<span>' + esc(ns === 'rent' ? tr('rent.go') : (n ? tr('buy.go').replace('{n}', n) : tr('buy.go0'))) + '</span></button>';
      if (o.quick !== false) h += '<div class="ui-iq"><span>' + esc(tr('buy.popular')) + '</span>' + (S.quick || []).map(function (q, i) { return '<button type="button" data-q="' + i + '">' + esc(tr(q.key)) + '</button>'; }).join('') + '</div>';
      f.innerHTML = h;
      f.addEventListener('submit', function (e) { e.preventDefault(); FL.forEach(function (fd, i) { var v = f.elements[i]; if (real[i] && v) setVal(real[i], v.value); }); jump(S.section || '#properties'); });
      if (o.live) {                                      // the hero search applies as you go: selects at once, the text field after a short pause (Enter / the button apply and scroll to the top of the list)
        var lt = 0;
        FL.forEach(function (fd, i) {
          var v = f.elements[i]; if (!v || !real[i]) return;
          if (v.tagName === 'SELECT') v.addEventListener('change', function () { setVal(real[i], v.value); toolsSoon(); });
          else v.addEventListener('input', function () { clearTimeout(lt); lt = setTimeout(function () { setVal(real[i], v.value); toolsSoon(); }, 450); });
        });
      }
      f.addEventListener('click', function (e) {
        var b = e.target instanceof Element ? e.target.closest('button[data-q]') : null; if (!b) return;
        var q = S.quick[+b.getAttribute('data-q')], btns = document.querySelectorAll('.dba-chips button'), k;
        for (k = 0; k < btns.length; k++) if (btns[k].textContent.trim() === q.chip) { btns[k].click(); break; }
        jump(S.section || '#properties');
      });
      return f;
    }
    function listings(ns) {
      var C = I.showcase || {}, rows = readCards(C.max || 3);
      var s = el('aside', 'ui-ishow'); s.setAttribute('aria-label', tr('buy.featured'));
      var n = total(); s.appendChild(el('div', 'ui-ishow-h', ns === 'rent' ? '<span>' + esc(tr('rent.featured')) + '</span>' : n ? '<i></i><b>' + esc(n) + '</b> <span>' + esc(tr('buy.live')) + '</span>' : '<span>' + esc(tr('buy.featured')) + '</span>'));
      var l = el('div', 'ui-ishow-l'); s.appendChild(l);
      if (!rows.length) { l.appendChild(el('p', 'ui-wait', esc(tr('loading')))); return s; }
      rows.forEach(function (r) {
        var b = el('button', 'ui-irow', '<span class="ui-iph"><img alt="" decoding="async" draggable="false" src="' + esc(r.src) + '">' + (r.stage ? '<em>' + esc(r.stage) + '</em>' : '') + '</span><span class="ui-itx"><strong>' + esc(r.price) + '</strong><span class="ui-inm">' + esc(r.project || r.name) + '</span><span class="ui-iar">' + esc([r.project ? r.name : '', r.area].filter(Boolean).join(' \u00b7 ')) + '</span></span>');
        b.type = 'button'; b.setAttribute('aria-label', (r.name || r.project) + ', ' + r.price);
        b.addEventListener('click', function () { openCard(r); });
        l.appendChild(b);
      });
      return s;
    }
    function renderPanel() {
      panel.innerHTML = ''; var key = role; if (!key) return;
      panel.setAttribute('data-p', key);
      panel.appendChild(el('p', 'ui-plead', esc(tr(key + '.lead'))));
      if (V && key === V.role) { panel.appendChild(investPanel()); track('intent_selected', { intent: key }); return; }
      if ((I.searchRoles || []).indexOf(key) >= 0) {       // buyer / rent: the real search panel (+ three mini listings where the hero has no listing deck)
        var ns = key === 'rent' ? 'rent' : '', g = el('div', 'ui-pgrid');
        panel.appendChild(g);
        (function fill() {
          var f = searchForm(ns), s = useDeck() && ns !== 'rent' ? null : listings(ns), wait = f.classList.contains('is-wait') || (s && s.querySelector('.ui-wait'));
          g.innerHTML = ''; g.appendChild(f); if (s) g.appendChild(s);
          if (wait) { var tries = 0, iv = setInterval(function () { if (!g.isConnected || role !== key || ++tries > 20) { clearInterval(iv); return; } var f2 = searchForm(ns), s2 = useDeck() && ns !== 'rent' ? null : listings(ns); if (!f2.classList.contains('is-wait') && !(s2 && s2.querySelector('.ui-wait'))) { clearInterval(iv); g.innerHTML = ''; g.appendChild(f2); if (s2) g.appendChild(s2); } }, 400); }
        }());
      }
      panel.appendChild(actions(key));
      var alt = (I.alt || {})[key]; if (alt) { var a = el('a', 'ui-alt', esc(tr(key + '.alt')) + ' ' + svg('arrow')); a.href = alt; panel.appendChild(a); }
    }

    /* ---- investor path: two short questions -> where to start (listings already on the page), remembered for the rest of the visit ---- */
    var GOALS = ['roi', 'plan', 'rent', 'part'];            // what the investor is after (order = the order in the select)
    function stageOf(r) { var t = r.stage || ''; return /pool/i.test(t) ? 'pool' : /partner/i.test(t) ? 'part' : /off-?plan/i.test(t) ? 'plan' : 'other'; }
    function budgetOf(i) { var b = (V.budgets || [])[i - 1] || {}; return { min: b.min || 0, max: b.max || 0 }; }
    function shortlist(out) {                           // three different projects first (the same building twice says little), then fill up with the remaining units
      var pick3 = [], seenP = {}, rest = [];
      out.forEach(function (r) { var k = r.project || r.name; if (!seenP[k] && pick3.length < 3) { seenP[k] = 1; pick3.push(r); } else rest.push(r); });
      while (pick3.length < 3 && rest.length) pick3.push(rest.shift());
      return pick3;
    }
    function numIn(re, r) { var m = re.exec(r.facts.join(' ') + ' ' + (r.plan || '') + ' ' + (r.card ? r.card.textContent : '') + ' ' + (r.cardFull ? r.cardFull.textContent : '')); return m ? parseFloat(String(m[1]).replace(/,/g, '')) || 0 : 0; }
    function roiOf(r) { return numIn(/\bROI[^\d+-]{0,14}([+-]?[\d.,]+)\s*%/i, r); }                      // "Projected ROI 51.38%"
    function yieldOf(r) { return numIn(/\brental\s+yield[^\d+-]{0,14}([+-]?[\d.,]+)\s*%/i, r); }                    // "Rental yield 7.2%" (none of the listings publishes one yet)
    function hasPlan(r) { var t = r.facts.join(' ') + ' ' + (r.plan || ''); var card = [t, r.name, r.project, r.area, r.dev, r.by, r.lby, r.cby, r.card && r.card.textContent, r.cardFull && r.cardFull.textContent].join(' '); return /\b(?:mortgages?|financ(?:e[ds]?|ing)|loans?)\b/i.test(card) || (!/\b(?:full\s+payment|pay\s+in\s+full)\b/i.test(t) && /\b\d{1,3}(?:\.\d+)?\s*%?\s*\/\s*\d{1,3}(?:\.\d+)?\s*%?(?!\d|\s*\/)|post[ -]?handover|\binstall?ments?\b/i.test(t)); }      // developer payment plan, or any card that mentions financing / a loan / a mortgage
    function matches(goal, max, loc) {                  // goal '' = any; max = the most the visitor wants to pay (0 = any budget)
      var rows = inArea(readCards(60, '.dba-property'), loc).map(enrich).filter(function (r) {
        return !r.card || !r.card.matches('[data-listing-purpose="Rent"], [data-purpose="Rent"]');
      }), out = [], exact = true;
      function fits(r) { return !max || (/\d/.test(r.price) && num(r.price) <= max); }
      function is(r) { return goal === 'roi' ? roiOf(r) > 0 : goal === 'plan' ? hasPlan(r) : goal === 'rent' ? yieldOf(r) > 0 : goal ? stageOf(r) === goal : true; }
      out = rows.filter(function (r) { return is(r) && fits(r); });
      if (!out.length && goal !== 'rent') { out = rows.filter(is); exact = false; }
      out.sort(function (a, c) {
        var d = goal === 'roi' ? roiOf(c) - roiOf(a) : goal === 'rent' ? yieldOf(c) - yieldOf(a) : 0;
        return d || (c.direct ? 1 : 0) - (a.direct ? 1 : 0) || (goal === 'roi' || goal === 'rent' ? 0 : num(a.price) - num(c.price));
      });
      return { rows: shortlist(out), exact: exact, all: out.length, dir: out.filter(function (r) { return r.direct; }).length, none: goal === 'rent' ? 'inv.rentnone' : loc ? 'rep.noarea' : '' };
    }
    function applyFilters(goal, max) {                  // "See all matches": fill the page's real filters (type / off-plan chip / max price), then scroll to the list; max = number (0 = any)
      if (!document.dispatchEvent(new CustomEvent('dba:investment-results', { detail: { goal: goal, max: max }, cancelable: true }))) {
        jump((I.search || {}).section || '#properties'); return;
      }
      var i, btns, chip = false;
      if (goal === 'rent') { applyReal({ purpose: 'Rent' }); return; }
      if (goal === 'plan') { btns = document.querySelectorAll('.dba-chips button'); for (i = 0; i < btns.length; i++) if (/^off-?plan$/i.test(btns[i].textContent.trim())) { btns[i].click(); chip = true; break; } }
      function fields() {                                // after the chip: on the live page a chip click re-renders the filters and would drop a value set before it
        var f, best = null, k;
        if (goal === 'part') { f = realField('Property type'); if (f) setVal(f, 'Partnership'); }
        if (max) { f = realField('Max. price'); if (f && f.options) { for (k = 0; k < f.options.length; k++) { var v = num(f.options[k].value); if (v >= max && (best === null || v < best)) best = v; } if (best !== null) setVal(f, String(best)); } }
        jump((I.search || {}).section || '#properties');
      }
      if (chip) setTimeout(fields, 450); else fields();
    }
    function summary(it) {
      var a = [tr('bar.invest')]; if (it.g) a.push(tr('inv.' + it.g)); if (it.b) a.push(it.b >= 1000 ? tr('inv.upto').replace('{n}', short(it.b)) : tr('inv.b' + it.b)); return a.join(' \u00b7 ');
    }
    function leadLinks(where) {
      var w = el('div', 'ui-ilinks'); [['advisor', 'door', true], ['brochure', 'doc', false]].forEach(function (x) {
        var u = LD[x[0]]; if (!u) return; var a = el('a', 'ui-il' + (x[2] ? ' is-main' : ''), svg(x[1]) + '<span>' + esc(tr('inv.' + x[0])) + '</span>'); a.href = u; if (/^https?:/i.test(u)) { a.target = '_blank'; a.rel = 'noopener'; }
        a.addEventListener('click', function () { track('cta_clicked', { cta: x[0], where: where }); }); w.appendChild(a);
      }); return w.children.length ? w : null;
    }
    function investPanel() {
      var wrap = el('div', 'ui-inv'), st = { g: '', b: 0 };
      function head(q, n, of) { return '<p class="ui-iq1"><b>' + esc(tr('step').replace('{a}', n).replace('{b}', of)) + '</b> ' + esc(tr(q)) + '</p>'; }
      function ask(q, n, of, opts, done) {
        wrap.innerHTML = head(q, n, of); wrap.setAttribute('data-step', n);
        var l = el('div', 'ui-ich-l'); opts.forEach(function (o, i) {
          var b = el('button', 'ui-ich', '<span class="ui-ict">' + esc(tr(o.k)) + '</span>' + (o.d ? '<span class="ui-icd">' + esc(tr(o.k + '.d')) + '</span>' : '')); b.type = 'button'; b.style.setProperty('--i', i);
          b.addEventListener('click', function () { track('qualifier_answered', { q: q, a: o.v }); done(o.v); }); l.appendChild(b);
        }); wrap.appendChild(l);
      }
      function result() {
        var m = matches(st.g, budgetOf(st.b).max), it = { i: V.role, g: st.g, b: st.b || 0 }; intentSet(it);
        wrap.setAttribute('data-step', 'res'); wrap.innerHTML = '<p class="ui-iq1"><b>' + esc(tr('inv.res')) + '</b> ' + esc(summary(it)) + '</p>';
        var l = el('div', 'ui-ires');
        m.rows.forEach(function (r) {
          var rb = el('button', 'ui-rs', resHTML(r));
          rb.type = 'button'; rb.setAttribute('aria-label', (r.name || r.project) + ', ' + r.price); rb.addEventListener('click', function () { track('listing_opened', { from: 'invest', stage: stageOf(r) }); openRes(r); }); l.appendChild(rb);
        });
        if (!m.rows.length) l.appendChild(el('p', 'ui-wait', esc(tr('inv.near'))));
        wrap.appendChild(l);
        if (m.rows.length && !m.exact) wrap.appendChild(el('p', 'ui-inote', esc(tr('inv.near'))));
        var row = el('div', 'ui-iact'), all = el('button', 'ui-il is-main ui-iall', svg('search') + '<span>' + esc(tr('inv.all')) + '</span>'), redo = el('button', 'ui-il ui-iredo', '<span>' + esc(tr('inv.redo')) + '</span>'); all.type = redo.type = 'button';
        all.addEventListener('click', function () { track('cta_clicked', { cta: 'see_all', where: 'invest' }); applyFilters(st.g, budgetOf(st.b).max); }); redo.addEventListener('click', function () { intentSet(null); start(); });
        row.appendChild(all); var ll = leadLinks('invest'); if (ll) { while (ll.firstChild) row.appendChild(ll.firstChild); } row.appendChild(redo); wrap.appendChild(row);
        wrap.appendChild(el('p', 'ui-inote ui-risk', esc(tr('inv.note'))));
      }
      function start() {
        ask('inv.q1', 1, 2, GOALS.map(function (g) { return { k: 'inv.' + g, v: g, d: 1 }; }), function (g) {
          st.g = g; if (g === 'part') { st.b = 0; result(); return; }
          ask('inv.q2', 2, 2, [1, 2, 3].map(function (n) { return { k: 'inv.b' + n, v: n }; }), function (b) { st.b = b; result(); });
        });
      }
      start(); return wrap;
    }

    /* ---- inline flow: one interactive sentence + a live shortlist ("report") under the highlighted card ---- */
    function short(n) { return n >= 1e6 ? +(n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? +(n / 1e3).toFixed(1) + 'K' : String(n); }
    /* Location blank (config intro.location: { on: true|false, areas: [..] | function }). OFF = no blank, no filtering, and the site's own <label class="dba-hero-area"> is hidden too (html[data-ui-location="off"]). */
    function locOn() { var L = I.location; return !(L === false || (L && L.on === false)); }
    function areaOf(r) { return String(r.area || '').split(',')[0].replace(/\s+/g, ' ').trim(); }
    function inArea(rows, loc) { if (!loc) return rows; var q = String(loc).toLowerCase(); return rows.filter(function (r) { return (r.area + ' ' + r.project).toLowerCase().indexOf(q) >= 0; }); }
    function locAreas() {
      var L = I.location || {}, a = typeof L.areas === 'function' ? L.areas() : L.areas, seen = {}, out = [];
      if (!a || !a.length) { a = readCards(80, '.dba-property').map(areaOf); }
      a.forEach(function (x) { var v = typeof x === 'string' ? x : (x && (x.v || x.value)); if (v && !seen[v.toLowerCase()]) { seen[v.toLowerCase()] = 1; out.push(v); } });
      return out.sort(function (x, y) { return x.localeCompare(y); }).slice(0, 80);
    }
    function bedsOf(r) { var t = r.facts.join(' '); if (/studio/i.test(t)) return 0; var m = /(\d+)\s*beds?\b/i.exec(t); return m ? +m[1] : null; }
    function matchBuy(st) {
      var rows = inArea(readCards(60, '.dba-property'), st.loc), p = st.price ? +st.price : 0, out = rows.filter(function (r) {
        var s = stageOf(r), t = (r.name + ' ' + r.project);
        if (st.type === 'Partnership') { if (s !== 'part') return false; } else if (st.type && !new RegExp(st.type === 'Apartment' ? 'apartment|studio' : st.type, 'i').test(t)) return false;
        var bedrooms = bedsOf(r);
        if (st.beds !== '' && st.beds != null &&
          (st.beds === '4+' ? bedrooms === null || bedrooms < 4 : bedrooms !== +st.beds)) return false;
        return !p || num(r.price) <= p;
      });
      out.sort(function (a, c) { return (c.direct ? 1 : 0) - (a.direct ? 1 : 0) || num(a.price) - num(c.price); });
      return { rows: shortlist(out), exact: true, all: out.length, dir: out.filter(function (r) { return r.direct; }).length, none: st.loc ? 'rep.noarea' : '' };
    }
    function applyReal(o) {                            // the sentence -> the page's real filters (purpose, type, bedrooms, max price), then the list
      var go = function () { var f; [['type', 'Property type'], ['beds', 'Bedrooms'], ['price', 'Max. price'], ['loc', 'Location or project']].forEach(function (x) { if (o[x[0]] == null) return; f = realField(x[1]); if (f) setVal(f, o[x[0]]); }); jump((I.search || {}).section || '#properties'); if (G && deckOn && !miniOn) setTimeout(toMini, 900); };
      if (o.purpose) { var bs = document.querySelectorAll('.dba-market button'), i, re = new RegExp('^' + o.purpose + '$', 'i'); for (i = 0; i < bs.length; i++) if (re.test(bs[i].textContent.trim()) && !bs[i].disabled) { if (bs[i].getAttribute('aria-pressed') !== 'true') bs[i].click(); setTimeout(go, 600); return; } }
      go();
    }
    function resCard(r, from) {
      var rb = el('button', 'ui-rs', resHTML(r));
      rb.type = 'button'; rb.setAttribute('aria-label', (r.name || r.project) + ', ' + r.price); rb.addEventListener('click', function () { track('listing_opened', { from: from, stage: stageOf(r) }); openRes(r); }); return rb;
    }
    function reportBox(m, key, see, note) {
      var box = el('div', 'ui-rep'), best = null, i;
      for (i = 0; i < m.rows.length; i++) if (m.rows[i].direct) { best = m.rows[i]; break; } if (!best) best = m.rows[0];
      var hl = !m.rows.length ? tr(m.none || 'rep.none') : !m.exact ? tr('rep.near') : (m.dir ? tr('rep.h') : tr('rep.h0')).replace('{n}', m.all).replace('{d}', m.dir), bt = m.rows.length && best ? tr('rep.best').replace('{name}', best.project || best.name).replace('{price}', best.price) + (best.plan ? ' \u00b7 ' + best.plan : '') : '';
      if (hl || bt) box.appendChild(el('p', 'ui-rh', '<b>' + esc(hl) + '</b>' + (bt && tr('rep.best') ? '<span>' + esc(bt) + '</span>' : '')));      // empty copy = no line at all (the final copy has no headline and no "top pick" line)
      if (m.rows.length) { var l = el('div', 'ui-ires'); m.rows.forEach(function (r) { l.appendChild(resCard(r, key)); }); box.appendChild(l); }
      var row = el('div', 'ui-iact'), all = el('button', 'ui-il is-main ui-iall', svg('search') + '<span>' + esc(tr('inv.all')) + (m.all > 3 ? ' (' + m.all + ')' : '') + '</span>'); all.type = 'button';
      all.addEventListener('click', function () { track('cta_clicked', { cta: 'see_all', where: key }); see(); }); row.appendChild(all);
      var ll = leadLinks(key); if (ll) while (ll.firstChild) row.appendChild(ll.firstChild);
      box.appendChild(row); if (note) box.appendChild(el('p', 'ui-inote ui-risk', esc(tr('inv.note')))); return box;
    }
    function hintBox(key) {                              // before the visitor has chosen anything: an empty frame the size of the cards (so nothing jumps when the matches appear) + the same action buttons
      var box = el('div', 'ui-rep is-idle'), l = el('div', 'ui-ires is-ph');
      l.appendChild(el('p', 'ui-ph', '<i aria-hidden="true">' + svg('chart') + '</i><span>' + esc(tr('inv.hint')) + '</span>')); box.appendChild(l);
      var row = el('div', 'ui-iact'), all = el('button', 'ui-il is-main ui-iall', svg('search') + '<span>' + esc(tr('inv.all')) + '</span>'); all.type = 'button';
      all.addEventListener('click', function () { track('cta_clicked', { cta: 'see_all', where: key }); jump((I.search || {}).section || '#properties'); if (G && deckOn && !miniOn) setTimeout(toMini, 900); }); row.appendChild(all);
      var ll = leadLinks(key); if (ll) while (ll.firstChild) row.appendChild(ll.firstChild);
      box.appendChild(row); box.appendChild(el('p', 'ui-inote ui-risk', esc(tr('inv.note')))); return box;
    }
    function flowPanel(key) {
      var F = (I.flows || {})[key] || { kind: 'acts' }, wrap = el('div', 'ui-fl'), out = el('div', 'ui-fo'), sen = el('p', 'ui-sen'), st = F.kind === 'invest' ? { goal: '', bud: '0' } : {}, touched = false;      // investor: nothing is chosen at first, so nothing is suggested until the visitor changes the sentence
      function budgetOpts() {                                       // "Up to AED x": the steps of the page's own Max. price field (so "See all" lands on the same value), else a short fixed list
        var f = realField('Max. price'), o = [{ v: '0', t: tr('inv.b0') }], list = [];
        var market = document.querySelector((I.list || {}).section || '#properties'), budgets = market && market.getAttribute('data-investment-budgets');
        if (budgets) list = budgets.split(',').map(Number).filter(function (n) { return Number.isFinite(n) && n > 0; });
        else if (f && f.options) Array.prototype.forEach.call(f.options, function (op) { var n = num(op.value); if (n) list.push(n); });
        else list = [500000, 1000000, 2500000, 5000000];
        list.forEach(function (n) { o.push({ v: String(n), t: tr('inv.upto').replace('{n}', short(n)) }); }); return o;
      }
      function opts(name) {
        if (name === 'loc') return [{ v: '', t: tr('o.loc') }].concat(locAreas().map(function (a) { return { v: a, t: a }; }));
        if (F.kind === 'invest') return name === 'goal' ? [{ v: '', t: tr('inv.g0') }].concat(GOALS.map(function (g) { return { v: g, t: tr('inv.' + g) }; })) : budgetOpts();
        var f = (F.slots || {})[name] && realField(F.slots[name]), o = []; if (!f || !f.options) return [{ v: '', t: tr('o.' + name) }];
        Array.prototype.forEach.call(f.options, function (op, i) { o.push({ v: op.value, t: i === 0 ? tr('o.' + name) : name === 'price' ? 'AED ' + short(num(op.value)) : op.textContent.trim() }); }); return o;
      }
      function slot(name) {
        var lb = el('label', 'ui-sw'), sl = el('select'), o = opts(name); sl.setAttribute('aria-label', name);
        o.forEach(function (x) { var op = el('option'); op.value = x.v; op.textContent = x.t; sl.appendChild(op); }); if (st[name] != null) sl.value = st[name]; else st[name] = sl.value;
        sl.addEventListener('change', function () { st[name] = sl.value; touched = true; flowEl.classList.add('is-touched'); track('qualifier_answered', { q: name, a: sl.value }); render(); fitSoon(); }); lb.appendChild(sl); lb.appendChild(el('i', '', svg('chev'))); return lb;
      }
      var cur = el('span', 'ui-seg');                                  // a sentence is a row of units "Label [select]" separated by "·": a unit never breaks in the middle
      function flush() { if (!cur.firstChild) return; if (sen.lastChild) { var d = el('i', 'ui-dot'); d.textContent = '\u00b7'; d.setAttribute('aria-hidden', 'true'); sen.appendChild(d); } sen.appendChild(cur); cur = el('span', 'ui-seg'); }
      tr('flow.' + key).split(/(\{\w+\})/).forEach(function (p) {
        var m = /^\{(\w+)\}$/.exec(p);
        if (m && m[1] === 'role') { cur.appendChild(document.createTextNode('')); var rb = el('b', 'ui-role'); rb.textContent = trs(key); cur.appendChild(rb); return; }      // {role}: the chosen card's short name (Developer / Agency / Seller)
        if (m && m[1] === 'loc') {                                    // optional last unit "Location [Any area]": nothing at all when the config switches it off or there are no areas
          if (F.kind === 'invest' || !locOn() || locAreas().length < 2) return;      // the investor sentence has no location blank
          flush(); cur.classList.add('ui-lw'); cur.appendChild(document.createTextNode(tr('loc.l'))); cur.appendChild(slot('loc')); flush(); return;
        }
        if (m) { cur.appendChild(slot(m[1])); return; }
        p.split(/\s*\u00b7\s*/).forEach(function (t, k) { if (k) flush(); t = t.trim(); if (t) cur.appendChild(document.createTextNode(t)); });
      });
      flush();
      function render() {
        out.innerHTML = '';
        if (F.kind === 'invest' && V) {
          var mx = +st.bud || 0;
          if (!touched || (!st.goal && !mx)) { out.appendChild(hintBox('invest')); return; }
          var m = matches(st.goal, mx); intentSet({ i: V.role, g: st.goal, b: mx });
          out.appendChild(reportBox(m, 'invest', function () { intentSet({ i: V.role, g: st.goal, b: mx }); applyFilters(st.goal, mx); if (G && deckOn && !miniOn && st.goal !== 'rent') setTimeout(toMini, 900); }, true));
        } else if (F.kind === 'buy') {
          out.appendChild(reportBox(matchBuy(st), 'buy', function () { applyReal({ purpose: 'Buy', type: st.type, beds: st.beds, price: st.price, loc: st.loc || '' }); }));
        } else if (F.kind === 'rent') {
          var row = el('div', 'ui-iact'), go = el('button', 'ui-il is-main', svg('search') + '<span>' + esc(tr('rent.go')) + '</span>'); go.type = 'button';
          go.addEventListener('click', function () { track('cta_clicked', { cta: 'rent', where: 'rent' }); applyReal({ purpose: 'Rent', beds: st.beds, price: st.price, loc: st.loc || '' }); }); row.appendChild(go); out.appendChild(row);
        } else {
          var acts = el('div', 'ui-fa-l'); ((I.actions || {})[key] || []).forEach(function (a) {
            var x = el('a', 'ui-fa' + (a.primary ? ' is-primary' : ''), '<i>' + svg(a.icon || 'arrow') + '</i><span>' + esc(tr((a.ns || key) + '.' + a.key + '.t')) + '</span><b>' + svg('arrow') + '</b>'); x.href = a.href; x.addEventListener('click', function (e) { svcClick(a, e); }); acts.appendChild(x);
          }); out.appendChild(acts);
        }
      }
      if (sen.firstChild) wrap.appendChild(sen); wrap.appendChild(out); render(); return wrap;
    }
    /* One line on desktop and tablet: the sentence shrinks (never below ~13px) until every unit fits its row; only when even that is not enough it wraps as tidy units (.is-wrap), on phones as one unit per row. */
    var fitRaf = 0, fitRO = null;
    function fitSen() {
      var s = flowEl.querySelector('.ui-sen'); if (!s || flowEl.hidden || !s.clientWidth) return;
      s.classList.remove('is-wrap'); s.style.removeProperty('font-size');
      var base = parseFloat(getComputedStyle(s).fontSize) || 17, fs = base, MIN = 13, k = 0;
      if (window.innerWidth <= 700) { s.classList.add('is-wrap'); return; }
      while (s.scrollWidth > s.clientWidth + 1 && k++ < 6 && fs > MIN) { fs = Math.max(MIN, fs * s.clientWidth / s.scrollWidth * 0.99); s.style.fontSize = fs.toFixed(2) + 'px'; }
      if (s.scrollWidth > s.clientWidth + 1) { s.style.removeProperty('font-size'); s.classList.add('is-wrap'); }
    }
    function fitSoon() { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(function () { fitRaf = requestAnimationFrame(fitSen); }); }
    window.addEventListener('resize', fitSoon);
    if (window.ResizeObserver) { fitRO = new ResizeObserver(fitSoon); fitRO.observe(flowEl); }
    if (window.MutationObserver) new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) if (ms[i].target.closest && ms[i].target.closest('.ui-sen') && ms[i].type === 'childList') { fitSoon(); return; } }).observe(flowEl, { childList: true, subtree: true });      // the site's own Location field joins the sentence after it was built
    var lastSel = null;
    function selectRole(key, keep) {
      if (key) lastSel = key;
      if (!inl()) return; if (!keep && key && sel === key) key = null;           // a second click on the same card folds its sentence again
      var g0 = roles.querySelector('.ui-grp'), y0 = g0 ? g0.getBoundingClientRect().top : 0;
      sel = key;
      Array.prototype.forEach.call(roles.querySelectorAll('.ui-rcard'), function (c) { var on = c.getAttribute('data-role') === sel; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', String(on)); });
      Array.prototype.forEach.call(roles.querySelectorAll('.ui-grp'), function (g) { g.classList.toggle('has-on', !!(sel && g.querySelector('.ui-rcard.is-on'))); });
      if (sel) roles.setAttribute('data-sel', sel); else roles.removeAttribute('data-sel');
      flowEl.innerHTML = ''; flowEl.hidden = !sel; flowEl.classList.remove('is-touched'); if (sel) { flowEl.setAttribute('data-k', sel); flowEl.appendChild(flowPanel(sel)); track('intent_selected', { intent: sel }); fitSoon(); }
      if (g0 && !reduce.matches && g0.animate) { var dy = y0 - g0.getBoundingClientRect().top; if (Math.abs(dy) > 2) Array.prototype.forEach.call(roles.querySelectorAll('.ui-grp'), function (g) { g.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' }); }); }      // the panels glide to their new place instead of jumping
    }
    function showBar() {                               // in the Properties title row: what the visitor chose, why the list looks the way it does, one click to change it
      var it = intentGet(), mk = document.querySelector((I.list || {}).section || '.dba-market');
      if (ibar) { ibar.remove(); ibar = null; }
      if (!it || !V || !mk) return;
      var at = mk.querySelector(':scope > .dba-section-title') || mk.firstChild; ibar = el('div', 'ui-ibar'); ibar.setAttribute('role', 'region'); ibar.setAttribute('aria-label', tr('bar.t'));
      ibar.innerHTML = '<span class="ui-ibt">' + svg('chart') + '<b>' + esc(tr('bar.t')) + '</b><span>' + esc(summary(it)) + '</span></span>';
      var acts = el('span', 'ui-iba');
      var ch = el('button', 'ui-il', '<span>' + esc(tr('bar.change')) + '</span>'); ch.type = 'button';
      ch.addEventListener('click', function () { intentSet(null); track('intent_changed', {}); jump('#home'); setTimeout(function () { if (miniOn) fromMini(); }, 700); });
      acts.appendChild(ch); ibar.appendChild(acts); if (at && at.classList && at.classList.contains('dba-section-title')) at.appendChild(ibar); else if (at && at.after) at.after(ibar); else mk.insertBefore(ibar, mk.firstChild);      // inside the section title row: the market grid fits one screen, an extra row would not
    }
    document.documentElement.setAttribute('data-ui-location', locOn() ? 'on' : 'off');
    var lback = null;
    function listBack() {                              // a plain "Back" before the filter chips: one click returns to the top where the choices are (with the last role still selected when the cards are on)
      if (I.listBack === false) return;
      var mk = document.querySelector((I.list || {}).section || '.dba-market'), ch = mk && mk.querySelector((I.listBackBefore) || '.dba-chips'), ac = ch && ch.parentNode; if (!ac) return;
      if (lback && lback.nextSibling === ch) return;
      if (!lback) {
        lback = el('button', 'ui-lback', svg('chevl')); lback.type = 'button'; lback.setAttribute('aria-label', tr('back'));
        lback.addEventListener('click', function () {
          track('list_back', {}); jump('#home');
          if (G && deckOn) setTimeout(function () { if (miniOn) fromMini(); if (lastSel && inl()) setTimeout(function () { selectRole(lastSel, true); }, 600); }, 700);
        });
      }
      ac.insertBefore(lback, ch);
    }
    (function () { var n = 0, iv = setInterval(function () { var mk = document.querySelector((I.list || {}).section || '.dba-market'); if (mk) { clearInterval(iv); listBack(); var q = 0; new MutationObserver(function () { if (q) return; q = requestAnimationFrame(function () { q = 0; listBack(); }); }).observe(mk, { childList: true, subtree: true }); } else if (++n > 60) clearInterval(iv); }, 300); })();
    function headerCta() {                             // (off with invest.headerSwap:false) a returning investor sees the advisor link in the header instead of the portal button (members keep the portal link in the menu/footer)
      var a = document.querySelector((V && V.headerCta) || '.zen-nav .zen-portal'), it = intentGet(); if (!a || !V || !LD.advisor || V.headerSwap === false) return;          // headerSwap:false = the header keeps its own portal button
      var tn = null, n; for (n = a.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim()) { tn = n; break; } if (!tn) return;
      if (!a.__ui) a.__ui = { t: tn.nodeValue, h: a.getAttribute('href'), tg: a.getAttribute('target') };
      if (it) { tn.nodeValue = tr('cta.advisor') + ' '; a.setAttribute('href', LD.advisor); if (/^https?:/i.test(LD.advisor)) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); } a.setAttribute('data-intent-cta', '1'); }
      else { tn.nodeValue = a.__ui.t; a.setAttribute('href', a.__ui.h); if (a.__ui.tg) a.setAttribute('target', a.__ui.tg); else a.removeAttribute('target'); a.removeAttribute('data-intent-cta'); }
    }
    if (V) { var ii = intentGet(); if (ii) document.documentElement.setAttribute('data-intent', ii.i); var bt = 0, biv = setInterval(function () { if (document.querySelector((I.list || {}).section || '.dba-market') && document.querySelector('.zen-nav')) { clearInterval(biv); headerCta(); showBar(); } else if (++bt > 60) clearInterval(biv); }, 300); }

    /* ---- flow ---- */
    function setTabs(key) { var t = tabs.querySelectorAll('.ui-rtab'), j; for (j = 0; j < t.length; j++) t[j].setAttribute('aria-selected', String(t[j].getAttribute('data-role') === key)); }
    function pick(key) {
      if (role) return;
      role = key; dockUp = true; clearTimeout(dockTimer); hero.classList.add('ui-docked'); if (!miniOn) hero.classList.add('ui-ov'); if (useDeck()) hero.setAttribute('data-ro', '1'); box.setAttribute('data-s', 'role'); box.setAttribute('data-role', key);
      var cards = roles.querySelectorAll('.ui-rcard'), sel = null, i, rtl = hero.getAttribute('dir') === 'rtl', n = 0;
      for (i = 0; i < cards.length; i++) if (cards[i].getAttribute('data-role') === key) sel = cards[i];
      function show() {                                    // tabs + panel take the place of the cards
        var from = sel && !useDeck() && !noTabs ? sel.getBoundingClientRect() : null;
        roles.hidden = true; lead.hidden = true; tabs.hidden = noTabs; panel.hidden = false; setTabs(key); renderPanel(); placeInd(true);
        if (!reduce.matches && from && tabs.animate) {     // the chosen card melts into the tab bar: it grows from the card's box to the bar's box
          var to = tabs.getBoundingClientRect(), r = getComputedStyle(tabs).borderRadius, cut = Math.max(0, to.width - from.width);
          tabs.animate([{ clipPath: 'inset(0 ' + (rtl ? 0 : cut) + 'px 0 ' + (rtl ? cut : 0) + 'px round 24px)', opacity: .2 }, { clipPath: 'inset(0 round ' + r + ')', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
        }
      }
      if (reduce.matches) { show(); return; }
      for (i = 0; i < cards.length; i++) if (cards[i] !== sel) { cards[i].style.setProperty('--o', n++); cards[i].classList.add('is-out'); }
      if (sel && (useDeck() || noTabs)) sel.classList.add('is-sel');
      else if (sel) { sel.classList.add('is-sel'); var rr = roles.getBoundingClientRect(), sr = sel.getBoundingClientRect(), top = rr.top - sr.top, left = rtl ? rr.right - sr.right : rr.left - sr.left; sel.animate([{ transform: 'none' }, { transform: 'translate(' + left + 'px,' + top + 'px)' }], { duration: 480, delay: 140, easing: 'cubic-bezier(.65,0,.2,1)', fill: 'forwards' }); }
      lead.classList.add('is-out'); setTimeout(show, 560);
    }
    function swap(key) {
      var keys = (I.roles || []).map(function (r) { return r.key; }), dir = keys.indexOf(key) > keys.indexOf(role) ? 1 : -1, back = hero.getAttribute('dir') === 'rtl' ? -1 : 1;
      role = key; box.setAttribute('data-role', key); setTabs(key); placeInd();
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
      setTimeout(function () { hero.setAttribute('data-s-in', '1'); if (I.calm && useDeck()) hero.classList.add('ui-calm'); if (useDeck()) { box.setAttribute('data-s', 'deck'); fillDeck(); armDock(); } else { dockUp = true; box.setAttribute('data-s', 'pick'); } }, reduce.matches ? 0 : (useDeck() ? 700 : 520));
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

  /* ---- photo fit: show a listing photo WHOLE inside its frame, whatever its shape. The <img> becomes object-fit: contain (CSS) and the free bands are filled with a blurred copy of the same photo:
     this script copies each photo's URL into `--ui-ph` on its frame, a CSS ::before paints it blurred behind the <img>. Config: photoFit: { box: '<frame selector>' } (omit = off). Follows gallery arrows / re-renders. */
  function photoFitFeature() {
    var P = cfg.photoFit; if (!P || !P.box) return;
    function one(box) {
      var im = box.querySelector('img'); if (!im) return;
      var u = im.currentSrc || im.getAttribute('src') || '';
      if (u && box.__uiph !== u) { box.__uiph = u; box.style.setProperty('--ui-ph', 'url("' + u.replace(/["\\\n]/g, encodeURIComponent) + '")'); }
    }
    var raf = 0;
    function all() { raf = 0; Array.prototype.forEach.call(document.querySelectorAll(P.box), one); }
    function queue() { if (!raf) raf = requestAnimationFrame(all); }
    all();
    document.addEventListener('load', function (e) { if (e.target && e.target.tagName === 'IMG') queue(); }, true);
    if (window.MutationObserver) new MutationObserver(queue).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'srcset'] });
  }

  function start() { zoomFeature(); init(); photoFitFeature(); halo(); listTransition(); mapFeature(); guideFeature(); revealFeature(); galleryFeature(); filtersFeature(); menuFeature(); viewFeature(); tabbarFeature(); refractFeature(); photoBgFeature(); heroFeature(); rolesFeature(); dialogActionsFeature(); showcaseFeature(); emptyCtaFeature(); introFeature(); heroReveal(); renameFeature(); homeFeature(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.__siteUI = { update: update, refresh: init };
})();
