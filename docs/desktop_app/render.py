import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

here = Path(__file__).parent
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    pg = b.new_context(viewport={"width": 1600, "height": 1000}).new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    for v in ["welcome", "explorer", "split", "git", "terminal", "claude", "palette", "env"]:
        pg.goto((here / "mock.html").as_uri() + f"?v={v}")
        pg.wait_for_timeout(400)
        pg.screenshot(path=str(out / f"mock-{v}.png"))
        print("saved", v)
    print("errors", errs)
    b.close()
