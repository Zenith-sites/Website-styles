/* Option B (Glass): theme toggle for the header. The live site's markup has no theme button, so this adds one;
   the kit's glass.js (unchanged, loaded with data-gl-manual) does the theme logic (auto -> light -> dark, remembered). */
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

/* Blur only while the page is at rest. During wheel / keyboard / touch scrolling (and the glide) every backdrop-filter
   layer would be re-blurred each frame; on weak GPUs (and software rendering) that delays input and janks the scroll.
   So `html.gl-moving` switches the blur off (the tint, specular and rim stay) and it returns ~220 ms after the last movement. */
(function () {
  var root = document.documentElement, timer = 0;
  function off() { root.classList.remove('gl-moving'); }
  function moving() { if (!root.classList.contains('gl-moving')) root.classList.add('gl-moving'); clearTimeout(timer); timer = setTimeout(off, 220); }
  addEventListener('wheel', moving, { passive: true, capture: true });
  addEventListener('scroll', moving, { passive: true });
  addEventListener('touchmove', moving, { passive: true });
  addEventListener('keydown', function (e) { if (/^(PageUp|PageDown|Home|End|ArrowUp|ArrowDown| )$/.test(e.key)) moving(); }, true);
})();
