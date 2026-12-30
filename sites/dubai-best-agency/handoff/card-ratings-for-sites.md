# Handoff for the Sites session: two ratings on every listing card (planned, not built yet)

Status: design proposals only (artifact "card layout proposals"). Nothing here is in a package yet. Written so you know what is coming and can prepare data/pages. The design session will say when a package that uses it is ready.

## What the design will show on each card (top-right corner, next to each other)
1. **Property rank** — the existing importance ranking (4 categories: Developer brand & profile, View & location, Payment & price, Luxury & furnished; each 1 Considerable / 2 Premium / 3 Excellent). Today it is a pill on the photo; it moves to the card's top-right corner as a summary level (3 steps) with the 4-category breakdown in a popup. Existing "How rankings are calculated" guide stays.
2. **Developer evaluation** — NEW. Score of the developer who built the project, taken from the portal's **Evaluation** section (you know where that data lives). Shown as a star + number (e.g. `4.6`); icons may change (stars / other shapes) — final glyphs are being chosen with the client.

## What we need from the site/portal side (please prepare, details are yours to decide)
- **Per-developer evaluation data** readable by the public site (combined score, max, rank, per-criterion scores). Needs a stable developer key on each listing card (same developer shown on the photo pill today). A developer with no evaluation yet must be representable ("no rating yet" state).
- **Evaluation guide page** (like `/ranking-guide`): explains each criterion and how the score is calculated. The design layer will open it in the same popup mechanism as the ranking guide (`guide` links in `site-ui.js`), so please keep it popup-friendly (no full-page chrome needed) and give us the URL.
- **"Rate this developer" option for visitors:** inside the Evaluation explainer there must be a button that lets a visitor give their own rating and **redirects to the portal** (rating form / login there). We only need the target URL pattern (ideally `…/evaluate?developer=<key>`); the rating itself happens in the portal.
- **Property rank summary level:** please tell us how a single summary level (1–3) per listing should be computed (average of the four categories rounded, or highest category?). The design shows the summary; the four values stay available for the popup.

