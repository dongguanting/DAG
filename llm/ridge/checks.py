"""Offline functional checks. Run python3 checks.py [--snapshot]."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "index.html"
FIRST = "--snapshot" in sys.argv
if FIRST:
    with (ROOT / "revision-1.html").open("xb") as out:
        out.write(SOURCE.read_bytes())


def verify(f):
    def text(selector):
        return f.locator(selector).text_content()

    def scene():
        return f.locator("#scene").evaluate(
            "c=>Array.from(c.getContext('2d').getImageData(1500,350,1,1).data)")

    original = scene()
    assert text("h1") == "Kestrel Ridge"
    assert text("#distance") == "12.8 km" and text("#ascent") == "860 m"
    f.locator('[data-unit="mi"]').click()
    assert text("#distance") == "8.0 mi" and text("#ascent") == "2,822 ft"
    assert scene() == original
    f.locator(".route").nth(1).click()
    assert text("h1") == "Lumen Lake" and scene() != original
    assert text("#distance") == "4.0 mi" and text("#ascent") == "787 ft"
    assert text("#time") == "2h 10m"
    assert "4.0 mi" in text('.route[aria-pressed="true"]')
    f.locator("#notes").click()
    assert f.locator("dialog").is_visible() and "Alder Mill" in text("dialog")
    f.locator("dialog button").click()
    f.locator('.route').last.click()
    assert text("h1") == "Ember Pass" and text("#distance") == "11.6 mi"
    f.locator('[data-unit="km"]').click()
    assert text("#ascent") == "1340 m" and text("#distance") == "18.6 km"
    f.locator(".route").first.click()
    assert scene() == original and text("#distance") == "12.8 km"


with sync_playwright() as p:
    browser = p.chromium.launch()
    for width, height in [(1100, 619), (390, 844), (1280, 736)]:
        page = browser.new_page(viewport={"width": width, "height": height},
                                offline=True, has_touch=width < 500)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda r: errors.append(r.url) if r.url.startswith("http") else None)
        page.set_default_timeout(5000)
        page.goto(SOURCE.as_uri())
        if width == 1100:
            page.set_content('<body style="margin:0"><iframe style="display:block;border:none" '
                             'width="1100" height="619" src="index.html"></iframe>')
        frame = page.frames[-1]
        frame.wait_for_selector(".route")
        assert frame.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.screenshot(path=ROOT / f"{'first' if FIRST else 'verified'}-{width}.png")
        verify(frame)
        assert not errors, errors
        print(f"PASS {width}x{height}: 3 scenes, notes, distance, ascent, return")
        page.close()
    browser.close()
