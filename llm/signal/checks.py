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
        page.screenshot(path=ROOT / f"{name}.png", full_page=True)


def check(browser):
    errors = []
    session = browser.new_context(viewport={"width": 1280, "height": 736},
                                  offline=True, has_touch=True, reduced_motion="reduce")
    page = session.new_page()
    page.set_default_timeout(10000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
    page.goto(URL)
    page.wait_for_function("canvas.width===canvas.clientWidth")
    snapshot(page, "desktop")
    assert page.evaluate("document.documentElement.scrollHeight<=innerHeight")
    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_function("canvas.width===canvas.clientWidth")
    snapshot(page, "mobile")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.locator(".key[data-offset='4']").tap()
    assert page.locator("#note").text_content() == "E4"
    page.wait_for_function("notes.size===0 && ac.state==='running'")
    page.set_viewport_size({"width": 1280, "height": 736})
    page.goto(URL)
    page.evaluate("""url=>{let f=document.createElement('iframe'); f.width=1100;
        f.height=619; f.src=url; f.style='position:fixed;top:0;left:0';
        document.body.append(f)}""", URL)
    frame = page.frames[-1]
    frame.wait_for_selector(".piano")
    assert frame.evaluate("document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight")
    frame.wait_for_function("canvas.width===canvas.clientWidth")
    preview = frame.locator("canvas").screenshot()
    frame.locator("[data-wave=triangle]").click()
    assert frame.locator("[aria-pressed=true].wave").text_content() == "triangle"
    assert frame.locator("canvas").screenshot() != preview
    page.keyboard.down("a")
    frame.wait_for_function("ac.state==='running' && notes.size===1 && notes.get(0).osc.type==='triangle'")
    peak = """()=>{const a=new Float32Array(analyser.fftSize);
              analyser.getFloatTimeDomainData(a);return Math.max(...a)}"""
    frame.wait_for_function(f"({peak})()>.03")
    assert frame.locator("#freq").text_content() == "261.63 Hz"
    for kind in ["square", "sawtooth", "sine"]:
        frame.locator(f"[data-wave={kind}]").click()
        assert frame.evaluate("notes.get(0).osc.type") == kind
        assert kind in frame.locator("#trace").text_content()
    page.keyboard.down("w")
    assert frame.locator(".pressed").count() == 2
    page.keyboard.up("w")
    frame.locator("#mute").click()
    frame.wait_for_function(f"({peak})()<.0001")
    frame.locator("#mute").click()
    frame.wait_for_function(f"({peak})()>.03")
    page.keyboard.up("a")
    frame.wait_for_function(f"notes.size===0 && ({peak})()<.0001")
    page.keyboard.press("x")
    assert frame.locator("#oct").text_content() == "5"
    frame.locator("#down").click()
    assert frame.locator("#oct").text_content() == "4"
    for name in ["resonance", "attack", "release", "volume"]:
        control = frame.locator("#"+name)
        initial = int(control.input_value())
        control.press("ArrowRight")
        assert int(control.input_value()) == initial + 1
    dial = frame.locator("#cutoff")
    bb = dial.bounding_box()
    x, y = bb["x"] + bb["width"]/2, bb["y"] + bb["height"]/2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x, y + 30, steps=6)
    page.mouse.up()
    assert int(dial.input_value()) == 47, dial.input_value()
    for n in [0, 2]:
        bb = frame.locator(f".key[data-offset='{n}']").bounding_box()
        page.mouse.move(bb["x"]+bb["width"]/2, bb["y"]+bb["height"]*.8)
        if n == 0:
            page.mouse.down()
            frame.wait_for_function("Math.abs(filter.frequency.value-settings.cutoff)<1")
        assert frame.evaluate("last") == n
    page.mouse.up()
    assert frame.locator(".pressed").count() == 0
    frame.locator("#volume").press("Home")
    page.keyboard.down("a")
    frame.wait_for_function(f"notes.size===1 && master.gain.value<.0001 && ({peak})()<.0001")
    frame.locator("#volume").press("End")
    frame.wait_for_function(f"({peak})()>.03")
    page.keyboard.up("a")
    assert not errors, errors
    session.close()
    print("PASS: offline desktop / mobile / iframe, touch, key glide, polyphony, oscillator switching, audio samples, mute, release, octave, dials, volume")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        check(browser)
        browser.close()
