# Glass Style Kit

One stylesheet and one small script that give a website the **liquid-glass look** of the Dubai Market Atlas, in a **dark** and a **light** theme.
No build step, no dependencies, no external requests (system fonts only).

![dark](preview/dark-desktop.webp)
![light](preview/light-desktop.webp)

More previews are in `preview/` (surfaces, side panel, calm density, phone sheets and menu). The living style guide is `demo/index.html`:
serve this folder over http (`python3 -m http.server 8810`) and open `http://127.0.0.1:8810/demo/`. Every component below is on that page, in
both themes (round button in the header), also on a phone-sized window.

## What the style is

Everything that floats is **a sheet of glass**:

1. a nearly clear, tinted body (`--gl-tint`), so what is behind shows through;
2. a **blur with extra saturation** (`--gl-blur`), so the colours behind stay alive;
3. a thin **bright rim** (inset 1 px line, brighter 1.5 px line along the top edge, a bright "floor" along the bottom edge);
4. a **specular streak** across the top-left corner (`--gl-spec`);
5. a faint **pearly rainbow** (`--gl-irid`: orange, blue, gold, green, very low alpha);
6. **cool light gathering under the lower edge** (`--gl-under` plus a blue-ish glow cast below the piece).

Controls lift 1 px on hover and spring back when pressed. The active tab is a **droplet of glass that slides with a little overshoot**.
Accent colour is warm gold, used as a *glass fill* (pressed chips, primary buttons) and as a thin underline, never as a flat opaque block.
The header is a floating rounded pill, not a bar.

## Files

```
css/glass.css        tokens (dark, light), the glass recipe, every component, hover/press/focus, phones, fallbacks   (~380 lines)
js/glass.js          theme (auto/light/dark), sliding droplet, panels/drawers/popovers, mobile menu, pointer light   (~160 lines)
demo/index.html      living style guide with all components
tests/               demo-test.js (functional, both themes, phone) and contrast-audit.js (real contrast over the glass)
preview/             screenshots
HANDOFF-PROMPT.md    text to give to another Claude session that will use this kit on a site
```

## Quick start

1. Copy `css/glass.css` and `js/glass.js` into the site (for example `assets/glass/`).
2. In `<head>`, **before the stylesheet**, add the no-flash theme snippet, then the stylesheet:

```html
<script>
  (function () {
    try { var p = localStorage.getItem('gl-theme'); var d = p ? p === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
          document.documentElement.setAttribute('data-theme', d ? 'dark' : 'light'); }
    catch (e) { document.documentElement.setAttribute('data-theme', 'dark'); }
  })();
</script>
<link rel="stylesheet" href="assets/glass/glass.css">
```

3. `<body class="gl-page">` (gives the colourful stage and the text colour; or put your own picture/map/gradient behind and keep
   the rest). Add `<script src="assets/glass/glass.js" defer></script>` before `</body>`.
4. Build pages from the components below. Copy the markup from `demo/index.html`; the class names start with `gl-`.

**Glass needs something behind it.** On a flat page colour it looks like grey plastic. Use a map, a photograph, a gradient mesh
(`.gl-page` already has one), or colourful sections. Keep the number of blurred pieces visible at once modest (about 8): `backdrop-filter` is costly.
Do not nest glass in glass: the inner piece cannot blur beyond its blurred parent.

## Themes

`html[data-theme="dark|light"]`. `js/glass.js` manages it: a button with `data-gl-theme-toggle` cycles **auto → light → dark**, remembers the choice
(`localStorage["gl-theme"]`, storage failures are handled) and follows the system while on auto. Event `gl:theme` `{pref, theme}`.
API: `Glass.setTheme("auto" | "light" | "dark")`. The button needs the three icons: `<span class="gl-ti gl-ti-auto|gl-ti-light|gl-ti-dark">`.

## Tokens (the only things meant to be edited)

Two `:root` blocks at the top of `glass.css`. Change these to re-brand:

