"""Offline checks. Run python3 checks.py [--snapshot] with Playwright Chromium."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "index.html"
FIRST = "--snapshot" in sys.argv
if FIRST:
    with (ROOT / "revision-1.html").open("xb") as out:
        out.write(SOURCE.read_bytes())


def verify(f, page):
    def click(selector):
        f.locator(selector).click()

    def text(selector):
        return f.locator(selector).text_content()

    def sample():
        return f.locator("#art").evaluate(
            "c=>Array.from(c.getContext('2d').getImageData(610,630,1,1).data)")

    initial = sample()
    assert text("h1") == "Dune Vase" and text("#count") == "0"
    click('[aria-label="Terracotta"]')
    assert text("#glaze") == "Terracotta" and sample() != initial
    click('.buy [aria-label="Increase quantity"]')
    assert text("#amount") == "$296"
    click("#add")
    assert text("#subtotal") == "$296" and "Terracotta" in text(".line")
    click('.line [aria-label="Decrease quantity"]')
    assert text("#subtotal") == "$148" and text("#count") == "1"
    click("#close")
    click("#add")
    assert f.locator(".line").count() == 1 and text("#subtotal") == "$296"
    click("#close")
    click('[aria-label="Charcoal"]')
    click("#add")
    assert f.locator(".line").count() == 2 and text("#subtotal") == "$444"
    click("#content .dark")
    click("#next")
    assert text("h1") == "Reed Bottle" and text("#glaze") == "Olive"
    click("#add")
    assert text("#subtotal") == "$556" and text("#count") == "4"
    f.locator(".line .link").last.click()
    assert text("#subtotal") == "$444"
    click("#close")
    click("#previous")
    assert text("h1") == "Dune Vase"
    click("#collection")
    f.locator(".catalog").last.click()
    assert text("h1") == "Cove Bowl" and text("#price") == "$96"
    f.locator("summary").first.click()
    assert f.locator("#dimensions").is_visible()
    if len(page.frames) == 1:
        page.reload()
        click("#bag")
        assert text("#subtotal") == "$444"
        for _ in range(2):
            f.locator(".line .link").first.click()
        assert text("#subtotal") == "$0" and text("#count") == "0"


with sync_playwright() as p:
    browser = p.chromium.launch()
    for width, height in [(1100, 619), (390, 844), (1280, 736)]:
        page = browser.new_page(viewport={"width": width, "height": height},
                                offline=True, has_touch=width < 500)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda r: errors.append(r.url) if r.url.startswith("http") else None)
        page.set_default_timeout(6000)
        page.goto(SOURCE.as_uri())
        if width == 1100:
            page.set_content('<body style="margin:0"><iframe style="display:block;border:none" '
                             'width="1100" height="619" src="index.html"></iframe>')
        frame = page.frames[-1]
        frame.wait_for_selector(".options button")
        assert frame.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.screenshot(path=ROOT / f"{'first' if FIRST else 'verified'}-{width}.png")
        verify(frame, page)
        assert not errors, errors
        print(f"PASS {width}x{height}: glaze pixels, quantities, variants, totals, gallery")
        page.close()
    browser.close()
