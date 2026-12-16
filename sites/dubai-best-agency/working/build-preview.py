#!/usr/bin/env python3
"""Build a static preview of the saved page with (or without) dba-overrides.css.

Usage:  python3 -I build-preview.py [--baseline] [--snap] [-o OUTPUT]

- Reads ../original/<saved page>.html (never modified).
- Strips <script> tags and modulepreload links (static visual preview only).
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
h = re.sub(r'<link[^>]+rel="modulepreload"[^>]*>', "", h)
assets = "./Dubai Best Agency _ Zenith Group_files/"
h = h.replace(assets, "../original/Dubai Best Agency _ Zenith Group_files/" if out.parent == here else str(orig) + "/Dubai Best Agency _ Zenith Group_files/")
if not baseline:
    css = "dba-overrides.css" if out.parent == here else str(here / "dba-overrides.css")
    links = f'<link rel="stylesheet" href="{css}">'
    if "--snap" in args:
        snap = "dba-section-snap.css" if out.parent == here else str(here / "dba-section-snap.css")
        links += f'<link rel="stylesheet" href="{snap}">'
    h = h.replace("</head>", links + "</head>", 1)
out.write_text(h, encoding="utf-8")
print("wrote", out, "(baseline)" if baseline else "(with overrides)")