| token | dark | light | used for |
|---|---|---|---|
| `--gl-accent` | `#ffd166` | same | primary fills, underline, focus ring (dark) |
| `--gl-accent-2` | `#ff8a3d` | same | second stop of accent gradients (underline, CTA) |
| `--gl-accent-ink` | `#1a1400` | same | text on accent fills |
| `--gl-accent-text` | `#ffd166` | `#9a6200` | accent used as **text** (eyebrows, tags): darker on light for contrast |
| `--gl-focus` | `#ffd166` | `#0a66d6` | keyboard focus ring |
| `--gl-text` / `--gl-muted` | `#e8f1ff` / `#8ea3c4` | `#1d1d1f` / `#5f6672` | text |
| `--gl-line` | `rgba(159,216,255,.18)` | `rgba(60,60,67,.18)` | hairlines |
| `--gl-font` | Inter, system stack | same | Inter is not bundled; self-host it (OFL) if you want it |
| `--gl-r-pill/ctl/card/sheet` | 99 / 12 / 20 / 26 px | same | radii |
| `--gl-header-h` | 56 px | same | header height (panels and drawers sit below it) |
| `--gl-page-bg`, `--gl-page-ink` | navy + coloured glows | pearl + pastel glows | the `.gl-page` stage |

The **glass recipe** (`--gl-tint*`, `--gl-blur*`, `--gl-spec`, `--gl-under`, `--gl-irid`, `--gl-rim`, `--gl-rim-hover`, `--gl-drop-*`,
`--gl-sheet-text-shadow`, `--gl-header-*`) is what makes it look like this style. The two themes differ in it on purpose: dark = smoked glass with
a bright rim; light = frosted pearl with a thin clear rim and a soft blue glow underneath. Change it only after looking at both themes side by side.

### Density: `clear` (default) and `calm`

`<html data-gl-density="calm">` (or on any container) makes the glass more opaque (dark tint .62, light .62), blurs more (18 px), brightens the
muted text and darkens the accent text. Use **calm over busy, bright or photographic backdrops**, or wherever text must be read. `clear` is the
original Atlas look (it was designed over a dark map). Try both in the demo (the "Calm density" chip or `?density=calm`).

Measured on the demo's deliberately extreme backdrop (big saturated blobs; worst of 9 points behind each text; `tests/contrast-audit.js`):

| | dark theme | light theme |
|---|---|---|
| clear | 23 of 39 glass texts reach WCAG AA, lowest 1.1:1 | 31 of 39, lowest 1.9:1 |
| calm | 34 of 39, lowest 3.4:1 | 39 of 39, lowest 5.1:1 |

The texts that stay low are small muted/accent texts and the selected tab over a bright blob. Rules that follow: put body text on a card (`.gl-card`)
and not straight on the art; if text must sit on art use `.gl-on-art` (adds the halo) over a calm area; use `--gl-text`, not `--gl-muted`, for anything
that matters; **always measure on your real backdrop**.

## Components

| class | what | states / notes |
|---|---|---|
| `.gl-header` `.gl-brand` `.gl-logo` `.gl-nav` `.gl-nav__cta` `.gl-header__tools` `.gl-menu-toggle` | floating pill header | nav link: underline draws from the centre on hover, `aria-current="page"` keeps it; `.gl-nav__cta` is the gold pill with a light streak that sweeps on hover; logo spins 180° on brand hover; on phones the nav becomes a dropdown sheet (`.gl-menu-toggle`, `data-open`). Add `.gl-main-offset` to the first content block (clears the fixed header) |
| `.gl-theme-toggle` | round theme button | `data-gl-theme-toggle`; the icon turns |
| `.gl-seg` + `.gl-seg__thumb` | segmented control / tabs | `data-gl-seg`, buttons with `role="tab"` and `aria-selected`; arrow keys, Home/End; event `gl:seg` |
| `.gl-chip` | toggle pill | `aria-pressed="true"` = warm accent glass |
| `.gl-btn` (`--primary`, `--sm`, `--icon`, `--block`) | buttons | `disabled`, `aria-pressed` |
| `.gl-cta` | big call to action | gold fill sweeps in from the left, light follows the pointer, arrow slides out |
| `.gl-field` | label + native `<select>` in a glass wrapper | |
| `.gl-label` `.gl-range` | labelled slider | cross-browser thumb and track |
| `.gl-row` `.gl-switch` | iOS switch row | the knob stretches while pressed |
| `.gl-card` `.gl-eyebrow` `.gl-title` `.gl-tagline` `.gl-h3` `.gl-stats` `.gl-stat` `.gl-tags` `.gl-actions` | content sheet | large sheets let more through and use a text halo |
| `.gl-legend` `.gl-ramp` | key with a colour ramp | |
| `.gl-linkcard` `.gl-go` | link card | lifts 4 px, gold edge grows down the left, arrow slides |
| `.gl-panel` | side panel (bottom sheet on phones, 62 % high) | `data-gl-open="#id"`, `.is-open` |
| `.gl-sheet` `.gl-sheet__head` | filter drawer: slides in, contents rise one after another; bottom sheet with grabber on phones | scrim added automatically |
| `.gl-popover` in `.gl-popover-wrap` | popover under a button (`.gl-popover-wrap--end` opens to the left) | closed = `display:none` (an invisible absolute box would widen the page on phones) |
| `.gl-on-art` | text straight on the backdrop | colour + halo |

