"""Offline acceptance runs. Only the animation clock is controlled by the test."""
import io
import json
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright


BASE = Path(__file__).resolve().parent
URL = (BASE / "index.html").as_uri()


def run(browser, mobile):
    width, height = (390, 844) if mobile else (1280, 720)
    context = browser.new_context(
        viewport={"width": width, "height": height},
        device_scale_factor=1, has_touch=mobile, is_mobile=mobile, offline=True,
    )
    page = context.new_page()
    page.set_default_timeout(5000)
    errors, external = [], []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("request", lambda req: external.append(req.url) if not req.url.startswith("file:") else None)
    page.goto(URL + "?test")
    cdp = context.new_cdp_session(page)

    def step(dt=0):
        return page.evaluate("dt => gameTest.step(dt)", dt)

    def press(down, key="Space"):
        if mobile:
            cdp.send("Input.dispatchTouchEvent", {
                "type": "touchStart" if down else "touchEnd",
                "touchPoints": [{"x": 283, "y": 611, "id": 1}] if down else [],
            })
        elif down:
            page.keyboard.down(key)
        else:
            page.keyboard.up(key)

    def action(name):
        if mobile:
            page.locator("#" + name).tap()
        else:
            page.keyboard.press("p" if name == "pause" else "r")

    initial = step()
    assert initial["state"] == "ready" and initial["score"] == 0
    for key in (["touch"] if mobile else ["Space", "ArrowUp", "w"]):
        press(True, key)
        up = step(.45)
        press(False, key)
        down = step(.55)
        assert up["y"] < initial["y"] - 25 and down["y"] > up["y"] + 7, (up, down)
        assert down["score"] == 1 and down["particles"] > 0, down
        action("pause")
        paused = step(.7)
        assert paused["state"] == "paused" and paused["distance"] == down["distance"]
        action("pause")
        assert step()["state"] == "playing"
        loss = step(6)
        assert loss["state"] == "lost" and 520 < loss["distance"] < 586, loss
        action("reset")
        assert step() == initial

    # Follow the firefly trail by tapping/holding. Never set position or outcome.
    s, captured = initial, False
    for _ in range(320):
        i, offset = divmod(min(s["distance"] + 24, s["finish"] - 1), 100)
        a, b = s["route"][int(i):int(i)+2]
        target = a + (b - a) * offset / 100
        rise = s["y"] + s["vy"] * .18 > target
        if s["held"] != rise:
            press(rise)
        s = step(.1)
        if not mobile and not captured and s["distance"] >= 690:
            assert s["state"] == "playing" and s["score"] >= 6
            png = page.screenshot(path=BASE / "preview.png")
            image = Image.open(io.BytesIO(png)).convert("RGB")
            assert image.size == (1280, 720)
            image.save(BASE / "cover.webp", quality=94, method=6)
            captured = True
        if s["state"] != "playing":
            break
    assert s["state"] == "won" and s["distance"] == s["finish"] and s["score"] >= 25, s
    if rise:
        press(False)
    action("reset")
    assert step() == initial

    # Also check the shipped animation loop with no clock hook.
    page.goto(URL)
    assert page.evaluate("typeof window.gameTest") == "undefined"
    press(True)
    page.wait_for_function("document.querySelector('#hint').hidden")
    page.wait_for_function("""() => {
      const ctx=document.querySelector('canvas').getContext('2d');
      const x=innerWidth*(innerWidth<innerHeight?.285:.405);
      return ctx.getImageData(x,innerHeight*.564,1,1).data[0] > 215;
    }""")
    press(False)
    assert not errors and not external, (errors, external)
    print(json.dumps({
        "size": [width, height], "input": "touch" if mobile else "Space, ArrowUp, W",
        "y": [initial["y"], round(up["y"], 1), round(down["y"], 1)],
        "first_score": down["score"], "burst": down["particles"],
        "loss_x": round(loss["distance"], 1), "pause": True, "restart_after_win_and_loss": True,
        "result": s["state"], "score": s["score"], "gate_x": s["distance"],
        "page_errors": errors, "external_requests": external, "live_loop": True,
    }))
    context.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        chromium = p.chromium.launch()
        try:
            for is_mobile in (False, True):
                run(chromium, is_mobile)
        finally:
            chromium.close()
