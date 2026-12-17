"""Offline Playwright flight trials. Run python3 -B checks.py in this directory."""
from pathlib import Path
from playwright.sync_api import sync_playwright

url = Path("index.html").resolve().as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 736}, has_touch=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""window.requestAnimationFrame=fn=>window.nextFrame=fn;
        window.fly=seconds=>{
            while(seconds>0){let dt=Math.min(seconds,1/90);update(dt);seconds-=dt}
            render()
        }""")
    page.goto(url)
    js, key = page.evaluate, page.keyboard
    key.down("ArrowRight")
    js("nextFrame(0);nextFrame(60);nextFrame(120);nextFrame(180)")
    assert js("mode==='flying' && plane.roll>0.16 && plane.vx>200")
    if not Path("preview.png").exists():
        from PIL import Image
        page.screenshot(path="preview.png")
        with Image.open("preview.png") as image:
            assert image.size == (1280, 736)
            image.save("cover.webp", quality=89)
    key.up("ArrowRight")
    x, vx = js("[plane.x, plane.vx]")
    js("fly(.15)")
    assert js("plane.x") > x and 0 < js("plane.vx") < vx
    key.press("Space")
    before = js("[distance,plane.x,plane.y]")
    js("fly(1)")
    assert js("mode==='paused'") and js("[distance,plane.x,plane.y]") == before
    key.press("Space")
    js("fly(1.7)")
    assert js("mode==='lost' && feedback==='Clipped the stamp'"), js("[mode,plane,feedback]")
    key.press("Enter")
    assert js("distance===0 && mode==='ready' && points===0")
    key.down("d")
    js("fly(1)")
    key.up("d")
    js("fly(1.3)")
    assert js("feedback==='Clipped the stamp'")
    key.press("r")
    key.down("w")
    key.down("d")
    js("fly(1.15)")
    key.up("w")
    js("fly(1.9)")
    key.up("d")
    assert js("feedback==='Lighthouse collision'"), js("[mode,plane,distance,feedback]")
    key.press("r")
    key.down("ArrowLeft")
    js("fly(1.4)")
    key.up("ArrowLeft")
    assert js("feedback==='Clipped a rooftop'")
    print("Bank, coasting, pause/resume, frame, lighthouse and roof collisions passed.")

    # Test a true iframe. Key durations are calculated from the intended targets;
    # there are no position, score or state overrides.
    page.set_content(f'<body style="margin:0"><iframe style="border:0" width="1000" height="600" src="{url}"></iframe>')
    frame = page.frames[-1]
    frame.locator("canvas").focus()
    js = frame.evaluate
    assert js("innerWidth===1000 && innerHeight===600")
    for i, (_, x, y) in enumerate(js("route")):
        dx, dy = js(f"[{x}-plane.x,{y}-plane.y]")
        legs = sorted([(abs(dx)/393, "ArrowRight" if dx > 0 else "ArrowLeft"),
                       (abs(dy)/287, "ArrowDown" if dy > 0 else "ArrowUp")])
        for _, k in legs:
            key.down(k)
        t = 0
        for duration, k in legs:
            js(f"fly({duration-t})")
            key.up(k)
            t = duration
        js(f"fly((route[{i}][0]-distance)/353+.03)")
        assert js("points") == i+1, js("[plane,mode,distance,feedback]")
    js("fly(1)")
    assert js("mode==='won' && points===8")
    key.press("r")
    assert js("mode==='ready' && points===0")
    print("1000x600 iframe: 8/8 stamps and delivery, then successful reset.")

    page.set_viewport_size({"width": 390, "height": 844})
    page.goto(url)
    js = page.evaluate
    session = page.context.new_cdp_session(page)
    for event, touches in [
        ("touchStart", [{"x": 140, "y": 590}]),
        ("touchMove", [{"x": 230, "y": 540}]),
    ]:
        session.send("Input.dispatchTouchEvent", {"type": event, "touchPoints": touches})
    js("fly(1.84)")
    session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    assert js("points===1 && mode==='flying' && plane.x>80 && plane.y<445 && !drag")
    page.touchscreen.tap(303, 37)
    assert js("mode==='paused'")
    page.touchscreen.tap(352, 37)
    assert js("mode==='ready'")
    assert not errors, errors
    print("390x844: touch drag scored one stamp, touch pause and restart passed.")
    browser.close()
