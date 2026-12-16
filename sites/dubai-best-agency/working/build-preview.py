#!/usr/bin/env python3
"""Build a static preview of the saved page with (or without) dba-overrides.css.

Usage:  python3 -I build-preview.py [--baseline] [--no-glide] [--no-ui] [--glass] [--snap] [-o OUTPUT]

- Reads ../original/<saved page>.html (never modified).
- Strips the site's own <script> tags (they were saved as non-runnable files) and
  modulepreload links, then adds the PREVIEW-ONLY interactive layer
  (preview/preview-data.js + preview/dba-preview-app.js): filters, sort, pagination
  and the details dialog work like the live site, on a snapshot of the live listings.
- Unless --baseline / --no-glide: also adds dba-section-glide.js (copy of
  ../../../shared/section-glide.js) — the smooth section-to-section scrolling — and
  dba-site-ui.js (copy of shared/site-ui.js: scroll-spy, section dots, halo pointer).
- --glass: OPTION B. Adds the Glass Style Kit (shared/glass-style-kit, unchanged: glass/glass.css + glass/glass.js),
  the no-flash theme snippet, dba-glass.css (the skin) and dba-glass.js (theme toggle button) on top of the normal build.
- Re-points asset paths to ../original/... so assets are not duplicated.
- Unless --baseline, links dba-overrides.css (and, with --snap, the experimental
  dba-section-snap.css) as the LAST stylesheets.
"""
import re, sys, pathlib

here = pathlib.Path(__file__).resolve().parent
orig = here.parent / "original"
src = orig / "Dubai Best Agency _ Zenith Group.html"
args = sys.argv[1:]
baseline = "--baseline" in args
out = here / "preview.html"
if "-o" in args:
    out = pathlib.Path(args[args.index("-o") + 1])

h = src.read_text(encoding="utf-8")
h = re.sub(r"<script\b.*?</script>", "", h, flags=re.S)
# The preview app renders the listing cards itself: drop the 4 static cards (and the
# preloads of their photos) so the browser does not request images that are replaced anyway.
h = re.sub(r'<link rel="preload"[^>]*as="image"[^>]*>', lambda m: m.group(0) if ("logo" in m.group(0) or "marina" in m.group(0)) else "", h)
h = re.sub(r'<div class="dba-cards">.*?</div><div class="dba-result-footer">', '<div class="dba-cards"></div><div class="dba-result-footer">', h, count=1, flags=re.S)
shared = here.parents[2] / "shared" / "section-glide.js"
if shared.exists():                      # keep the site copy in sync with the shared source
    (here / "dba-section-glide.js").write_text(shared.read_text(encoding="utf-8"), encoding="utf-8")
ui_src = here.parents[2] / "shared" / "site-ui.js"
if ui_src.exists():
    (here / "dba-site-ui.js").write_text(ui_src.read_text(encoding="utf-8"), encoding="utf-8")
h = re.sub(r'<link[^>]+rel="modulepreload"[^>]*>', "", h)
assets = "./Dubai Best Agency _ Zenith Group_files/"
h = h.replace(assets, "../original/Dubai Best Agency _ Zenith Group_files/" if out.parent == here else str(orig) + "/Dubai Best Agency _ Zenith Group_files/")
if not baseline:
    css = "dba-overrides.css" if out.parent == here else str(here / "dba-overrides.css")
    links = f'<link rel="stylesheet" href="{css}">'
    if "--snap" in args:
        snap = "dba-section-snap.css" if out.parent == here else str(here / "dba-section-snap.css")
        links += f'<link rel="stylesheet" href="{snap}">'
    if "--glass" in args:
        kit = here.parents[2] / "shared" / "glass-style-kit"
        (here / "glass").mkdir(exist_ok=True)
        for f in ("css/glass.css", "js/glass.js"):
            (here / "glass" / pathlib.Path(f).name).write_text((kit / f).read_text(encoding="utf-8"), encoding="utf-8")
        g = lambda n: n if out.parent == here else str(here / n)
        links += f'<link rel="stylesheet" href="{g("glass/glass.css")}"><link rel="stylesheet" href="{g("dba-glass.css")}">'
        snippet = ("<script>(function(){try{var p=localStorage.getItem('gl-theme');var d=p?p==='dark':matchMedia('(prefers-color-scheme: dark)').matches;"
                   "document.documentElement.setAttribute('data-theme',d?'dark':'light')}catch(e){document.documentElement.setAttribute('data-theme','dark')}})();</script>")
        h = h.replace("<head>", "<head>" + snippet, 1)
    h = h.replace("</head>", links + "</head>", 1)
def rel(name):
    return name if out.parent == here else str(here / name)
scripts = f'<script src="{rel("preview/preview-data.js")}"></script><script src="{rel("preview/dba-preview-app.js")}"></script>'
if not baseline and "--no-glide" not in args:
    scripts += f'<script src="{rel("dba-section-glide.js")}"></script>'
if not baseline and "--no-ui" not in args:
    scripts += ('<script>window.SITE_UI={labels:["Home","Properties","Partner offers","Opportunities","About us","Workspace"],'
                'cursorLabels:{".dba-property":"View"},list:{container:".dba-cards",item:".dba-property",pager:".dba-pages button"}};</script>' + f'<script src="{rel("dba-site-ui.js")}"></script>')
if not baseline and "--glass" in args:
    scripts += f'<script src="{rel("glass/glass.js")}" data-gl-manual></script><script src="{rel("dba-glass.js")}"></script>'
h = h.replace("</body>", scripts + "</body>", 1)
out.write_text(h, encoding="utf-8")
print("wrote", out, "(baseline)" if baseline else "(with overrides)")
