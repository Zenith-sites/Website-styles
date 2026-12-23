/* b2b4c hero: three-step lockup (B2B -> for -> Consumer). No dependencies.
   - intro plays the three steps once (~3.6s), then rests on the full phrase; any interaction cancels it
   - mouse hover previews a step, leaving the lockup returns to the selected one; click/tap/Enter selects
   - prefers-reduced-motion: no intro, full phrase shown from the start
   - without this file the markup already shows the full phrase */
(function () {
  'use strict';
  var root = document.querySelector('.b4-hero');
  if (!root) return;
  var lockup = root.querySelector('.b4-lockup');
  var segs = [].slice.call(root.querySelectorAll('.b4-seg'));
  var dims = [].slice.call(root.querySelectorAll('.b4-dims span'));
  var meaning = root.querySelector('.b4-meaning');
  var replay = root.querySelector('.b4-replay');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var TEXT = [
    'سازنده و فروشنده برای انتخاب محصول متناسب با پروژه همکاری می‌کنند.',
    'این همکاری با توجه به نیاز خریدار شکل می‌گیرد.',
    'خریدار نتیجه‌ی این تصمیم را در ساختمانی که تحویل می‌گیرد تجربه می‌کند.'
  ];
  var IDLE = 'نام B2B4C در سه مرحله باز می‌شود.';
  var selected = 2, hovered = -1, focused = -1, timers = [];

  function render() {
    var active = hovered >= 0 ? hovered : focused >= 0 ? focused : selected;
    segs.forEach(function (s, i) {
      s.toggleAttribute('data-open', i <= active);
      s.toggleAttribute('data-active', i === active);
      s.setAttribute('aria-pressed', String(i === selected));
      dims[i].toggleAttribute('data-open', i <= active);
    });
    meaning.textContent = active < 0 ? IDLE : TEXT[active];
  }
  function stop() {
    if (!timers.length) return;
    timers.forEach(clearTimeout); timers = [];
    selected = 2;
  }
  function user() { stop(); meaning.setAttribute('aria-live', 'polite'); }
  function play() {
    timers.forEach(clearTimeout);
    meaning.setAttribute('aria-live', 'off');
    selected = -1; hovered = focused = -1; render();
    timers = [800, 2100, 3400].map(function (ms, i) {
      return setTimeout(function () { selected = i; render(); if (i === 2) timers = []; }, ms);
    });
  }

  segs.forEach(function (s, i) {
    s.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse') return; user(); hovered = i; render(); });
    s.addEventListener('focus', function () { if (!s.matches(':focus-visible')) return; user(); focused = i; render(); });
    s.addEventListener('blur', function () { focused = -1; render(); });
    s.addEventListener('click', function () { user(); selected = i; render(); });
  });
  lockup.addEventListener('pointerleave', function () { if (hovered < 0) return; hovered = -1; render(); });

  if (!reduce.matches) {
    replay.hidden = false;
    replay.addEventListener('click', play);
    play();
  }
})();
