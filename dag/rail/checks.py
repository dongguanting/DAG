"""Run python3 -B checks.py in this directory. By default, no files are written."""
import argparse
from io import BytesIO
from pathlib import Path
from time import monotonic

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright


def download(page):
    with page.expect_download() as output:
        page.locator("#save").click()
    data = output.value.path().read_bytes()
    image = Image.open(BytesIO(data))
    assert image.format == "PNG" and image.size == (1792, 2304)
    assert image.convert("RGBA").getchannel("A").getextrema() == (255, 255)
    return image.convert("RGB")


def layout(page, width):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    bounds = page.locator("#art").bounding_box()
    assert abs(bounds["width"] / bounds["height"] - 7/9) < .001
    for selector in ["#art", "#title", "#color", "#save", "#reset"]:
        box = page.locator(selector).bounding_box()
        assert box and box["x"] >= 0 and box["x"] + box["width"] <= width
        if width == 1000:
            assert box["y"] >= 0 and box["y"] + box["height"] <= 600


def run():
    parser = argparse.ArgumentParser()
    parser.add_argument("--proof", action="store_true", help="Write a temporary print proof only")
    parser.add_argument("--publish", action="store_true", help="Produce first-release assets; never overwrite")
    args = parser.parse_args()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1000, "height": 600}, offline=True)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda req: errors.append(req.url) if not req.url.startswith("file:") else None)
        start = monotonic()
        page.goto(Path("index.html").resolve().as_uri())
        assert page.evaluate("window.ready") and not errors, errors
        print(f"Offline ready in {monotonic()-start:.2f}s")
        layout(page, 1000)
        original = download(page)
        preview = original.resize((896, 1152), Image.Resampling.LANCZOS)
        if args.proof:
            preview.save("proof.png")
            browser.close()
            return
        page.locator("#title").fill("Starlight Limited")
        edited = download(page)
        region = ImageChops.difference(original, edited).getbbox()
        assert region and region[3] < 300, region
        page.get_by_role("button", name="Jade").click()
        assert page.locator("#color").input_value() == "#50dbc5"
        jade = download(page)
        region = ImageChops.difference(edited, jade).getbbox()
        assert region and region[1] > 300 and region[3] < 1160, region
        page.locator("#color").evaluate("""el => {
          el.value='#cc5533';el.dispatchEvent(new Event('input',{bubbles:true}))
        }""")
        custom = download(page)
        assert ImageChops.difference(jade, custom).getbbox()
        assert page.locator("#title").input_value() == "Starlight Limited"
        page.set_viewport_size({"width": 375, "height": 812})
        layout(page, 375)
        page.locator("#reset").click()
        assert not ImageChops.difference(original, download(page)).getbbox()
        page.set_viewport_size({"width": 1000, "height": 600})
        url = page.url + "?framed"
        page.set_content(f'<body style="margin:0"><iframe style="border:0;display:block" '
                         f'width="1000" height="600" src="{url}"></iframe></body>')
        frame = page.frames[-1]
        assert frame != page.main_frame and frame.evaluate("window.ready")
        layout(frame, 1000)
        assert not errors, errors
        browser.close()
        print("Desktop and mobile layout, independent edits, reset, opaque full-size downloads passed.")
        if args.publish:
            with Path("preview.png").open("xb") as f:
                preview.save(f, "PNG")
            with Path("cover.webp").open("xb") as f:
                preview.save(f, "WEBP", quality=89)


if __name__ == "__main__":
    run()
