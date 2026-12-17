"""Offline acceptance tests. Run with python3 -B checks.py."""
from io import BytesIO
from pathlib import Path
import json
import math
from PIL import Image
from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parent
URL = (ROOT / "index.html").as_uri()


def ratio(a, b):
    def luminance(hex_color):
        values = list(bytes.fromhex(hex_color[1:]))
        channels = [v / 255 for v in values]
        linear = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
                  for v in channels]
        return sum(v * w for v, w in zip(linear, (.2126, .7152, .0722)))
    lo, hi = sorted([luminance(a), luminance(b)])
    return (hi + .05) / (lo + .05)


def run(browser, width, height):
    size = dict(width=width, height=height)
    context = browser.new_context(viewport=size, offline=True, device_scale_factor=1,
                                  is_mobile=width < 600, has_touch=width < 600,
                                  permissions=["clipboard-read", "clipboard-write"])
    page = context.new_page()
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("request", lambda req: errors.append(req.url) if req.url != URL else None)
    page.goto(URL)

    def layout():
        assert not errors, errors
        extra = page.evaluate("document.documentElement.scrollWidth - innerWidth")
        assert extra == 0, (width, extra)
        assert page.evaluate("innerWidth") == width
        assert page.evaluate("innerHeight") == height

    def press(selector):
        element = page.locator(selector)
        if selector.startswith((".pick", ".add", "#reset")):
            element.evaluate('el => el.scrollIntoView({block: "center"})')
        if width < 600:
            element.tap()
        else:
            element.click()
        layout()

    def cards():
        return page.locator(".card:visible .name").all_text_contents()

    def check_palette(names):
        assert page.locator(".count").inner_text() == f"{len(names)} / 4"
        assert page.locator("#slots .slot").count() == 4
        slots = page.locator("#slots button")
        assert slots.count() == len(names)
        for i, name in enumerate(names):
            assert slots.nth(i).get_attribute("aria-label") == "Remove " + name
            assert slots.nth(i).evaluate("el=>el.style.backgroundColor") != ""
        assert page.locator("#copy").is_enabled() == bool(names)
        layout()

    def select(idx):
        before = page.locator("#specimen").evaluate("c=>c.toDataURL()")
        press(f'.pick[data-id="{idx}"]')
        after = page.locator("#specimen").evaluate("c=>c.toDataURL()")
        assert before != after, "Expected new painted specimen"

    def assert_ratio(fg, bg):
        target = ratio(fg, bg)
        actual = page.locator("#ratio").inner_text()
        assert actual == f"{target:.1f}:1", (actual, target)
        exact = page.evaluate("args => contrast(...args)", [fg, bg])
        assert math.isclose(exact, target, abs_tol=1e-12)
        assert page.locator("#ratio").get_attribute("title") == f"{target:.4f}:1"
        for grade, cutoff in (("AA", 4.5), ("AAA", 7)):
            status = "pass" if target >= cutoff else "fail"
            assert page.locator(f'.badge[aria-label="{grade} {status}"]').is_visible()
        sample = page.locator("#type").evaluate(
            "el=>[getComputedStyle(el).color,getComputedStyle(el).backgroundColor]")
        assert sample == ["rgb" + str(tuple(bytes.fromhex(c[1:]))) for c in (fg, bg)]

    layout()
    assert_ratio("#463F36", "#EEE3CC")
    check_palette([])
    if width == 1280:
        data = page.screenshot(path=ROOT / "preview.png")
        cover = Image.open(BytesIO(data)).convert("RGB")
        assert cover.size == (1280, 720)
        cover.save(ROOT / "cover.webp", quality=94, method=6)

    all_names = cards()
    assert len(all_names) == 12
    families = {}
    for family, name in [("Warm", "Vermilion"), ("Cool", "Ultramarine")]:
        press(f'[data-filter="{family}"]')
        families[family] = set(cards())
        assert name in families[family] and 0 < len(cards()) < len(all_names)
        assert page.locator(f'.card:not([data-family="{family}"]):visible').count() == 0
    assert not families["Warm"].intersection(families["Cool"])
    assert families["Warm"].union(families["Cool"]) == set(all_names)
    page.fill("#search", "ultra")
    assert cards() == ["Ultramarine"]
    page.fill("#search", "Madder Lake")
    assert not cards()
    press("#reset")
    assert cards() == all_names
    page.fill("#search", "#eee3cc")
    assert cards() == ["Chalk White"]
    page.fill("#search", "")
    assert cards() == all_names
    select(6)
    select(4)
    assert page.locator(".role strong").all_text_contents() == ["Ultramarine", "Lead Tin Yellow"]
    assert_ratio("#324D8D", "#E6C667")
    press("#swap")
    assert_ratio("#E6C667", "#324D8D")
    press('[data-role="1"]')
    select(4)
    assert_ratio("#E6C667", "#E6C667")
    assert page.evaluate("contrast('#FFFFFF','#000000')") == 21
    press('[data-filter="All"]')
    for i in range(4):
        press(f'.add[data-id="{i}"]')
        check_palette(all_names[:i + 1])
    press('.add[data-id="4"]')
    check_palette(all_names[:4])
    page.reload()
    check_palette(all_names[:4])
    press("#copy")
    page.wait_for_function("document.querySelector('#notice').textContent==='CSS copied'")
    css = page.evaluate("navigator.clipboard.readText()")
    assert "--raw-umber: #463F36;" in css and css.count("--") == 4
    press("#more")
    press("#json")
    page.wait_for_function("document.querySelector('#notice').textContent==='JSON copied'")
    exported = json.loads(page.evaluate("navigator.clipboard.readText()"))
    assert [item["name"] for item in exported] == all_names[:4]
    press("#more")
    with page.expect_download() as event:
        press("#download")
    assert event.value.suggested_filename == "palette.json"
    press('#slots button[data-id="1"]')
    check_palette([all_names[i] for i in (0, 2, 3)])
    press('.add[data-id="0"]')
    check_palette(all_names[2:4])
    press("#clear")
    check_palette([])
    page.reload()
    check_palette([])
    print(f"{width}×{height}: PASS — no errors, requests off-page or horizontal overflow; "
          f"12 cards, {len(families['Warm'])} warm, {len(families['Cool'])} cool; "
          f"search, repaint, contrast {ratio('#324D8D','#E6C667'):.6f}:1, swap, grades, "
          "4-slot limit, persistence, removal, clear, CSS/JSON copy and JSON download.")
    context.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch()
        try:
            for size in [(1280, 720), (390, 844)]:
                run(chromium, *size)
        finally:
            chromium.close()