## What the portal's developer ranking page looks like (seen in the client's screenshot)
Table columns: **Rank** (#1, #2, ties allowed: two developers can both be #3), **Developer** (name + city; the top row also shows "Filtered score · Votes above 80% only"), **Combined score** (e.g. `57 / 60`, with sub-scores such as `True or False · 20 / 20`, `Verification · +5 / 7`), **My vote** (Submitted / In progress / Not started with Edit vote / Continue review / Review developer, plus Vote history and Activity log).
Design decision proposed: the card shows the **portal's own number** (`57/60`, not converted to stars or %), so a visitor who opens the portal sees the same number. The rank (`#1`) and the sub-score breakdown appear only in the popup. "My vote" is personal and never shown on cards.
Please expose per developer: combined score, max (60), rank position (with ties), the sub-scores list with their maxima, and a flag when the score is the "filtered" variant. Also note the developer **name differs** between the portal ("Zenith Venture Real Estate Development") and the card photo pill ("Zenith Ventures"): we need a stable developer key, not name matching.

## Hooks the design layer will rely on (proposal, adjust freely)
- A data attribute or JSON per card for the developer key and evaluation, e.g. `data-developer-key`, `data-developer-score="57"`, `data-developer-score-max="60"`, `data-developer-rank="1"`; absent = "no rating yet".
- A rating-guide URL and a rate-this-developer URL pattern exposed in the page config (the design session reads them from `window.SITE_UI` config, `dba-site-config.js`).

## Not decided yet (client is choosing)
Which of three card layouts/directions, which icon set, and the scale (5 stars with one decimal vs 3 levels). Do not build UI for this yet; only prepare data and pages.

---

## Final contract (implemented in design package 1.19.0)

The card UI is live in `site-ui.js`. It reads these attributes from each listing card (the `.dba-property` element, same element that carries the importance pill):

| Attribute | Example | Notes |
|---|---|---|
| `data-developer-score` | `57` | Required. Without it the developer chip is simply not rendered. |
| `data-developer-score-max` | `60` | Optional, default `60` (`intro.deck.rating.max`). |
| `data-developer-rank` | `1` | Optional. Shown as the `#1` badge only with `rating.style: 'rank'` (not default) and "#1 among developers" in the popup. Ties are fine. |
| `data-developer-score-filtered` | `true` | Optional. Adds "Filtered score · votes above 80% only" to the popup. |
| `data-developer-criteria` | `[["True or False",20,20],["Verification",5,7]]` | Optional JSON `[label, value, max]`. Drawn as bars in the popup. |
| `data-developer-key` | `zenith-venture-real-estate-development` | Optional but needed for the Rate URL (`{key}` placeholder). |

Property rank needs nothing new: it is read from the existing `.dba-importance` rows (4 categories, 1-3 flowers). Summary level = rounded average of the four (`rating.summary: 'avg'`; `'max'` also supported).

Config (`window.SITE_UI.intro.deck`):

```js
view: 'large',            // first-visit default = 2x3 large cards
card2: true,              // false = old card layout (price first)
rating: {
  style: 'score',         // 'score' (star + 57/60, default)  |  'rank' (+ #1 badge)  |  'ring'
  max: 60,
  summary: 'avg',
  guideUrl: '/evaluation-guide',  // PLACEHOLDER: the Evaluation guide page does not exist yet, Sites please create it. Empty = link hidden
  rateUrl: '/visit'               // PLACEHOLDER (portal entry). Vote button; use e.g. '/developers/{key}/vote' once it exists. Empty = button hidden
}
```

Preview-only demo data lives in `working/preview/dba-preview-app.js` and is not shipped.

### Empty state (1.19.1)
A card whose developer is known but has no `data-developer-score` shows a quiet "No rating yet" chip (click: "not evaluated yet" + the Rate button when `rateUrl` is set). To hide it instead: `intro.deck.rating.empty: 'hide'`.

### Developer dialog (1.19.5)
The developer dialog now ends with the same two exits as the property one: a **Vote** button (`rateUrl`) and a **How evaluation is calculated** link (`guideUrl`). Both currently point at placeholders (`/visit`, `/evaluation-guide`): please provide the real pages / URL pattern.

### Criteria shown in the developer dialog (1.19.6)
Seen in the portal's "Review developer" form, so `data-developer-criteria` should carry exactly these, in this order, as `[label, points, max]`:
`["Quality & amenities",10,10]`, `["Developer record",15,15]`, `["Post-handover services",7,8]`, `["Project & certificate verification",5,7]`, `["True or False",20,20]` (max sums to 60). The dialog draws whatever is sent.

Card prices: no decimals on the card (`priceRound`), Dirham sign instead of "AED" (`dirham`; a stand-in SVG until the official file is dropped into `--ui-dirham`).

### Map panel is sticky (1.19.7)
No markup or data needed: when the map opens beside a long list (>= 701px) the panel is `position: sticky` under the header, so only the card column scrolls. The header is found with `list.header` from the config (`.zen-nav`), falling back to `header`.

### List view + map (1.19.8)
No markup/data needed. In the list view (>= 921px) opening the map turns the rows into one column of compact cards (deck gets `data-rail="1"` temporarily) with the sticky map beside them; closing it restores the rows. CSS block 59 in `dba-glass.css`; optional `intro.deck.railRowH` (default 150).

### Role bar floats when the visitor already scrolled (1.19.9)
No markup/data needed. If the role cards are due (~5 s after load) while the page is scrolled more than ~35% of the window height, the folded role bar floats in the bottom corner (bounce, a few shakes, speech bubble, x to dismiss) instead of the big overlay opening out of sight. New translation keys `mini.fhint` and `mini.close` (drafts for ar/fa/ru/ur/zh). Windows >= 701px only.

### Tools row no longer jumps (1.19.10)
CSS only (`dba-glass.css` block 61): at >= 1100px the active-filter chips sit between the status tabs and the tools group, so selecting Ready / Off-plan / Rent keeps count, sort, Map and view buttons where they are.

### Card text rhythm (1.19.11)
CSS only (`dba-glass.css` block 62, grid cards >= 921px): title and location form a tight group, facts sit ~2.5x further away, the plan sentence is softer than the title; compact 3x3 location text 11.25 -> 12.5px at 1440x900. No markup or data change.

### "Direct" mark is now a seal (1.19.12)
`dba-site-ui.js` (function `person`) renders a verified-style seal SVG instead of a tick circle; `dba-glass.css` block 63 styles it. No data change: it is still driven by the same `direct` flag; the word "Direct" stays in the tooltip / aria-label (`tr('direct')`).

### Open map: clicking another card moves the map (1.19.13)
`dba-site-ui.js` only (map widget). While the map is open, a click on another listing card moves the map to that card's project instead of opening its details; clicking the card already shown on the map still opens the details. Rating chips, the card Map pin, links and cards without a location behave as before. If Sites has its own click handling for the map selection, remove it: this one runs in the capture phase on `document`.
