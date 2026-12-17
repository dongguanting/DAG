"""Run python3 checks.py [--snapshot] with Playwright Chromium."""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "index.html"
FIRST = "--snapshot" in sys.argv
if FIRST:
    with (ROOT / "revision-1.html").open("xb") as out:
        out.write(SOURCE.read_bytes())


def verify(frame):
    def click(selector):
        frame.locator(selector).click()

    cards = frame.locator("article")
    assert cards.count() == 18
    click('[data-filter="Warm"]')
    assert cards.count() == 9 and "Vermilion" in cards.first.inner_text()
    assert "Viridian" not in frame.locator("#library").inner_text()
    click('[data-id="0"]')
    assert frame.locator("dialog").is_visible()
    assert "#E54323" in frame.locator("dialog").inner_text()
    click("#save")
    assert frame.locator(".count").inner_text() == "1"
    click('[data-filter="Cool"]')
    assert cards.count() == 9 and "Vermilion" not in frame.locator("#library").inner_text()
    click('[data-view="list"]')
    assert frame.locator(".list article").count() == 9
    click('[data-toggle="3"]')
    click("#palette")
    assert frame.locator("dialog .entry").count() == 2
    assert "Viridian" in frame.locator("dialog").inner_text()
    click('[data-remove="0"]')
    assert frame.locator(".count").inner_text() == "1"
    click("#clear")
    assert frame.locator(".entry").count() == 0
    click(".close")
    click('[data-filter="All"]')
    click('[data-view="grid"]')
    assert cards.count() == 18 and frame.locator(".count").inner_text() == "0"


with sync_playwright() as p:
    browser = p.chromium.launch()
    for width, height in [(1100, 619), (390, 844), (1280, 736)]:
        page = browser.new_page(viewport={"width": width, "height": height}, offline=True,
                                has_touch=width < 500)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda r: errors.append(r.url) if r.url.startswith("http") else None)
        page.set_default_timeout(4000)
        page.goto(SOURCE.as_uri())
        if width == 1100:
            page.set_content('<body style="margin:0"><iframe style="display:block;border:none" '
                             'width="1100" height="619" src="index.html"></iframe>')
        frame = page.frames[-1]
        frame.wait_for_selector("article")
        assert frame.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.screenshot(path=ROOT / f"{'first' if FIRST else 'verified'}-{width}.png")
        verify(frame)
        assert not errors, errors
        print(f"PASS {width}x{height}: family, selection, list, add, remove, clear")
        page.close()
    browser.close()
