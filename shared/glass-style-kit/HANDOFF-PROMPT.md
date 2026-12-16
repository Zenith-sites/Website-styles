# Prompt for the session that will use the Glass Style Kit

Copy everything below the line into the other session. Put the kit folder (`glass-style-kit/`, or the zip) somewhere that session can read, and tell it where.
Fill in the three bracketed lines at the top.

---

You are building (or restyling) **[SITE NAME / what the site is for]**. Its visual style must be the **Glass Style Kit** that is already designed and tested:
a liquid-glass look with a **dark** and a **light** theme, glass controls, a sliding glass droplet on tabs, gold-glass accents, and specific hover / press / focus behaviour.
The kit is at **[PATH TO glass-style-kit/]**. Do not invent a new look and do not redraw the components: reuse the kit.

**Backdrop for this site (what sits behind the glass):** [for example: a photograph / a map / a gradient mesh / coloured sections — describe it].
**Brand colours and logo, if different from the kit's gold accent:** [or "keep the kit's gold"].

## Do this, in order

1. Read `README.md` in the kit completely, then open `demo/index.html` over http (`python3 -m http.server 8810` in the kit folder) and look at every component in **both themes**
   (round button in the header) and in a phone-sized window. Open `preview/` too.
2. Copy `css/glass.css` and `js/glass.js` into the site unchanged (a vendor folder such as `assets/glass/`). Add the **no-flash theme snippet** from the README to every page's `<head>`
   before the stylesheet. Load `glass.js` with `defer`.
3. Build the pages from the kit's components by copying the markup patterns from `demo/index.html` (class names start with `gl-`). Use `.gl-header` as the floating pill header,
   `.gl-seg` for tabs/views, `.gl-chip` for filters, `.gl-btn` / `.gl-cta` for actions, `.gl-card` for content sheets, `.gl-panel` / `.gl-sheet` / `.gl-popover` for overlays.
4. Re-brand **only through the tokens** in the two `:root` blocks at the top of `glass.css` (accent colours, text colours, radii, font) and the page backdrop (`--gl-page-bg`, or your own image
   behind a transparent page). Do not change the glass recipe (`--gl-tint*`, `--gl-blur*`, `--gl-spec`, `--gl-under`, `--gl-irid`, `--gl-rim*`, `--gl-drop-*`) unless the user asks and you compare both themes side by side afterwards.
5. Put site-specific CSS in a **separate file** loaded after `glass.css`, using your own class names. Do not edit `glass.css` for site needs; if the kit lacks something, add a new `gl-`-style
   component in your own file following the same recipe (reuse the tokens and the shared surface rule), and tell the user.

## Non-negotiable rules (they are what keeps the style intact)

* **Glass needs something colourful or photographic behind it.** Never put it on a flat page colour. Keep roughly 8 or fewer blurred pieces visible at once (`backdrop-filter` is costly). Do not nest glass in glass.
* **Both themes must work on every page.** Check each page in dark and light, desktop and phone.
* **Legibility first.** Body text goes on a glass card (`.gl-card`), not straight on the backdrop. If text must sit on the backdrop use `.gl-on-art`. Use `--gl-text`, not `--gl-muted`, for anything that matters.
  Over busy, bright or photographic backdrops set `<html data-gl-density="calm">` (more opaque glass). **Measure contrast on the real pages** with `tests/contrast-audit.js` (edit its `TARGETS`); aim for WCAG AA (4.5:1,
  3:1 for large text) and fix by using calm density, a darker area of the backdrop, or a card behind the text.
* **Keep the interaction system as it is:** hover lifts 1 px with a brighter rim (only where there is a real hover), press springs, keyboard focus shows the 2 px ring, the active tab is the sliding droplet,
  accent = warm glass fill. No flat opaque buttons, no hard drop shadows, no new hover effects.
* **Accessibility:** keep the roles and `aria-*` used in the demo (`role="tab"` + `aria-selected`, `aria-pressed` on chips, `aria-expanded` set by the script, `aria-current="page"` in the nav), visible focus,
  44 px touch targets on phones, and the reduced-motion / reduced-transparency / high-contrast rules that are already in the CSS.
* **No external requests added by the kit** (system fonts). If the site needs a web font, self-host it.
* The kit is **left-to-right only**. If the site has an RTL language, mirror the physical properties listed under "Known limits" in the README and test it.

## Done means

1. Every page reviewed in dark and light, on a desktop width and a 390 px phone width, with screenshots of each (save them).
2. `tests/demo-test.js` still passes on the kit copy you vendored (proves the CSS/JS were not damaged), and `tests/contrast-audit.js` has been run on the site's own pages with the results reported
   (list anything below AA and say what you did about it).
3. No console errors, no horizontal scrolling at 390 px, no requests to other hosts that you did not intend.
4. A short note to the user: what was built, which kit components were used, any component you had to add yourself, and anything that does not meet AA contrast on the chosen backdrop.

If anything about the site's content, backdrop, brand colours or languages is unclear, ask the user before building, rather than guessing.
