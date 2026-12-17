"""Run with Python 3 and Playwright Chromium. No server or persistent downloads."""
import hashlib
import json
import math
from pathlib import Path

from playwright.sync_api import sync_playwright


SOURCE = Path(__file__).with_name("index.html").resolve()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def settled(frame):
    frame.wait_for_function("document.querySelector('canvas').dataset.quality === 'final'")


def view(frame):
    settled(frame)
    return frame.evaluate("""() => {
        const data = ctx.getImageData(0,0,canvas.width,canvas.height).data;
        let hash=0, lit=0;
        for (let i=0;i<data.length;i+=4) {
            if (data[i]>225 && data[i+1]>120 && data[i]-data[i+2]>30) lit++;
            hash = Math.imul(hash^data[i+1],16777619);
        }
        const controls = ['#pleats','#twist','#export'].every(id=>{
            const r=document.querySelector(id).getBoundingClientRect();
            return r.width>0 && r.height>0 && r.top>=0 && r.left>=0 &&
                r.right<=innerWidth && r.bottom<=innerHeight;
        });
        if (!controls || lit < data.length/400) throw Error('Framing or lighting failure');
        return {hash,yaw:model.yaw,pitch:model.pitch};
    }""")


def download(page, frame, n, twist):
    """Compare the downloaded file to the actual buffers and measure its fold profile."""
    assert frame.locator("#count").inner_text() == str(n)
    assert frame.locator("#angle").inner_text() == f"{twist}°"
    with page.expect_download() as event:
        frame.locator("#export").click()
    file = event.value
    assert file.suggested_filename == f"Fold-07_{n}_{twist}.obj"
    data = file.path().read_bytes()
    text = data.decode("ascii")
    totals = frame.evaluate("""text => {
        const lines=text.trimEnd().split('\\n');
        let line=1, vertices=0, triangles=0;
        for (const {name,pos,tri} of model.parts) {
            if(lines[line++]!=='o '+name) throw Error('Group mismatch');
            for(let i=0;i<pos.length;i+=3) {
                const v=lines[line++].split(' ');
                if(v.length!==4 || v[0]!=='v') throw Error('Malformed vertex');
                for(let j=0;j<3;j++)
                    if(!(Math.abs(+v[j+1]-pos[i+j])<=5.01e-8)) throw Error('Position mismatch');
            }
            for(let i=0;i<tri.length;i+=3) {
                const f=lines[line++].split(' ');
                if(f.length!==4 || f[0]!=='f' || new Set(f.slice(1)).size!==3)
                    throw Error('Malformed triangle');
                for(let j=0;j<3;j++)
                    if(+f[j+1]!==vertices+1+tri[i+j] || tri[i+j]>=pos.length/3)
                        throw Error('Index mismatch');
            }
            vertices+=pos.length/3;
            triangles+=tri.length/3;
        }
        if (line!==lines.length) throw Error('Extra data');
        return {vertices,triangles,parts:model.parts.length};
    }""", text)
    assert totals["parts"] == 6
    shade = text.split("o Pleated_shade\n", 1)[1].split("\nf ", 1)[0].splitlines()
    cols = n * 10
    assert len(shade) == cols * 121

    def ring(start):
        xyz = [list(map(float, line.split()[1:])) for line in shade[start:start + cols]]
        radii = [math.hypot(x, z) for x, _, z in xyz]
        peaks = [i for i, r in enumerate(radii) if radii[i-1] < r > radii[(i+1) % cols]]
        assert len(peaks) == n
        x, _, z = xyz[peaks[0]]
        return math.degrees(math.atan2(x, z))

    measured = ring(len(shade)-cols) - ring(0)
    assert abs(measured - twist) < 0.0001
    return dict(totals, pleats=n, twist=round(measured, 3), sha256=sha(data))


def run():
    errors, requests = [], []
    report = {"source_sha256": sha(SOURCE.read_bytes())}
    with sync_playwright() as toolkit:
        browser = toolkit.chromium.launch()
        report["chromium"] = browser.version
        context = browser.new_context(offline=True, has_touch=True, viewport={"width":1280,"height":736})
        context.on("request", lambda req: requests.append(req.url) if req.url.startswith("http") else None)
        page = context.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(SOURCE.as_uri())
        view(page.main_frame)
        page.set_content('<style>body{margin:0}iframe{border:0}</style>'
                         f'<iframe width="960" height="540" src="{SOURCE.as_uri()}"></iframe>')
        frame = page.frames[1]
        assert frame.evaluate("[innerWidth,innerHeight]") == [960, 540]
        initial = view(frame)
        exports = [download(page, frame, 32, 54)]
        page.mouse.move(470, 220)
        page.mouse.down()
        page.mouse.move(605, 298, steps=5)
        page.mouse.up()
        moved = view(frame)
        assert moved["yaw"] > 45 and moved["pitch"] > 25 and initial["hash"] != moved["hash"]
        frame.locator("canvas").press("Home")
        assert view(frame) == initial
        frame.locator("#pleats").press("End")
        more = view(frame)
        exports.append(download(page, frame, 52, 54))
        frame.locator("#twist").press("Home")
        reverse = view(frame)
        exports.append(download(page, frame, 52, -90))
        assert len({v["hash"] for v in (initial, more, reverse)}) == 3
        assert exports[0]["vertices"] < exports[1]["vertices"] == exports[2]["vertices"]
        assert len({e["sha256"] for e in exports}) == 3
        report["exports"] = exports
        page.set_viewport_size({"width":390, "height":844})
        page.goto(SOURCE.as_uri())
        mobile = view(page.main_frame)
        session = context.new_cdp_session(page)
        for kind, points in [("touchStart", [{"x":190,"y":355}]),
                             ("touchMove", [{"x":110,"y":420}]), ("touchEnd", [])]:
            session.send("Input.dispatchTouchEvent", {"type":kind, "touchPoints":points})
        touched = view(page.main_frame)
        assert touched["yaw"] < -20 and touched["pitch"] > 20 and mobile["hash"] != touched["hash"]
        context.close()
        browser.close()
    assert not requests and not errors, (requests, errors)
    report.update(mouse_orbit=True, touch_orbit=True, home_pixel_match=True,
                  http_requests=len(requests), page_errors=len(errors))
    return report


if __name__ == "__main__":
    print(json.dumps(run(), indent=2))
