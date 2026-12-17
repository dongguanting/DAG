"""Offline input-driven smoke/regression checks. No screenshots are written."""
from pathlib import Path

from playwright.sync_api import sync_playwright


URL = Path(__file__).with_name("index.html").resolve().as_uri()
# Only virtualize frame timing. Chromium handles input, drawing and simulation.
FRAMES = """
let nextFrame,now=100;
window.requestAnimationFrame = cb => {nextFrame = cb; return 1};
window.advance = ms => {
  while (ms > 0) {
    const dt = Math.min(64, ms);
    now += dt;
    nextFrame(now);
    ms -= dt;
  }
}
"""


def new_game(browser, width, height, touch=False):
    page = browser.new_page(viewport={"width": width, "height": height},
                            has_touch=touch, is_mobile=touch, offline=True)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.add_init_script(FRAMES)
    page.goto(URL)
    page.evaluate("advance(64)")
    assert not errors, errors
    assert page.evaluate("phase === 'ready' && lives === 3 && count === 0")
    assert page.evaluate("document.body.scrollWidth===innerWidth && "
                         "document.body.scrollHeight===innerHeight")
    return page, errors


def step(page, ms):
    page.evaluate("ms => advance(ms)", ms)


def move(page, x, y):
    dest = page.evaluate("([a,b]) => [(a-L)*innerWidth/W, b*innerHeight/736]", [x, y])
    page.mouse.move(*dest)


def approach(page, n):
    goal = page.evaluate("i => goal(i)", n)
    move(page, *goal)
    if n == 0:
        page.mouse.down()
    remaining = page.evaluate("Math.ceil(timeLeft*1000)+12")
    step(page, remaining)
    assert page.evaluate("count") == n + 1, page.evaluate("[phase,index,x,y,count,message]")


def run():
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        host = browser.new_page(offline=True)
        host.goto(URL)
        host.set_content('<iframe width="1000" height="600" src="index.html"></iframe>')
        frame = host.frames[-1]
        assert frame.evaluate("[innerWidth,innerHeight,phase]") == [1000, 600, "ready"]
        frame.locator("canvas").click(position={"x": 340, "y": 330})
        host.keyboard.down("ArrowRight")
        frame.wait_for_function("phase==='playing' && vx>100 && x>X(408)+10", timeout=3000)
        host.keyboard.up("ArrowRight")
        host.close()
        print("PASS real-time 1000x600 iframe click-to-focus and keyboard steering")

        pg, errors = new_game(browser, 1000, 600)
        x0, y0 = pg.evaluate("[x,y]")
        pg.keyboard.down("ArrowRight")
        pg.keyboard.down("w")
        step(pg, 230)
        pg.keyboard.up("ArrowRight")
        pg.keyboard.up("w")
        x1, y1, bank1, v1 = pg.evaluate("[x,y,bank,vx]")
        assert x1 > x0 + 28 and y1 < y0 - 24 and bank1 > .25
        step(pg, 96)
        assert pg.evaluate("x") > x1 and 0 < pg.evaluate("vx") < v1
        pg.keyboard.press("p")
        frozen = pg.evaluate("[x,y,elapsed,clock,phase]")
        step(pg, 680)
        assert frozen[-1] == "paused" and frozen == pg.evaluate("[x,y,elapsed,clock,phase]")
        pg.keyboard.press("p")
        assert pg.evaluate("phase === 'playing'")
        pg.keyboard.press("r")
        assert pg.evaluate("phase === 'ready' && timeLeft === 3.45 && vx===0")
        print("PASS 1000x600 keyboard, inertia, bank, pause/resume and restart")

        u, v = pg.evaluate("goal(0)")
        move(pg, u - 157, v)
        pg.mouse.down()
        step(pg, 3500)
        assert pg.evaluate("lives===2 && count===0 && message==='Stamp edge'")
        move(pg, 235, 581)
        step(pg, 6700)
        assert pg.evaluate("phase==='lost' && lives===0 && count===0")
        pg.mouse.up()
        pg.mouse.click(500, 300)
        assert pg.evaluate("phase==='ready' && index===0 && lives===3")
        print("PASS rim collision, missed gates, loss and click restart")

        approach(pg, 0)
        approach(pg, 1)
        move(pg, *pg.evaluate("obstacle()"))
        step(pg, 2050)
        assert pg.evaluate("balloonHit && lives===2 && message==='Balloon!'")
        step(pg, 160)
        assert pg.evaluate("lives===2")
        pg.mouse.up()
        pg.keyboard.press("r")
        print("PASS balloon collision, one heart deducted")

        for i in range(12):
            approach(pg, i)
        pg.mouse.up()
        assert pg.evaluate("phase==='won' && lives===3 && count===12")
        pg.keyboard.press("Enter")
        assert pg.evaluate("phase==='ready' && index===0 && count===0 && lives===3")
        assert not errors, errors
        pg.close()
        print("PASS all 12 deliveries, no damage, finish and replay")

        mobile, errors = new_game(browser, 390, 844, True)
        session = mobile.context.new_cdp_session(mobile)
        for kind, pts in [
            ("touchStart", [{"x": 112, "y": 508}]),
            ("touchMove", [{"x": 235, "y": 367}]),
        ]:
            session.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": pts})
            step(mobile, 62)
        step(mobile, 3410)
        session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        assert mobile.evaluate("count===1 && lives===3 && !pointer")
        mobile.touchscreen.tap(353, 36)
        assert mobile.evaluate("phase==='paused'")
        mobile.touchscreen.tap(353, 36)
        assert mobile.evaluate("phase==='playing'")
        mobile.touchscreen.tap(306, 36)
        assert mobile.evaluate("phase==='ready' && count===0")
        assert not errors, errors
        print("PASS 390x844 native touch drag, delivery, pause/resume and restart")
        browser.close()


if __name__ == "__main__":
    run()
