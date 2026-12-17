"""Build the three circular-orbit plates locally with python3 -B build.py."""
from math import cos, sin, radians, hypot
from io import BytesIO
from pathlib import Path
from html import escape
from zipfile import ZipFile
from random import Random
import json
from PIL import Image
from playwright.sync_api import sync_playwright
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_SHAPE_TYPE as Kind
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR, MSO_AUTO_SIZE
from pptx.oxml.xmlchemy import OxmlElement
from pptx.util import Pt


def emu(px):
    return round(px * 9525)


def xml(tag, **attrs):
    e = OxmlElement("a:" + tag)
    for k, v in attrs.items():
        e.set(k, str(v))
    return e


def paint(shape, fill, stroke, weight):
    if fill:
        shape.fill.solid()
        shape.fill.fore_color.rgb = RGBColor.from_string(fill)
    else:
        shape.fill.background()
    if stroke:
        shape.line.color.rgb = RGBColor.from_string(stroke)
        shape.line.width = emu(weight)
    else:
        shape.line.fill.background()
    style = shape._element.find("{*}style")
    if style is not None:
        shape._element.remove(style)
    return (f'fill="{"#" + fill if fill else "none"}" '
            f'stroke="{"#" + stroke if stroke else "none"}" stroke-width="{weight}"')


class Page:
    def __init__(self, prs, paper, title):
        self.slide = prs.slides.add_slide(prs.slide_layouts[6])
        self.shapes = self.slide.shapes
        self.svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" '
                    'viewBox="0 0 1280 720" stroke-linejoin="round">',
                    f'<title>{escape(title)}</title>']
        self.rect(0, 0, 1280, 720, paper, name="Paper")

    def rect(self, x, y, w, h, fill, stroke=None, sw=1, name="Block"):
        s = self.shapes.add_shape(MSO_SHAPE.RECTANGLE, emu(x), emu(y), emu(w), emu(h))
        s.name = name
        self.svg.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" '
                        f'{paint(s, fill, stroke, sw)}/>')

    def oval(self, cx, cy, rx, ry, fill, stroke=None, sw=1, name="Ellipse"):
        s = self.shapes.add_shape(MSO_SHAPE.OVAL, emu(cx-rx), emu(cy-ry),
                                  emu(2*rx), emu(2*ry))
        s.name = name
        self.svg.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" '
                        f'{paint(s, fill, stroke, sw)}/>')

    def circle(self, x, y, r, *args, **kwargs):
        self.oval(x, y, r, r, *args, **kwargs)

    def path(self, points, fill=None, stroke=None, sw=1, name="Cutout"):
        """Pairs are vertices; sextuples give two handles and a cubic endpoint.
        A None separator starts a new subpath in the same editable freeform."""
        xs = [x for p in points if p for x in p[::2]]
        ys = [y for p in points if p for y in p[1::2]]
        x0, y0 = min(xs), min(ys)
        w, h = max(.01, max(xs)-x0), max(.01, max(ys)-y0)
        f = self.shapes.build_freeform(0, 0)
        f.add_line_segments([(emu(w), emu(h))], close=False)
        s = f.convert_to_shape(emu(x0), emu(y0))
        s.name = name
        pp = s._element.spPr.find(".//{*}path")
        for child in list(pp):
            pp.remove(child)
        d, start = [], True
        for p in [*points, None]:
            if p is None:
                if not start and fill:
                    pp.append(xml("close"))
                    d.append("Z")
                start = True
                continue
            cmd = "M" if start else ("C" if len(p) == 6 else "L")
            start = False
            el = xml(dict(M="moveTo", L="lnTo", C="cubicBezTo")[cmd])
            for x, y in zip(p[::2], p[1::2]):
                el.append(xml("pt", x=emu(x-x0), y=emu(y-y0)))
            pp.append(el)
            d.append(cmd + " ".join(f"{n:.2f}".rstrip("0").rstrip(".") for n in p))
        self.svg.append(f'<path d="{" ".join(d)}" {paint(s, fill, stroke, sw)}/>')

    def ink(self, seed, n, box, color, size=1.0):
        """Sparse flecks in one compound vector path, not a texture bitmap."""
        rng = Random(seed)
        x0, y0, x1, y1 = box
        flecks = []
        for _ in range(n):
            x, y = rng.uniform(x0+2, x1-2), rng.uniform(y0+2, y1-2)
            r = size * rng.uniform(.18, .83)
            flecks.extend([(x-r, y), (x+r*.5, y-r), (x+r, y+r*.6), None])
        self.path(flecks, color, name="Ink flecks")

    def text(self, x, y, text, size, color, width, font="Arial", bold=False,
             italic=False, align="left"):
        # Coordinates use a typographic baseline; do not auto-shrink on edit.
        left = x - width * {"left": 0, "center": .5, "right": 1}[align]
        height = size * 1.14
        s = self.shapes.add_textbox(emu(left), emu(y-size*.35-height/2), emu(width), emu(height))
        s.name = text[:55]
        tf = s.text_frame
        tf.auto_size = MSO_AUTO_SIZE.NONE
        tf.word_wrap = False
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf.paragraphs[0]
        p.space_before = p.space_after = Pt(0)
        p.alignment = dict(left=PP_ALIGN.LEFT, center=PP_ALIGN.CENTER, right=PP_ALIGN.RIGHT)[align]
        r = p.add_run()
        r.text = text
        r.font.name, r.font.size = font, Pt(size * .75)
        r.font.bold, r.font.italic = bold, italic
        r.font.color.rgb = RGBColor.from_string(color)
        anchor = dict(left="start", center="middle", right="end")[align]
        fallback = "serif" if font in ("Georgia", "Times New Roman") else "Arial, sans-serif"
        self.svg.append(f'<text x="{x}" y="{y}" font-family="{font}, {fallback}" '
                        f'font-weight="{700 if bold else 400}" font-size="{size}" '
                        f'font-style="{"italic" if italic else "normal"}" text-anchor="{anchor}" '
                        f'fill="#{color}" data-width="{width}">{escape(text)}</text>')


