"""Forest Layers: a three-colour botanical study in editable paths."""
from math import pi, sin, hypot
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

CREAM, LIGHT, DARK = "F4E8CA", "FBEFCE", "193D32"
OLIVE, PINE, SAGE, MOSS = "51572D", "143D35", "77907A", "91935B"
OCHRE, STRAW, RUST = "AF702B", "CEAC63", "925226"
SERIF = "Times New Roman"


def clip(points):
    """Trim the print to the three edges of the illustration window."""
    for axis, edge, sign in ((0, 0, 1), (0, 1280, -1), (1, 576, -1)):
        out = []
        if not points:
            return []
        x, y = points[-1]
        for u, v in points:
            a, b = (x, u) if axis == 0 else (y, v)
            if ((a-edge)*sign < 0) != ((b-edge)*sign < 0):
                t = (edge-a)/(b-a)
                out.append((x+(u-x)*t, y+(v-y)*t))
            if (b-edge)*sign >= 0:
                out.append((u, v))
            x, y = u, v
        points = out
    return points


def leaf(p, base, tip, width, color, bend=0, ribs=5, line=CREAM):
    """Lanceolate blade, an irregular outside cut and tapered ink reservations."""
    x, y = base
    dx, dy = tip[0]-x, tip[1]-y
    length = hypot(dx, dy)
    nx, ny = -dy/length, dx/length
    rng = Random(int(x*53+y))

    def at(t, q=0):
        z = q + bend*sin(pi*t)
        return x+dx*t+nx*z, y+dy*t+ny*z

    def half(t, side):
        return width*sin(pi*t)**.82*(1.24-.56*t)*(1+.064*sin(14*t+side*3.8))

    outline = []
    for side in (1, -1):
        steps = range(41) if side == 1 else range(39, 0, -1)
        for step in steps:
            t = step/40
            outline.append(at(t, side*half(t, side)*rng.uniform(.966, 1.025)))
    blade = clip(outline)
    if len(blade) < 3:
        return
    p.path(blade, color, line, min(2.7, length*.008), "Leaf blade")
    marks = []
    taper = min(2.9, .008*length)
    midrib = [at(.95*i/25, taper*(1-i/25)) for i in range(26)]
    midrib += [at(.95*i/25, -taper*(1-i/25)) for i in range(24, -1, -1)]
    marks.extend(clip(midrib)+[None])
    for side in (-1, 1):
        for j in range(ribs):
            start = .038 + .70*j/ribs + (.04 if side > 0 else 0)
            dt = min(rng.uniform(.20, .33), .954-start)
            branch = []
            for sign in (1, -1):
                for i in (range(15) if sign == 1 else range(13, -1, -1)):
                    f = i/14
                    t = start + dt*f
                    off = half(t, side)*.88*(1-(1-f)**1.65)
                    off += taper*.5*sign*(1-f)**.54
                    branch.append(at(t, side*off))
            marks.extend(clip(branch)+[None])
    if any(marks):
        p.path(marks, line, name="Incised veins")


def spray(p, origin, tip, span, ink, pairs, bend):
    """Pinnate sprig with alternating, individually movable leaflets."""
    x, y = origin
    dx, dy = tip[0]-x, tip[1]-y
    d = hypot(dx, dy)
    nx, ny = -dy/d, dx/d

    def stem(t, q=0):
        r = q+bend*sin(pi*t)
        return x+t*dx+nx*r, y+t*dy+ny*r

    contour = [stem(i/40, 4*(1-i/46)) for i in range(41)]
    contour += [stem(i/40, -4*(1-i/46)) for i in range(40, -1, -1)]
    p.path(clip(contour), ink, name="Branch")
    for i in range(pairs):
        for side in (1, -1):
            t = .12+i*.68/pairs + (.032 if side == -1 else 0)
            reach = span*(1-.51*t)
            leaf(p, stem(t), stem(t+.21, reach*side), reach*.255, ink, -side*reach*.10,
                 2 if pairs < 5 else 0)
    leaf(p, stem(.77), tip, span*.16, ink, -span*.06, 1)


