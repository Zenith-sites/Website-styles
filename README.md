# B2B4C — home page (hero)

Static site, no build step. Publish the root of this branch; `index.html` is the entry page.
It must be served over HTTP(S) (ES modules do not run from file://).

## Before going live
- **Portal link:** the "Portal login" button points to `#portal`. Replace it with the real portal URL.
- **Copy:** the three dark panels (Builder, Supplier, Together) are draft text and make claims about the service. They need the owner's approval.

## Files
- `index.html` — page, styles and scene
- `common.js` — small three.js helpers
- `section-glide.js` — smooth section-to-section scrolling (delete its script tag to turn it off)
- `vendor/three.module.min.js` — three.js (MIT, licence alongside)
- `fonts/` — Archivo (OFL, licence alongside)