def verify(path):
    with ZipFile(path) as z:
        assert not any(n.startswith("ppt/media/") for n in z.namelist())
    prs = Presentation(path)
    assert len(prs.slides) == 3 and (prs.slide_width, prs.slide_height) == (emu(1280), emu(720))
    checks, edits = [], []
    for i, slide in enumerate(prs.slides, 1):
        assert len({s.shape_id for s in slide.shapes}) == len(slide.shapes)
        texts = [s for s in slide.shapes if s.shape_type == Kind.TEXT_BOX]
        vectors = [s for s in slide.shapes if s.shape_type in (Kind.FREEFORM, Kind.AUTO_SHAPE)]
        assert texts and vectors and len(texts)+len(vectors) == len(slide.shapes)
        checks.append(dict(slide=i, texts=len(texts), vectors=len(vectors)))
        t = texts[0]
        v = next(s for s in vectors if s.shape_type == Kind.FREEFORM)
        t.text = f"Proof {i}"
        v.left += emu(11)
        edits.append((t.shape_id, t.text, v.shape_id, v.left))
    tmp = BytesIO()
    prs.save(tmp)
    tmp.seek(0)
    proof = Presentation(tmp)
    for slide, (ti, text, vi, x) in zip(proof.slides, edits):
        by_id = {s.shape_id: s for s in slide.shapes}
        assert by_id[ti].text == text and by_id[vi].left == x
    return checks


