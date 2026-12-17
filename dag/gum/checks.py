"""Run from this directory with python3 -B checks.py. No server or network."""
from pathlib import Path
from hashlib import sha256
import sys

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parent
URL = (ROOT / "index.html").as_uri()
PREVIEW = ROOT / "preview.png"
COVER = ROOT / "cover.webp"

# Control only the browser's frame clock. No teleports, synthetic contacts, score
# changes, game function calls or level changes from the test harness.
CLOCK = """
let nextFrame, ticks=0;
window.requestAnimationFrame = f => {nextFrame=f};
window.frameTicks = n => {
    if (!ticks) nextFrame(0);
    while (n>0) {
        const count=Math.min(n,7);
        ticks+=count;n-=count;
        nextFrame(ticks*1000/120+.05);
    }
};
"""
STATE = """() => ({
    mode, life, score, secured, level, muted, time, cam,
    x:player.x, y:player.y, vy:player.vy, charge:player.charge,
    contact:platforms.indexOf(player.ground), sag:platforms[0].sag,
    width:innerWidth,height:innerHeight,
    collected:sweets.filter(a=>a.got).length,
    message:document.querySelector('output').textContent
})"""


class Run:
    def __init__(self, browser, width, height, phone=False, embed=False):
        self.errors = []
        self.remote = []
        self.page = page = browser.new_page(
            viewport={"width": width, "height": height},
            has_touch=phone, is_mobile=phone, device_scale_factor=1,
        )
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        page.on("request", lambda r: self.remote.append(r.url)
                if r.url.startswith(("https:", "http:")) else None)
        page.add_init_script(CLOCK)
        if embed:
            # Exercise the actual iframe coordinate space and keyboard focus.
            page.set_content('<style>*{margin:0;border:0}</style>'
                             '<iframe width="1000" height="600"></iframe>')
            self.frame = page.frames[1]
            self.frame.locator("body").wait_for(state="attached")
            self.frame.set_content((ROOT / "index.html").read_text())
            self.frame.locator("canvas").focus()
        else:
            page.goto(URL)
            self.frame = page
        self.keyboard = page.keyboard
        self.step(0)
        assert not self.errors, self.errors

    def step(self, ticks):
        self.frame.evaluate("n=>frameTicks(n)", ticks)
        return self.frame.evaluate(STATE)

    def hold(self, key, ticks):
        self.keyboard.down(key)
        out = self.step(ticks)
        self.keyboard.up(key)
        return out

    def press(self, key):
        self.keyboard.press(key)

    def close(self):
        assert not self.errors and not self.remote, (self.errors, self.remote)
        self.page.close()


def preview(browser):
    from PIL import Image
    if PREVIEW.exists() or COVER.exists():
        raise FileExistsError("Existing artwork is immutable. Run without --capture.")
    run = Run(browser, 1280, 736)
    run.step(138)
    pose = run.hold("ArrowRight", 19)
    assert pose["mode"] == "play" and pose["vy"] < 0 and pose["x"] > 140, pose
    run.page.screenshot(path=PREVIEW)
    with Image.open(PREVIEW) as image:
        assert image.size == (1280, 736)
        image.convert("RGB").save(COVER, format="WEBP", quality=89)
    run.close()


def interactions(browser):
    run = Run(browser, 1000, 600, embed=True)
    start = run.step(0)
    assert (start["width"], start["height"]) == (1000, 600)
    compressed = run.step(117)
    assert compressed["contact"] == 0 and compressed["sag"] > 8, compressed
    bounce = run.step(12)
    assert bounce["vy"] < -640 and bounce["contact"] == -1, bounce
    run.press("p")
    stopped = run.step(60)
    assert stopped["mode"] == "paused" and stopped["time"] == bounce["time"]
    run.press("Escape")
    run.press("m")
    assert run.step(1)["muted"]
    run.press("m")
    run.press("r")
    assert run.hold("a", 32)["x"] < 63
    run.press("r")
    for lives in (2, 1, 0):
        hit = run.hold("ArrowRight", 39)
        assert hit["x"] > 190 and hit["collected"] == hit["score"] == 1, hit
        popped = run.step(68)
        assert popped["mode"] == "pop" and popped["life"] == lives, popped
        assert abs(popped["x"] - 210) < 10 and popped["y"] < 500, popped
        reset = run.step(94)
        assert reset["mode"] == ("play" if lives else "lost"), reset
    run.press("Enter")
    retry = run.step(1)
    assert retry["life"] == 3 and retry["score"] == 0 and retry["mode"] == "play"
    run.close()
    print("PASS 1000x600 iframe: spring contact, rebound, mute, pause, both directions,"
          " candy, repeated spike damage, loss, retry")


def campaign(browser):
    run = Run(browser, 1280, 736)
    run.keyboard.down("ArrowRight")
    landed = run.step(92)
    assert landed["contact"] == 1 and landed["score"] == 1, landed
    first = run.step(343)
    run.keyboard.up("ArrowRight")
    assert first["mode"] == "clear" and first["score"] == 5, first
    run.press("Enter")
    run.hold("d", 126)
    run.step(18)
    second = run.hold("d", 388)
    assert second["level"] == 1 and second["mode"] == "clear", second
    run.press("Enter")
    # Missing the third-stage lift sends the gum into the pit.
    pit = run.hold("ArrowRight", 276)
    assert pit["y"] > 780 and pit["mode"] == "pop", pit
    run.press("r")
    assert run.step(120)["life"] == 3
    run.hold("ArrowRight", 6)
    run.step(18)
    won = run.hold("ArrowRight", 420)
    assert won["mode"] == "won" and won["level"] == 2 and won["x"] >= 1095, won
    assert won["secured"] == first["score"] + second["score"]
    run.press("Enter")
    new = run.step(1)
    assert new["mode"] == "play" and new["level"] == new["secured"] == new["score"] == 0
    run.close()
    print(f"PASS keyboard campaign: three gates, pit, stage restart, win "
          f"({won['secured'] + won['score']}/24), replay")


def phone(browser):
    run = Run(browser, 390, 844, phone=True)
    session = run.page.context.new_cdp_session(run.page)

    def finger(kind, x=None):
        session.send("Input.dispatchTouchEvent", {
            "type": kind, "touchPoints": [] if x is None else [{"x": x, "y": 788}]
        })

    finger("touchStart", 334)
    forward = run.step(116)
    assert forward["cam"] > 90 and forward["x"] > 390 and forward["score"] > 0, forward
    finger("touchMove", 52)
    back = run.step(41)
    assert back["x"] < forward["x"] - 27 and back["cam"] < forward["cam"], back
    finger("touchEnd")
    run.page.touchscreen.tap(351, 38)
    assert run.step(8)["mode"] == "paused"
    run.page.touchscreen.tap(195, 517)
    assert run.step(1)["mode"] == "play"
    run.page.set_viewport_size({"width": 844, "height": 390})
    rotated = run.step(1)
    assert rotated["width"] == 844 and rotated["height"] == 390, rotated
    run.close()
    print("PASS touch: portrait, scrolling, drag reversal, pause, restart, landscape")


if __name__ == "__main__":
    digest = sha256(PREVIEW.read_bytes()).digest() if PREVIEW.exists() else None
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        interactions(browser)
        campaign(browser)
        phone(browser)
        if "--capture" in sys.argv:
            preview(browser)
        browser.close()
    if digest:
        assert sha256(PREVIEW.read_bytes()).digest() == digest
        print("PASS saved preview is unchanged")
