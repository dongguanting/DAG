"""Stone and Shadow — editable architectural studies. Run python3 -B build.py."""
from io import BytesIO
import json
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
from pptx.oxml import parse_xml
from pptx.oxml.ns import nsdecls, qn
from pptx.util import Pt

OUT = Path(__file__).resolve().parent
PX = 9525
DAY, INK = "FFF7E6", "302B25"


class Study:
    """The same geometry and typography feed both the deck and the website."""
    def __init__(self, doc, n):
        self.s = doc.slides.add_slide(doc.slide_layouts[6])
        self.n = n
        self.svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">']

    def plane(self, name, paint, *points):
        pts = [(round(x*10), round(y*10)) for x,y in points]
        pen = self.s.shapes.build_freeform(*pts[0], scale=PX/10)
        shape = pen.add_line_segments(pts[1:], close=True).convert_to_shape()
        shape.name = name
        shape.line.fill.background()
        f = shape.fill
        if isinstance(paint, str):
            f.solid()
            f.fore_color.rgb = RGBColor.from_string(paint)
            fill = "#"+paint
        else:
            start, end, vertical = paint
            f.gradient()
            f.gradient_angle = 270 if vertical else 0
            for stop, col in zip(f.gradient_stops, (start,end)):
                stop.color.rgb = RGBColor.from_string(col)
            gid = f"g{shape.shape_id}"
            self.svg.append(f'<defs><linearGradient id="{gid}" x2="{0 if vertical else 1}" '
                            f'y2="{1 if vertical else 0}"><stop stop-color="#{start}"/>'
                            f'<stop offset="1" stop-color="#{end}"/></linearGradient></defs>')
            fill = f"url(#{gid})"
        coords = " ".join(f"{x/10:g},{y/10:g}" for x,y in pts)
        self.svg.append(f'<polygon points="{coords}" fill="{fill}"/>')
        return shape

    def rect(self, name, paint, x, y, r, b):
        return self.plane(name, paint, (x,y), (r,y), (r,b), (x,b))

    def line(self, name, paint, x, y, u, v, width=1):
        k = width*.5/((v-y)**2+(u-x)**2)**.5
        dx, dy = (v-y)*k, (x-u)*k
        self.plane(name, paint, (x-dx,y-dy), (x+dx,y+dy), (u+dx,v+dy), (u-dx,v-dy))

    def grain(self):
        # Each group of small limestone pores is one compound, editable freeform.
        # Build its native path directly to avoid quadratic XML insertion time.
        rand = Random(1307+self.n)
        for col, opacity in [("4A382B", .22), ("FFEDD1", .28)]:
            for layer in range(3):
                s = self.rect("Limestone pores", col, 0, 0, 1280, 720)
                self.svg.pop()
                path = s._element.spPr.find(".//"+qn("a:path"))
                xml, svg = [], []
                for _ in range(1500):
                    x, y = rand.randrange(24,12775), rand.randrange(10,7190)
                    rx, ry = rand.randrange(4,20), rand.randrange(3,10)
                    xml.append(f'<a:moveTo><a:pt x="{x-rx}" y="{y}"/></a:moveTo>'
                               f'<a:lnTo><a:pt x="{x+rx}" y="{y-ry}"/></a:lnTo>'
                               f'<a:lnTo><a:pt x="{x}" y="{y+ry}"/></a:lnTo><a:close/>')
                    svg.append(f'M{x-rx} {y}L{x+rx} {y-ry} {x} {y+ry}Z')
                new = parse_xml(f'<a:path {nsdecls("a")} w="12800" h="7200">{"".join(xml)}</a:path>')
                path.getparent().replace(path,new)
                color = s._element.spPr.find(".//"+qn("a:srgbClr"))
                color.append(parse_xml(f'<a:alpha {nsdecls("a")} val="{round(opacity*100000)}"/>'))
                self.svg.append(f'<path fill="#{col}" opacity="{opacity}" transform="scale(.1)" d="{"".join(svg)}"/>')

    def label(self, text, x, y, w, size, color, right=False):
        h = size*1.38
        box = self.s.shapes.add_textbox(round((x-w if right else x)*PX), round((y-h/2)*PX),
                                        round(w*PX), round(h*PX))
        box.name = text
        tf = box.text_frame
        tf.auto_size, tf.word_wrap = None, False
        tf.margin_top = tf.margin_bottom = tf.margin_left = tf.margin_right = 0
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf.paragraphs[0]
        p.alignment = PP_ALIGN.RIGHT if right else PP_ALIGN.LEFT
        p.space_before = p.space_after = Pt(0)
        p.text = text
        f = p.runs[0].font
        f.name, f.size = "Helvetica Neue", Pt(size*.75)
        f.color.rgb = RGBColor.from_string(color)
        anchor = "end" if right else "start"
        self.svg.append(f'<text x="{x}" y="{y+size*.344:g}" font-size="{size}" '
                        f'font-family="Helvetica Neue, Arial, sans-serif" fill="#{color}" '
                        f'text-anchor="{anchor}">{escape(text)}</text>')

    def finish(self, title, line1, line2, color=DAY):
        self.grain()
        self.svg.insert(1, f"<title>Stone and Shadow — {' '.join(title.splitlines())}</title>")
        self.label("Stone and Shadow", 52, 55, 325, 25, color)
        for i, word in enumerate(title.splitlines()):
            self.label(word, 48, 129+i*69, 460, 70, color)
        self.label(f"0{self.n} / 03", 1227, 55, 155, 22, color, right=True)
        self.label(line1, 52, 635, 550, 26, INK)
        self.label(line2, 52, 669, 550, 26, INK)
        (OUT/f"{self.n}.svg").write_text("\n".join(self.svg+["</svg>"]),encoding="utf-8")

    def threshold(self):
        self.rect("Travertine facade", ("E7D4B6","C5AD8C",False), 0,0,1280,590)
        self.plane("Cast shadow", ("685B4B","A59177",True), (0,0),(1280,0),(1280,604),(0,194))
        self.rect("Forecourt", ("EFDFC4","CBB696",True), 0,589,1280,720)
        self.plane("Ground shadow", ("A89276","776753",False), (493,720),(1100,589),(1280,589),(1280,720))
        self.line("Facade joint", "897258", 0,589,1280,589,1.2)
        self.rect("Doorway cut", "4D4033", 645,74,1035,590)
        self.rect("Limestone frame", ("EBD5B6","B8A183",True), 647,76,1033,589)
        self.rect("Recess", ("211D19","514535",True), 653,82,1027,565)
        self.plane("Lintel", ("9F8563","31291F",True), (653,82),(1027,82),(962,188),(762,188))
        self.plane("Left reveal", ("8E775B","352D24",False), (653,82),(762,188),(762,479),(653,565))
        self.plane("Right reveal", ("191712","30271F",False), (962,188),(1027,82),(1027,565),(962,479))
        self.rect("Rear plane", ("564738","8A7559",False), 762,188,962,479)
        self.rect("Inner passage", ("241E19","151411",False), 889,151,1027,479)
        self.plane("Inner soffit", "2B241D", (889,151),(1027,151),(1005,186),(889,186))
        self.plane("Reflected light", ("2F2820","BEA685",False), (653,565),(762,479),(1027,479),(1027,565))
        self.plane("Shaft of light", ("C0A27C","F3DCB6",False), (653,565),(1027,519),(1027,565))
        self.plane("Sill", ("AD9575","DCC29D",False), (653,565),(1027,565),(1033,589),(647,589))
        self.line("Lintel lip", "F8E8CF", 647,77,1033,77,2)
        self.line("Left arris", "E9D4B1", 652,81,652,566,1.5)
        self.line("Left joint", "584936", 653,82,762,188,1.2)
        self.line("Right joint", "3E3429", 1027,82,984,151,1.2)
        self.line("Depth joint", "3B332A", 762,188,762,479,1.3)
        self.line("Floor joint", "685640", 762,479,653,565)
        self.line("Door jamb", "B79C75", 887,151,887,479,1.5)
        self.line("Sill return", "5B4937", 1027,565,1033,589)
        self.line("Sill edge", "FBEDD6", 653,565,1027,565,1.5)
        self.finish("Threshold", "A deep doorway lets the eye adjust", "as the path passes from sun to shade.")

    def roof(self):
        self.rect("Ceiling", ("F6EFDF","E5D4B9",False), 0,0,1280,720)
        self.plane("Right return", ("D3BB98","F5EAD6",False), (798,720),(1006,622),(1255,420),(1280,434),(1280,720))
        self.plane("Beam underside", ("C3AA87","9D8567",True), (520,0),(635,0),(1280,368),(1280,434))
        self.line("Beam joint", "7D664C", 520,0,1280,434,1.6)
        self.line("Beam arris", "FCF0D6", 635,0,1280,368,2)
        self.plane("Roof aperture", ("FFFEF5","FFF5DC",True), (383,266),(632,64),(1255,420),(1006,622))
        self.plane("Long reveal", ("B09570","E7D4B3",False), (383,266),(503.5,168.2),(1006,454),(1006,622))
        self.plane("End reveal", ("AD9370","756048",True), (1006,622),(1006,454),(1133.5,350.5),(1255,420))
        self.plane("Sunlit end", ("EFDFBF","C3A881",False), (1006,454),(1133.5,350.5),(1185,380),(1006,525))
        self.plane("Upper lining", ("7F694F","554939",True), (503.5,168.2),(512,161.3),(1006,443.5),(1126,346.2),(1133.5,350.5),(1006,454))
        self.plane("Inner lip", "DCC5A1", (512,161.3),(520,155),(1006,433),(1118,342),(1126,346.2),(1006,443.5))
        self.plane("Clerestory shade", ("816D53","BDA482",True), (383,266),(503.5,168.2),(503.5,335))
        self.plane("Light fall", ("F6E8CD","DFCAA6",True), (504,184),(1006,470),(1006,622),(504,335))
        self.line("Opening edge", "725E47", 383,266,632,64,1.5)
        self.line("Upper edge", "786348", 632,64,1255,420,1.5)
        self.line("Lower edge", "4E4133", 383,266,1006,622,1.7)
        self.line("End edge", "4E4133", 1006,622,1255,420,1.7)
        self.line("Reveal joint", "877052", 504,168,504,335,1.3)
        self.line("Shaded seam", "413729", 1006,443.5,1006,622,1.6)
        self.line("Lining seam", "866F54", 504,184,1006,470)
        self.line("Return edge", "65543E", 798,720,1006,622,1.2)
        self.line("Return highlight", "FFF9E8", 804,719,1007,624,2)
        self.finish("Roof opening", "Daylight enters from above and grazes", "the pale stone lining the opening.", INK)

    def court(self):
        self.rect("Perimeter wall", ("625546","BBA78C",True), 0,0,1280,590)
        self.plane("West sun", ("EADBC3","CBB292",True), (0,230),(583,586),(0,590))
        self.rect("Paving", ("EFDFBF","CBB492",True), 0,587,1280,720)
        self.plane("Paving shade", ("AF997A","766653",False), (475,720),(1128,587),(1280,587),(1280,720))
        self.plane("Arcade trim", "E6D5B8", (552,106),(1190,106),(1280,29),(1280,637),(552,587))
        self.plane("Arcade", ("453B31","201D19",True), (558,112),(1193,112),(1280,38),(1280,629),(558,583))
        self.plane("Soffit", ("26231F","453D34",True), (558,112),(1193,112),(1280,38),(1280,192),(665,192))
        self.plane("Side wall", ("2D2923","494034",False), (558,112),(665,192),(665,469),(558,536))
        self.rect("Far sunlit wall", ("F4E8D3","D9C2A1",True), 665,192,1280,469)
        self.plane("Eave shadow", ("AA9479","D1BA98",True), (665,192),(1280,192),(1280,318),(997,192))
        self.plane("Courtyard floor", ("A49278","D9C6A8",False), (558,536),(665,469),(1280,469),(1280,579),(1106,536))
        self.plane("Deep shade", ("796955","A59478",False), (558,536),(665,469),(1152,496),(1106,536))
        self.plane("Step face", ("352F27","211D19",True), (546,536),(1106,536),(1106,587),(546,587))
        self.plane("Step return", ("24211D","433A30",False), (1106,536),(1280,579),(1280,632),(1106,587))
        self.line("Reveal arris", "171612", 558,112,665,192,1.5)
        self.line("Ceiling joint", "362E25", 1193,112,1134,192)
        self.line("Court highlight", "FFF3D7", 665,192,1280,192,2)
        self.line("Rear joint", "AB997D", 665,469,1280,469)
        self.line("Step edge", "D4C2A5", 546,535,1106,535,1.6)
        self.line("Step return edge", "E7D6BB", 1106,535,1280,578,1.6)
        self.line("Step base", "F8E7C7", 546,588,1106,588,2)
        self.line("Step return base", "F8E7C7", 1106,588,1280,633,2)
        self.finish("Shaded\ncourtyard", "A covered edge keeps the path cool", "while the open court gathers light.")


