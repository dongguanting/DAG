"""Offline acceptance checks. Run from this directory with python3 -B checks.py."""
import hashlib
import math
from collections import Counter
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
URL = (ROOT / "index.html").as_uri()
PREVIEW = ROOT / "preview.png"


def inspect_mesh(text):
    """Check the downloaded OBJ, not a second copy of the model."""
    points = [None]
    groups = {}
    count = 0
    for row in text.splitlines():
        key, _, args = row.partition(" ")
        if key == "o":
            name = args
        elif key == "g":
            assert name == args and name not in groups
            edges = Counter()
            groups[name] = [edges, 0.0, set()]
            first = len(points)
        elif key == "v":
            xyz = tuple(map(float, args.split()))
            assert len(xyz) == 3 and all(map(math.isfinite, xyz))
            points.append(xyz)
        elif key == "f":
            i, j, k = map(int, args.split())
            assert min(i, j, k) >= first and max(i, j, k) < len(points)
            assert len({i, j, k}) == 3
            edges.update([(i, j), (j, k), (k, i)])
            a, b, c = (points[q] for q in (i, j, k))
            u, v, w = (y-x for x, y in zip(a, b))
            x, y, z = (y-x for x, y in zip(a, c))
            normal = (v*z-w*y, w*x-u*z, u*y-v*x)
            assert math.hypot(*normal) > 1e-10, name
            groups[name][1] += sum(p*q for p, q in zip(a, normal)) / 6
            groups[name][2].update([i, j, k])
            count += 1
    assert len(groups) == 45
    for name, (edges, volume, vertices) in groups.items():
        bad = [(a, b) for (a, b), n in edges.items()
               if n != 1 or edges[b, a] != 1]
        assert not bad, (name, len(bad), bad[:3])
        assert volume > 0, (name, volume)
        # An orientable, closed solid has an integral non-negative genus.
        genus = 1 - (len(vertices) - len(edges) / 6) / 2
        assert genus >= 0 and genus.is_integer(), (name, genus)
        if "Planet_1_18T" in name or "Fixed_ring" in name or "carrier" in name:
            assert genus == 7, name
        if "Planet_1_18T" in name:
            zs = [points[i][2] for i in vertices]
            assert abs(max(zs)-min(zs)-12) < 1e-4
    print(f"OBJ: {len(groups)} closed, consistently wound parts; {count:,} triangles.")


def download(page, frame, ext):
    frame.locator("#export").click()
    with page.expect_download() as result:
        frame.locator("#"+ext).click()
    item = result.value
    assert item.suggested_filename.endswith("-12mm."+ext)
    text = item.path().read_text()
    item.delete()
    return text


