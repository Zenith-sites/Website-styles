# Pages that do NOT have the new design yet (for the Sites session and the design owner)

**Status (package 1.8.0):** only the **home page** (`app/page.tsx`, root class `zen-landing dba-home`) carries the approved theme (Option B glass, sticky pill header,
light/dark toggle, role chooser, hero search ...). Every other page still renders with the site's old styles. The design CSS/JS is scoped to `.dba-home` on
purpose, so it does not leak, and **it must not simply be switched on for other pages by adding the class `dba-home`**: its selectors assume the home page's markup
(`.zen-nav`, `.dba-market`, `.zen-hero`, ...), so on a different page you would get half-applied, broken layouts.

## What to tell the Sites session
1. **Do not "apply the theme everywhere" in one step.** Ask the design owner for one package per page group (same process as the home page: override CSS, reviewed in the
   artifact, then a package with `MANIFEST.json` + `verify.mjs`). Until a page has its own package it stays as is.
2. **Shared pieces to reuse (don't rebuild):** the design tokens in `dba-overrides.css` (`--dba-ink`, `--dba-navy`, `--dba-gold`, `--dba-gold-deep`, fonts) and the glass kit
   (`option-b-glass/glass/glass.css`, tokens `--gl-*`, light/dark through `html[data-theme]`), the theme toggle (`option-b-glass/dba-glass.js` + `glass/glass.js`,
   preference remembered by the kit), the sticky header pattern, `dba-site-ui.js` widgets that apply (dialogs, text-roll hover is pure CSS).
3. **Keep navigation consistent while pages are migrated:** the new header is the home page's `.zen-nav`; on old pages the old header stays until their package lands.
   Links from the new home (hero chooser, "Join us", footer) go to these pages, so migrate them first.

## Pages and suggested order (from `app/**/page.tsx`)
| # | Page | Why this order |
|---|---|---|
| 1 | `/firms/register` (and `?type=Real estate firm` / `?type=Developer`) | the hero chooser and the "Join the network" cards send agencies and developers straight here: the first screen after the click |
| 2 | `/join`, `/join/freelancer` | "Join us" nav item and the freelancer card/chooser entry |
| 3 | `/visit`, `/login`, `/welcome` | "Enter portal" and the sign-in flow: every returning user sees them |
| 4 | `/apply`, `/browse`, `/firms` (listing pages), `/workspace` | public/semi-public application and browsing screens |
| 5 | `/account`, `/registration-requests`, `/lead-connections`, `/lead-hub-connect`, `/lead-hub-receive`, `/unit-offer-letter`, `/business-offer`, `/ranking-guide` | internal / document-like pages: ask the owner whether they should get the full theme or only the shared header + tokens |

(`/api/*` are not pages.)

## For each page group the design owner will
- audit it on 1440 / 1024 / 768 / 390 / 360 like the home page (overflow, tap targets, focus states, contrast, empty/error states),
- build the override CSS scoped to that page's root class (a new class such as `dba-register`, never `dba-home`),
- test it on the live site with route-intercepted files before handing over the package.

If something has to change in markup (e.g. a separate class for a dialog photo, a shared header component), it is listed in that package's INTEGRATION.md with the cost.