def sky(p, n):
    if n == 1:
        p.path([(0, 0), (724, 0), (0, 241)], "D9C9A9", name="Upper shadow")
        p.path([(0, 290), (840, 0), (1162, 0), (250, 565), (0, 565)],
               LIGHT, name="Open sky")
        p.circle(937, 160, 77, "DCA856", name="Sun")
        p.path([(0, 553), (875, 115), (990, 214), (549, 570)], "ECD19A", name="Direct sunlight")
        p.circle(937, 160, 76, "DCA856", name="Sun disc")
    else:
        p.path([(0, 0), (383, 0), (0, 339)], "BAC0A1", name="Canopy shadow")
        p.path([(1280, 0), (936, 0), (1280, 358)], "BAC0A1", name="Canopy shadow")
        p.path([(0, 276), (278, 172, 474, 325, 711, 236),
                (920, 165, 1081, 176, 1280, 215), (1280, 576), (0, 576)],
               "B3B990" if n == 2 else "98A384", name="Distant treeline")
        for x, w in [(0, 101), (213, 39), (1055, 48), (1178, 102)]:
            p.path([(x, 0), (x+w, 0), (x+w*.61, 181, x+w, 430, x+1.4*w, 576),
                    (x, 576), (x+w*.35, 349, x+w*.12, 150, x, 0)],
                   SAGE if n == 2 else OLIVE, name="Trunk in shade")
        for x, w in ([(935, 94), (1047, 22), (1104, 41)] if n == 2 else [(986, 32)]):
            p.path([(x, 0), (x+w, 0), (x-299+w, 566), (x-402, 566)],
                   "F5DFAD" if n == 2 else "CDD0A5", name="Filtered beam")


def crown(p):
    spray(p, (337, 550), (70, 64), 162, MOSS, 4, -14)
    spray(p, (1044, 536), (1135, 57), 179, OLIVE, 4, 39)
    leaf(p, (839, 555), (808, 240), 75, STRAW, -22)
    leaf(p, (687, 577), (351, 176), 129, OCHRE, -43, 6)
    leaf(p, (285, 583), (-48, 190), 132, OLIVE, 23, 6)
    leaf(p, (857, 578), (1315, 238), 118, SAGE, -17, 6)
    leaf(p, (655, 586), (935, 315), 89, OLIVE, -41)
    leaf(p, (1074, 598), (1312, 398), 87, PINE, -36)
    leaf(p, (794, 600), (1184, 450), 77, PINE, -32, 4)
    for tip, w, bend in (((357, 369), 42, -19), ((471, 400), 40, -16),
                         ((596, 491), 39, -6)):
        leaf(p, (344, 572), tip, w, PINE, bend, 2)
    leaf(p, (387, 589), (-44, 464), 78, PINE, 23)


def middle(p):
    leaf(p, (382, 564), (122, 121), 104, OLIVE, -30)
    leaf(p, (725, 591), (1089, 139), 94, MOSS, -38)
    leaf(p, (694, 584), (1233, 354), 88, OCHRE, -68)
    spray(p, (297, 584), (538, 191), 130, PINE, 6, -23)
    spray(p, (683, 582), (824, 281), 100, OLIVE, 5, -6)
    spray(p, (1181, 572), (1276, 143), 143, PINE, 5, -12)
    leaf(p, (200, 578), (-76, 336), 87, SAGE, 19)
    leaf(p, (327, 602), (94, 393), 74, OCHRE, -24)
    leaf(p, (617, 609), (404, 383), 62, SAGE, -17)
    leaf(p, (565, 600), (722, 351), 61, OLIVE, -14)
    leaf(p, (865, 578), (1171, 435), 56, PINE, -33)


