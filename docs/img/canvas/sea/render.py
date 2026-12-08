"""render.py <sea.html or file:// url with a query> <out.webp|png> [quality] — draw the page's canvas (#c) and save it.
CHROME=<path> picks a browser other than Playwright's own."""
import base64
import os
import sys

from playwright.sync_api import sync_playwright

CHROME = os.environ.get("CHROME")
src, out = sys.argv[1], sys.argv[2]
q = float(sys.argv[3]) if len(sys.argv) > 3 else .9
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--allow-file-access-from-files"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    pg.goto(src if "?" in src and src.startswith("file") else "file://" + src)
    pg.wait_for_function("document.title === 'done'", timeout=180000)
    kind = "image/webp" if out.endswith(".webp") else "image/png"
    data = pg.evaluate(f"document.getElementById('c').toDataURL('{kind}', {q})")
    open(out, "wb").write(base64.b64decode(data.split(",", 1)[1]))
    b.close()
