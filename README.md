# B2B4C — home page (hero)

**This branch (`b2b4c-hero`) is the one and only version of the B2B4C site to publish.**
Publish the files at the root of this branch exactly as they are. Do not use any other branch, folder or earlier concept from this repository, and do not redesign, rebuild or add files.

Static site, no build step; `index.html` is the entry page.
It must be served over HTTP(S) (ES modules do not run from file://).

## Before going live
- **Portal link:** the "Portal login" button points to `#portal`. Replace it with the real portal URL.
- **Copy:** the chapter lines and the three dark panels (Connection, Collaboration, Construction) are draft text and make claims about the service. They need the owner's approval.

## Files
- `index.html` — page, styles and scene
- `common.js` — small three.js helpers
- `section-glide.js` — smooth section-to-section scrolling (delete its script tag to turn it off)
- `vendor/three.module.min.js` — three.js (MIT, licence alongside)
- `fonts/` — Archivo (OFL, licence alongside)