def publish(script, title, draw, decomposition, limitations):
    root = Path(script).resolve().parent
    prs = Presentation()
    prs.slide_width, prs.slide_height = emu(1280), emu(720)
    prs.core_properties.title = title
    for n in range(1, 4):
        page = draw(prs, n)
        (root / f"{n}.svg").write_text("\n".join(page.svg + ["</svg>"]), encoding="utf-8")
    path = root / "slides.pptx"
    prs.save(path)
    checks = verify(path)
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        tab = browser.new_page(viewport={"width": 1280, "height": 720},
                               device_scale_factor=2, offline=True)
        for n in range(1, 4):
            tab.goto((root / f"{n}.svg").as_uri())
            issues = tab.evaluate("""() => {
              const boxes = [...document.querySelectorAll('text')].map(t =>
                ({b:t.getBBox(), text:t.textContent, w:+t.dataset.width}));
              const issues = [];
              boxes.forEach(({b,text,w},i) => {
                if (b.width>w+1 || b.x<0 || b.y<0 || b.x+b.width>1280 || b.y+b.height>720)
                  issues.push([text, b.width, w]);
                for (const {b:o,text:t} of boxes.slice(0,i))
                  if (Math.min(o.x+o.width,b.x+b.width)>Math.max(o.x,b.x)+1 &&
                      Math.min(o.y+o.height,b.y+b.height)>Math.max(o.y,b.y)+3)
                    issues.push([t,text]);
              });
              return issues;
            }""")
            if issues:
                print("Layout review", n, issues)
            if n == 1:
                cover = Image.open(BytesIO(tab.screenshot())).convert("RGB")
                cover.resize((1280, 720), Image.Resampling.LANCZOS).save(root / "cover.webp",
                                                                         quality=96, method=6)
        browser.close()
    notes = dict(checks=checks, decomposition=decomposition, limitations=limitations)
    (root / "notes.json").write_text(json.dumps(notes, ensure_ascii=False, indent=2) + "\n",
                                      encoding="utf-8")
    print(title, checks)


# Deck-specific composition in 1280 × 720 coordinates.

PAPER, NIGHT, IVORY = "F1EADB", "14284C", "FFF4D9"
GOLD, PALE, SERIF = "F4CD87", "D2D9DE", "Times New Roman"
CX, CY = 640, 353


def polar(radius, degrees):
    a = radians(degrees)
    return CX + radius*cos(a), CY + radius*sin(a)


def arrow(p, start, end, ink, name):
    x, y = end
    dx, dy = x-start[0], y-start[1]
    d = hypot(dx, dy)
    u, v = dx/d, dy/d
    p.path([start, (x-u*12, y-v*12)], None, ink, 3.3, name)
    p.path([end, (x-19*u+7*v, y-19*v-7*u), (x-19*u-7*v, y-19*v+7*u)],
           ink, name=name+" · arrowhead")


def satellite(p, x, y, r=9, ink=IVORY):
    p.circle(x, y, r+4, NIGHT, ink, 1, "Satellite halo")
    p.circle(x, y, r, ink, name="Satellite")


def plate(p):
    p.rect(42, 105, 1196, 496, NIGHT, name="Indigo sky")
    p.rect(49, 112, 1182, 482, None, "817E79", .75, "Plate edge")
    p.ink(81, 2100, (48, 111, 1232, 595), "7F8B9D", 1.05)
    r = Random(24)
    stars = []
    for _ in range(116):
        x, y, a = r.uniform(62, 1218), r.uniform(122, 584), r.uniform(1.2, 5)
        if not 380 < x < 900 and 207 < y < 484:
            continue
        stars.extend([(x, y-a), (x+.18*a, y-.18*a), (x+.83*a, y),
                      (x+.18*a, y+.18*a), (x, y+a), (x-.18*a, y+.18*a),
                      (x-.83*a, y), (x-.18*a, y-.18*a), None])
    p.path(stars, "D9D3BB", name="Fixed stars")
    for i, radius in enumerate((61, 66, 72, 81, 93, 109, 128, 149, 171, 191, 210, 226, 230)):
        p.circle(CX, CY, radius, None, "8D938F" if i % 3 == 0 else "65748B", .8, "Orbital scale")
    marks = []
    for degree in range(0, 360, 2):
        marks.extend([polar(226, degree), polar(215 if degree % 10 == 0 else 222, degree), None])
    for degree in range(0, 360, 30):
        marks.extend([polar(62, degree), polar(211, degree), None])
    p.path(marks, None, "6F7D90", .65, "Radial graduations")
    p.circle(CX, CY, 53, IVORY, name="Central body")
    for a in (14, 29, 42, 50):
        p.oval(CX, CY, a, 52, None, "C2AF8E", .75, "Meridian")
    for dy in (0, -16, 16, -32, 32, -45, 45):
        dx = (52**2 - dy**2)**.5
        p.path([(CX-dx, CY+dy), (CX+dx, CY+dy)], None, "C2AF8E", .75, "Parallel")


def key(p, x, tag, title, lines, ink=IVORY):
    p.text(x, 281, tag, 14, ink, 290, bold=True)
    p.rect(x, 299, 54, 1.5, ink, name="Key rule")
    p.text(x, 351, title, 39, ink, 310, SERIF, italic=True)
    for i, line in enumerate(lines):
        p.text(x, 394+i*28, line, 20, PALE, 300)


