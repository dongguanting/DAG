"""Offline browser acceptance tests. Run: python3 -B checks.py"""
from pathlib import Path
from io import BytesIO
import re
import sys
from zipfile import ZipFile, ZIP_DEFLATED

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
PREVIEW = ROOT / "preview.png"
COVER = ROOT / "cover.webp"


def numbers(text):
    return [float(s) for s in re.findall(r"\d+\.?\d*", text.replace(",", ""))]


def check(browser, width, height, mobile):
    page = browser.new_page(
        viewport={"width": width, "height": height},
        has_touch=mobile, is_mobile=mobile, device_scale_factor=1,
    )
    errors, external = [], []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("request", lambda req: external.append(req.url) if req.url.startswith(("https:", "http:")) else None)
    page.context.set_offline(True)
    page.set_default_timeout(4000)
    page.goto((ROOT / "index.html").as_uri())
    page.evaluate("() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)))")
    assert not errors, errors

    def text(id_):
        return page.locator("#" + id_).text_content()

    def activate(selector):
        el = page.locator(selector)
        el.tap() if mobile else el.click()

    def layout():
        bounds = page.evaluate("""() => [document.documentElement.scrollWidth,document.body.scrollWidth,window.innerWidth]""")
        assert max(bounds) == bounds[2] == width, bounds
        assert not errors and not external, (errors, external)

    def facts():
        return tuple(text(key) for key in ("length", "ascent", "peak", "progress", "altitude"))

    def line():
        return page.locator("#profileLine").get_attribute("d")

    def chart_select(i, hover=False):
        marker = page.locator(f'[data-mark="{i}"]')
        marker.scroll_into_view_if_needed()
        rect = marker.bounding_box()
        x, y = rect["x"] + rect["width"]/2, rect["y"] + rect["height"]/2
        if hover:
            page.mouse.move(x, y)
        elif mobile:
            page.touchscreen.tap(x, y)
        else:
            page.mouse.click(x, y)
        assert f"{i+1:02} / 05" in text("position"), text("position")

    def check_pins():
        for i in range(5):
            activate(f'[data-point="{i}"]')
            assert f"{i+1:02} / 05" in text("position"), text("position")

    def test_units():
        metric = facts()
        old_path = line()
        slope = text("grade")
        ticks = page.locator("#axes text").all_text_contents()
        activate("#imperial")
        layout()
        assert page.locator("#imperial").get_attribute("aria-pressed") == "true"
        for i, (value, converted) in enumerate(zip(metric, facts())):
            is_dist = i in (0, 3)
            assert value.endswith(" km" if is_dist else " m")
            assert converted.endswith(" mi" if is_dist else " ft")
            expected = numbers(value)[0] / (1.609344 if is_dist else .3048)
            tolerance = .05 if i == 0 else .009 if is_dist else 2.15
            assert abs(numbers(converted)[0] - expected) <= tolerance, (value, converted)
        assert old_path == line() and slope == text("grade")
        new_ticks = page.locator("#axes text").all_text_contents()
        assert len(ticks) == len(new_ticks) and len(ticks) >= 8
        for plain, converted in zip(ticks, new_ticks):
            dist = plain.endswith(" km")
            assert converted.endswith(" mi" if dist else " ft")
            expected = numbers(plain)[0] / (1.609344 if dist else .3048)
            assert abs(numbers(converted)[0] - expected) <= (.09 if dist else .51), (plain, converted)
        activate("#indexButton")
        assert page.locator("#index small").count() == 4
        assert all(" mi " in item for item in page.locator("#index small").all_text_contents())
        layout()
        page.keyboard.press("Escape")
        activate("#metric")
        assert facts() == metric and page.locator("#axes text").all_text_contents() == ticks

    layout()
    assert text("length") == "14.8 km" and text("altitude") == "2,360 m"
    # Validate the composited artwork itself, not just the presence of a canvas.
    png = page.screenshot()
    with Image.open(BytesIO(png)) as shot:
        rect = page.locator("#engraving").bounding_box()
        x, y = rect["x"], rect["y"]
        art = shot.crop((x + .41*rect["width"], y, x + rect["width"], y + rect["height"]))
        colors = list(art.convert("RGB").getdata())
        assert sum(r > 165 and r-g > 45 for r, g, b in colors) > len(colors)*.09, "missing ochre ink"
        assert sum(r < 90 and b > r+10 for r, g, b in colors) > len(colors)*.08, "missing teal ink"
        if not mobile:
            assert shot.size == (1280, 720)
            PREVIEW.write_bytes(png)
            shot.convert("RGB").save(COVER, "WEBP", quality=93, method=6)
            with Image.open(COVER) as cover:
                assert cover.width <= 1280
    print(f"{width}×{height}:", text("title"), facts(), text("grade"), flush=True)
    before = [text(k) for k in ("waypoint", "progress", "altitude", "grade", "direction")]
    cursor = page.locator("#locator").get_attribute("transform")
    chart_select(1, hover=not mobile)
    assert all(text(k) != old for k, old in zip(("waypoint", "progress", "altitude", "grade", "direction"), before))
    assert page.locator("#locator").get_attribute("transform") != cursor
    assert text("altitude") == "1,730 m"
    # Inspect an unmarked sample between waypoints, outside the snap radius.
    start = page.locator('[data-mark="0"]').bounding_box()
    end = page.locator('[data-mark="4"]').bounding_box()
    x = (start["x"] + start["width"]/2) * .88 + (end["x"] + end["width"]/2) * .12
    y = start["y"]
    if mobile:
        page.touchscreen.tap(x, y)
    else:
        page.mouse.move(x, y)
    assert abs(numbers(text("progress"))[0] - 14.8 * .12) < .06
    chart_select(3)
    assert text("waypoint") == "Schiltalp" and text("altitude") == "2,020 m"
    activate("#nextPoint")
    assert text("progress") == "14.80 km"
    activate('[data-point="2"]')
    assert text("waypoint") == "Bietenhorn Ridge"
    page.locator("#chart").press("Home")
    assert text("progress") == "0.00 km"
    page.locator("#chart").press("ArrowRight")
    assert text("altitude") == "1,730 m"
    test_units()
    check_pins()
    paths, gains = {line()}, {text("ascent")}
    for i, name, length in [(1, "Sella", "10.6 km"), (2, "Aiguille", "16.2 km"), (3, "Bernina", "9.4 km")]:
        activate("#indexButton")
        activate(f'[data-index="{i}"]')
        assert page.locator("#index").is_hidden()
        layout()
        assert name in text("title") and text("length") == length
        assert line() not in paths and text("ascent") not in gains
        paths.add(line())
        gains.add(text("ascent"))
        check_pins()
        chart_select(3)
        test_units()
    activate("#imperial")
    activate("#forward")
    assert text("length") == "9.2 mi" and text("altitude") == "7,743 ft"
    activate("#back")
    assert "Bernina" in text("title") and text("length") == "5.8 mi"
    layout()
    print("PASS: four profiles, route controls, map, chart, keyboard, units; no errors, external requests or overflow.", flush=True)
    page.close()


if __name__ == "__main__":
    with sync_playwright() as engine:
        chromium = engine.chromium.launch(headless=True)
        check(chromium, 1280, 720, False)
        check(chromium, 390, 844, True)
        chromium.close()
    if "--preserve" in sys.argv:
        version = 1
        while (ROOT / f"revision-{version}.zip").exists():
            version += 1
        with ZipFile(ROOT / f"revision-{version}.zip", "x", compression=ZIP_DEFLATED) as archived:
            for path in [ROOT / "index.html", ROOT / "checks.py", COVER]:
                archived.write(path, path.name)
