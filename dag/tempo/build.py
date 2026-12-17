"""Listening in Grids. Run python3 -B build.py to regenerate all outputs."""
from io import BytesIO
import json
from math import cos, pi, sin
from pathlib import Path
from random import Random
from xml.sax.saxutils import escape
from zipfile import ZipFile

from PIL import Image
from playwright.sync_api import sync_playwright
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE_TYPE as ST
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Pt

OUT = Path(__file__).resolve().parent
PX = 9525  # EMU at 96 dpi
INK, GOLD, LILAC = "181615", "FFCA20", "CFB0EA"
BEATS = (0, 2, 4, 6)
LESSONS = (
    ("PULSE", BEATS, "Keep a steady pulse. Clap with each tap.", "Four evenly spaced beats"),
    ("OFFBEATS", (1, 3, 5, 7), "Keep tapping. Clap on every “&” between beats.", "Claps fall between taps"),
    ("SYNCOPATION", (0, 2, 3, 6), "Move the clap on 3 one slot early, to the “&” after 2.", "Beat 3 keeps its tap, but loses its clap"),
)


class Poster:
    """A single drawing API, with native PowerPoint and SVG backends."""
    def __init__(self, deck, n):
        self.slide = deck.slides.add_slide(deck.slide_layouts[6])
        self.svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">',
                    f"<title>Listening in Grids — {LESSONS[n-1][0]}</title>"]
        self.rng = Random(n * 719)
        self.paper, self.spot = (LILAC, GOLD) if n == 2 else (GOLD, LILAC)

    def paths(self, name, color, pieces):
        # Disjoint ink marks share a shape, never a bitmap or a flattened grid.
        pieces = [[(round(x * 10), round(y * 10)) for x, y in pts] for pts in pieces]
        pen = self.slide.shapes.build_freeform(*pieces[0][0], scale=PX/10)
        d = []
        for i, pts in enumerate(pieces):
            if i:
                pen.move_to(*pts[0])
            pen.add_line_segments(pts[1:], close=True)
            d.append("M" + " ".join(f"{x/10:g},{y/10:g}" for x, y in pts) + "Z")
        shape = pen.convert_to_shape()
        shape.name = name
        shape.fill.solid()
        shape.fill.fore_color.rgb = RGBColor.from_string(color)
        shape.line.fill.background()
        self.svg.append(f'<path fill="#{color}" d="{"".join(d)}"/>')

    def poly(self, name, color, *pts):
        self.paths(name, color, [pts])

    def text(self, text, x, y, w, size, face="Arial", color=INK, center=False, bold=False, right=False):
        # y denotes the optical centre of a line of capitals.
        h = size * 1.18
        box = self.slide.shapes.add_textbox(round((x-w if right else x-w/2 if center else x)*PX),
                                            round((y-h/2)*PX), round(w*PX), round(h*PX))
        box.name = text
        tf = box.text_frame
        tf.auto_size = None
        tf.word_wrap = False
        tf.margin_top = tf.margin_bottom = tf.margin_left = tf.margin_right = 0
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf.paragraphs[0]
        p.alignment = PP_ALIGN.RIGHT if right else PP_ALIGN.CENTER if center else PP_ALIGN.LEFT
        p.space_before = p.space_after = Pt(0)
        p.text = text
        f = p.runs[0].font
        f.name, f.size, f.bold = face, Pt(.75 * size), bold
        f.color.rgb = RGBColor.from_string(color)
        display = face == "Impact"
        family = ("Impact, Haettenschweiler, Arial Narrow, sans-serif" if display else
                  "Courier New, monospace" if face == "Courier New" else "Arial, sans-serif")
        weight = 900 if display else (700 if bold else 400)
        anchor = "end" if right else "middle" if center else "start"
        widths = {"PULSE": 367, "OFFBEATS": 584, "SYNCOPATION": 842,
                  "HANDS": 130, "FOOT": 95, "4/4": 62}
        fit = f' textLength="{widths[text]}" lengthAdjust="spacingAndGlyphs"' if text in widths else ""
        self.svg.append(f'<text x="{x}" y="{y+size*(.395 if display else .35):.2f}" '
                        f'font-family="{family}" font-size="{size}" font-weight="{weight}" '
                        f'text-anchor="{anchor}" fill="#{color}"{fit}>{escape(text)}</text>')

    def mark(self, label, x, y, r, star, color):
        n = 24 if star else 40
        pts = []
        for i in range(n):
            angle = i*2*pi/n + .09
            radius = r * (.54 if star and i % 2 else 1) * self.rng.uniform(.968, 1.03)
            pts.append((x+cos(angle)*radius, y+sin(angle)*radius))
        self.paths(label, color, [pts])

    def tile(self, label, x, y, w, h, active, star):
        j = lambda: self.rng.uniform(-1.45, 1.45)
        self.poly(label, INK, (x+2+j(), y+j()), (x+w-1+j(), y+j()),
                  (x+w+j(), y+h-2+j()), (x+w-3, y+h+j()), (x+j(), y+h+j()), (x+j(), y+3))
        if active:
            self.mark(label+" / accent", x+w/2-1.5, y+h/2+1.4, h*(.381 if star else .287),
                      star, self.paper)
            self.mark(label+" / print", x+w/2+1.2, y+h/2-1, h*(.381 if star else .287),
                      star, self.spot)
        else:
            self.poly(label+" / paper", self.paper, (x+3,y+3), (x+w-3,y+3),
                      (x+w-3,y+h-3), (x+3,y+h-3))
            strips = []
            for c in range(15, w+h-6, 13):
                a, b = max(c-h+4, 4), min(c-4, w-5)
                strips.append([(x+a,y+c-a), (x+b,y+c-b), (x+b+1,y+c-b+1), (x+a+1,y+c-a+1)])
            self.paths(label+" / hatch", INK, strips)

    def draw(self, n):
        title, claps, cue, comment = LESSONS[n-1]
        self.poly("Paper", self.paper, (0,0), (1280,0), (1280,720), (0,720))
        self.poly("Second ink", self.spot, (883,0), (1280,0), (1280,269))
        self.poly("Diagonal overprint", INK, (931,0), (1280,0), (1280,238))
        # A compact register of four tilted bars echoes the four beats.
        for i in range(4):
            x = 50+i*15
            self.poly("Beat tab", INK, (x,54), (x+7,31), (x+17,31), (x+10,54))
        self.text("LISTENING IN GRIDS", 130, 43, 350, 22, "Courier New", bold=True)
        self.text(f"0{n} / 03", 1168, 52, 185, 30, "Courier New", self.spot, True, True)
        self.text(title, 46, 146, (409, 649, 880)[n-1], 156, "Impact")
        self.text(cue, 51, 254, 1165, 32, bold=True)
        self.poly("Upper rule", INK, (49,292), (1230,292), (1230,296), (49,297))

        self.text("4/4", 52, 338, 145, 43, "Impact")
        self.text("FOOT", 51, 433, 149, 48, "Impact")
        self.text("HANDS", 51, 551, 149, 48, "Impact")
        for i in range(8):
            x, count = 211+i*128, str(i//2+1) if i % 2 == 0 else "&"
            self.text(count, x+60, 338, 120, 55 if i%2 == 0 else 38, "Impact", center=True)
            for y, row, hits in [(378, "Foot", BEATS), (496, "Hands", claps)]:
                self.tile(f"{row} / slot {i+1}", x, y, 119, 108, i in hits, row == "Hands")

        self.poly("Lower rule", INK, (49,630), (1230,629), (1230,634), (49,634))
        self.mark("Tap key", 65, 674, 14, False, INK)
        self.text("TAP", 92, 674, 90, 21, "Courier New", bold=True)
        self.mark("Clap key", 201, 674, 20, True, INK)
        self.text("CLAP", 232, 674, 86, 21, "Courier New", bold=True)
        self.tile("Rest key", 339, 659, 38, 30, False, False)
        self.text("REST", 390, 674, 86, 21, "Courier New", bold=True)
        self.text(comment, 1230, 674, 630, 23, bold=True, right=True)
        # Two tiny, independently editable fleck layers give the paper a dry ink edge.
        for color, count in [(INK, 660), (self.paper, 1050)]:
            flecks = []
            for _ in range(count):
                x, y = self.rng.uniform(1,1278), self.rng.uniform(1,718)
                r = self.rng.uniform(.25, 1.18)
                flecks.append([(x-r,y), (x+.6*r,y-r*.55), (x+r,y+r*.65)])
            self.paths("Ink grain", color, flecks)
        (OUT/f"{n}.svg").write_text("\n".join(self.svg+["</svg>"]), encoding="utf-8")


def verify(path):
    doc = Presentation(path)
    assert len(doc.slides) == 3
    assert (doc.slide_width, doc.slide_height) == (1280*PX, 720*PX)
    with ZipFile(path) as z:
        assert not any(name.startswith("ppt/media/") for name in z.namelist())
    checks, edits = [], []
    for n, slide in enumerate(doc.slides, 1):
        texts = [s for s in slide.shapes if s.shape_type == ST.TEXT_BOX]
        vectors = [s for s in slide.shapes if s.shape_type in (ST.AUTO_SHAPE, ST.FREEFORM)]
        assert texts and vectors and len(texts)+len(vectors) == len(slide.shapes)
        checks.append(dict(slide=n, texts=len(texts), vectors=len(vectors)))
        t, v = texts[0], vectors[1]
        t.text += " edited"
        v.left += 12*PX
        edits.append((t.shape_id, t.text, v.shape_id, v.left))
    buf = BytesIO()
    doc.save(buf)
    buf.seek(0)
    check = Presentation(buf)
    for slide, (tid, value, vid, pos) in zip(check.slides, edits):
        shapes = {s.shape_id:s for s in slide.shapes}
        assert shapes[tid].text == value and shapes[vid].left == pos
    return checks


def render():
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--disable-background-networking"])
        page = browser.new_page(viewport={"width":1280, "height":720}, device_scale_factor=2,
                                offline=True)
        page.goto((OUT/"1.svg").as_uri())
        data = page.screenshot()
        browser.close()
    Image.open(BytesIO(data)).resize((1280,720), Image.Resampling.LANCZOS).save(
        OUT/"cover.webp", quality=96, method=6)


if __name__ == "__main__":
    deck = Presentation()
    deck.slide_width, deck.slide_height = 1280*PX, 720*PX
    deck.core_properties.title = "Listening in Grids"
    for n in range(1,4):
        Poster(deck, n).draw(n)
    deck.save(OUT/"slides.pptx")
    notes = dict(checks=verify(OUT/"slides.pptx"),
                 decomposition="Eight eighth-note slots per bar. A constant foot pulse sits above the changing clap pattern. The counts, cut-paper tiles, marks, hatching and type are independently editable.",
                 limitations="The grain is two compound vector layers. Type is live, not embedded: Impact, Arial and Courier New may be substituted by the viewing system.")
    render()
    (OUT/"notes.json").write_text(json.dumps(notes, indent=2)+"\n", encoding="utf-8")
    print(notes["checks"])
