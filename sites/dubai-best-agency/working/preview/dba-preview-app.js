/*
 * PREVIEW ONLY — not part of the delivery to the team.
 *
 * The saved copy of dubaibestagency.com has no runnable JavaScript (the original
 * scripts were saved as ".js.download"), so filters, sorting, pagination and the
 * details dialog are dead in a static preview. This file re-creates that behaviour
 * on top of the ORIGINAL markup and class names, using a snapshot of the live
 * listings (preview-data.js), so the page can be used like the real site and the
 * overrides can be judged in motion.
 *
 * Behaviour mirrors what was observed on the live site:
 *  - page size always 6 (live site: 6 unfiltered, 9 when filtered — fixed here, see CHANGES 19)
 *  - pager only when there is more than one page (top + bottom)
 *  - status text "1–6 of 10" / "0 results"
 *  - "Clear filters" button appears first in .dba-sort while any filter/sort is active
 *  - empty state block when nothing matches
 *  - clicking a card opens <dialog class="dba-dialog"> (Esc / X / backdrop closes)
 */
/* ?rk=classic|photo switches the ranking-meter variant for comparison (the delivered CSS defaults to the new design) */
window.__DBA_GUIDE_URL = 'preview/guide/ranking-guide.html';   /* preview only: static copy of /ranking-guide (no React, so its calculator does not recalculate) */
window.DBA_NIGHT_IMG = 'assets/marina-night.webp';   /* preview only: the night hero photo lives in working/assets (the saved original folder is never edited) */
(function () { var m = /[?&]rk=([\w-]+)/.exec(location.search); if (m) m[1].split('-').forEach(function (c) { document.documentElement.classList.add('rk-' + c); }); })();