def checks():
    before = hashlib.sha256(PREVIEW.read_bytes()).hexdigest() if PREVIEW.exists() else None
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1000, "height": 600})
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("request", lambda r: errors.append(r.url) if r.url.startswith("http") else None)
        page.goto(URL)
        page.set_content('<body style="margin:0"><iframe width="1000" height="600" '
                         'style="border:none" src="'+URL+'"></iframe></body>')
        f = page.frames[-1]
        f.wait_for_selector("#dock")
        f.wait_for_function("parts.length===45 && !!scale")
        assert f.evaluate("state.explode===1 && gl.getError()===0")
        assert f.locator("#items button").count() == 45
        assert f.evaluate("""() => {
          const ring=parts.find(p=>p.inner), sun=parts.find(p=>p.name.startsWith('Sun'));
          const planets=parts.filter(p=>p.name.endsWith('18T')&&p.rad);
          const teeth=p=>p.shape.filter((v,i,a)=>v[1]>a[(i+1)%a.length][1]&&
            v[1]===Math.max(...a.map(o=>o[1]))).length;
          return teeth(ring)===54 && teeth(sun)===18 && planets.length===3 &&
            planets.every(p=>teeth(p)===18 && p.rad===18 && p.frame===.25 && p.spin===-.5);
        }""")
        assert f.evaluate("""() => parts.every(({vertices:v,indices:t})=>{
          for(let i=0;i<t.length;i+=3){
            const a=t[i]*7,b=t[i+1]*7,c=t[i+2]*7;
            const u=v[b]-v[a],s=v[b+1]-v[a+1],w=v[b+2]-v[a+2];
            const x=v[c]-v[a],y=v[c+1]-v[a+1],z=v[c+2]-v[a+2];
            if((s*z-w*y)*v[a+3]+(w*x-u*z)*v[a+4]+(u*y-s*x)*v[a+5]<0)return false;
          }
          return true;
        })""")
        page.mouse.click(500, 300)
        assert f.locator("#selection").is_visible()
        f.locator("#deselect").click()
        page.mouse.move(460, 260)
        page.mouse.down()
        page.mouse.move(535, 330, steps=3)
        page.mouse.up()
        assert f.evaluate("state.az!==home.az && state.elev!==home.elev")
        page.mouse.wheel(0, -180)
        f.wait_for_function("state.zoom>1")
        f.locator("#fit").click()
        assert f.evaluate("state.zoom===1 && state.elev===home.elev")
        f.locator("#list").click()
        f.locator("#items button", has_text="Fixed ring").click()
        f.locator("#isolate").click()
        assert f.evaluate("state.solo && parts[state.sel-1].inner")
        assert f.locator("#explode").is_disabled()
        f.locator("#isolate").click()
        f.locator("#deselect").click()
        f.locator("#explode").press("Home")
        assert f.evaluate("state.explode===0")
        f.locator("#explode").press("PageUp")
        assert f.evaluate("state.explode>0 && state.explode<1")
        f.locator("#toggle").click()
        f.wait_for_function("state.explode===1")
        f.locator("#spin").click()
        f.wait_for_function("state.drive>.05")
        f.locator("#spin").click()
        assert f.evaluate("!state.play && state.drive>0")
        f.locator("#dimensions").click()
        for _ in range(2):
            f.locator("#width").press("ArrowRight")
        assert f.evaluate("state.width===12")
        f.locator("#dimensions").click()
        inspect_mesh(download(page, f, "obj"))
        scad = download(page, f, "scad")
        assert "face_width = 12;" in scad and scad.count("if(show_part==0") == 45
        for token in ("*face_width", "drive_degrees", "module drill", "module sweep",
                      "polyhedron(", "rotate_extrude(", "difference()", "Fixed_ring_54T"):
            assert token in scad
        assert not any(word in scad for word in ("NaN", "undefined", "Infinity", "import("))
        for l, r in [("(", ")"), ("[", "]"), ("{", "}")]:
            assert scad.count(l) == scad.count(r)
        print("Embedded: pick, orbit, zoom, reset, isolate, motion, explode, width and both downloads passed.")
        print(f"SCAD: {len(scad):,} characters; parametric source and 45 placements checked (no F6 render).")
        mobile = browser.new_page(viewport={"width": 390, "height": 844},
                                  is_mobile=True, has_touch=True)
        mobile.on("pageerror", lambda e: errors.append(str(e)))
        mobile.goto(URL)
        mobile.locator("#list").tap()
        mobile.locator("#items button", has_text="Sun pinion").tap()
        mobile.locator("#isolate").tap()
        assert mobile.evaluate("state.solo && document.documentElement.scrollWidth===390")
        mobile.locator("#isolate").tap()
        mobile.locator("#toggle").tap()
        mobile.wait_for_function("state.explode===0")
        mobile.locator("#export").tap()
        assert mobile.locator("#scad").is_visible()
        assert mobile.evaluate("gl.getError()===0")
        assert not errors, errors
        browser.close()
        print("Mobile: selection, isolation, reassembly and export menu passed.")
    if before:
        assert hashlib.sha256(PREVIEW.read_bytes()).hexdigest() == before
        for path in (PREVIEW, ROOT / "cover.webp"):
            with Image.open(path) as image:
                assert image.size == (1280, 736)
        print("Art: 1280×736 PNG and WebP; preview hash unchanged.")


if __name__ == "__main__":
    checks()