Open / close: `data-gl-open="#id"` on a button, `data-gl-close` inside, **Esc**, click outside (popover, panel). Focus moves in and returns; closed
panels are `inert`. Events `gl:open` / `gl:close`. API: `Glass.open(el)`, `Glass.close(el)`, `Glass.init(root)` for content added later.

## Hover, press, focus (the interaction system)

| | |
|---|---|
| hover (only where `(hover: hover)`, so nothing sticks after a tap) | button, chip, toggle: `translateY(-1px)` + brighter rim + stronger underglow (`--gl-rim-hover`); accent pieces add a warm glow; tab text brightens; nav underline draws; link card lifts 4 px; CTA fills gold and shows the arrow; switch rows get a soft fill |
| pressed (`:active`) | `scale(.96)` then a **spring** back (`--gl-spring`) |
| selected | tabs: the droplet slides (0.55 s, `--gl-drop` overshoot); chips: warm accent glass |
| keyboard focus | `outline: 2px solid var(--gl-focus)`, offset 2 px (gold on dark, blue on light) |
| disabled | 45 % opacity, no pointer events |

Motion curves: `--gl-ease` (sheets, 0.5–0.7 s; the curve iOS uses), `--gl-ease-out` (hovers, 0.25–0.35 s), `--gl-spring` (presses), `--gl-drop` (droplet).

## Fallbacks and preferences

* No `backdrop-filter`: bodies become mostly opaque (`@supports not`), so text stays readable.
* `prefers-reduced-transparency: reduce`: opaque bodies, no blur, no text halo.
* `prefers-contrast: more`: a 1 px outline on pieces and stronger lines / muted text.
* `prefers-reduced-motion: reduce`: all transitions and animations are effectively off.
* No JavaScript: the CSS still renders; theme follows the early snippet; only the droplet, overlays and the phone menu need `glass.js`.

## Known limits

* **Left-to-right only.** Physical properties are used in a few places (`margin-left: auto` on the nav, `float: right` on slider values, `left/right` on panels and
  the popover, `translateX` signs). For Arabic/Persian pages, mirror those under `[dir="rtl"]` (or convert them to logical properties) and re-run the demo test.
* The open phone menu is mostly opaque on purpose: a `backdrop-filter` inside the blurred header cannot blur the page behind it.
* Glass legibility depends on the backdrop. See "Density" and measure your own pages (`tests/contrast-audit.js`).
* Browsers: `backdrop-filter` needs Chrome 76+, Safari (with the `-webkit-` prefix, included), Firefox 103+. `@starting-style` (popover entrance) is progressive:
  older browsers show the popover without the entrance animation.

## Tests

```bash
npm i playwright axe-core                       # in any folder; add its node_modules to NODE_PATH if the scripts live elsewhere
python3 -m http.server 8810 &                   # from this folder
node tests/demo-test.js ./shots                 # 42 checks: both themes, desktop + phone, hover/focus/press, droplet, overlays, theme toggle, axe, fallback
node tests/contrast-audit.js clear              # real text contrast over the glass; also: calm. Edit TARGETS for your own selectors.
```

## Provenance

Extracted from the Dubai Market Atlas stylesheet (final "glass v5" layer plus its interaction layer), generalised into `gl-` components and merged
into one theme system. Nothing from the Atlas data, map or brand is included.
