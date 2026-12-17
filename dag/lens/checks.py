"""Run python3 -B checks.py offline. --capture is an explicit authoring step only."""
from pathlib import Path
from collections import Counter
import hashlib
import math
import sys
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
preview = HERE / 'preview.png'
capture = '--capture' in sys.argv
old = None if capture else hashlib.sha256(preview.read_bytes()).digest()


def check_obj(path, expected):
    vertices = [None]
    groups, faces, edges, volume = [], 0, Counter(), 0

    def closed():
        assert volume > 1e-6, groups[-1]
        assert all(n == 1 and edges[b, a] == 1 for (a, b), n in edges.items()), groups[-1]

    with path.open() as f:
        for line in f:
            cmd, *params = line.split()
            if cmd == 'g':
                if groups:
                    closed()
                groups.append(params[0])
                volume = 0
                edges.clear()
            elif cmd == 'v':
                v = tuple(map(float, params))
                assert len(v) == 3 and all(math.isfinite(x) for x in v)
                vertices.append(v)
            elif cmd == 'f':
                i, j, k = map(int, params)
                assert len({i, j, k}) == 3
                edges.update([(i, j), (j, k), (k, i)])
                a, b, c = vertices[i], vertices[j], vertices[k]
                volume += (a[0]*(b[1]*c[2]-c[1]*b[2])
                           + a[1]*(b[2]*c[0]-c[2]*b[0])
                           + a[2]*(b[0]*c[1]-c[0]*b[1])) / 6
                faces += 1
    closed()
    assert len(groups) == len(set(groups)) == expected
    assert faces > 100000
    print('OBJ:', len(groups), 'unique groups;', faces, 'triangles, paired edges and positive group volumes')


def download(extension):
    page.click('#save')
    with page.expect_download() as result:
        page.click('#' + extension)
    item = result.value
    assert item.suggested_filename == 'Aperture-No-8.' + extension
    return item.path()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(args=['--enable-unsafe-swiftshader'])
    desktop = {'width': 1000, 'height': 600}
    page = browser.new_page(viewport={'width': 1280, 'height': 736} if capture else desktop,
                            accept_downloads=True, has_touch=True)
    errors = []
    page.on('pageerror', lambda e: (print(e), errors.append(e)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    page.route('https://**/*', lambda route: route.abort())
    page.route('http://**/*', lambda route: route.abort())
    page.goto((HERE / 'index.html').as_uri())
    assert not errors
    if capture:
        page.evaluate("document.body.classList.add('clean'); draw()")
        page.screenshot(path=HERE / 'preview.png')
        with Image.open(HERE / 'preview.png') as image:
            assert image.size == (1280, 736)
            image.save(HERE / 'cover.webp', quality=89)
        page.evaluate("document.body.classList.remove('clean')")
        page.set_viewport_size(desktop)
    ev = page.evaluate
    count = ev('parts.length')
    assert count == page.locator('#parts button').count() >= 20
    assert ev('spread===1 && gl.getError()===0')
    page.mouse.move(500, 300)
    page.mouse.down()
    page.mouse.move(568, 330, steps=2)
    page.mouse.up()
    assert ev('angle>.8 && roll<0')
    page.mouse.wheel(0, -140)
    page.wait_for_function('zoom>1')
    page.click('#home')
    assert ev('angle===.611 && zoom===1')
    page.mouse.click(517, 285)
    assert ev('!!selected')
    page.click('#list')
    page.locator('#parts button').filter(has_text='Crown objective').click()
    page.click('#isolate')
    assert ev('solo && visible().length===1 && visible()[0].material===glass')
    page.click('#isolate')
    page.click('#clear')
    assert ev('!selected && visible().length===parts.length')
    page.locator('#spread').press('Home')
    assert ev('spread===0 && parts.every(p=>station(p)===p.z0)')
    page.locator('#spread').fill('65')
    assert ev('spread===.65 && station(parts[0])===29+63*.65')
    page.click('#macro')
    assert ev('macro && visible().filter(p=>p.material===leaf).length===8')
    radius = 'Math.hypot(...parts.find(p=>p.material===leaf).shapes[0].v[0].slice(0,2))'
    page.locator('#stop').press('Home')
    wide = ev(radius)
    page.locator('#stop').fill('80')
    assert ev(radius) < wide / 4
    page.click('#macro')
    print('Passed: orbit, zoom, reset, picking, part list, isolate, explode, iris geometry')
    check_obj(download('obj'), count)
    source = download('scad').read_text()
    assert source.count('  station(') == count
    for phrase in ('F_stop = 8;', 'Explode = 0.65;', 'module leaf', 'module milled',
                   'rotate_extrude', 'Grip_depth', 'polyhedron(points='):
        assert phrase in source
    assert source.count('{') == source.count('}') and 'NaN' not in source
    print('SCAD: download, part count, parameters and source structure passed')
    page.set_viewport_size({'width': 390, 'height': 844})
    page.tap('#home')
    page.tap('#macro')
    assert ev('macro && document.documentElement.scrollWidth===390')
    page.tap('#list')
    page.locator('#parts button').last.tap()
    page.tap('#isolate')
    assert ev('solo && selected===parts.at(-1)')
    assert ev('gl.getError()===0') and not errors, errors
    print('Passed: phone touch controls, no external requests, no JS or GL errors')
    browser.close()
if not capture:
    assert hashlib.sha256(preview.read_bytes()).digest() == old
