// Text-contrast audit over glass: photographs the background behind each text (text hidden) and computes the WCAG ratio.
// Needs: npm i playwright. Usage: KIT_URL=<page> node tests/contrast-audit.js [clear|calm]. Edit TARGETS to your own selectors.
// Measures real text contrast on the glass demo: the background behind each text is photographed with the text hidden,
// then compared with the text colour (WCAG 2.x ratio). Worst of 9 sample points inside the element's box.
const { chromium } = require('playwright');
const DENSITY = process.argv[2] || 'clear';
const BASE = process.env.KIT_URL || 'http://127.0.0.1:8810/demo/';
const URL = BASE + (DENSITY === 'calm' ? (BASE.includes('?') ? '&' : '?') + 'density=calm' : '');
const TARGETS = [
  ['nav link (current)', '.gl-nav a[aria-current]'], ['nav link', '.gl-nav a:nth-child(2)'], ['nav CTA', '.gl-nav__cta'],
  ['hero title (on art)', 'h1'], ['lead text (on art)', '.lead'], ['note text (on art)', '#controls .note'], ['section heading (on art)', '#h-controls'],
  ['tab selected', '.gl-seg button[aria-selected="true"]'], ['tab other', '.gl-seg button[aria-selected="false"]'],
  ['chip', '.gl-chip[aria-pressed="false"]'], ['chip pressed', '.gl-chip[aria-pressed="true"]'],
  ['button', '#controls .gl-btn:not(.gl-btn--primary):not(.gl-btn--icon):not(.gl-btn--sm):not(:disabled)'], ['button primary', '#controls .gl-btn--primary'],
  ['field label (muted)', '.gl-field'], ['field select', '.gl-field select'],
  ['slider label', '.field-row .gl-label'], ['slider value (muted)', '.field-row .gl-label output'], ['switch title', '.gl-row b'], ['switch hint (muted)', '.gl-row em'],
  ['card eyebrow', '.gl-card .gl-eyebrow'], ['card title', '.gl-card .gl-title'], ['card tagline', '.gl-card .gl-tagline'], ['tag', '.gl-tags li:nth-child(2)'], ['tag accent', '.gl-tags li.gl-tag--accent'],
  ['stat label (muted)', '.gl-stat span'], ['stat value', '.gl-stat strong'], ['legend', '.gl-legend'],
  ['link card title', '.gl-linkcard b'], ['link card text (muted)', '.gl-linkcard .gl-muted'], ['link card go', '.gl-linkcard .gl-go'],
];
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };

(async () => {
  const b = await chromium.launch(); const rows = []; let bad = 0;
  for (const theme of ['dark', 'light']) {
    for (const [dev, o] of [['desktop', { viewport: { width: 1280, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }]]) {
      const ctx = await b.newContext(o); await ctx.addInitScript((t) => { try { localStorage.setItem('gl-theme', t); } catch (e) {} }, theme);
      const p = await ctx.newPage(); await p.goto(URL); await p.waitForTimeout(800);
      for (const [name, sel] of TARGETS) {
        if (dev === 'phone' && /^nav/.test(name)) continue;
        const el = p.locator(sel).first(); if (!(await el.count())) continue;
        await el.scrollIntoViewIfNeeded(); await p.evaluate(() => scrollBy(0, -140)); await p.waitForTimeout(150);
        const info = await el.evaluate((e) => {
          // the box of the element's own first piece of text (not of the whole element: it may hold sliders, colour ramps, icons)
          const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
          const n = w.nextNode(); if (!n) return { vis: false };
          const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); const cs = getComputedStyle(n.parentElement);
          return { col: cs.color, size: parseFloat(cs.fontSize), weight: parseInt(cs.fontWeight, 10), x: r.x, y: r.y, w: r.width, h: r.height, vis: r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && r.left >= 0 && r.right <= innerWidth };
        });
        if (!info.vis) continue;
        const m = info.col.match(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/); const fg = [+m[1], +m[2], +m[3]], fa = m[4] === undefined ? 1 : +m[4];
        const clip = { x: Math.max(0, info.x), y: Math.max(0, info.y), width: Math.min(info.w, o.viewport.width - Math.max(0, info.x)), height: Math.min(info.h, o.viewport.height - Math.max(0, info.y)) };
        if (clip.width < 2 || clip.height < 2) continue;
        await p.addStyleTag({ content: '*{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important}' });
        const buf = await p.screenshot({ clip });
        await p.evaluate(() => { document.querySelectorAll('style').forEach((s) => { if (s.textContent.startsWith('*{color:transparent')) s.remove(); }); });
        const px = await p.evaluate(async (b64) => { const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const pts = []; for (const fy of [0.2, 0.5, 0.8]) for (const fx of [0.15, 0.5, 0.85]) { const d = g.getImageData(Math.min(img.width - 1, Math.floor(img.width * fx)), Math.min(img.height - 1, Math.floor(img.height * fy)), 1, 1).data; pts.push([d[0], d[1], d[2]]); } return pts; }, buf.toString('base64'));
        let worst = 99;
        for (const bg of px) { const mixed = fg.map((v, i) => v * fa + bg[i] * (1 - fa)); worst = Math.min(worst, ratio(mixed, bg)); }
        const large = info.size >= 24 || (info.size >= 18.66 && info.weight >= 700); const need = large ? 3 : 4.5;
        rows.push({ theme, dev, name, worst: +worst.toFixed(2), need, ok: worst >= need });
        if (worst < need) bad++;
      }
      await ctx.close();
    }
  }
  const fmt = (r) => `${r.ok ? 'ok  ' : 'LOW '} ${r.theme.padEnd(5)} ${r.dev.padEnd(7)} ${r.name.padEnd(26)} ${String(r.worst).padStart(5)} (need ${r.need})`;
  rows.filter((r) => !r.ok).forEach((r) => console.log(fmt(r)));
  console.log(`\n${rows.length} measurements, ${bad} below the WCAG minimum`);
  const byTheme = {}; rows.forEach((r) => { const k = r.theme + ' ' + r.dev; byTheme[k] = Math.min(byTheme[k] || 99, r.worst); });
  console.log('lowest ratio per run:', JSON.stringify(byTheme));
  require('fs').writeFileSync('./contrast-' + DENSITY + '.json', JSON.stringify(rows, null, 1));
  await b.close();
})();
