#!/usr/bin/env python3
"""Builds two self-contained scripts that put OUR release files onto the LIVE site inside the visitor's own browser
(DevTools console / Sources > Snippets). Nothing is deployed and nothing on the server changes: reload the page and it is gone.

  python3 shared/tools/make-live-inject.py dubai-best-agency dba

Output (releases/<site>/live-test/):  inject-A.js  (option A)   inject-B-glass.js  (option B, includes the night photo as a data URI)

Why blob: URLs with a #name fragment: the guide popup copies our stylesheets into its iframe by matching the href (see guide.frame.styles in
the site config); a blob URL ending in #dba-overrides.css matches and is same-origin, so the framed page gets the theme too.
"""
import base64, json, pathlib, sys

site, prefix = sys.argv[1], sys.argv[2]
root = pathlib.Path(__file__).resolve().parents[2]
rel = root / 'releases' / site
out = rel / 'live-test'
out.mkdir(exist_ok=True)


def read(p):
    return (rel / p).read_text(encoding='utf8')


css_a = [(f'{prefix}-overrides.css', read(f'{prefix}-overrides.css'))]
css_b = css_a + [('glass.css', read('option-b-glass/glass/glass.css')), (f'{prefix}-glass.css', read(f'option-b-glass/{prefix}-glass.css'))]
js_a = [read(f'{prefix}-section-glide.js'), read(f'{prefix}-site-config.js'), read(f'{prefix}-site-ui.js')]
js_b_extra = [read('option-b-glass/glass/glass.js')]
glass_js = read(f'option-b-glass/{prefix}-glass.js')
night = rel / 'option-b-glass' / 'marina-night.webp'

HEAD = """/* LIVE TEST ONLY - %s. Paste into the DevTools console (or run it from Sources > Snippets) on the live site.
   It adds our files to THIS tab only; reload the page to remove everything. Nothing on the server is changed. */
(function () {
  'use strict';
  if (window.__liveTestLoaded) { console.warn('Already loaded - reload the page first.'); return; }
  window.__liveTestLoaded = true;
  function css(name, text) {
    var l = document.createElement('link'); l.rel = 'stylesheet';
    l.href = URL.createObjectURL(new Blob([text], { type: 'text/css' })) + '#' + name; document.head.appendChild(l);
  }
  function js(text) { var s = document.createElement('script'); s.textContent = text; document.body.appendChild(s); s.remove(); }
"""


def build(label, css_list, js_list, tail=''):
    parts = [HEAD % label]
    for name, text in css_list:
        parts.append('  css(%s, %s);\n' % (json.dumps(name), json.dumps(text)))
    for text in js_list:
        parts.append('  js(%s);\n' % json.dumps(text))
    parts.append(tail)
    parts.append('  console.log("Live test loaded: %s");\n})();\n' % label)
    return ''.join(parts)


(out / 'inject-A.js').write_text(build('option A', css_a, js_a), encoding='utf8')
tail = ''
if night.exists():
    data = 'data:image/webp;base64,' + base64.b64encode(night.read_bytes()).decode()
    tail += '  window.DBA_NIGHT_IMG = %s;\n' % json.dumps(data)
tail += '  js(%s);\n' % json.dumps(glass_js)
# glass.js (the kit) must run before the site's glass script
b_js = js_a + js_b_extra
(out / 'inject-B-glass.js').write_text(build('option B (glass)', css_b, b_js, tail), encoding='utf8')
for f in sorted(out.iterdir()):
    print(f.name, f.stat().st_size // 1024, 'KB')
