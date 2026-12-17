"""Run `python3 checks.py` with Playwright Chromium, NumPy and Pillow installed."""
import base64
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
from statistics import median

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
SIZE = (2688, 3456)


def download(page, output=None):
    with page.expect_download() as event:
        page.locator("#save").click()
    dl = event.value
    if output:
        dl.save_as(ROOT / output)
    with Image.open(dl.path()) as img:
        assert img.size == SIZE and img.format == "PNG"
        assert img.convert("RGBA").getchannel("A").getextrema() == (255, 255)
        return np.array(img.convert("RGB"))


def plates(page):
    # Read the monochrome exposure *before* either color lookup. Green records
    # actual lettering, including AA: draw type over a temporarily black plate.
    url = page.evaluate("""() => {
        const saved=pixels.data.slice();
        pixels.data.fill(0); proof();
        const type=ctx.getImageData(0,0,W,H);
        pixels.data.set(saved); proof();
        const mask=layer();
        for(let i=0;i<master.length;i++){
          type.data[i*4]=master[i]>0?255:0;
          type.data[i*4+1]=type.data[i*4+1]>0?255:0;
          type.data[i*4+2]=0; type.data[i*4+3]=255;
        }
        mask.putImageData(type,0,0);return mask.canvas.toDataURL()
    }""")
    with Image.open(BytesIO(base64.b64decode(url.split(",")[1]))) as img:
        masks = np.array(img)
    return masks[:, :, 0] > 0, masks[:, :, 1] > 0


def examine(before, after, flower, lettering):
    delta = np.max(np.abs(after.astype(np.int16) - before), axis=2)
    changed = delta != 0
    background = ~(flower | lettering)
    assert not np.any(flower & lettering)
    assert not np.any(changed & ~flower)
    assert not np.any(changed & lettering)
    # Independent spatial guards cover full header and footer, including stem.
    assert not changed[:215*3].any() and not changed[1000*3:].any()
    assert background.sum() > 3_000_000 and lettering.sum() > 100_000
    assert np.count_nonzero(delta > 40) > 500_000
    return {
        "flower_pixels": int(flower.sum()),
        "flower_pixels_changed": int(changed[flower].sum()),
        "pixels_max_channel_change_over_40": int((delta > 40).sum()),
        "lettering_pixels": int(lettering.sum()),
        "lettering_changed": int(changed[lettering].sum()),
        "background_pixels": int(background.sum()),
        "background_changed": int(changed[background].sum()),
        "nonflower_max_channel_change": int(delta[~flower].max()),
        "full_header_and_footer_unchanged": True,
    }


def check():
    errors, remote = [], []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 720}, offline=True)
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("request", lambda req: remote.append(req.url)
                if req.url.startswith(("http:", "https:")) else None)
        page.goto((ROOT / "index.html").as_uri())
        assert page.locator("#title").input_value() == "NIGHT BLOOM"
        assert page.locator("#date").input_value() == "21 JUN"
        assert page.locator("#edition").inner_text() == "Ember"
        flower, lettering = plates(page)
        before = download(page, "before.png")

        # Real pointer clicks; capture to bubble brackets the synchronous
        # full-resolution recolor and preview draw. Two frames give a separate
        # browser scheduling measurement, not a display hardware timestamp.
        page.evaluate("""() => {
            window.samples=[];
            let start;
            const node=document.querySelector('#inks');
            node.addEventListener('click',()=>start=performance.now(),true);
            node.addEventListener('click',()=>{
                const t=start, redraw=performance.now()-t;
                requestAnimationFrame(()=>requestAnimationFrame(()=>{
                    samples.push([redraw,performance.now()-t]);
                }));
            });
        }""")
        for i, name in enumerate(["Aurora", "Ember", "Aurora", "Ember", "Aurora"]):
            page.get_by_role("button", name=name, exact=True).click()
            page.wait_for_function("n=>samples.length===n", arg=i+1)
            assert page.locator("#edition").inner_text() == name
        samples = page.evaluate("samples")
        after = download(page, "after.png")
        counts = examine(before, after, flower, lettering)
        page.locator("#title").fill("MOON GARDEN")
        page.locator("#date").fill("08 JUL")
        edited = download(page)
        assert np.array_equal(edited[215*3:1000*3], after[215*3:1000*3])
        assert not np.array_equal(edited[:180*3], after[:180*3])
        assert not np.array_equal(edited[1000*3:], after[1000*3:])
        page.locator("#reset").click()
        assert np.array_equal(download(page), before)
        sizes = [(1280, 720), (960, 540), (640, 360), (390, 844)]
        for w, h in sizes:
            page.set_viewport_size({"width": w, "height": h})
            assert page.evaluate("""() => {
                const root=document.documentElement, art=document.querySelector('canvas').getBoundingClientRect();
                return root.scrollWidth<=innerWidth && art.top>=0 && art.bottom<=innerHeight
                  && (innerWidth<innerHeight || root.scrollHeight<=innerHeight);
            }"""), (w, h)
        page.reload()
        assert np.array_equal(download(page), before)
        assert not errors and not remote, (errors, remote)
        version = browser.version
        browser.close()
    return {
        "chromium": version, "offline": True, "page_errors": errors,
        "dimensions": SIZE, "viewports": sizes, "rgb_comparison": counts,
        "edited_title_date_verified_in_download": True,
        "reset_and_reload_rgb_match": True,
        "click_redraw_ms": [round(x, 2) for x, _ in samples],
        "median_click_redraw_ms": round(median(x for x, _ in samples), 2),
        "click_through_two_animation_frames_ms": [round(y, 2) for _, y in samples],
        "sha256": {f: sha256((ROOT / f).read_bytes()).hexdigest()
                   for f in ("index.html", "before.png", "after.png")},
    }


if __name__ == "__main__":
    results = check()
    print(json.dumps(results, indent=2))
    notes = ROOT / "notes.json"
    if notes.exists():
        record = json.loads(notes.read_text(encoding="utf-8"))
        record["evidence"] = results
        notes.write_text(json.dumps(record, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
