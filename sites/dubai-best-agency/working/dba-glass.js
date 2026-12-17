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
