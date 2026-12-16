// Functional test of the kit's demo page. Needs: npm i playwright axe-core. Usage: KIT_URL=http://127.0.0.1:8810/demo/ node tests/demo-test.js [screenshot-folder]
// Tests the Glass Style Kit demo: visuals in both themes, hover / focus / press, theme toggle, segmented droplet, overlays, phones.
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || './kit-shots';
fs.mkdirSync(OUT, { recursive: true });
const URL = process.env.KIT_URL || 'http://127.0.0.1:8810/demo/';   // serve the kit folder over http first: python3 -m http.server 8810
let pass = 0, fail = 0;
const check = (n, ok, x = '') => { ok ? pass++ : fail++; console.log(ok ? 'PASS' : 'FAIL', n, x); };
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

(async () => {
  const b = await chromium.launch();
  for (const theme of ['dark', 'light']) {
    for (const [dev, o] of [['desktop', { viewport: { width: 1280, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
      const ctx = await b.newContext(o);
      await ctx.addInitScript((t) => { try { localStorage.setItem('gl-theme', t); } catch (e) {} }, theme);
      const p = await ctx.newPage();
      const ext = [], errs = [];
      p.on('request', (r) => { const u = r.url(); if (!/^(data|blob):/.test(u) && !u.startsWith('http://127.0.0.1')) ext.push(u); });
      p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
      await p.goto(URL); await p.waitForTimeout(900);
      const tag = `${theme}-${dev}`;
      check(`${tag}: theme applied`, (await p.evaluate(() => document.documentElement.getAttribute('data-theme'))) === theme);
      await p.screenshot({ path: `${OUT}/${tag}-1-top.png` });
      await p.evaluate(() => document.querySelector('#surfaces').scrollIntoView({ behavior: 'instant' })); await p.waitForTimeout(300);
      await p.screenshot({ path: `${OUT}/${tag}-2-surfaces.png` });
      check(`${tag}: glass is on (backdrop blur + rim on a button, a card and the header)`, await p.evaluate(() => ['.gl-btn', '.gl-card', '.gl-header', '.gl-seg', '.gl-chip'].every((s) => { const cs = getComputedStyle(document.querySelector(s)); return /blur/.test(cs.backdropFilter || cs.webkitBackdropFilter) && cs.boxShadow !== 'none' && cs.backgroundImage.includes('gradient'); })));
      check(`${tag}: no overflow, no external requests, no errors`, (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0 && ext.length === 0 && errs.length === 0, [...ext, ...errs].join(' | '));

      if (dev === 'desktop') {
        // hover lifts and brightens
        await p.evaluate(() => document.querySelector('#controls').scrollIntoView({ behavior: 'instant' })); await p.waitForTimeout(300);
        const btn = p.locator('#controls .gl-btn').first();
        const before = await btn.evaluate((e) => ({ t: getComputedStyle(e).transform, s: getComputedStyle(e).boxShadow }));
        await btn.hover(); await p.waitForTimeout(450);
        const after = await btn.evaluate((e) => ({ t: getComputedStyle(e).transform, s: getComputedStyle(e).boxShadow }));
        check(`${tag}: hover lifts the button by 1 px and changes its rim`, /matrix\(1, 0, 0, 1, 0, -1\)/.test(after.t) && after.s !== before.s && before.t === 'none', JSON.stringify({ before: before.t, after: after.t }));
        await p.screenshot({ path: `${OUT}/${tag}-3-hover.png`, clip: { x: 0, y: 0, width: 1280, height: 520 } });
        await p.mouse.move(2, 2);
        // keyboard focus ring
        await p.keyboard.press('Tab'); for (let i = 0; i < 12; i++) await p.keyboard.press('Tab');
        const ring = await p.evaluate(() => { const e = document.activeElement; const cs = getComputedStyle(e); return { w: cs.outlineWidth, st: cs.outlineStyle, col: cs.outlineColor, cls: e.className }; });
        check(`${tag}: keyboard focus draws a 2 px ring`, ring.st === 'solid' && ring.w === '2px', JSON.stringify(ring));
        // segmented droplet
        const tx0 = await p.evaluate(() => document.querySelector('.gl-seg').style.getPropertyValue('--tx'));
        await p.click('.gl-seg button[data-value="grid"]'); await p.waitForTimeout(700);
        const seg = await p.evaluate(() => ({ tx: document.querySelector('.gl-seg').style.getPropertyValue('--tx'), tw: document.querySelector('.gl-seg').style.getPropertyValue('--tw'), sel: [...document.querySelectorAll('.gl-seg button')].map((x) => x.getAttribute('aria-selected')).join() }));
        check(`${tag}: the droplet moves to the clicked tab`, seg.sel === 'false,true,false' && parseFloat(seg.tx) > parseFloat(tx0) && parseFloat(seg.tw) > 20, JSON.stringify({ tx0, ...seg }));
        await p.focus('.gl-seg button[aria-selected="true"]'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(200);
        check(`${tag}: arrow keys move between tabs`, (await p.evaluate(() => document.querySelector('.gl-seg button[aria-selected="true"]').dataset.value)) === 'list');
        // chip toggles accent
        await p.click('.gl-chip[aria-pressed="false"]'); await p.waitForTimeout(300);
        check(`${tag}: a pressed chip takes the warm accent`, await p.evaluate(() => { const c = [...document.querySelectorAll('.gl-chip[aria-pressed="true"]')].pop(); return /255, (209|196), (102|90)/.test(getComputedStyle(c).backgroundColor); }));
        // overlays
        await p.evaluate(() => document.querySelector('#overlays').scrollIntoView({ behavior: 'instant' })); await p.waitForTimeout(200);
        await p.click('[data-gl-open="#panel"]'); await p.waitForTimeout(800);
        const pan = await p.evaluate(() => { const e = document.getElementById('panel'); const r = e.getBoundingClientRect(); return { open: e.classList.contains('is-open'), inert: e.hasAttribute('inert'), right: Math.round(innerWidth - r.right), w: Math.round(r.width) }; });
        check(`${tag}: the side panel slides in (12 px from the edge, 400 px wide) and is no longer inert`, pan.open && !pan.inert && pan.right === 12 && pan.w === 400, JSON.stringify(pan));
        await p.screenshot({ path: `${OUT}/${tag}-4-panel.png` });
        await p.keyboard.press('Escape'); await p.waitForTimeout(700);
        check(`${tag}: Esc closes the panel and makes it inert again`, await p.evaluate(() => { const e = document.getElementById('panel'); return !e.classList.contains('is-open') && e.hasAttribute('inert'); }));
        await p.click('[data-gl-open="#sheet"]'); await p.waitForTimeout(1100);
        check(`${tag}: the filter drawer opens with the scrim`, await p.evaluate(() => document.getElementById('sheet').classList.contains('is-open') && document.querySelector('.gl-scrim').classList.contains('is-open')));
        await p.screenshot({ path: `${OUT}/${tag}-5-sheet.png` });
        await p.click('#sheet [data-gl-close].gl-btn'); await p.waitForTimeout(700);
        await p.click('[data-gl-open="#pop"]'); await p.waitForTimeout(600);
        check(`${tag}: the popover opens, then closes on an outside click`, await (async () => { const a = await p.evaluate(() => document.getElementById('pop').classList.contains('is-open')); await p.mouse.click(600, 300); await p.waitForTimeout(500); const c = await p.evaluate(() => !document.getElementById('pop').classList.contains('is-open')); return a && c; })());
        // theme toggle cycle
        await p.evaluate(() => scrollTo(0, 0));
        await p.evaluate(() => { localStorage.removeItem('gl-theme'); Glass.setTheme('auto'); });
        const cyc = [];
        for (let i = 0; i < 3; i++) { await p.click('[data-gl-theme-toggle]'); await p.waitForTimeout(200); cyc.push(await p.evaluate(() => document.querySelector('[data-gl-theme-toggle]').dataset.pref + ':' + document.documentElement.getAttribute('data-theme') + ':' + localStorage.getItem('gl-theme'))); }
        check(`${tag}: the theme button cycles auto → light → dark and remembers it`, cyc.length === 3 && /^light:light:light$/.test(cyc[0]) && /^dark:dark:dark$/.test(cyc[1]) && /^auto:(dark|light):null$/.test(cyc[2]), cyc.join(' | '));
        // accessibility (axe, colour contrast excluded: it cannot know what is behind glass)
        await p.addScriptTag({ content: axeSrc });
        const res = await p.evaluate(async () => { const r = await axe.run(document, { rules: { 'color-contrast': { enabled: false } } }); return r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, first: v.nodes[0].html.slice(0, 120) })); });
        check(`${tag}: axe finds no violations (contrast is checked separately)`, res.length === 0, JSON.stringify(res));
      } else {
        // phones: menu and bottom sheets
        await p.evaluate(() => scrollTo(0, 0));
        await p.tap('.gl-menu-toggle'); await p.waitForTimeout(400);
        check(`${tag}: the menu drops down as a glass sheet`, await p.evaluate(() => { const n = document.getElementById('nav'); const r = n.getBoundingClientRect(); return n.hasAttribute('data-open') && r.height > 150 && r.left >= 0 && r.right <= innerWidth && document.querySelector('.gl-menu-toggle').getAttribute('aria-expanded') === 'true'; }));
        await p.screenshot({ path: `${OUT}/${tag}-3-menu.png` });
        await p.tap('#nav a:nth-child(2)'); await p.waitForTimeout(500);
        await p.evaluate(() => document.querySelector('#overlays').scrollIntoView({ behavior: 'instant' })); await p.waitForTimeout(300);
        await p.tap('[data-gl-open="#panel"]'); await p.waitForTimeout(900);
        const pn = await p.evaluate(() => { const r = document.getElementById('panel').getBoundingClientRect(); return { l: Math.round(r.left), rr: Math.round(innerWidth - r.right), b: Math.round(innerHeight - r.bottom), h: Math.round(r.height / innerHeight * 100) }; });
        check(`${tag}: the panel is a bottom sheet (8 px margins, about 62% high)`, pn.l === 8 && pn.rr === 8 && pn.b === 8 && Math.abs(pn.h - 62) <= 2, JSON.stringify(pn));
        await p.screenshot({ path: `${OUT}/${tag}-4-panel.png` });
        await p.evaluate(() => Glass.close(document.getElementById('panel'))); await p.waitForTimeout(800);
        await p.tap('[data-gl-open="#sheet"]'); await p.waitForTimeout(1200);
        await p.screenshot({ path: `${OUT}/${tag}-5-sheet.png` });
        check(`${tag}: the filter sheet springs up from the bottom with a grabber`, await p.evaluate(() => { const s = document.getElementById('sheet'); const r = s.getBoundingClientRect(); return s.classList.contains('is-open') && Math.round(innerHeight - r.bottom) === 8 && getComputedStyle(s, '::before').width === '44px'; }));
      }
      await ctx.close();
    }
  }

  // reduced motion: no transitions left
  { const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' }); const p = await ctx.newPage(); await p.goto(URL); await p.waitForTimeout(500);
    check('reduced motion: transitions are effectively off', await p.evaluate(() => ['.gl-btn', '.gl-seg__thumb', '.gl-cta'].every((s) => parseFloat(getComputedStyle(document.querySelector(s)).transitionDuration) <= 0.001))); await ctx.close(); }

  // the fallback for browsers without backdrop-filter: same CSS with the @supports test turned around
  { const css = fs.readFileSync(require('path').join(__dirname, '..', 'css', 'glass.css'), 'utf8').replace('@supports not ((backdrop-filter', '@supports ((backdrop-filter');
    const ctx = await b.newContext({ viewport: { width: 1000, height: 700 } }); const p = await ctx.newPage();
    await p.route('**/css/glass.css', (r) => r.fulfill({ contentType: 'text/css', body: css }));
    await p.goto(URL); await p.waitForTimeout(400);
    const tint = await p.evaluate(() => getComputedStyle(document.querySelector('.gl-card')).backgroundColor);
    check('fallback without backdrop-filter: sheets become mostly opaque', /rgba\((30, 32, 40, 0\.88|255, 255, 255, 0\.92)\)/.test(tint), tint); await ctx.close(); }

  console.log(`\n${pass} passed, ${fail} failed`); await b.close();
})();
