"""Run from this directory with python3 -B checks.py. No network or server."""
from collections import Counter
from hashlib import sha256
from math import isfinite
from pathlib import Path
from tempfile import TemporaryDirectory
import re
import sys

from PIL import Image
from playwright.sync_api import sync_playwright


HERE = Path(__file__).resolve().parent
PREVIEW = HERE / "preview.png"
COVER = HERE / "cover.webp"
URL = (HERE / "index.html").as_uri()


def verify_obj(path, expected):
    """Verify each exported shell alone, with global, one-based OBJ indices."""
    groups = []
    vertices = [None]
    triangles = 0
    volume = 0
    edges = Counter()

    def finish():
        if groups:
            assert volume > 0 and edges, groups[-1]
            assert all(n == 1 and edges[b, a] == 1 for (a, b), n in edges.items()), groups[-1]
            edges.clear()

    for line in path.read_text().splitlines():
        if line.startswith("g "):
            finish()
            groups.append(line[2:])
            base = len(vertices)
            volume = 0
        elif line.startswith("v "):
            pt = tuple(map(float, line.split()[1:]))
            assert len(pt) == 3 and all(map(isfinite, pt))
            vertices.append(pt)
        elif line.startswith("f "):
            i, j, k = map(int, line.split()[1:])
            assert min(i, j, k) >= base
            edges.update([(i, j), (j, k), (k, i)])
            ax, ay, az = vertices[i]
            bx, by, bz = vertices[j]
            cx, cy, cz = vertices[k]
            ux, uy, uz = bx-ax, by-ay, bz-az
            vx, vy, vz = cx-ax, cy-ay, cz-az
            x, y, z = uy*vz-uz*vy, uz*vx-ux*vz, ux*vy-uy*vx
            assert x*x+y*y+z*z > 1e-15, groups[-1]
            volume += ax*x+ay*y+az*z
            triangles += 1
    finish()
    assert len(groups) == len(set(groups)) == len(expected) >= 20
    assert groups == expected
    print(f"OBJ: {len(groups)} closed oriented groups, {len(vertices)-1} vertices, {triangles} triangles")


def verify_source(path, names):
    scad = path.read_text()
    assert "NaN" not in scad and "undefined" not in scad
    for key, value in {"gear_module": 1.05, "face_width": 8.5, "extension": 16.5,
                       "explosion": 0.58}.items():
        assert f"{key} = {value};" in scad
    for keyword in ("polyhedron(", "rotate_extrude(", "difference()", "module bore_circle",
                    "half_face", "section(", "scale([gear_module", "+extension"):
        assert keyword in scad, keyword
    for name in names:
        assert scad.count("module "+name+"()") == 1
        assert re.search(r"^color\(.*\) place\(.*\) "+name+r"\(\);$", scad, re.M)
    stack = []
    for c in re.sub(r"//.*", "", scad):
        if c in "{[(":
            stack.append(c)
        if c in "}])":
            assert stack.pop() == "{[("["}])".index(c)]
    assert not stack
    print(f"SCAD: {len(names)} named placements, current parameters, section generators, balanced delimiters")


GEARS = """() => {
 const circ=(prefix,station)=>{
  let g=parts.find(p=>p.name.startsWith(prefix)).g,n=g.recipe.n;
  return g.V.slice(n*station,n*(station+1));
 };
 let sun=circ('Sun gear',1),ring=circ('Internal ring',12),planet=circ('Planet 1',1);
 const crossings=(loop,r)=>loop.filter(([x,y],i)=>hypot(x,y)>r&&hypot(...loop[(i+1)%loop.length].slice(0,2))<=r).length;
 function radial(loop,x,y){
  let a=atan2(y,x),n=loop.length,j=Math.floor(n*(a/T+1));
  let [x0,y0]=loop[j%n],[x1,y1]=loop[(j+1)%n];
  return (x0*y1-x1*y0)/((y1-y0)*cos(a)-(x1-x0)*sin(a));
 }
 let gaps=[];
 for(let [i,p] of parts.entries())if(/^Planet [123]/.test(p.name)){
  let [a,b]=position(i,0),sg=100,rg=100;
  for(let loop of [planet,sun,ring])for(let [x,y] of loop){
   if(loop===planet){
    x+=a;y+=b;sg=min(sg,hypot(x,y)-radial(sun,x,y));rg=min(rg,radial(ring,x,y)-hypot(x,y));
   }else{
    x-=a;y-=b;let d=hypot(x,y)-radial(planet,x,y);
    if(loop===sun)sg=min(sg,d);else rg=min(rg,d);
   }
  }
  gaps.push([hypot(a,b),sg,rg]);
 }
 return [[crossings(sun,9),crossings(planet,9),crossings(ring,27)],gaps];
}"""