def mushroom(p, x, y, scale):
    def cut(points, color, label):
        coords = [tuple((x if j % 2 == 0 else y)+v*scale for j, v in enumerate(pt))
                  for pt in points]
        p.path(coords, color, CREAM, 2, label)

    cut([(-27, 0), (-8, -69, -9, -77, -17, -121), (15, -122),
         (8, -73, 17, -38, 37, 0)], LIGHT, "Mushroom stalk")
    cut([(-116, -119), (-71, -211, 57, -237, 116, -121),
         (88, -81, -85, -87, -116, -119)], OCHRE, "Mushroom cap")
    cut([(-116, -119), (-74, -141, 74, -140, 116, -121),
         (83, -79, -84, -85, -116, -119)], RUST, "Mushroom underside")
    for i in range(-5, 6):
        cut([(i*17, -112-i*i*.31), (i*7, -98-i*i*.13)], None, "Gill")


def floor(p):
    p.path([(0, 310), (314, 232, 743, 448, 1280, 286), (1280, 576), (0, 576)],
           OLIVE, name="Deep shade")
    spray(p, (265, 557), (67, 143), 123, PINE, 6, 50)
    spray(p, (334, 580), (396, 210), 121, SAGE, 6, -36)
    spray(p, (886, 581), (1260, 166), 147, PINE, 7, -50)
    mushroom(p, 696, 529, 1.25)
    mushroom(p, 529, 549, .72)
    mushroom(p, 886, 544, .56)
    leaf(p, (273, 571), (-20, 324), 77, MOSS, -23)
    leaf(p, (869, 573), (1281, 405), 78, SAGE, -32)
    leaf(p, (641, 587), (229, 451), 66, RUST, -12)
    leaf(p, (625, 572), (990, 481), 48, STRAW, -8)


def draw(prs, n):
    names = ("The canopy", "The understorey", "The forest floor")
    title = names[n-1]
    p = Page(prs, (CREAM, "E6DEC1", "D4D4B6")[n-1], title)
    sky(p, n)
    (crown, middle, floor)[n-1](p)
    p.path([(0, 536), (194, 512, 360, 568, 552, 541), (755, 502, 966, 555, 1280, 518),
            (1280, 579), (0, 579)], DARK, CREAM, 2.5, "Leaf litter")
    p.ink(29, 4100, (0, 0, 1280, 576), "C8B288", 1.35)
    p.ink(815, 2300, (0, 0, 1280, 576), "A99B71", 1.07)
    p.text(640, 49, "FOREST LAYERS   /   PLATE " + ("I", "II", "III")[n-1],
           17, DARK, 360, SERIF, bold=True, align="center")
    p.text(640, 131, title, 83, DARK, 660, SERIF, align="center")
    p.rect(0, 576, 1280, 144, CREAM, name="Caption paper")
    p.ink(232, 1240, (0, 576, 1280, 720), "C8B995", 1.32)
    for j, name in enumerate(("Canopy", "Understorey", "Forest floor"), 1):
        y = 591+29*j
        color = DARK if n == j else "726B50"
        p.rect(53, y-11, 29, 9, color if n == j else None, color, 1.2, "Layer marker")
        p.text(95, y, name, 19, color, 150, SERIF, bold=n == j)
    p.rect(254, 604, 1, 86, "B39D72", name="Caption divider")
    tag = ("Direct sunlight", "Filtered light", "Deep shade")[n-1]
    copy = ("The highest leaves intercept most of the sunlight, shading the layers below.",
            "Gaps between branches let brief patches of sunlight reach shrubs and saplings.",
            "Little light reaches the leaf litter. Fungi break down fallen leaves and wood.")[n-1]
    p.text(294, 634, tag, 36, DARK, 470, SERIF, italic=True)
    p.text(295, 675, copy, 26, DARK, 940, SERIF)
    return p


if __name__ == "__main__":
    publish(__file__, "Forest Layers", draw,
            ["Use direct light and broad, overlapping blades to show the crown.",
             "Narrow the sunbeams and introduce saplings and compound leaves.",
             "Move down to shaded litter, fallen leaves and decomposers."],
            ["Light levels are qualitative and vary by forest, season and canopy gaps.",
             "Leaf veins and print grain use editable compound freeforms. Fonts are not embedded."])