(function () {
  'use strict';
  var DATA = window.DBA_LISTINGS || [];
  var market = document.querySelector('section.dba-market');
  if (!market || !DATA.length) return;

  var q = function (s, r) { return (r || market).querySelector(s); };
  var qa = function (s, r) { return Array.prototype.slice.call((r || market).querySelectorAll(s)); };

  var filters = q('.dba-filters');
  var search = q('input[type="search"]', filters);
  var selects = qa('select', filters);               // type, beds, max price, listed by
  var rankSelects = qa('.dba-rank-filters select');  // 4 ranks
  var chips = qa('.dba-chips button');               // All / Ready / Off-plan
  var sortBox = q('.dba-sort');
  var sortSelect = q('select', sortBox);
  var status = q('[role="status"]', sortBox);
  var cards = q('.dba-cards');
  var footer = q('.dba-result-footer');
  var dialog = q('dialog.dba-dialog');

  var CHEV_L = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-left" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>';
  var CHEV_R = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-chevron-right" aria-hidden="true"><path d="m9 18 6-6-6-6"></path></svg>';
  var SITE = 'https://dubaibestagency.com';

  var state = { chip: 0, page: 1 };

  var WIDE = window.matchMedia('(min-width: 921px)');
  function pageSize() { return WIDE.matches ? 9 : 6; }   // 6 per page; 9 on every window >= 921px wide, i.e. desktops AND landscape tablets (3 x 3 grid, CHANGES 56 / 64); the live site's own page size is a source-level setting (CHANGES 19)

  function isActive() {
    return !!(search.value.trim() || state.chip || selects.some(function (s) { return s.value; }) ||
      rankSelects.some(function (s) { return s.value; }) || sortSelect.value !== 'featured');
  }

  function matches(l) {
    var t = search.value.trim().toLowerCase();
    if (t && l.text.indexOf(t) === -1) return false;
    if (selects[0].value && l.type !== selects[0].value) return false;
    if (selects[1].value !== '' && l.beds !== +selects[1].value) return false;
    if (selects[2].value && !(l.price <= +selects[2].value)) return false;
    if (selects[3].value && l.by !== selects[3].value) return false;
    for (var i = 0; i < 4; i++) if (rankSelects[i].value && !(l.ranks[i] >= +rankSelects[i].value)) return false;
    if (state.chip === 1 && l.status !== 'Ready') return false;
    if (state.chip === 2 && l.status !== 'Off-plan') return false;
    return true;
  }

  function pagerHtml(which, pages, page) {
    var h = '<nav aria-label="Property pages, ' + which + '" class="dba-pages dba-pages-' + which + '">';
    h += '<button type="button" aria-label="Previous page"' + (page === 1 ? ' disabled=""' : '') + '>' + CHEV_L + '</button>';
    for (var p = 1; p <= pages; p++)
      h += '<button type="button" aria-label="Page ' + p + '"' + (p === page ? ' aria-current="page"' : '') + '>' + p + '</button>';
    h += '<button type="button" aria-label="Next page"' + (page === pages ? ' disabled=""' : '') + '>' + CHEV_R + '</button></nav>';
    return h;
  }

  function render() {
    var active = isActive();
    var list = DATA.filter(matches);
    if (sortSelect.value !== 'featured') {
      var dir = sortSelect.value === 'low' ? 1 : -1;
      list = list.map(function (l, i) { return [l, i]; })
        .sort(function (a, b) { return (a[0].price - b[0].price) * dir || a[1] - b[1]; })
        .map(function (x) { return x[0]; });
    }
    var size = pageSize(active);
    var pages = Math.max(1, Math.ceil(list.length / size));
    if (state.page > pages) state.page = pages;
    var from = (state.page - 1) * size, slice = list.slice(from, from + size);

    cards.innerHTML = slice.map(function (l) { return l.card; }).join('');
    qa('.dba-property', cards).forEach(function (b, i) { b._l = slice[i]; });
    /* PREVIEW ONLY: stand-in "developer evaluation" data (the real site will put these attributes on its cards from the portal's Evaluation section). Zenith = the numbers of the portal screenshot. */
    qa('.dba-property', cards).forEach(function (b) {
      var pb = b.querySelector('.dba-publisher'), n = pb ? pb.textContent.replace(/\s+/g, ' ').replace(/^\s*developer\s+/i, '').trim() : ''; if (!n || window.DBA_PREVIEW_EVAL === false) return;
      var demo = { zenith: [57, 1, true, [['True or False', 20, 20], ['Verification', 5, 7]]], azizi: [35, 2, false, [['True or False', 5, 20], ['Verification', 7, 7]]], armas: [32, 3, false, [['True or False', 5, 20], ['Verification', 7, 7]]] }, k = n.toLowerCase().split(/\s+/)[0], d = demo[k];
      if (!d) { var h = 0; for (var q = 0; q < n.length; q++) h = (h * 31 + n.charCodeAt(q)) % 97; d = [18 + h % 30, 4 + h % 5, false, [['True or False', 4 + h % 10, 20], ['Verification', 2 + h % 5, 7]]]; }
      b.setAttribute('data-developer-score', d[0]); b.setAttribute('data-developer-score-max', '60'); b.setAttribute('data-developer-rank', d[1]); if (d[2]) b.setAttribute('data-developer-score-filtered', 'true'); b.setAttribute('data-developer-criteria', JSON.stringify(d[3])); b.setAttribute('data-developer-key', k);
    });

    status.textContent = list.length ? (from + 1) + '–' + (from + slice.length) + ' of ' + list.length : '0 results';

    // reset button
    var reset = q('.dba-reset', sortBox);
    if (active && !reset) {
      reset = document.createElement('button');
      reset.type = 'button'; reset.className = 'dba-reset'; reset.textContent = 'Clear filters';
      sortBox.insertBefore(reset, sortBox.firstChild);
    } else if (!active && reset) reset.remove();

    // top pager
    var top = q('.dba-pages-top', sortBox);
    if (top) top.remove();
    if (pages > 1) sortBox.insertAdjacentHTML('beforeend', pagerHtml('top', pages, state.page));
    footer.innerHTML = pages > 1 ? pagerHtml('bottom', pages, state.page) : '';

    // empty state
    var e = q('.dba-empty', cards.parentNode);
    if (!list.length && !e) {
      cards.insertAdjacentHTML('afterend', '<div class="dba-empty"><h3>No matching properties</h3><p>Try adjusting or clearing your filters.</p><button class="dba-button">Clear filters</button></div>');
    } else if (list.length && e) e.remove();

    chips.forEach(function (c, i) { c.setAttribute('aria-pressed', String(i === state.chip)); });
  }

  function clearAll() {
    search.value = '';
    selects.concat(rankSelects).forEach(function (s) { s.value = ''; });
    sortSelect.value = 'featured';
    state.chip = 0; state.page = 1; render();
  }

  // ---- events ----
  search.addEventListener('input', function () { state.page = 1; render(); });
  selects.concat(rankSelects, [sortSelect]).forEach(function (s) {
    s.addEventListener('change', function () { state.page = 1; render(); });
  });
  chips.forEach(function (c, i) { c.addEventListener('click', function () { state.chip = i; state.page = 1; render(); }); });

  market.addEventListener('click', function (ev) {
    var t = ev.target;
    var gb = t.closest && t.closest('.dba-gallery-controls button');
    if (gb) { gallery(gb, gb.closest('.dba-property') ? gb.closest('.dba-property')._l : currentL); return; }   // photo arrows: cycle, do not open the dialog
    var card = t.closest && t.closest('.dba-property');
    if (card && card._l) { openDialog(card._l); return; }
    if (t.closest('.dba-reset, .dba-empty .dba-button')) { clearAll(); return; }
    var b = t.closest('.dba-pages button');
    if (b && !b.disabled) {
      var lab = b.getAttribute('aria-label'), cur = state.page;
      if (lab === 'Previous page') state.page = cur - 1;
      else if (lab === 'Next page') state.page = cur + 1;
      else state.page = parseInt(lab.replace('Page ', ''), 10);
      render();
      if (b.closest('.dba-pages-bottom')) {
        var y = q('.dba-section-title').getBoundingClientRect().top + window.scrollY - 12;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    }
  });

  /* photo gallery of a card / of the dialog (preview: only the first 3 photos of each listing are bundled) */
  var currentL = null;
  function gallery(btn, l) {
    var photo = btn.closest('.dba-photo'), img = photo && photo.querySelector('img'), ph = l && l.photos || [];
    if (!img || ph.length < 2) return;
    var i = (+photo.getAttribute('data-i') || 0) + (btn.getAttribute('aria-label') === 'Next photo' ? 1 : -1);
    i = (i + ph.length) % ph.length; photo.setAttribute('data-i', i); img.src = ph[i];
    var c = photo.querySelector('.dba-gallery-controls > span'); if (c) c.textContent = (i + 1) + ' / ' + ph.length;
  }
  function openDialog(l) {
    currentL = l;
    dialog.innerHTML = l.dialog.replace(/href="\//g, 'href="' + SITE + '/');
    if (!dialog.open) dialog.showModal();
  }
  dialog.addEventListener('click', function (ev) {
    if (ev.target === dialog || ev.target.closest('.dba-close')) dialog.close();
  });
  dialog.addEventListener('close', function () { dialog.innerHTML = ''; });

  // The saved page has absolute links (https://dubaibestagency.com/#section); on the real site they are
  // in-page links. Make them in-page here too so the menu works inside the preview.
  Array.prototype.forEach.call(document.querySelectorAll('a[href*="dubaibestagency.com/"]'), function (a) {
    var m = a.getAttribute('href').match(/^https:\/\/dubaibestagency\.com\/(?:\?[^#]*)?(#[\w-]+)$/);
    if (m && document.getElementById(m[1].slice(1))) a.setAttribute('href', m[1]);
  });

  render();
  if (WIDE.addEventListener) WIDE.addEventListener("change", function () { state.page = 1; render(); });
  document.documentElement.setAttribute('data-preview-app', 'on');
})();
