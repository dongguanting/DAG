"""Offline press proofs and acceptance checks. Run: python3 -B checks.py"""
import base64
import io
import json
import statistics
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
SIZE = (1792, 2304)


def rgb(source):
    with Image.open(source) as image:
        assert image.format == "PNG" and image.size == SIZE
        return np.array(image.convert("RGB"))


def proof():
    data = page.evaluate("plateProof()")
    return rgb(io.BytesIO(base64.b64decode(data.split(",")[1])))


def download(filename, preview):
    with page.expect_download() as pending:
        page.locator("#export").click()
    download = pending.value
    assert download.suggested_filename.endswith(".png")
    path = ROOT / filename
    download.save_as(path)
    pixels = rgb(path)
    Image.fromarray(pixels).resize((994, 1278), Image.Resampling.LANCZOS).save(
        ROOT / preview, quality=94, method=6
    )
    return pixels


def ink(name):
    button = page.locator(f'button[data-ink="{name}"]')
    button.click()
    assert button.get_attribute("aria-pressed") == "true"


def audit_edit(selector, text, bounds):
    field = page.locator(selector)
    initial = field.input_value()
    old = proof()
    field.fill(text)
    new = proof()
    assert np.array_equal(old[:, :, [0, 2]], new[:, :, [0, 2]])
    y, x = np.nonzero(old[:, :, 1] != new[:, :, 1])
    left, top, right, bottom = bounds
    assert x.size > 5000 and left <= min(x) <= max(x) < right
    assert top <= min(y) <= max(y) < bottom
    # Verify the visible press sheet changed, not just the editable mask.
    actual = page.evaluate("document.querySelector('canvas').toDataURL()")
    pixels = rgb(io.BytesIO(base64.b64decode(actual.split(",")[1])))
    assert np.count_nonzero(np.any(pixels[y, x] != before[y, x], axis=1)) > 5000
    field.fill(initial)
    return int(x.size)


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    context = browser.new_context(
        offline=True, accept_downloads=True, viewport={"width": 1280, "height": 720}
    )
    page = context.new_page()
    errors, external = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("request", lambda r: external.append(r.url) if r.url.startswith(("http:", "https:")) else None)
    page.goto((ROOT / "index.html").as_uri())
    assert not errors, errors
    assert page.locator('[aria-pressed="true"]').get_attribute("data-ink") == "ochre"
    assert page.evaluate("document.documentElement.scrollHeight <= innerHeight")
    before = download("before.png", "cover.webp")
    stencil = proof()
    title_changes = audit_edit("#title", "DUSK GARDEN", (970, 0, 1792, 405))
    date_changes = audit_edit("#date", "04 MAY", (0, 1750, 640, 2304))
    assert np.array_equal(stencil, proof())
    # Measure trusted button clicks, from capturing listener to return from
    # the synchronous full-resolution redraw, excluding Playwright overhead.
    page.evaluate("""() => {
        window.times = [];
        let start;
        document.addEventListener('click', e=>{
          if(e.target.closest('[data-ink]')) start = performance.now();
        },true);
        document.addEventListener('click', e=>{
          if(e.target.closest('[data-ink]')) times.push(performance.now()-start);
        });
    }""")
    for k in range(11):
        ink("ochre" if k % 2 else "teal")
    times = [round(t, 2) for t in page.evaluate("times")]
    assert len(times) == 11
    after = download("after.png", "edited.webp")
    assert np.array_equal(stencil, proof())
    ink("rose")
    page.set_viewport_size({"width": 640, "height": 360})
    assert page.evaluate("document.documentElement.scrollHeight <= innerHeight")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.set_viewport_size({"width": 375, "height": 812})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    ink("ochre")
    restored = page.evaluate("document.querySelector('canvas').toDataURL()")
    assert np.array_equal(before, rgb(io.BytesIO(base64.b64decode(restored.split(",")[1]))))
    assert not errors and not external, (errors, external)
    version = browser.version
    browser.close()

letters = stencil[:, :, 1] > 0
flower = (stencil[:, :, 0] > 0) & ~letters
ground = ~(letters | flower)
assert int(letters.sum()) > 25000 and int(flower.sum()) > 300000 and int(ground.sum()) > 1500000
assert np.array_equal(before[:, :, 0][ground], stencil[:, :, 2][ground])
changed = np.any(before != after, axis=2)
# The top score crossing the negative space is a paper mark, not a filament.
assert not changed[:180, 810:1070].any()
areas = {}
for name, region in (("flower", flower), ("lettering", letters), ("background", ground)):
    total = int(region.sum())
    delta = int((changed & region).sum())
    areas[name] = {"pixels": total, "changed_rgb": delta, "changed_percent": round(100*delta/total, 6)}
assert areas["flower"]["changed_percent"] > 95
assert areas["background"]["changed_rgb"] == areas["lettering"]["changed_rgb"] == 0
report = {
    "chromium": version, "offline": True, "page_errors": errors, "network_requests": external,
    "png_size": list(SIZE), "proof_size": [994, 1278], "regions": areas,
    "changed_title_mask_pixels": title_changes, "changed_date_mask_pixels": date_changes,
    "round_trip_exact": True, "viewports_checked": ["1280x720", "640x360", "375x812"],
    "click_redraw_ms": times, "median_click_redraw_ms": statistics.median(times),
    "timing_scope": "11 alternating real palette clicks. Capture to bubble around synchronous putImageData, excluding compositor presentation and PNG encoding."
}
print(json.dumps(report, indent=2))
notes = ROOT / "notes.json"
if notes.exists():
    doc = json.loads(notes.read_text(encoding="utf-8"))
    doc["measurements"] = report
    notes.write_text(json.dumps(doc, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
