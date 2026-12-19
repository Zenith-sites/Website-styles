// Text-contrast audit over glass: photographs the background behind each text (text hidden) and computes the WCAG ratio.
// Glass option (Option B) text-contrast audit: adapted from the kit's tests/contrast-audit.js with this site's selectors.
// Usage: node shared/tools/check-glass-contrast.js <preview-glass.html url>
// Measures real text contrast on the glass demo: the background behind each text is photographed with the text hidden,
// then compared with the text colour (WCAG 2.x ratio). Worst of 9 sample points inside the element's box.
const { chromium } = require('playwright');
const DENSITY = 'clear';
const BASE = process.argv[2] || process.env.KIT_URL;
if (!BASE) { console.error('usage: check-glass-contrast.js <url>'); process.exit(2); }
const URL = BASE + (DENSITY === 'calm' ? (BASE.includes('?') ? '&' : '?') + 'density=calm' : '');
const TARGETS = [
  ['nav link', '.zen-nav nav a:not(.zen-portal)'], ['nav link (active)', '.zen-nav nav a[data-active]'], ['nav CTA', '.zen-nav .zen-portal'],
  ['hero kicker', '.zen-kicker'], ['hero purpose line', '.ui-hero-sub'], ['hero search label', '.ui-hs-f > span'], ['hero search value', '.ui-hs-f select'], ['hero quick pill', '.ui-hs-quick a, .ui-hs-quick button'], ['hero title', '.zen-hero h1'], ['hero CTA', '.zen-explore'],
  ['section title', '.dba-market .dba-section-title h2'], ['section lead (muted)', '.dba-market .dba-section-title p'],
  ['switch selected', '.dba-switch button[aria-pressed="true"]'], ['switch other', '.dba-switch button[aria-pressed="false"]:not(:disabled)'],
  ['filter label', '.dba-filters .dba-field > span:first-child'], ['filter value', '.dba-filters select'],
  ['rank name', '.dba-rank-field .dba-rank-name'], ['chip', '.dba-chips button[aria-pressed="false"]'], ['chip pressed', '.dba-chips button[aria-pressed="true"]'],
  ['pager current', '.dba-pages button[aria-current="page"]'], ['card name', '.dba-property .dba-list-name'], ['card price', '.dba-property .dba-price'],
  ['card meta (muted)', '.dba-property .dba-property-meta'], ['card facts (muted)', '.dba-property .dba-facts'], ['card payment', '.dba-property .dba-payment'],
  ['partner title', '.dba-opportunities h2'], ['partner lead (muted)', '.dba-opportunities .dba-section-title p'], ['empty text', '.dba-empty'],
  ['paths title', '.dba-partners h2'], ['paths lead (muted)', '.dba-partners .dba-section-title p'], ['path card title', '.dba-paths a h3'], ['path card text (muted)', '.dba-paths a p'],
  ['showcase count', '.ui-hshow-head'], ['hero live chip', '.ui-hchip'], ['showcase price', '.ui-hshow-tx strong'], ['showcase name', '.ui-hshow-nm'], ['showcase area (muted)', '.ui-hshow-ar'], ['showcase chip', '.ui-hshow-chips span'],
  ['empty shortcut', '.ui-empty-cta'], ['join primary button', '.dba-paths a:first-child strong'], ['join other link', '.dba-paths a:not(:first-child) strong'],
  ['about title', '.dba-about h2'], ['about text', '.dba-about p'], ['member title', '.dba-member h2'], ['member text (muted)', '.dba-member p'], ['member button', '.dba-member .dba-button'],
];
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };

(async () => {
  const b = await chromium.launch(); const rows = []; let bad = 0;
  for (const theme of ['dark', 'light']) {
    for (const [dev, o] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true }]]) {
      const ctx = await b.newContext(o); await ctx.addInitScript((t) => { try { localStorage.setItem('gl-theme', t); } catch (e) {} }, theme);
      const p = await ctx.newPage(); await p.goto(URL); await p.waitForTimeout(800);
      for (const [name, sel] of TARGETS) {
        if (dev === 'phone' && /^nav/.test(name)) continue;
        const el = p.locator(sel).first(); if (!(await el.count()) || !(await el.isVisible())) continue;
        await el.scrollIntoViewIfNeeded(); await p.evaluate(() => scrollBy(0, -110)); await p.waitForTimeout(700);   // let text-roll / colour transitions settle
        const info = await el.evaluate((e) => {
          // the box of the element's own first piece of text (not of the whole element: it may hold sliders, colour ramps, icons)
          const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
          const n = w.nextNode(); if (!n) return { vis: false };
          const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); const cs = getComputedStyle(n.parentElement);
          const ts = (cs.textShadow.match(/rgba?\([^)]*\)/) || [])[0]; const rolled = /rgba\(0, 0, 0, 0\)|transparent/.test(cs.color) && ts;   // text-roll labels: colour is transparent, the visible glyphs are the first text-shadow
          return { col: rolled ? ts : cs.color, size: parseFloat(cs.fontSize), weight: parseInt(cs.fontWeight, 10), x: r.x, y: r.y, w: r.width, h: r.height, vis: r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight && r.left >= 0 && r.right <= innerWidth };
        });
        if (!info.vis) continue;
        const m = info.col.match(/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/); const fg = [+m[1], +m[2], +m[3]], fa = m[4] === undefined ? 1 : +m[4];
        const clip = { x: Math.max(0, info.x), y: Math.max(0, info.y), width: Math.min(info.w, o.viewport.width - Math.max(0, info.x)), height: Math.min(info.h, o.viewport.height - Math.max(0, info.y)) };
        if (clip.width < 2 || clip.height < 2) continue;
        await p.addStyleTag({ content: '*:not(#__x):not(#__y){transition:none!important;animation:none!important;color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;--roll-a:transparent!important;--roll-b:transparent!important}' });
        const buf = await p.screenshot({ clip });
        await p.evaluate(() => { document.querySelectorAll('style').forEach((s) => { if (s.textContent.startsWith('*:not(#__x)')) s.remove(); }); });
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