def verify(path):
    doc = Presentation(path)
    assert len(doc.slides) == 3
    assert (doc.slide_width, doc.slide_height) == (1280*PX,720*PX)
    with ZipFile(path) as archive:
        assert not any(name.startswith("ppt/media/") for name in archive.namelist())
    checks, edits = [], []
    for n, slide in enumerate(doc.slides, 1):
        texts = [s for s in slide.shapes if s.shape_type == ST.TEXT_BOX]
        vectors = [s for s in slide.shapes if s.shape_type in (ST.AUTO_SHAPE,ST.FREEFORM)]
        assert texts and vectors and len(texts)+len(vectors) == len(slide.shapes)
        checks.append(dict(slide=n,texts=len(texts),vectors=len(vectors)))
        t, v = texts[1], vectors[2]
        t.text += " edited"
        v.left += 15*PX
        edits.append((t.shape_id,t.text,v.shape_id,v.left))
    buf = BytesIO()
    doc.save(buf)
    buf.seek(0)
    reopened = Presentation(buf)
    assert len(reopened.slides) == len(edits)
    for slide, (tid, value, vid, pos) in zip(reopened.slides, edits):
        shapes = {s.shape_id:s for s in slide.shapes}
        assert shapes[tid].text == value and shapes[vid].left == pos
    return checks


