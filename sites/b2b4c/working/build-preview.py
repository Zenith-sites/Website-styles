#!/usr/bin/env python3
"""Build preview.html (hero + placeholder sections) and sync the release copy."""
import pathlib, shutil

W = pathlib.Path(__file__).resolve().parent
ROOT = W.parents[2]
REL = ROOT / "releases" / "b2b4c"
shutil.copy(ROOT / "shared" / "section-glide.js", W / "b4-section-glide.js")
shutil.copy(ROOT / "shared" / "site-ui.js", W / "b4-site-ui.js")

hero = (W / "hero.html").read_text(encoding="utf-8")
extra = (W / "preview-sections.html").read_text(encoding="utf-8")
body = hero.replace("</main>", extra + "</main>")
page = f"""<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>B2B4C — پیش‌نمایش هیرو</title>
<link rel="stylesheet" href="b4-hero.css">
<style>
.p-next{{min-height:calc(100svh - var(--b4-header-h));display:flex;flex-direction:column;justify-content:center;gap:24px;padding:40px max(var(--b4-pad),calc((100% - var(--b4-max))/2));background:var(--b4-ink);color:var(--b4-paper)}}
.p-next h2{{margin:0;font-size:clamp(32px,5vw,72px);line-height:1.3}}
.p-next ol{{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:24px}}
.p-next li{{border-top:1px solid #ffffff40;padding-top:16px;line-height:1.9}}
.p-next li b{{display:block;font:900 56px/1.2 var(--b4-en);color:#9aa8ff;text-align:right}}
.p-note{{margin:0;font-size:12px;opacity:.6}}
.p-contact{{background:var(--b4-blue);color:#fff}}
</style>
</head>
<body>
<div class="b4">
{body}</div>
<script src="b4-hero.js"></script>
<script src="b4-site-config.js"></script>
<script src="b4-site-ui.js"></script>
<script>if (location.hash === "#noglide") window.SECTION_GLIDE = {{ selector: "#none" }};</script>
<script src="b4-section-glide.js"></script>
</body>
</html>
"""
(W / "preview.html").write_text(page, encoding="utf-8")

(REL / "fonts").mkdir(parents=True, exist_ok=True)
for name in ["hero.html", "b4-hero.css", "b4-hero.js", "b4-site-config.js", "b4-site-ui.js", "b4-section-glide.js"]:
    shutil.copy(W / name, REL / name)
for f in (W / "fonts").iterdir():
    shutil.copy(f, REL / "fonts" / f.name)
print("built", W / "preview.html")
