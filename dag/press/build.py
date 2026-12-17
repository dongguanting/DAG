"""Grid Without Fear. Run python3 -B build.py to rebuild and check."""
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

RED, BLUE, PAPER, BLACK = "ED4628", "1045AC", "F7F5EE", "191B1A"


def masthead(p, n, ink):
    p.text(48, 53, "GRID WITHOUT FEAR", 22, ink, 270, bold=True)
    p.text(48, 81, "Swiss poster typography", 21, ink, 285)
    p.text(1232, 53, f"0{n} / 03", 22, ink, 125, bold=True, align="right")


def note(p, x, top, title, lines, ink):
    p.text(x, top, title, 32, ink, 390, bold=True)
    for j, line in enumerate(lines):
        p.text(x, top+48+31*j, line, 24, ink, 390)


def draw(prs, n):
    p = Page(prs, (RED, PAPER, BLUE)[n-1],
             ("Scale contrast", "A disciplined column grid", "Asymmetry without clutter")[n-1])
    if n == 1:
        p.path([(0, 0), (329, 0), (746, 417), (328, 417), (0, 89)],
               BLUE, name="Diagonal · large scale")
        p.path([(843, 143), (880, 143), (920, 183), (883, 183)],
               PAPER, name="Diagonal · small scale")
        p.ink(3, 2800, (0, 0, 1280, 720), "F78C6E", .73)
        masthead(p, n, PAPER)
        note(p, 844, 259, "Scale contrast",
             ("Set the headline for a glance", "across the street. Save the", "details for the reader up close."), PAPER)
        p.text(32, 625, "Big, small.", 239, PAPER, 1218, bold=True)
    elif n == 2:
        # Six 184 px columns, 16 px gutters and 48 px outside margins.
        for i in range(6):
            x = 48+200*i
            for edge in (x, x+184):
                p.rect(edge, 118, .9, 552, "C6C6C1", name="Column guide")
            p.text(x+5, 148, "0"+str(i+1), 18, BLACK, 60)
        p.rect(48, 117, 1184, 1.25, BLACK, name="Upper register")
        p.rect(48, 411, 1184, 1.25, BLACK, name="Lower register")
        p.path([(48, 174), (632, 174), (832, 374), (248, 374)],
               BLUE, name="Headline span · 4 columns")
        p.path([(48, 189), (233, 374), (48, 374)], RED, name="Aligned corner")
        masthead(p, n, BLACK)
        note(p, 848, 216, "Column grid",
             ("Let the image span four", "columns and the text take two.", "Keep the gutters equal."), BLACK)
        p.text(39, 625, "Six columns.", 194, BLACK, 1210, bold=True)
    else:
        p.path([(0, 0), (649, 0), (974, 325), (462, 325), (67, 720), (0, 720)],
               RED, name="Offset vermilion plane")
        p.path([(979, 0), (1190, 0), (979, 211)], RED, name="Counterweight")
        p.ink(42, 2700, (0, 0, 1280, 720), "829ABD", .74)
        masthead(p, n, PAPER)
        note(p, 48, 177, "Asymmetry",
             ("Shift the headline to one side.", "Balance its weight with a small", "block of text on the other."), PAPER)
        p.text(1240, 626, "Off centre.", 184, PAPER, 970, bold=True, align="right")
    return p


if __name__ == "__main__":
    publish(__file__, "Grid Without Fear", draw,
            ["Repeat a diagonal at two scales and contrast display type with close-reading copy.",
             "Align a four-column graphic and two-column explanation on six equal columns.",
             "Balance the right-aligned headline with a compact upper-left text block."],
            ["The column guides are editable printed lines, not PowerPoint editor guides.",
             "The display type uses Arial Bold; substitute fonts may change line lengths."])
