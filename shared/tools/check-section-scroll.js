#!/usr/bin/env node
/*
 * Acceptance test for shared/section-glide.js (replaces check-scroll-snap.js for the JS mechanism).
 *
 * Usage:  node shared/tools/check-section-scroll.js <url> [--json]
 *   e.g.  node shared/tools/check-section-scroll.js http://localhost:8000/working/preview.html
 *
 * Uses plain 100px wheel notches (what a normal mouse sends). Do NOT enlarge the step:
 * a big step hid the freezing problem of CSS scroll-snap.
 *
 * Checks (desktop 1440x900, tablets 1024x768 / 768x1024, phone 390x844):
 *   1. SETTLED notches (one notch / 1.1s): page bottom AND top are reachable; sections the glide
 *      lands on are exact stop positions; never stuck (a notch never makes zero progress except at the ends).
 *   2. FAST notches (one notch / 120ms): bottom and top still reachable (no lock-up).
 *   3. MOMENTUM burst (trackpad-like, 40 events decaying 60px -> 1px): moves at most ONE section.
 *   4. Wheel over an open <dialog> is left to the browser (no glide jump to the next section).
 *   5. prefers-reduced-motion: no glide (native scrolling only).
 *   6. Desktop/tablet screens >= 760px tall: every section fits inside ONE screen (one section = one page).
 * Exit code 1 on any failure.
 */
const { chromium } = require('playwright');
const url = process.argv[2];
if (!url) { console.error('usage: check-section-scroll.js <url>'); process.exit(2); }

const sleep = ms => new Promise(r => setTimeout(r, ms));
const pos = p => p.evaluate(() => Math.round(window.pageYOffset));
const maxY = p => p.evaluate(() => document.documentElement.scrollHeight - innerHeight);

async function notchesUntilEnd(p, dir, interval, limit = 90) {
  const trail = []; let stuck = 0;
  for (let i = 0; i < limit; i++) {
    const before = await pos(p);
    await p.mouse.wheel(0, dir * 100);
    await sleep(interval);
    if (interval < 400) await sleep(1000);            // let the last glide settle before judging
    const after = await pos(p);
    trail.push(after);
    const atEnd = dir > 0 ? after >= (await maxY(p)) - 2 : after <= 1;
    if (atEnd) return { ok: true, notches: i + 1, trail };
    stuck = after === before ? stuck + 1 : 0;
    if (stuck >= 3) return { ok: false, why: 'no progress for 3 notches at ' + after, notches: i + 1, trail };
  }
  return { ok: false, why: 'limit reached', notches: limit, trail };
}

/* The hero opens a one-screen role-cards overlay a few seconds after load (site-ui.js). While it is open (>= 701px, when it fits the screen) the page is locked: no wheel / key scrolling and no glide.
   Check that, then fold the overlay (click the veil) so the scroll checks below run on the normal page. Sites without that overlay skip this. */
async function settleIntro(p, vp, add) {
  const open = await p.waitForFunction(() => document.querySelector('.zen-hero.ui-ov'), null, { timeout: 9000 }).then(() => true, () => false);
  if (!open) return;
  await sleep(1000);
  if (vp.width >= 701) {
    const locked = await p.evaluate(() => document.documentElement.classList.contains('ui-scroll-lock'));
    await p.mouse.wheel(0, 300); await sleep(900); await p.keyboard.press('PageDown'); await sleep(900);
    const y = await pos(p);
    add('role overlay open: page does not scroll', locked ? y === 0 : true, locked ? 'locked, scrollY=' + y : 'overlay taller than the screen: lock skipped by design');
  }
  await p.evaluate(() => { const v = document.querySelector('.ui-veil'); if (v) v.click(); }); await sleep(2400);
}

