"""Offline Chromium acceptance checks. Run with python3 checks.py."""
import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "index.html"

# Advance the regular animation callback. No game state or outcomes are injected.
CLOCK = """() => {
    let now = 10, nextFrame;
    window.requestAnimationFrame = cb => { nextFrame = cb; return 1; };
    window.advance = (ms=0) => {
        do {
            const tick = Math.min(100, ms);
            now += tick;
            nextFrame(now);
            ms -= tick;
        } while(ms > 0);
        return {...state};
    };
}"""


def run(browser, preview):
    passed = []
    errors = []
    remote = []

    def check(name, ok):
        if not ok:
            raise AssertionError(name)
        passed.append(name)
        print("PASS", name, flush=True)

    def open_page(w, h, phone=False):
        page = browser.new_page(viewport={"width": w, "height": h},
                                has_touch=phone, is_mobile=phone, offline=True)
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.on("request", lambda req: remote.append(req.url)
                if req.url.startswith(("http:", "https:")) else None)
        page.add_init_script(f"({CLOCK})()")
        page.goto(SOURCE.as_uri())
        page.evaluate("advance()")
        if preview:
            page.screenshot(path=str(ROOT / f"preview-{w}.png"))
        return page

    desktop = open_page(1280, 736)
    key = desktop.keyboard

    def tick(ms=0):
        return desktop.evaluate("ms=>advance(ms)", ms)

    def replay():
        desktop.locator("#again").click()
        s = tick()
        return (s["phase"] == "ready" and s["distance"] == s["score"] == 0
                and desktop.inner_text("#count") == "00"
                and desktop.evaluate("flies.every(f=>!f.taken)"))

    check("unobscured idle scene",
          tick(500)["phase"] == "ready" and not desktop.is_visible("#panel"))
    key.down("Space")
    rising = tick(400)
    key.up("Space")
    falling = tick(500)
    check("Space lifts, release descends", rising["y"] < 350 and
          falling["y"] > rising["y"] and falling["v"] > 0)
    key.press("p")
    frozen = tick(500)
    key.press("p")
    check("pause freezes and resumes", frozen["phase"] == "paused" and
          frozen["distance"] == falling["distance"] and
          tick(100)["distance"] > frozen["distance"])
    # Approach the first rock on purpose, staying away from both boundaries.
    for _ in range(16):
        s = tick(100)
        if s["phase"] != "playing":
            break
        if s["y"] + s["v"] * .16 > 462:
            key.down("Space")
        else:
            key.up("Space")
    key.up("Space")
    check("floating rock collision ends run",
          s["phase"] == "lost" and "rock" in desktop.inner_text("#detail")
          and 200 < s["distance"] < 315)
    check("restart after collision", replay())
    key.down("ArrowUp")
    s = tick(2400)
    key.up("ArrowUp")
    check("ceiling loss", s["phase"] == "lost" and s["y"] < 83)
    key.press("r")
    key.press("w")
    s = tick(2400)
    check("R resets, W starts, river loss", s["phase"] == "lost" and s["y"] > 653)
    assert replay()

    # A pilot that reads the firefly path and steers using physical key events.
    path = desktop.evaluate("flies.map(f=>[f.x,f.y])")
    path = [[0, 368]] + path + [[5000, 368]]
    pressed = False
    s = tick()
    for _ in range(340):
        x = s["distance"] + 16
        (x1, y1), (x2, y2) = next((a, b) for a, b in zip(path, path[1:])
                                  if a[0] <= x < b[0])
        target = y1 + (y2 - y1) * (x - x1) / (x2 - x1)
        lift = s["y"] + .162 * s["v"] > target
        if lift != pressed:
            (key.down if lift else key.up)("Space")
            pressed = lift
        s = tick(100)
        if s["phase"] != "playing":
            break
    key.up("Space")
    print("End of flight:", s)
    check("fireflies collected and score rendered",
          s["score"] == len(path) - 2 == int(desktop.inner_text("#count")))
    check("reach gate and win", s["phase"] == "won" and
          desktop.get_attribute("#route", "aria-valuenow") == "100"
          and desktop.is_visible("#again"))
    check("replay after victory", replay())

    phone = open_page(390, 844, True)
    cdp = phone.context.new_cdp_session(phone)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart",
             "touchPoints": [{"x": 170, "y": 500}]})
    up = phone.evaluate("advance(450)")
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    down = phone.evaluate("advance(600)")
    check("portrait touch rises and releases",
          up["y"] < 330 and down["v"] > 0 and not down["held"])
    host = browser.new_page(viewport={"width": 1280, "height": 720})
    host.on("pageerror", lambda exc: errors.append(str(exc)))
    host.goto(SOURCE.as_uri())
    host.evaluate("""() => {
        document.body.innerHTML='<iframe src="index.html" style="border:0;width:100%;height:100%"></iframe>';
    }""")
    frame = host.frames[-1]
    frame.wait_for_selector("canvas")
    rect = frame.locator("canvas").bounding_box()
    frame.locator("canvas").click()
    frame.wait_for_function("state.distance>0")
    check("16:9 iframe fills and starts by click",
          rect["width"] == 1280 and rect["height"] == 720)
    check("no page errors or network requests", not errors and not remote)
    print(f"{len(passed)} checks passed")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview", action="store_true",
                        help="Write desktop and portrait inspection screenshots.")
    parser.add_argument("--preserve", action="store_true",
                        help="Archive the initial HTML once before refinement.")
    options = parser.parse_args()
    if options.preserve:
        with (ROOT / "index.r1.html").open("xb") as backup:
            backup.write(SOURCE.read_bytes())
    with sync_playwright() as p:
        chromium = p.chromium.launch()
        try:
            run(chromium, options.preview)
        finally:
            chromium.close()