def draw(prs, n):
    title = ("An orbit is a continuous fall", "Velocity and acceleration",
             "A wider orbit takes longer")[n-1]
    p = Page(prs, PAPER, title)
    p.ink(592, 1400, (0, 0, 1280, 720), "CBBFA7", .92)
    p.text(43, 76, title, 60, NIGHT, 851, SERIF)
    p.text(1237, 45, "WHY SATELLITES STAY UP", 16, NIGHT, 320, bold=True, align="right")
    p.text(1237, 75, "Circular orbits   /   Plate 0"+str(n), 21, NIGHT, 330,
           SERIF, italic=True, align="right")
    plate(p)
    if n == 1:
        key(p, 88, "01   /   INERTIA", "Straight ahead",
            ("Without gravity, the satellite", "would follow the tangent."))
        key(p, 914, "02   /   GRAVITY", "Always turning",
            ("Gravity bends the path", "towards Earth’s centre."), GOLD)
        p.circle(CX, CY, 171, None, GOLD, 2.5, "Continuous fall")
        arrow(p, (640, 182), (882, 182), IVORY, "Tangent")
        for angle in (-65, -40, -15):
            x, y = polar(171, angle)
            p.circle(x, y, 5.5, GOLD, name="Later position")
        arrow(p, (640, 186), (640, 275), GOLD, "Inward acceleration")
        satellite(p, 640, 182)
        legend, caption = "Circular motion", "The satellite falls towards Earth as fast as the surface curves away beneath it."
    elif n == 2:
        key(p, 88, "01   /   VELOCITY", "Tangent to the orbit",
            ("Velocity points along the", "direction of travel."))
        key(p, 914, "02   /   ACCELERATION", "Towards the centre",
            ("Gravity changes the satellite’s", "direction but not its speed."), GOLD)
        p.circle(CX, CY, 171, None, IVORY, 1.7, "Circular trajectory")
        x, y = polar(171, -45)
        arrow(p, (x, y), (x+122, y+122), IVORY, "Velocity vector")
        arrow(p, (x, y), (x-77, y+77), GOLD, "Acceleration vector")
        p.path([(x+16, y+16), (x, y+32), (x-16, y+16)], None, PALE, 1.7, "Right angle")
        satellite(p, x, y)
        p.text(858, 298, "v", 31, IVORY, 30, SERIF, italic=True)
        p.text(686, 270, "a", 31, GOLD, 30, SERIF, italic=True)
        legend, caption = "A right angle", "The two vectors stay perpendicular at every point on the circle."
    else:
        key(p, 88, "01   /   INNER ORBIT", "Radius r",
            ("Speed:  v", "Period:  T"))
        key(p, 914, "02   /   OUTER ORBIT", "Radius 2r",
            ("Speed:  0.71 × v", "Period:  2.83 × T"), GOLD)
        for rad, ang, ink, length in ((105, 153, IVORY, 106), (210, -27, GOLD, 75)):
            p.circle(CX, CY, rad, None, ink, 2.25, "Comparison orbit")
            x, y = polar(rad, ang)
            p.path([polar(54, ang), (x, y)], None, ink, 1.8, "Radius")
            arrow(p, (x, y), (x-length*sin(radians(ang)), y+length*cos(radians(ang))),
                  ink, "Relative orbital speed")
            satellite(p, x, y, 8, ink)
        legend, caption = "Fixed central mass", "Double the radius and the satellite travels more slowly around a longer path."
    p.text(44, 663, legend, 26, NIGHT, 224, SERIF, italic=True)
    p.rect(282, 629, 1, 49, "9E9B91", name="Caption divider")
    p.text(312, 663, caption, 24, NIGHT, 925, SERIF)
    return p


if __name__ == "__main__":
    publish(__file__, "Why Satellites Stay Up", draw,
            ["Compare an unforced tangent with a circular fall.",
             "Resolve velocity and gravitational acceleration at a point.",
             "Compare radii r and 2r at fixed central mass using circular-orbit ratios."],
            ["Circular two-body model; planet size and vector lengths are illustrative.",
             "Font substitution can slightly shift text. Printed grain uses compound paths."])