def render():
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--disable-background-networking"])
        page = browser.new_page(viewport={"width":1280,"height":720},device_scale_factor=2,offline=True)
        page.goto((OUT/"1.svg").as_uri())
        data = page.screenshot()
        browser.close()
    Image.open(BytesIO(data)).resize((1280,720),Image.Resampling.LANCZOS).save(
        OUT/"cover.webp",quality=96,method=6)


if __name__ == "__main__":
    deck = Presentation()
    deck.slide_width, deck.slide_height = 1280*PX, 720*PX
    deck.core_properties.title = "Stone and Shadow"
    Study(deck,1).threshold()
    Study(deck,2).roof()
    Study(deck,3).court()
    deck.save(OUT/"slides.pptx")
    notes = dict(checks=verify(OUT/"slides.pptx"),
                 decomposition="Three studies of light at different scales: doorway, roof cut and courtyard. Each wall, reveal, step, shadow, edge and line of type is native to the slide. The limestone grain is six compound paths.",
                 limitations="Conceptual elevations and an oblique roof study, not measured drawings or solar simulations. Helvetica Neue is live and may be substituted on other systems.")
    render()
    (OUT/"notes.json").write_text(json.dumps(notes,indent=2)+"\n",encoding="utf-8")
    print(notes["checks"])
