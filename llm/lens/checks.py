"""Run with python3 -B checks.py. No image files are created or overwritten."""
from collections import Counter
from pathlib import Path
from tempfile import TemporaryDirectory
from math import isfinite
import re
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
URL = (ROOT / 'index.html').as_uri()


def validate_obj(text, expected):
    """Check every named solid for paired oriented edges and nonzero volume."""
    vertices = [None]
    groups = {}
    ranges = {}
    for line in text.splitlines():
        if line.startswith('g '):
            name = line[2:]
            assert name not in groups
            groups[name] = []
            ranges[name] = [len(vertices), len(vertices)]
        elif line.startswith('v '):
            v = tuple(map(float, line[2:].split()))
            assert len(v) == 3 and all(map(isfinite, v))
            vertices.append(v)
            ranges[name][1] += 1
        elif line.startswith('f '):
            face = tuple(map(int, line[2:].split()))
            assert len(set(face)) == 3 and len(face) == 3
            groups[name].append(face)
    assert len(groups) == expected and len(groups) >= 20
    assert sum('_Iris_blade_' in n for n in groups) == 8
    assert sum('_Socket_screw_' in n for n in groups) == 6
    for name, faces in groups.items():
        lo, hi = ranges[name]
        edges = Counter()
        volume6 = 0
        for face in faces:
            assert min(face) >= lo and max(face) < hi
            a, b, c = (vertices[i] for i in face)
            u = [x-y for x, y in zip(b, a)]
            v = [x-y for x, y in zip(c, a)]
            n = [u[i-2]*v[i-1] - u[i-1]*v[i-2] for i in range(3)]
            assert sum(x*x for x in n) > 1e-15, (name, face)
            volume6 += sum(x*y for x, y in zip(a, n))
            edges.update(zip(face, face[1:]+face[:1]))
        assert volume6 > 0, (name, volume6)
        assert all(count == 1 and edges[b, a] == 1
                   for (a, b), count in edges.items()), name
    print('OBJ:', len(groups), 'closed solids,', len(vertices)-1, 'vertices,',
          sum(map(len, groups.values())), 'triangles')


def validate_scad(text, count):
    assert 'explosion = 0.37;' in text and 'f_stop = 16;' in text
    assert 'module knurled' in text and 'rotate_extrude' in text
    assert text.count('if (only_part==0') == count
    assert text.count('rotate([0,0,leaf_turn])') == 8
    modules = set(re.findall(r'module (p\d+_\w+)\(\)', text))
    uses = re.findall(r'\n    (p\d+_\w+)\(\);', text)
    assert len(uses) == count and modules == set(uses)
    assert not re.search(r'NaN|undefined|Infinity|import\(', text)
    stack = []
    for char in re.sub(r'//[^\n]*', '', text):
        if char in '([{':
            stack.append(char)
        if char in ')]}':
            assert stack.pop() == '([{'[')]}'.index(char)]
    assert not stack
    print('SCAD: settings, blade transforms, module references and delimiters OK')


def download(page, frame, fmt, folder):
    frame.locator('#export').click()
    with page.expect_download() as capture:
        frame.locator('#'+fmt).click()
    dl = capture.value
    assert dl.suggested_filename == 'Aperture-No-8.'+fmt
    path = folder / dl.suggested_filename
    dl.save_as(path)
    return path.read_text()


def desktop(browser, folder, errors):
    page = browser.new_page(viewport={'width': 1000, 'height': 600})
    page.set_default_timeout(9000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL)
    page.evaluate("""url => {document.body.innerHTML = '';
        const frame = document.createElement('iframe');
        frame.width=1000;frame.height=600;frame.style='border:0;display:block';
        frame.src=url;document.body.append(frame)}""", URL)
    frame = page.frames[-1]
    frame.wait_for_selector('#scene')
    frame.wait_for_function("document.querySelector('#ev').textContent==='100%'")
    assert frame.evaluate('innerWidth===1000 && innerHeight===600 && gl.getError()===0')
    count = frame.locator('#inventory button').count()
    ctl = frame.locator
    initial = frame.evaluate('view')
    page.mouse.move(440, 311)
    page.mouse.down()
    page.mouse.move(570, 372, steps=4)
    page.mouse.up()
    assert initial != frame.evaluate('view')
    page.mouse.wheel(0, -150)
    frame.wait_for_function('zoom>1')
    ctl('#reset').click()
    ctl('#in').click()
    assert frame.evaluate('zoom>1')
    ctl('#out').click()
    assert frame.evaluate('zoom===1')
    page.mouse.click(489, 308)
    assert ctl('#partName').inner_text() == 'Focus grip'
    ctl('#isolate').click()
    assert ctl('#isolate').inner_text() == 'Show all'
    ctl('#isolate').click()
    ctl('#close').click()
    ctl('#parts').click()
    ctl('#inventory button').filter(has_text='Iris blade 4').click()
    ctl('#isolate').click()
    assert frame.evaluate('isolated && selected.blade===3')
    ctl('#close').click()
    ctl('#explode').press('Home')
    frame.wait_for_function('E===0 && parts[0].b[2]===parts[0].z')
    ctl('#stop').press('Home')
    frame.wait_for_function('F===1.4')
    wide = frame.evaluate("parts.filter(o=>o.blade!=null).map(o=>{pose(o);return o.R})")
    ctl('#stop').press('End')
    narrow = frame.evaluate("parts.filter(o=>o.blade!=null).map(o=>{pose(o);return o.R})")
    assert len(wide) == 8 and all(x != y for x, y in zip(wide, narrow))
    ctl('#explode').press('End')
    validate_obj(download(page, frame, 'obj', folder), count)
    ctl('#explode').fill('37')
    frame.wait_for_function('E===.37')
    validate_scad(download(page, frame, 'scad', folder), count)
    ctl('#reset').click()
    assert frame.evaluate('E===1 && F===5 && !isolated && !selected && gl.getError()===0')
    page.close()
    print('1000x600 iframe: orbit, wheel, zoom buttons, picking, list, isolation, sliders, reset OK')


def mobile(browser, errors):
    page = browser.new_page(viewport={'width': 390, 'height': 844},
                            is_mobile=True, has_touch=True)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(URL)
    assert page.evaluate('innerWidth===390 && document.body.scrollWidth===390')
    page.locator('#parts').tap()
    page.locator('#inventory button').filter(has_text='Focus grip').tap()
    page.locator('#isolate').tap()
    assert page.evaluate('isolated')
    page.locator('#reset').tap()
    for key in ['#stop', '#explode']:
        box = page.locator(key).bounding_box()
        page.touchscreen.tap(box['x'] + box['width']*.25, box['y']+7)
    assert page.evaluate('.16<E && E<.36 && F<4')
    page.locator('#export').tap()
    assert page.locator('#scad').is_visible()
    page.close()
    print('390x844 touch controls OK')


if __name__ == '__main__':
    errors = []
    with TemporaryDirectory(dir=ROOT) as temp, sync_playwright() as pw:
        browser = pw.chromium.launch(downloads_path=temp)
        try:
            desktop(browser, Path(temp), errors)
            mobile(browser, errors)
        finally:
            browser.close()
    assert not errors, errors
