"""Offline end-to-end checks. Run with python3 -B checks.py."""
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parent
STAGES = ["Main Bowl", "Warehouse", "Courtyard"]


def check(browser, width, height):
    mobile = width == 390
    context = browser.new_context(
        viewport={"width": width, "height": height},
        device_scale_factor=1, is_mobile=mobile, has_touch=mobile, offline=True,
    )
    page = context.new_page()
    page.set_default_timeout(3500)
    errors = []
    requests = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("request", lambda r: requests.append(r.url) if r.url.startswith(("http:", "https:")) else None)
    page.goto((ROOT / "index.html").as_uri())

    def fits():
        overflow = page.evaluate("""() => {
          const nodes = [document.documentElement, ...document.querySelectorAll(
            '.poster-top,.poster-bottom,dialog[open]')];
          return nodes.filter(x=>x.scrollWidth>x.clientWidth)
                      .map(x=>[x.className,x.scrollWidth,x.clientWidth])
        }""")
        assert not overflow, overflow
        assert not errors, errors
        assert not requests, requests

    def click(locator):
        if mobile:
            locator.tap()
        else:
            locator.click()

    def press(name):
        click(page.get_by_role("button", name=name, exact=True))

    def names():
        return page.locator(".poster:visible h2").all_text_contents()

    def order(expected):
        expect(page.locator("#count")).to_have_text(str(len(expected)))
        click(page.locator("#order"))
        expect(page.get_by_role("dialog", name="Personal Running Order")).to_be_visible()
        assert page.locator(".entry:visible h3").all_text_contents() == expected
        fits()

    expect(page.locator(".poster:visible")).to_have_count(12)
    expect(page.locator("#count")).to_have_text("0")
    fits()
    if not mobile:
        png = page.screenshot(path=ROOT / "preview.png")
        with Image.open(BytesIO(png)) as image:
            assert image.size == (1280, 720)
            image.convert("RGB").save(ROOT / "cover.webp", quality=94, method=6)
    seen = set()
    for number, label in enumerate(["Day 1 · Fri", "Day 2 · Sat"]):
        press(label)
        full_day = names()
        assert len(full_day) == len(set(full_day)) == 12
        assert full_day[0] == ["Honey Static", "Day Trip"][number]
        assert not seen.intersection(full_day)
        seen.update(full_day)
        periods = page.locator(".time").all_text_contents()
        assert periods == sorted(periods)
        assert all(t[:5] < t[-5:] for t in periods)
        assert all(page.locator(".genre").all_text_contents())
        by_stage = page.locator(".poster .stage").all_text_contents()
        for stage in STAGES:
            press(stage)
            assert names() == [a for a, s in zip(full_day, by_stage) if s == stage]
            assert page.locator(".stage").all_text_contents() == [stage] * 4
            slots = page.locator(".time").all_text_contents()
            assert all(a[-5:] <= b[:5] for a, b in zip(slots, slots[1:]))
            fits()
        press("All Stages")
        assert names() == full_day
    press("Save Day Trip")
    order(["Day Trip"])
    press("Close")
    press("Day 1 · Fri")
    press("Save Phase Shift")
    order(["Phase Shift", "Day Trip"])
    expect(page.locator(".warning")).to_have_count(0)
    press("Close")
    press("Save Honey Static")
    order(["Honey Static", "Phase Shift", "Day Trip"])
    expect(page.get_by_role("alert")).to_be_visible()
    expect(page.get_by_role("alert")).to_contain_text("1 time conflict")
    expect(page.get_by_role("alert")).to_contain_text("12:30–12:45")
    expect(page.locator(".clash:visible")).to_have_count(2)
    page.reload()
    expect(page.locator("#honey-static .save")).to_have_text("Saved")
    order(["Honey Static", "Phase Shift", "Day Trip"])
    expect(page.get_by_role("alert")).to_be_visible()
    click(page.get_by_role("dialog").get_by_role("button", name="Remove Phase Shift"))
    expect(page.get_by_role("alert")).to_have_count(0)
    expect(page.locator(".entry")).to_have_count(2)
    expect(page.locator("#count")).to_have_text("2")
    press("Close")
    press("Remove Honey Static")
    order(["Day Trip"])
    press("Clear all")
    expect(page.locator(".empty")).to_be_visible()
    press("Undo clear")
    expect(page.locator(".entry h3")).to_have_text("Day Trip")
    press("Clear all")
    page.reload()
    order([])
    press("Browse schedule")
    press("Artists")
    page.get_by_role("searchbox").fill("Night Swim")
    click(page.locator(".artist"))
    expect(page.locator("#night-swim")).to_be_in_viewport()
    press("Festival Info")
    expect(page.locator(".facts")).to_be_visible()
    fits()
    page.keyboard.press("Escape")
    expect(page.get_by_role("dialog")).to_have_count(0)
    fits()
    print(f"{width}x{height}: PASS — {len(seen)} acts, days, stages, save, chronological "
          "order, conflicts, reload, removal, clear/undo, navigation; "
          "0 errors, 0 external requests, 0 horizontal overflow")
    context.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        chromium = p.chromium.launch()
        for size in [(1280, 720), (390, 844)]:
            check(chromium, *size)
        chromium.close()
