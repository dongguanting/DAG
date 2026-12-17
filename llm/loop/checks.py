"""Run offline: python3 checks.py [--capture]. Requires Playwright Chromium."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "index.html"
URL = SOURCE.as_uri()
if "--baseline" in sys.argv:
    with (ROOT / "revision-01.html").open("xb") as file:
        file.write(SOURCE.read_bytes())


def snapshot(page, name):
    if "--capture" in sys.argv:
        page.screenshot(path=ROOT / f"{name}.png")


def check(browser):
    errors = []
    session = browser.new_context(viewport={"width": 1280, "height": 736},
                                  offline=True, has_touch=True, reduced_motion="reduce")
    page = session.new_page()
    page.set_default_timeout(8000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
    page.goto(URL)
    snapshot(page, "desktop")
    for width in [320, 390, 700, 768, 1024]:
        page.set_viewport_size({"width": width, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
        if width == 390:
            snapshot(page, "mobile")
    page.set_viewport_size({"width": 390, "height": 844})
    page.locator("#open").tap()
    assert page.locator(".empty").is_visible()
    page.locator(".close").tap()
    saturday = page.locator("#lineup h3").all_text_contents()
    assert saturday[0] == "Mango Radio" and len(saturday) == 7
    page.locator("[data-day='1']").tap()
    sunday = page.locator("#lineup h3").all_text_contents()
    assert len(sunday) == 7 and not set(sunday).intersection(saturday)
    page.locator("select").select_option("3")
    assert page.locator("#lineup h3").all_text_contents() == [sunday[1], sunday[4]]
    page.locator("#lineup .save").last.tap()
    page.locator("[data-day='0']").tap()
    assert page.locator("#lineup h3").all_text_contents() == [saturday[2], saturday[5]]
    page.locator("#lineup .save").last.tap()
    page.locator("select").select_option("0")
    page.locator("#lineup .save").first.tap()
    assert page.locator("#count").text_content() == "3"
    page.reload()
    assert page.locator("#lineup [aria-pressed=true]").count() == 2
    page.locator("#open").tap()
    assert page.locator("#saved .artist h3").all_text_contents() == [saturday[0], saturday[5], sunday[4]]
    snapshot(page, "saved-mobile")
    page.locator("#saved .save").nth(1).tap()
    assert page.locator("#saved .artist h3").all_text_contents() == [saturday[0], sunday[4]]
    page.keyboard.press("Escape")
    assert not page.locator("dialog").is_visible()
    page.reload()
    assert page.locator("#count").text_content() == "2"
    page.set_viewport_size({"width": 1280, "height": 736})
    page.evaluate("""url=>{let f=document.createElement('iframe'); f.width=1100;
        f.height=619; f.src=url; f.style='position:fixed;top:0;left:0;z-index:10';
        document.body.append(f)}""", URL)
    frame = page.frames[-1]
    frame.wait_for_selector("#lineup .save")
    assert frame.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert frame.locator("#lineup .save").first.bounding_box()["y"] < 550
    frame.locator("[data-day='1']").click()
    frame.locator("#open").click()
    assert frame.locator("#saved .save").count() == 2
    for _ in range(2):
        frame.locator("#saved .save").first.click()
    assert frame.locator(".empty").is_visible()
    frame.locator(".close").click()
    assert frame.locator("#count").text_content() == "0"
    page.goto(URL)
    assert page.locator("#count").text_content() == "0"
    page.add_init_script("""Object.defineProperty(window, 'localStorage', {
        get() { throw new DOMException('Blocked', 'SecurityError') }
    })""")
    page.reload()
    page.locator("#lineup .save").first.click()
    page.locator("#open").click()
    assert page.locator("#storage").is_visible()
    assert page.locator("#saved .artist h3").all_text_contents() == [saturday[0]]
    page.locator(".close").click()
    page.locator("#lineup .save").first.press("Space")
    assert page.locator("#count").text_content() == "0"
    assert not errors, errors
    session.close()
    print("PASS: offline layout, touch, day + stage filters, chronological personal schedule, reload, removal, keyboard dismissal, iframe")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        check(browser)
        browser.close()