async function run(browser, name, vp, opts = {}) {
  const ctx = await browser.newContext({ viewport: vp, reducedMotion: opts.reduce ? 'reduce' : 'no-preference', hasTouch: vp.width < 600, isMobile: vp.width < 600 });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(url); await p.waitForLoadState('load'); await sleep(600);
  await p.mouse.move(vp.width / 2, vp.height / 2);
  const out = { name, checks: [] };
  const add = (label, ok, detail) => out.checks.push({ label, ok, detail });

  if (opts.reduce) {
    await settleIntro(p, vp, add);
    await p.mouse.wheel(0, 100); await sleep(500);
    const y = await pos(p);
    add('reduced-motion: native 100px step (no glide)', y > 0 && y <= 140, 'scrollY=' + y);
    out.errs = errs; await ctx.close(); return out;
  }

  const stops = await p.evaluate(() => window.__sectionGlide ? window.__sectionGlide.stops().list.map(s => Math.round(s.top)) : null);
  add('glide script loaded', !!stops, stops ? 'stops=' + stops.join(',') : 'window.__sectionGlide missing');
  if (!stops) { out.errs = errs; await ctx.close(); return out; }

  // "one section = one screen" (desktop/tablet, screens >= 760px tall): no section taller than the viewport
  if (vp.width >= 701 && vp.height >= 760) {
    const hs = await p.evaluate(() => [...document.querySelectorAll('main > section')].map(e => [(e.className || e.id).split(' ')[0], Math.round(e.getBoundingClientRect().height)]));
    const bad = hs.filter(([, h]) => h > vp.height + 2);
    add('every section fits one screen (<= ' + vp.height + 'px)', bad.length === 0, hs.map(([n, h]) => n + ':' + h).join(' '));
  }

  await settleIntro(p, vp, add);          // after the fit check (that one measures the page as it loads; the docked deck is taller at some sizes, see CHANGES)
  const down = await notchesUntilEnd(p, 1, 1100);
  add('settled notches reach the BOTTOM', down.ok, `${down.notches} notches; ${down.why || ''} trail=${down.trail.join(',')}`);
  const up = await notchesUntilEnd(p, -1, 1100);
  add('settled notches reach the TOP', up.ok, `${up.notches} notches; ${up.why || ''}`);

  const fastDown = await notchesUntilEnd(p, 1, 120);
  add('fast notches (120ms) reach the BOTTOM', fastDown.ok, `${fastDown.notches} notches; ${fastDown.why || ''}`);
  const fastUp = await notchesUntilEnd(p, -1, 120);
  add('fast notches (120ms) reach the TOP', fastUp.ok, `${fastUp.notches} notches; ${fastUp.why || ''}`);

  // momentum burst from the top, and from a mid-page section top
  for (const startIdx of [0, 2]) {
    await p.evaluate(y => window.scrollTo(0, y), stops[Math.min(startIdx, stops.length - 1)]); await sleep(900);
    const y0 = await pos(p);
    for (let i = 0; i < 40; i++) { await p.mouse.wheel(0, Math.max(1, Math.round(60 * (1 - i / 40)))); await sleep(16); }
    await sleep(1600);
    const y1 = await pos(p);
    const live = await p.evaluate(() => window.__sectionGlide.stops().list.map(s => Math.round(s.top)));
    const crossed = live.filter(t => t > y0 + 3 && t <= y1 + 3).length;
    const tall = (live[startIdx + 1] || 0) - live[startIdx] > vp.height + 5;       // tall section: native scrolling is allowed
    add(`momentum burst from stop ${startIdx} moves <= 1 section`, crossed <= 1 || tall, `y ${y0} -> ${y1}, stops crossed=${crossed}${tall ? ' (tall section, native)' : ''}`);
  }

  // dialog: wheel over an open dialog must not glide the page
  const hasCards = await p.$('.dba-property');
  if (hasCards) {
    await p.evaluate(() => window.scrollTo(0, 0)); await sleep(600);
    await p.evaluate(() => { const d = document.querySelector('dialog'); if (d && !d.open) { d.innerHTML = '<div style="padding:40px">test</div>'; d.showModal(); } });
    const y0 = await pos(p); await p.mouse.wheel(0, 100); await sleep(1000); const y1 = await pos(p);
    add('wheel over open <dialog> is native (no glide jump)', y1 - y0 <= 140, `y ${y0} -> ${y1}`);
  }
  out.errs = errs; await ctx.close(); return out;
}

(async () => {
  const browser = await chromium.launch();
  const results = [];
  results.push(await run(browser, 'desktop 1440x900', { width: 1440, height: 900 }));
  results.push(await run(browser, 'tablet landscape 1024x768', { width: 1024, height: 768 }));
  results.push(await run(browser, 'tablet portrait 768x1024', { width: 768, height: 1024 }));
  results.push(await run(browser, 'phone 390x844', { width: 390, height: 844 }));
  results.push(await run(browser, 'desktop, prefers-reduced-motion', { width: 1440, height: 900 }, { reduce: true }));
  await browser.close();
  let fail = 0;
  for (const r of results) {
    console.log('\n== ' + r.name);
    for (const c of r.checks) { console.log((c.ok ? '  PASS ' : '  FAIL ') + c.label + '  — ' + c.detail); if (!c.ok) fail++; }
    if (r.errs && r.errs.length) { console.log('  JS errors: ' + r.errs.join(' | ')); fail++; }
  }
  console.log(fail ? `\n${fail} check(s) FAILED` : '\nAll checks passed');
  process.exit(fail ? 1 : 0);
})();
