"""Run offline with python3 -B checks.py. Only --publish regenerates the art."""
import argparse
import base64
import io
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parent


def image(frame):
    data = frame.locator("canvas").evaluate("c => c.toDataURL().split(',')[1]")
    return Image.open(io.BytesIO(base64.b64decode(data))).convert("RGB")


def difference(a, b):
    return ImageChops.difference(a, b).getbbox()


def run(publish):
    with sync_playwright() as pw, TemporaryDirectory(dir=ROOT) as tmp:
        browser = pw.chromium.launch(downloads_path=tmp)
        page = browser.new_page(viewport={"width": 1000, "height": 600}, offline=True)
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
        page.goto((ROOT / "index.html").as_uri())
        assert not errors, errors
        # Use an iframe whose parent is also local so that file:// works offline.
        page.evaluate("""() => {
            const f=document.createElement('iframe');
            f.style='border:0;display:block;width:100vw;height:100vh';
            f.src=location.href; document.body.replaceChildren(f);
        }""")
        f = page.frame_locator("iframe")
        canvas = f.locator("canvas")
        canvas.wait_for()
        assert not errors, errors
        for control in ("canvas", "#title", "#hue", "#save", "#reset"):
            box = f.locator(control).bounding_box()
            assert box["x"] >= 0 and box["x"] + box["width"] <= 1000
            assert box["y"] >= 0 and box["y"] + box["height"] <= 600
        clean = image(f)
        assert clean.size == (1792, 2304)
        assert clean.getextrema()[0][1] > 220
        f.locator("#title").fill("Sea glass")
        words = image(f)
        delta = difference(clean, words)
        assert delta and delta[3] < 350, delta
        print("Title bounds:", delta)
        f.locator("#hue").fill("#85ac36")
        f.get_by_text("#85AC36").wait_for()
        colored = image(f)
        delta = difference(words, colored)
        assert delta and delta[1] > 350 and delta[3] < 2110, delta
        ivory_head = (637, 798, 980, 1030)
        assert not difference(words.crop(ivory_head), colored.crop(ivory_head))
        print("Color bounds:", delta)
        assert f.locator("#title").input_value() == "Sea glass"
        with page.expect_download() as dl:
            f.locator("#save").click()
        exported = Image.open(dl.value.path())
        assert exported.format == "PNG" and exported.size == clean.size
        assert not difference(exported.convert("RGB"), colored)
        print("Edited export: pixel-identical, 1792 × 2304 PNG")
        f.locator("#reset").click()
        assert not difference(clean, image(f))
        page.set_viewport_size({"width": 375, "height": 812})
        assert canvas.evaluate("c => c.ownerDocument.documentElement.scrollWidth") <= 375
        size = canvas.bounding_box()
        assert abs(size["width"] / size["height"] - 7 / 9) < .001
        f.locator("#title").fill("Ebb tide")
        f.locator("#reset").click()
        assert not difference(clean, image(f))
        assert not errors, errors
        print("Reset, 1000 × 600 iframe, mobile and offline checks passed.")
        if publish:
            art = clean.resize((896, 1152), Image.Resampling.LANCZOS)
            art.save(ROOT / "preview.png")
            art.save(ROOT / "cover.webp", quality=89)
        for name in ("preview.png", "cover.webp"):
            with Image.open(ROOT / name) as art:
                assert art.size == (896, 1152)
                art.verify()
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--publish", action="store_true")
    run(parser.parse_args().publish)
