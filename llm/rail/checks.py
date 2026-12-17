"""Run from this folder with python3 -B checks.py. Only --publish writes artwork."""
from io import BytesIO
from pathlib import Path
import sys

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright


def exported(page, frame):
    with page.expect_download() as event:
        frame.get_by_role("button", name="Download PNG").click()
    file = event.value
    assert file.suggested_filename.endswith(".png")
    image = Image.open(BytesIO(file.path().read_bytes()))
    assert image.format == "PNG" and image.size == (1792, 2304)
    return image.convert("RGB")


def check_layout(frame, width, height):
    for item in ["canvas", "#title", "#color", "button"]:
        box = frame.locator(item).bounding_box()
        assert box and box["x"] >= -0.1 and box["y"] >= -0.1
        assert box["x"] + box["width"] <= width + .1, box
        assert box["y"] + box["height"] <= height + .1, box


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1000, "height": 600})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.context.set_offline(True)
    page.goto(Path("index.html").resolve().as_uri())
    page.evaluate("""async () => {
        document.body.style.display='block';
        const frame=document.createElement('iframe');
        frame.style='border:0;width:100vw;height:100vh;display:block';
        frame.src=location.href; document.body.replaceChildren(frame);
        await new Promise(resolve=>frame.onload=resolve)
    }""")
    frame = page.frames[1]
    check_layout(frame, 1000, 600)
    baseline = exported(page, frame)
    proof = baseline.resize((896, 1152), Image.Resampling.LANCZOS)
    if "--proof" in sys.argv:
        proof.save("proof.png")
    if "--publish" in sys.argv:
        proof.save("preview.png")
        proof.save("cover.webp", quality=89)
    title, color = frame.locator("#title"), frame.locator("#color")
    initial = title.input_value()
    color.fill("#229879")
    colored = exported(page, frame)
    assert title.input_value() == initial
    diff = ImageChops.difference(colored, baseline).getbbox()
    assert diff and diff[2] - diff[0] > 700 and diff[3] < 1350, diff
    page.set_viewport_size({"width": 390, "height": 844})
    check_layout(frame, 390, 844)
    title.fill("ORBIT")
    changed = exported(page, frame)
    assert color.input_value() == "#229879"
    text = ImageChops.difference(changed, colored).getbbox()
    assert text and text[1] >= 1932 and text[2] - text[0] > 500, text
    assert not errors, errors
    print("Offline iframe, phone, three 1792x2304 downloads OK. Color and title bounds:", diff, text)
    browser.close()
