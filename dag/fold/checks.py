"""Run locally with python3 -B checks.py. No server or remote resources needed."""
import hashlib
import io
import json
import math
import shutil
import struct
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parent
WIDTH, HEIGHT = 1280, 720


def render(page):
    page.evaluate("() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>{gl.finish();r()})))")
    assert page.evaluate("gl.getError()") == 0
    return Image.open(io.BytesIO(page.screenshot())).convert("RGB")


def changed(first, second):
    # Exclude all text and controls, including the changing numeric readouts.
    difference = ImageChops.difference(first, second).crop((245, 40, 975, 685))
    delta = sum(ImageStat.Stat(difference).mean) / 3
    assert delta > 1.0, f"Canvas barely changed ({delta})"
    return round(delta, 3)


def counts(page):
    return page.evaluate("[+canvas.dataset.vertices,+canvas.dataset.faces]")


def adjust(page, name, number):
    page.locator("#" + name).evaluate(
        "(el,n)=>{el.value=n;el.dispatchEvent(new Event('input',{bubbles:true}))}", number)


def check_touch(page, context):
    page.set_viewport_size({"width": 390, "height": 844})
    session = context.new_cdp_session(page)
    session.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 2})

    def touch(kind, *coords):
        points = [{"x": x, "y": y, "id": i} for i, (x, y) in enumerate(coords)]
        session.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})

    def frame():
        return render(page).crop((0, 120, 390, 495))

    before = frame()
    touch("touchStart", (115, 266))
    touch("touchMove", (253, 306))
    touch("touchEnd")
    rotated = frame()
    touch("touchStart", (120, 275), (230, 275))
    touch("touchMove", (90, 275), (265, 275))
    touch("touchEnd")
    zoomed = frame()
    for a, b in [(before, rotated), (rotated, zoomed)]:
        assert min(ImageStat.Stat(ImageChops.difference(a, b)).mean) > 1
    assert page.evaluate("pointers.size===0 && zoom>1 && Math.abs(yaw)>0.5 && pitch>0.1")


def verify_download(page):
    with page.expect_download() as event:
        page.get_by_role("button", name="Download OBJ").click()
    file = event.value
    assert file.suggested_filename.endswith(".obj")
    with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
        path = Path(tmp) / "current.obj"
        file.save_as(path)
        lines = path.read_text("utf8").splitlines()
    n = {"v": 0, "vn": 0, "f": 0}
    hashes = {key: hashlib.sha256() for key in n}
    groups = []
    for row in lines:
        key, *fields = row.split()
        if key in ("v", "vn"):
            xyz = [float(num) for num in fields]
            assert len(xyz) == 3 and all(map(math.isfinite, xyz))
            if key == "vn":
                assert abs(math.hypot(*xyz) - 1) < 1e-5
            hashes[key].update(struct.pack("<3f", *xyz))
            n[key] += 1
        elif key == "f":
            assert len(fields) == 3
            indices = []
            for ref in fields:
                v, normal = map(int, ref.split("//"))
                assert 1 <= v <= n["v"] and 1 <= normal <= n["vn"] and v == normal
                indices.append(v - 1)
            assert len(set(indices)) == 3
            hashes[key].update(struct.pack("<3I", *indices))
            n[key] += 1
        elif key == "g":
            groups.append(fields[0])
        else:
            assert key == "#"
    assert len(groups) == 3 and n["v"] == n["vn"] > 1000 and n["f"] > 1000
    assert [n["v"], n["f"]] == counts(page)
    # Hash actual GPU buffer contents, not a second call to the mesh generator.
    gpu = page.evaluate("""async () => Promise.all([0,1,3].map(async i=>{
        const target=i===3?gl.ELEMENT_ARRAY_BUFFER:gl.ARRAY_BUFFER;
        gl.bindBuffer(target,buffers[i]);
        const data=new Uint8Array(gl.getBufferParameter(target,gl.BUFFER_SIZE));
        gl.getBufferSubData(target,0,data);
        const hash=await crypto.subtle.digest('SHA-256',data);
        return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
    }))""")
    assert gpu == [hashes[k].hexdigest() for k in ("v", "vn", "f")]
    return n


def run():
    errors, requests = [], []
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--enable-unsafe-swiftshader", "--disable-background-networking"])
        context = browser.new_context(viewport={"width": WIDTH, "height": HEIGHT},
                                      offline=True, accept_downloads=True, service_workers="block")
        page = context.new_page()
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        page.on("request", lambda req: requests.append(req.url)
                if not req.url.startswith(("file:", "blob:", "data:")) else None)
        page.on("websocket", lambda ws: requests.append(ws.url))
        page.goto((ROOT / "index.html").as_uri())
        assert not errors, errors
        initial = render(page)
        assert initial.size == (WIDTH, HEIGHT)
        initial.save(ROOT / "preview.png")
        initial.save(ROOT / "cover.webp", quality=94, method=6)
        if "--archive" in sys.argv:
            number = int(sys.argv[sys.argv.index("--archive") + 1])
            folder = ROOT / "revisions" / f"{number:02}"
            folder.mkdir(parents=True, exist_ok=False)
            for filename in ["index.html", "cover.webp"]:
                shutil.copy2(ROOT / filename, folder)
        metrics = {"default": verify_download(page)}
        page.mouse.move(532, 337)
        page.mouse.down()
        page.mouse.move(767, 408, steps=8)
        page.mouse.up()
        rotated = render(page)
        metrics["orbit_delta"] = changed(initial, rotated)
        page.mouse.wheel(0, -150)
        metrics["zoom_delta"] = changed(rotated, render(page))
        page.locator("#reset").click()
        prev, prev_counts = render(page), counts(page)
        for name, number in [("pleats", 36), ("twist", -34), ("sweep", .45), ("glow", .32)]:
            adjust(page, name, number)
            current, sizes = render(page), counts(page)
            metrics[name + "_delta"] = changed(prev, current)
            if name in ("pleats", "twist"):
                assert all(a != b for a, b in zip(sizes, prev_counts))
                metrics[name + "_counts"] = sizes
            prev, prev_counts = current, sizes
        metrics["edited"] = verify_download(page)
        page.locator("#reset").click()
        page.mouse.move(500, 300)
        difference = ImageChops.difference(initial, render(page)).crop((245, 40, 975, 685))
        assert max(ImageStat.Stat(difference).mean) < .01, difference.getbbox()
        check_touch(page, context)
        metrics["touch_orbit_and_pinch"] = True
        assert not errors and not requests, (errors, requests)
        metrics.update(page_errors=len(errors), network_requests=len(requests))
        browser.close()
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    run()