def run():
    capture = "--capture" in sys.argv
    if capture and (PREVIEW.exists() or COVER.exists()):
        raise FileExistsError("Capture is one-time only; run without --capture to retest.")
    before = sha256(PREVIEW.read_bytes()).digest() if PREVIEW.exists() else None
    with TemporaryDirectory(dir=HERE) as temp, sync_playwright() as pw:
        browser = pw.chromium.launch(downloads_path=temp)
        page = browser.new_page(viewport={"width": 1280, "height": 736}, offline=True)
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
        page.goto(URL)
        assert not errors, errors
        assert page.evaluate("spacing===1 && !solo && selected<0 && gl.getError()===0")
        assert page.locator("#tags button").count() == 6
        assert page.evaluate("""annotations.every(([prefix,name,point])=>{
            let id=parts.findIndex(p=>p.name.startsWith(prefix));
            return pick(...project(id,point))===id;
        })""")
        if capture:
            page.screenshot(path=PREVIEW)
            with Image.open(PREVIEW) as image:
                assert image.size == (1280, 736)
                image.convert("RGB").save(COVER, "WEBP", quality=89)
        counts, gaps = page.evaluate(GEARS)
        assert counts == [18, 18, 54] and len(gaps) == 3
        assert all(abs(d-18) < 1e-7 and min(s, r) > 0 for d, s, r in gaps)
        print("Teeth (sun, planet, ring):", counts, "minimum sampled radial gap:", round(min(min(s, r) for d, s, r in gaps), 5))
        page.set_content(f'<body style="margin:0"><iframe style="border:none" width="1000" height="600" src="{URL}"></iframe>')
        frame = page.frames[1]
        frame.wait_for_selector("#tags button")
        assert frame.evaluate("innerWidth===1000&&innerHeight===600")
        assert frame.evaluate("parts.length===new Set(parts.map(p=>p.name)).size")
        click = lambda selector: frame.locator(selector).click(timeout=7000)
        click("#labels")
        assert frame.locator("#tags button").count() == 0
        click("#labels")
        # Pick a visible point on the cover rather than using a menu shortcut.
        x, y = frame.evaluate("project(parts.findIndex(p=>p.name==='Input cover'),[-12,31,3])")
        page.mouse.click(x, y)
        assert frame.locator("#name").inner_text() == "Input cover"
        click("#isolate")
        assert frame.evaluate("solo")
        page.mouse.move(488, 324)
        page.mouse.down()
        page.mouse.move(560, 375, steps=4)
        page.mouse.up()
        page.mouse.wheel(0, -140)
        frame.wait_for_function("zoom>1 && Math.abs(yaw-homeYaw)>.1 && Math.abs(elev-homeElev)>.1")
        click("#home")
        assert frame.evaluate("zoom===1 && yaw===homeYaw && elev===homeElev")
        click("#isolate")
        click("#info .close")
        click("#animate")
        frame.wait_for_function("spacing===0")
        assert frame.evaluate("parts.filter(p=>p.name.includes('gear ·')).every(p=>p.p[2]===0)")
        click("#animate")
        frame.wait_for_function("spacing===1")
        frame.locator("#explode").fill("58")
        assert frame.evaluate("spacing===.58")
        click('[data-panel="parts"]')
        frame.locator("#list button").filter(has_text="Planet carrier").click()
        assert frame.locator("#name").inner_text() == "Planet carrier"
        click("#info .close")
        click('[data-panel="dimensions"]')
        for selector in ("#module", "#width", "#reach"):
            frame.locator(selector).press("ArrowRight")
        frame.wait_for_function("""mod===1.05 &&
           Math.max(...parts[0].g.V.map(p=>p[2]))===22.5 &&
           Math.min(...parts[14].g.V.map(p=>p[2]))===-4.25""", timeout=6000)
        names = frame.evaluate("parts.map(token)")
        click('[data-panel="exports"]')
        for ext, check in (("obj", verify_obj), ("scad", verify_source)):
            with page.expect_download(timeout=15000) as event:
                click("#"+ext)
            download = event.value
            assert download.suggested_filename.endswith("."+ext)
            path = Path(temp)/("test."+ext)
            download.save_as(path)
            check(path, names)
        page.set_viewport_size({"width": 390, "height": 844})
        page.goto(URL)
        assert page.evaluate("portrait && document.documentElement.scrollWidth===innerWidth")
        for selector in ("nav button", "footer button", "#tags button"):
            assert page.locator(selector).evaluate_all("""els=>els.every(e=>{
              let b=e.getBoundingClientRect();
              return b.left>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight&&b.top>=0;
            })""")
        page.locator('[data-panel="parts"]').click()
        page.locator("#list button").last.click()
        page.locator("#isolate").click()
        assert page.evaluate("solo && selected===parts.length-1")
        page.locator("#info .close").click()
        page.locator("#plus").click()
        assert page.evaluate("zoom>1&&!solo")
        page.locator("#minus").click()
        assert page.evaluate("zoom===1")
        assert not errors, errors
        browser.close()
    if before:
        assert before == sha256(PREVIEW.read_bytes()).digest()
    print("PASS: offline desktop, 1000×600 iframe, mobile, orbit, zoom, picking, isolate, spacing, dimensions, downloads")


if __name__ == "__main__":
    run()
