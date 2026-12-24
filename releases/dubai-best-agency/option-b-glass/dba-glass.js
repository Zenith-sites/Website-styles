/* Option B (Glass): theme toggle for the header. The live site's markup has no theme button, so this adds one;
   the kit's glass.js (unchanged, loaded with data-gl-manual) does the theme logic (auto -> light -> dark, remembered). */
/* Theme button, round 7: (1) the label/tooltip always says what is active and what the next click does (auto -> light -> dark);
   (2) every theme change - a click OR the device switching day/night while the button is on "auto" - fades colours over ~0.6 s
   instead of snapping (the hero day/night photo has its own 1.2 s cross-fade, see below). Registered BEFORE the kit's Glass.init
   so our listeners run first. Off for prefers-reduced-motion. */
(function () {
  var R = document.documentElement, NEXT = { auto: 'light', light: 'dark', dark: 'auto' }, NAME = { auto: 'auto (follows your device)', light: 'light', dark: 'dark' }, SHORT = { auto: 'auto', light: 'light', dark: 'dark' };
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false }, timer = 0;
  function label(pref, theme) {
    var txt = 'Theme: ' + (pref === 'auto' ? 'auto, now ' + theme : NAME[pref]) + '. Press for ' + SHORT[NEXT[pref]] + '.';
    [].forEach.call(document.querySelectorAll('[data-gl-theme-toggle]'), function (b) { b.setAttribute('aria-label', txt); b.title = txt; });
  }
  document.addEventListener('gl:theme', function (e) { label(e.detail.pref, e.detail.theme); });
  function fade() {
    if (reduce.matches) return;
    R.classList.add('dba-theme-fade'); clearTimeout(timer);
    timer = setTimeout(function () { R.classList.remove('dba-theme-fade'); }, 1500);   // longer than the 0.6 s fade so a slow device does not cut it short
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-gl-theme-toggle]')) fade(); }, true);
  var mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
  if (mq) { if (mq.addEventListener) mq.addEventListener('change', fade); else if (mq.addListener) mq.addListener(fade); }
})();

(function () {
  var nav = document.querySelector('.zen-nav nav');
  if (nav && !nav.querySelector('[data-gl-theme-toggle]')) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'gl-theme-toggle'; b.setAttribute('data-gl-theme-toggle', '');
    b.innerHTML = '<span class="gl-ti gl-ti-auto"></span><span class="gl-ti gl-ti-light"></span><span class="gl-ti gl-ti-dark"></span>';
    nav.appendChild(b);
  }
  if (window.Glass) window.Glass.init(document);
})();

/* The stage photo: the hero's own Dubai picture, blurred on a fixed layer behind everything (see dba-glass.css 0b). */
(function () {
  var img = document.querySelector('.dba-city img');
  if (img && img.currentSrc || img && img.src) document.documentElement.style.setProperty('--dba-stage-img', 'url("' + (img.currentSrc || img.src) + '")');
})();

/* Glass stays live while scrolling on real GPUs. If the browser renders in SOFTWARE (SwiftShader / llvmpipe: headless test
   browsers, GPU-blacklisted PCs) many backdrop-filter layers make every frame slow, so `html.gl-lite` drops the blur there. */
(function () {
  var soft = false, force = /[?&]gl-live\b/.test(location.search);   // ?gl-live = keep the blur even in software rendering (screenshots)
  try {
    var c = document.createElement('canvas'), gl = c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl) soft = true;
    else {
      var x = gl.getExtension('WEBGL_debug_renderer_info');
      var name = x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : '';
      soft = /swiftshader|llvmpipe|software|softpipe|basic render/i.test(name);
    }
  } catch (e) { soft = false; }
  if (!force && (soft || /[?&]gl-lite\b/.test(location.search))) document.documentElement.classList.add('gl-lite');
})();

/* Hero photo, night version + parallax (round 6).
   - Dark theme shows the NIGHT picture; switching light <-> dark cross-fades day and night (1.2 s), also on the blurred stage behind the page.
   - The night file sits next to the day file (marina.webp -> marina-night.webp) or is set with window.DBA_NIGHT_IMG = 'url'. If it is
     missing or fails to load, nothing changes (the day picture stays): the dark theme only switches when the image has really loaded.
   - Parallax: with a mouse (not touch, not reduced-motion) moving left/right pans the picture a little the other way (object-position, +-12 px at every screen width). */
(function () {
  var img = document.querySelector('.dba-city img'), root = document.documentElement;
  if (!img) return;
  var fig = img.parentNode, day = img.currentSrc || img.src;
  var url = window.DBA_NIGHT_IMG || day.replace(/[^\/]*$/, 'marina-night.webp');
  var n = new Image();
  n.onload = function () {
    var layer = document.createElement('img');
    layer.className = 'dba-night'; layer.alt = ''; layer.setAttribute('aria-hidden', 'true'); layer.decoding = 'async'; layer.src = url;
    img.insertAdjacentElement('afterend', layer);
    var stage = document.createElement('div');
    stage.className = 'dba-stage-night'; stage.setAttribute('aria-hidden', 'true'); stage.style.backgroundImage = 'url("' + url + '")';
    document.body.appendChild(stage);
    root.classList.add('dba-night-ready');
  };
  n.src = url;

  var mm = window.matchMedia;
  if (!mm || mm('(prefers-reduced-motion: reduce)').matches || !mm('(hover: hover) and (pointer: fine)').matches) return;
  var MAX = 12, target = 0, cur = 0, raf = 0;
  function step() {
    raf = 0; cur += (target - cur) * 0.07;
    if (Math.abs(target - cur) < 0.01) cur = target; else raf = requestAnimationFrame(step);
    fig.style.setProperty('--pan', cur.toFixed(3));
  }
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || window.scrollY > window.innerHeight * 1.1) return;      // only while the hero is on screen
    target = (e.clientX / window.innerWidth - 0.5) * 2 * MAX;
    if (!raf) raf = requestAnimationFrame(step);
  }, { passive: true });
})();

/* Theme sync with the site's own switch (round 59). The site sets html[data-sandbox-theme="day|night"] before hydration and its CSS paints the sections from it,
   but the kit's header button only changed html[data-theme]. After a click in the live site the header turned light while the sections stayed dark (dark text on dark cards).
   Now every theme change mirrors to data-sandbox-theme and to the site's own preference key, so the page, the inner pages and the next visit agree. No-op when the site has no such attribute (saved copy). */
(function () {
  var R = document.documentElement, KEY = 'dba-sandbox-appearance';
  function sync() {
    if (!R.hasAttribute('data-sandbox-theme')) return;
    var want = R.getAttribute('data-theme') === 'dark' ? 'night' : 'day';
    if (R.getAttribute('data-sandbox-theme') !== want) R.setAttribute('data-sandbox-theme', want);
  }
  new MutationObserver(sync).observe(R, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('gl:theme', function (e) {
    sync();
    try {
      if (!R.hasAttribute('data-sandbox-theme')) return;
      if (e.detail && e.detail.pref === 'auto') localStorage.removeItem(KEY);      // "auto" = follow the device, as the site's own script does when nothing is saved
      else localStorage.setItem(KEY, R.getAttribute('data-theme') === 'dark' ? 'night' : 'day');
    } catch (err) { }
  });
  sync();
})();
