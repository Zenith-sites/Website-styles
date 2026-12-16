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
