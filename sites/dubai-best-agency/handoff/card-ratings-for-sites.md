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
