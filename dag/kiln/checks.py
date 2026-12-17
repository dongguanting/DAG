"""Offline acceptance checks. Run with python3 -B checks.py."""
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parent
URL = (ROOT / "index.html").as_uri()
EXPECTED = {
    "Celadon": ["Olive Amphora"],
    "Ash": ["Ash Pitcher", "Moss Platter"],
    "Raw Iron": ["Raw Iron Tea Bowl", "Smoked Carafe"],
    "Bone": ["Bone White Vase"],
}


def check(browser, width, height):
    context = browser.new_context(
        viewport={"width": width, "height": height},
        is_mobile=width < 600,
        has_touch=width < 600,
        reduced_motion="reduce",
        offline=True,
    )
    page = context.new_page()
    page.set_default_timeout(4000)
    errors, requests = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("request", lambda req: requests.append(req.url) if req.url != URL else None)
    loc = page.locator
    page.goto(URL)

    def layout(stage):
        overflow = page.evaluate("""() => [document.documentElement, document.body,
            ...document.querySelectorAll('dialog[open]')].map(
              e => e.scrollWidth - e.clientWidth)""")
        assert max(overflow) <= 0, (stage, overflow)
        assert not errors, errors
        assert not requests, requests

    def bag(count, amount):
        expect(loc("#bag")).to_be_visible()
        expect(loc("#count")).to_have_text(str(count))
        expect(loc("#subtotal")).to_have_text(f"${amount:,}")
        if count:
            expect(loc("#subtotal")).to_be_visible()
        else:
            expect(loc(".empty")).to_be_visible()
            expect(loc(".line")).to_have_count(0)
        layout(f"bag with {count} items")

    layout("initial")
    expect(loc("#count")).to_have_text("0")
    expect(loc("article:visible")).to_have_count(6)
    if width == 1280:
        capture = page.screenshot(path=str(ROOT / "preview.png"))
        with Image.open(BytesIO(capture)) as preview:
            assert preview.size == (1280, 720)
            preview.thumbnail((1280, 720))
            preview.save(ROOT / "cover.webp", quality=94, method=6)

    loc(".inspect").click()
    expect(loc("#piece-title")).to_have_text("Olive Amphora")
    layout("hero details")
    page.keyboard.press("Escape")
    expect(loc("#detail")).to_be_hidden()
    loc(".collection-link").click()
    for glaze, names in EXPECTED.items():
        page.get_by_role("button", name=glaze, exact=True).click()
        expect(loc("article:visible .name")).to_have_text(names)
        layout(glaze)
    page.get_by_role("button", name="All", exact=True).click()
    expect(loc("article:visible")).to_have_count(6)

    for idx in range(5, -1, -1):
        piece = loc(".piece").nth(idx)
        title = piece.locator(".name").inner_text()
        piece.click()
        expect(loc("#detail")).to_be_visible()
        expect(loc("#piece-title")).to_have_text(title)
        expect(loc("#detail dd")).to_have_count(3)
        expect(loc("#detail dl")).to_contain_text("cm")
        expect(loc("#detail dl")).to_contain_text("°C")
        assert len(loc("#detail p").inner_text()) > 45
        layout(title)
        if idx:
            loc("#detail .close").click()
    loc("#detail .primary").click()
    bag(1, 128)
    loc('[data-control="more0"]').click()
    bag(2, 256)
    expect(loc(".qty output")).to_have_text("2")
    loc(".continue").click()
    loc(".add").nth(1).click()
    bag(3, 302)
    page.reload()
    expect(loc("#count")).to_have_text("3")
    loc(".bag-open").click()
    bag(3, 302)
    expect(loc(".qty output")).to_have_text(["2", "1"])
    loc('[data-control="less0"]').click()
    bag(2, 174)
    loc('[data-control="remove0"]').click()
    bag(1, 46)
    loc('[data-control="remove1"]').click()
    bag(0, 0)
    loc(".empty a").click()
    loc(".add").nth(3).click()
    bag(1, 84)
    loc(".continue").click()
    loc(".add").nth(5).click()
    bag(2, 162)
    loc("#clear").click()
    bag(0, 0)
    page.reload()
    loc(".bag-open").click()
    bag(0, 0)
    loc("#bag .close").click()
    for info in ["studio", "care"]:
        if width < 600:
            loc("#menu").click()
        loc(f'[data-info="{info}"]').click()
        expect(loc("#info")).to_be_visible()
        layout(info)
        loc("#info .close").click()
    layout("final")
    context.close()
    print(f"PASS {width}×{height}: glaze filters, six details, bag math, reload, "
          "removals, clear, navigation; zero errors, overflow or external requests.")


if __name__ == "__main__":
    with sync_playwright() as pw:
        chromium = pw.chromium.launch()
        try:
            check(chromium, 1280, 720)
            check(chromium, 390, 844)
        finally:
            chromium.close()
