#!/usr/bin/env node
/* No-trap check for section snapping.
   Usage: node check-scroll-snap.js <path-or-url of page that already links the snap CSS>
   Scrolls the page down and then up with mouse-wheel notches of 100px (what a
   plain mouse sends) on a desktop and a phone viewport. Fails if the page
   cannot be scrolled to the bottom and back to the top. (Bigger steps hid a
   page that a normal mouse could not scroll: do not raise the step size.)
   It cannot judge how the snapping FEELS on a real trackpad/phone: always try
   it in a real browser too. Needs the `playwright` package. */
const { chromium } = require('playwright');
const target = process.argv[2];
if (!target) { console.error('usage: check-scroll-snap.js <page>'); process.exit(2); }
const url = /^https?:|^file:/.test(target) ? target : 'file://' + require('path').resolve(target);
(async () => {
  const browser = await chromium.launch(); let failed = false;
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
    await page.goto(url); await page.waitForTimeout(300); await page.mouse.move(w / 2, h / 2);
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const y = () => page.evaluate(() => Math.round(scrollY));
    let pos = 0;
    for (let i = 0; i < 90 && pos < max - 1; i++) { await page.mouse.wheel(0, 100); await page.waitForTimeout(350); pos = await y(); }
    const bottom = pos >= max - 1;
    for (let i = 0; i < 120 && pos > 0; i++) { await page.mouse.wheel(0, -100); await page.waitForTimeout(350); pos = await y(); }
    const top = pos <= 0;
    console.log(`${w}px  bottom reachable: ${bottom ? 'yes' : 'NO'}   top reachable: ${top ? 'yes' : 'NO'}`);
    if (!bottom || !top) failed = true;
  }
  await browser.close(); process.exit(failed ? 1 : 0);
})();
