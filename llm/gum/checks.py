"""Run from this directory with python3 -B checks.py. No network or game-state overrides."""
from pathlib import Path
from playwright.sync_api import sync_playwright

url = Path("index.html").resolve().as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1280, "height": 736}, has_touch=True)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.add_init_script("window.requestAnimationFrame=fn=>{window.drawFrame=fn}")
    page.goto(url)
    js = page.evaluate
    key = page.keyboard
    # Drive the game's actual animation callback with a deterministic clock.
    js("""() => { window.tick=0; drawFrame(0);
       window.run=n=>{while(n--) drawFrame(++tick*1000/120)} }""")
    key.down("ArrowRight")
    js("run(8)")
    key.up("ArrowRight")
    js("run(56)")
    assert js("state==='play' && p.vy<0 && p.x>132 && hits[0]>0")
    if not Path("preview.png").exists():
        from PIL import Image
        page.screenshot(path="preview.png")
        with Image.open("preview.png") as image:
            assert image.size == (1280, 736)
            image.save("cover.webp", quality=89)
    key.press("Space")
    before = js("[p.x,p.y,time]")
    js("run(32)")
    assert js("state==='paused'") and js("[p.x,p.y,time]") == before
    key.press("Space")
    key.down("a")
    js("run(18)")
    assert js("state==='play' && p.vx<0")
    key.up("a")
    key.press("r")
    key.down("d")
    js("run(200)")
    assert js("state==='lost' && p.y<526 && p.x>565 && score>0")
    key.up("d")
    key.press("Enter")
    assert js("state==='ready' && score===0 && items.every(Boolean)")
    # Hold and release on each bounce; no teleporting or synthetic collisions.
    page.set_viewport_size({"width": 1000, "height": 600})
    js("resize()")
    for target, floor in [(382, 389), (675, 490), (828, 338), (1140, None)]:
        key.down("ArrowRight")
        js(f"for(let i=0;i<200 && p.x<{target} && state==='play';i++)run(1)")
        key.up("ArrowRight")
        if floor:
            js(f"for(let i=0;i<200 && !(p.vy<0 && Math.abs(p.y-{floor})<6);i++)run(1)")
            assert js(f"Math.abs(p.y-{floor})<6 && p.vy<0")
        else:
            js("run(130)")
    assert js("state==='won' && score>=300")
    print("Finish:", js("score"), "points. Platform, crystal, steering, pause and restart passed.")
    page.set_viewport_size({"width": 390, "height": 844})
    key.press("r")
    js("resize()")
    # CDP dispatches real held touch, including pointer capture and release.
    session = page.context.new_cdp_session(page)
    session.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": 345, "y": 805}]})
    js("run(56)")
    session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    js("run(152)")
    assert js("p.x>260 && p.x<295 && state==='lost' && p.y>610"), js("[p,state]")
    page.touchscreen.tap(356, 33)
    assert js("state==='ready'")
    assert not errors, errors
    print("Mobile touch steering, syrup loss and touch reset passed.")
    browser.close()
