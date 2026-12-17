"""Offline acceptance checks. Optionally archive a rendering: --revision 01."""
import argparse
from io import BytesIO
from pathlib import Path
import shutil

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parent
URL = (ROOT / "index.html").as_uri()


def snapshot(page):
    page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
    return Image.open(BytesIO(page.locator("canvas").screenshot())).convert("RGB")


def changed(before, after):
    diff = ImageChops.difference(before, after).convert("L")
    count = sum(diff.histogram()[30:])
    assert count > before.width * before.height * .009, count
    return count


def test(browser, width, height):
    mobile = width < 500
    ctx = browser.new_context(viewport=dict(width=width, height=height),
                              offline=True, is_mobile=mobile, has_touch=mobile,
                              device_scale_factor=1)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("request", lambda r: errors.append(r.url) if r.url.startswith("http") else None)
    page.add_init_script("""
        window.probe = {reads:0, peak:0};
        const read = AnalyserNode.prototype.getFloatTimeDomainData;
        AnalyserNode.prototype.getFloatTimeDomainData = function(buf) {
            read.call(this,buf);
            probe.reads++;
            probe.peak = Math.max(...buf);
            probe.signal = buf;
            probe.rate = this.context.sampleRate;
        };
    """)
    page.goto(URL)
    page.wait_for_selector(".key[data-note='60']")
    idle = snapshot(page)
    assert not errors, errors
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    box = page.locator("main").bounding_box()
    assert box["y"] + box["height"] <= height, box
    shot = page.screenshot(path=ROOT / ("mobile.png" if mobile else "preview.png"))
    image = Image.open(BytesIO(shot))
    assert image.size == (width, height), image.size
    if not mobile:
        image.save(ROOT / "cover.webp", quality=94, method=6)

    def activate(sel):
        target = page.locator(sel)
        target.tap() if mobile else target.click()

    def note(name, freq):
        assert page.inner_text("#note") == name
        assert page.inner_text("#freq") == f"{freq:.2f} Hz"
        assert page.inner_text("#status") == "LIVE"

    def slider(sel, pct):
        rect = page.locator(sel).bounding_box()
        x, y = rect["x"] + pct * rect["width"], rect["y"] + rect["height"] / 2
        if mobile:
            page.touchscreen.tap(x, y)
        else:
            page.mouse.click(x, y)

    diffs = {}
    prev = idle
    for name in ("Triangle", "Sawtooth", "Square", "Sine"):
        activate(f".wave-buttons button:text-is('{name}')")
        assert page.inner_text(".wave-buttons [aria-pressed=true]") == name
        curr = snapshot(page)
        diffs[name] = changed(prev, curr)
        prev = curr
    slider("#rich", .97)
    assert int(page.input_value("#rich")) > 90
    high = snapshot(page)
    diffs["harmonics"] = changed(prev, high)
    slider("#cut", .055)
    assert int(page.input_value("#cut")) < 500
    filtered = snapshot(page)
    diffs["cutoff"] = changed(high, filtered)
    slider("#cut", .5)
    for selector in ("#vol", "#res"):
        dial = page.locator(selector)
        old = int(dial.get_attribute("aria-valuenow"))
        r = dial.bounding_box()
        page.mouse.move(r["x"] + r["width"]/2, r["y"] + 40)
        page.mouse.down()
        page.mouse.move(r["x"] + r["width"]/2, r["y"] + 20, steps=3)
        page.mouse.up()
        assert int(dial.get_attribute("aria-valuenow")) > old

    def key_center(midi):
        r = page.locator(f'.key[data-note="{midi}"]').bounding_box()
        return r["x"] + r["width"] * .5, r["y"] + r["height"] * .8

    x, y = key_center(67)
    if mobile:
        cdp = ctx.new_cdp_session(page)
        cdp.send("Input.dispatchTouchEvent", dict(type="touchStart", touchPoints=[dict(x=x, y=y)]))
    else:
        page.mouse.move(x, y)
        page.mouse.down()
    note("G4", 392)
    # Compare the actual audio samples one G4 cycle apart, not just the UI label.
    page.wait_for_function("""() => {
        if (probe.reads < 3 || probe.peak < .1) return false;
        const lag = Math.round(probe.rate/392), b = probe.signal;
        let error=0, power=0;
        for (let i=b.length-4*lag; i<b.length; i++) {
            error += (b[i]-b[i-lag])**2;
            power += b[i]**2;
        }
        return power > 1 && error < .015*power;
    }""", timeout=5000)
    actual = snapshot(page)
    diffs["live"] = changed(high, actual)
    if mobile:
        cdp.send("Input.dispatchTouchEvent", dict(type="touchEnd", touchPoints=[]))
    else:
        page.mouse.move(*key_center(69))
        note("A4", 440)
        page.mouse.up()
    assert page.locator(".down").count() == 0
    page.evaluate("audio.ctx.suspend()")
    page.keyboard.down("a")
    page.wait_for_function("audio.ctx.state==='running'", timeout=5000)
    note("C4", 261.63)
    page.wait_for_function("t => audio.ctx.currentTime > t + .18",
                           arg=page.evaluate("audio.ctx.currentTime"))
    sounding = snapshot(page)
    slider("#cut", .045)
    page.wait_for_function("t => audio.ctx.currentTime > t + .18",
                           arg=page.evaluate("audio.ctx.currentTime"))
    diffs["live cutoff"] = changed(sounding, snapshot(page))
    page.keyboard.down("k")
    note("C5", 523.25)
    page.keyboard.up("k")
    note("C4", 261.63)
    page.keyboard.up("a")
    for i, letter in enumerate("awsedftgyhujk"):
        page.keyboard.down(letter)
        assert page.locator(".down").get_attribute("data-note") == str(i+60)
        assert page.inner_text("#freq") == f"{440 * 2 ** ((i - 9) / 12):.2f} Hz"
        page.keyboard.up(letter)
    activate("#higher")
    page.keyboard.down("a")
    note("C5", 523.25)
    activate(".power")
    assert not page.locator("#freq").is_visible()
    page.keyboard.up("a")
    activate(".power")
    activate(".hint")
    assert not page.locator(".key[data-note='60'] span").is_visible()
    assert page.evaluate("held.size===0 && document.documentElement.scrollWidth===innerWidth")
    assert not errors, errors
    print(f"{width}x{height}: PASS; no errors or overflow; audio + controls OK; changed pixels {diffs}")
    ctx.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("--revision", type=int)
    args = cli.parse_args()
    with sync_playwright() as pw:
        chrome = pw.chromium.launch()
        for viewport in [(1280, 720), (390, 844)]:
            test(chrome, *viewport)
        chrome.close()
    if args.revision is not None:
        dest = ROOT / "revisions" / f"{args.revision:02}"
        dest.mkdir(parents=True, exist_ok=False)
        for filename in ["index.html", "checks.py", "cover.webp", "mobile.png"]:
            shutil.copy2(ROOT / filename, dest)
