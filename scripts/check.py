"""Static checks: every local asset, #anchor and SVG icon the page points to must exist."""
import json, pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
html, css, js = ((root / f).read_text() for f in ("index.html", "style.css", "main.js"))
config = json.loads((root / "vercel.json").read_text())
errors = []
for ref in sorted(set(re.findall(r"assets/[\w./-]+\.\w+", html + css + js))):
    if not (root / ref).is_file():
        errors.append(f"missing file: {ref}")
ids = re.findall(r'\bid="([^"]+)"', html)
errors += [f"duplicate id: {i}" for i in sorted({i for i in ids if ids.count(i) > 1})]
targets = set(re.findall(r'href="#([^"]+)"', html)) | {r["destination"][2:] for r in config["redirects"] if r["destination"].startswith("/#")}
errors += [f"broken anchor: #{t}" for t in sorted(targets - set(ids))]
print("\n".join(errors) or f"ok: {len(targets)} anchors, {len(ids)} ids")
sys.exit(bool(errors))
