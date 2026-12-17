"""Regenerate the editable plate and verify it in an offline Chromium page."""
import json
import math
from pathlib import Path
import random
from xml.etree import ElementTree as ET

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
BRIEF = ("Draw a publication-quality panoramic framework for Diffusion-Augmented Generation. "
         "Show the left-to-right sequence: Text prompt → Dream (5 static images) → Select (1 image) → Realize (code) → Execute. "
         "Add an execution feedback arrow back to code. Show six possible outputs: Image, Video, Game, 3D, Slides, Web. "
         "Use the recurring motif of a filament flower. English labels, warm white canvas, dark ink and a vermilion accent, "
         "refined editorial scientific illustration. 16:9.")
INK = "#202522"
PAPER = "#fbf9f2"
RED = "#ce3d20"
BRIGHT = "#e84b25"
MUTE = "#555951"
RULE = "#adaea2"
FILL = "#f2efe5"
SERIF = "Georgia, 'Times New Roman', serif"
SANS = "'Helvetica Neue', Arial, sans-serif"
MONO = "Menlo, 'Courier New', monospace"
OUTPUTS = ["Image", "Video", "Game", "3D", "Slides", "Web"]
NS = "http://www.w3.org/2000/svg"
XL = "http://www.w3.org/1999/xlink"
ET.register_namespace("", NS)
ET.register_namespace("xlink", XL)


def fmt(x):
    return str(round(x, 2)) if isinstance(x, float) else str(x)


def el(parent, tag, **attrs):
    return ET.SubElement(parent, tag, {k.replace("_", "-"): fmt(v) for k, v in attrs.items()})


svg = ET.Element("svg", xmlns=NS, width="1600", height="900", viewBox="0 0 1600 900",
                 fill=INK, role="img", **{"aria-labelledby": "title description",
                                        "stroke-linecap": "round", "stroke-linejoin": "round"})
el(svg, "title", id="title").text = "Diffusion-Augmented Generation"
el(svg, "desc", id="description").text = (
    "A text prompt inspires five static flower images. One is selected, realized in code and executed. "
    "Execution feeds back into code. Possible outputs are Image, Video, Game, 3D, Slides and Web.")
defs = el(svg, "defs")


def group(parent, name, x=0, y=0, scale=1, **attrs):
    return el(parent, "g", id=name, transform=f"translate({x} {y}) scale({scale})", **attrs)


def path(parent, d, stroke=INK, w=1, fill="none", **attrs):
    return el(parent, "path", d=d, fill=fill, stroke=stroke, stroke_width=w, **attrs)


def box(parent, x, y, w, h, fill="none", stroke=INK, sw=1, **attrs):
    return el(parent, "rect", x=x, y=y, width=w, height=h, fill=fill,
              stroke=stroke, stroke_width=sw, **attrs)


def dot(parent, x, y, r, fill=INK, **attrs):
    return el(parent, "circle", cx=x, cy=y, r=r, fill=fill, **attrs)


def label(parent, x, y, content, size, font=SANS, color=INK, anchor="middle", **attrs):
    node = el(parent, "text", x=x, y=y, font_family=font, font_size=size,
              fill=color, text_anchor=anchor, **attrs)
    node.text = content
    return node


def use(parent, ident, x=0, y=0, scale=1):
    return el(parent, "use", transform=f"translate({x} {y}) scale({scale})",
              **{"{%s}href" % XL: "#" + ident})


def point(x, y):
    return f"{x:.2f} {y:.2f}"


def spear(parent, x, y, length, angle, width, color):
    """An engraved lanceolate leaf with a split midrib and oblique veins."""
    leaf = el(parent, "g", transform=f"translate({x} {y}) rotate({angle}) scale({width} {length})")
    path(leaf, "M0 0 Q.43 -.46 0 -1 Q-.66 -.38 0 0Z", "none", 0, color)
    path(leaf, "M0 0 Q-.15 -.5 0 -1", PAPER, .021)
    for j in range(3, 17):
        t = j / 20
        span = t * (1-t)
        path(leaf, f"M{point(-.3*span, -t)} l{point(.94*span,-.108)}", PAPER, .011)
        path(leaf, f"M{point(-.3*span, -t)} l{point(-.84*span,-.09)}", PAPER, .009)


def bloom(name, seed, count, rx, ry, aperture, tilt, tint, shape):
    rng = random.Random(seed)
    head = group(defs, name)
    # Lay down the far stamens first, followed by the dense, shorter inner arcs.
    for j in range(count):
        ring = j // (count/3)
        a = (j * 2.399963 + .25) % (2 * math.pi)
        a = (a / math.pi - 1) * aperture
        length = (1 - ring * .17) * rng.uniform(.86, 1.05)
        dx = rx * math.sin(a) * length
        dy = -ry * math.cos(a) * length
        if shape == "fountain":
            dy -= 28 * length
            dy += abs(dx) ** 2 / 260
        if shape == "flat":
            dy = dy * .45 - 43 * length
        dx += tilt * dy
        bend = rng.uniform(-12, 12)
        x1 = dx * .10 + bend * .4
        y1 = min(dy * .45, -15)
        x2 = dx * .55 + bend
        y2 = dy - abs(dx) * (.56 if shape == "fountain" else .32)
        if shape == "ball":
            x1, y1, x2, y2 = .4*dx, .3*dy, .7*dx+bend, .78*dy
        stem = RED if rng.random() < tint * .32 else INK
        sw = rng.uniform(.65, 1.23) + ring * .13
        d = "M0 0 C%s %s %s" % (point(x1, y1), point(x2, y2), point(dx, dy))
        path(head, d, stem, sw, opacity=.77 + .1*ring)
        tip = BRIGHT if rng.random() < tint else INK
        angle = math.degrees(math.atan2(dy-y2, dx-x2))
        r = rng.uniform(1.65, 3.05) * (1 - .10*ring)
        el(head, "ellipse", transform=f"translate({point(dx,dy)}) rotate({angle:.1f})",
           rx=r*1.56, ry=r*.86, fill=tip)
        if j % 4 == 0:
            dot(head, dx + rng.uniform(-7, 7), dy - rng.uniform(4, 10), .95, tip)
    for angle in (-76, -60, -43, -27, -9, 11, 28, 49, 66, 80):
        h = rng.uniform(22, 44)
        spear(head, 0, 3, round(h, 1), angle, rng.randint(9, 16), RED if angle in (-60, 28, 66) else INK)
    for j in range(55):
        a = rng.uniform(0, math.tau)
        r = 14 * math.sqrt(rng.random())
        dot(head, r*math.cos(a), -7+.56*r*math.sin(a), rng.uniform(.7, 1.8),
            BRIGHT if j % 3 else PAPER)


bloom("firework", 71, 80, 103, 128, 1.61, -.07, .86, "arc")
bloom("pincushion", 10, 122, 76, 74, math.pi, .04, .50, "ball")
bloom("cascade", 94, 68, 96, 76, 1.58, .18, .97, "fountain")
bloom("umbel", 23, 60, 102, 89, 1.61, -.05, .31, "flat")
bloom("torch", 6, 60, 90, 122, .72, -.30, .98, "arc")

plant = group(defs, "specimen")
path(plant, "M96 290 C156 222 105 207 120 149 C109 209 163 222 103 290Z", INK, 1.2, INK)
path(plant, "M104 283 Q144 237 124 207", PAPER, .8)
path(plant, "M128 239 Q104 218 79 215 M122 253 Q136 205 162 200", INK, 1.5)
spear(plant, 127, 237, 115, -57, 40, INK)
spear(plant, 125, 248, 116, 43, 39, INK)
spear(plant, 117, 267, 80, 66, 23, MUTE)
spear(plant, 122, 209, 50, -26, 12, INK)
use(plant, "firework", 120, 150)

for index, (head, x, y, scale, lean) in enumerate([
    ("pincushion", 110, 102, 1.05, 1), ("umbel", 124, 125, .96, -1),
    ("torch", 94, 160, 1.11, 1), ("cascade", 130, 137, .97, -1)
]):
    variant = group(defs, f"study-{index}")
    path(variant, f"M{x} {y} Q{120+lean*53} 211 {120-lean*33} 291", INK, 4.5)
    spear(variant, 120+lean*6, 240, 106, lean*51, 39, INK)
    spear(variant, 120+lean*9, 224, 94, -lean*49, 31, MUTE)
    if index == 1:
        path(variant, "M103 243 Q165 228 184 164", INK, 3)
        use(variant, "umbel", 184, 164, .45)
    use(variant, head, x, y, scale)

box(svg, 0, 0, 1600, 900, PAPER, "none")
header = group(svg, "heading")
label(header, 60, 94, "Diffusion-Augmented Generation", 62, SERIF,
      anchor="start", letter_spacing=-2.4)
path(header, "M64 133 H1536", INK, 1.4)

# A horizontal detail of the same botanical structure in the title margin.
spray = group(header, "filament-detail", 1418, 79)
rng = random.Random(912)
path(spray, "M118 22 Q54 23 0 0 Q46 17 118 18Z", INK, 1, INK)
for j in range(36):
    dx = -rng.uniform(82, 341)
    dy = rng.uniform(-48, 32)
    hue = RED if j % 6 == 0 else INK
    path(spray, f"M0 0 Q{point(dx*.39, -16+dy*.93)} {point(dx,dy)}", hue, rng.uniform(.65, 1.25))
    el(spray, "ellipse", cx=dx, cy=dy, rx=rng.uniform(3, 5), ry=2, fill=BRIGHT if j % 4 else INK)
for angle in (-86, -77, -65, -55):
    spear(spray, 5, 2, rng.randint(37, 63), angle, 11, INK)

stages = group(svg, "process")
centers = [160, 461, 800, 1103, 1418]
for n, (cx, word, width) in enumerate(zip(centers,
        ["Text prompt", "Dream", "Select", "Realize", "Execute"], [203, 128, 125, 145, 155]), 1):
    g = group(stages, f"step-{n}", cx-width/2, 198)
    label(g, 0, -4, f"0{n}", 19, MONO, RED, "start")
    label(g, 36, 0, word, 30, SANS, INK, "start", font_weight=600, letter_spacing=-.9)
for x, end in [(280, 373), (547, 712), (885, 1008), (1195, 1318)]:
    path(stages, f"M{x} 188 H{end}", INK, 1.8)
    path(stages, f"M{end-11} 182 l12 6 -12 6", INK, 1.8)

prompt = group(stages, "prompt", 62, 0)
label(prompt, -4, 348, "“", 96, SERIF, RED, "start")
for j, line in enumerate(["A filament", "flower in", "full bloom,", "tipped in red."]):
    label(prompt, 1, 350+j*39, line, 28, SERIF, INK, "start", font_style="italic", letter_spacing=-.6)
label(prompt, 165, 468, "”", 35, SERIF, RED, "start")


def panel(parent, name, ident, x, y, w, h, background, chosen=False, grid=False):
    g = group(parent, name, x, y)
    box(g, 0, 0, w, h, background, RULE)
    clip = el(defs, "clipPath", id=f"crop-{name}")
    box(clip, 0, 0, w, h, INK, "none")
    art = el(g, "g", clip_path=f"url(#crop-{name})")
    if grid:
        for k in range(1, 8):
            path(art, f"M{k*29} 0 v272", "#dbdcd1", .9)
        for k in range(1, 10):
            path(art, f"M0 {k*29} h232", "#dbdcd1", .9)
        dot(art, 116, 118, 97, "none", stroke=RULE, stroke_dasharray="3 5")
        use(art, ident, 15.2, 5, .84)
        box(g, 0, 234, 232, 38, FILL, INK, 1.3)
        path(g, "M15 245 l13 8 -13 8Z", "none", 0, INK)
        path(g, "M43 253 H214", RULE, 2)
        path(g, "M43 253 H166", RED, 2.8)
        dot(g, 166, 253, 5.4, RED)
    else:
        scale = max(w/240, h/280)
        use(art, ident, (w-240*scale)/2, 0, scale)
    box(g, 0, 0, w, h, "none", RED if chosen else INK, 2.4 if chosen else 1.2)
    return g


dream = group(stages, "dream")
for i, (x, y, ident, color) in enumerate([
    (293, 242, "study-0", "#edece1"), (293, 386, "study-1", "#f5e7d9"),
    (409, 314, "study-2", "#e9eae1"), (525, 242, "specimen", "#f8f2e5"),
    (525, 386, "study-3", "#f0ece2")
]):
    g = panel(dream, f"candidate-{i+1}", ident, x, y, 104, 128, color, chosen=i == 3)
    if i == 3:
        dot(g, 100, 5, 14, RED, stroke=PAPER, stroke_width=2)
        path(g, "M94 5 l4 4 8 -9", PAPER, 2.7)
panel(stages, "selected", "specimen", 684, 242, 232, 272, "#f8f2e5", chosen=True)
for x, text in [(461, "5 static images"), (800, "1 image")]:
    label(stages, x, 557, text, 22, font_weight=500)

code = group(stages, "realize", 969, 242)
box(code, 0, 0, 268, 272, "#f3f1e9", INK, 1.4)
path(code, "M0 47 H268", INK, 1.2)
path(code, "M24 17 l-7 7 7 7 M39 17 l7 7 -7 7 M35 13 l-7 22", RED, 2.2)
label(code, 60, 31, "Code", 21, SANS, INK, "start", font_weight=500)
for j, (pad, text) in enumerate([
    (0, "function bloom(t) {"), (2, "drawStem();"), (2, "drawLeaves();"),
    (2, "for (let i = 0;"), (7, "i < 80; i++)"), (4, "filament(i, t);"), (0, "}"), (0, "bloom(1);")
]):
    label(code, 17+pad*10.53, 78+j*24+(8 if j == 7 else 0), text, 17.5, MONO,
          RED if j in [0, 7] else INK, "start")
panel(stages, "execution", "specimen", 1302, 242, 232, 272, PAPER, grid=True)
feedback = group(stages, "execution-feedback")
path(feedback, "M1418 516 V537 Q1418 550 1405 550 H1372 M1149 550 H1116 Q1103 550 1103 537 V520", RED, 2.2)
path(feedback, "M1097 529 l6 -11 6 11", RED, 2.2)
label(feedback, 1260, 557, "Execution feedback", 21, SANS, RED, font_weight=500)

outputs = group(svg, "possible-outputs")
path(outputs, "M64 619 H663 M937 619 H1536", INK, 1.25)
label(outputs, 800, 628, "Possible outputs", 28, SERIF, font_style="italic")
for i in range(1, 6):
    x = 65 + i*245
    path(outputs, f"M{x} 677 V845", RULE, 1)


def icon(i):
    cx = 187.5 + i*245
    name = OUTPUTS[i]
    g = group(outputs, "output-"+name.lower(), cx, 733)
    label(g, 0, 107, name, 24, SANS, INK, id="label-"+name.lower(), font_weight=500)
    return g


image = icon(0)
box(image, -71, -55, 142, 110, FILL, INK, 2.2)
box(image, -63, -47, 126, 94, PAPER, INK, 1.2)
dot(image, -36, -20, 12, BRIGHT)
path(image, "M-63 27 Q-33 -8 3 17 T63 0 V47 H-63Z", INK, 1.3, "#e4e3d8")
path(image, "M-63 36 Q-30 9 4 26 T63 18", MUTE, 1.1)
use(image, "specimen", -26, -44, .31)

video = icon(1)
box(video, -78, -51, 156, 102, INK, INK, 1.5, rx=2)
box(video, -72, -37, 144, 74, PAPER, "none")
for y in [-47.5, 40.5]:
    for k in range(11):
        box(video, -73+13.7*k, y, 9, 7, PAPER, "none", rx=1)
use(video, "specimen", -63, -36, .25)
path(video, "M12 -20 L46 0 12 20Z", RED, 1.5, RED)

game = icon(2)
path(game, "M-44 -31 C-68 -31 -76 4 -80 36 C-83 62 -61 68 -47 51 L-25 28 H25 L47 51 C61 68 83 62 80 36 C76 4 68 -31 44 -31 Q0 -28 -44 -31Z",
     INK, 2.5, FILL)
path(game, "M-75 43 Q-69 63 -50 44 L-27 20 H27 L50 44 Q69 63 75 43", MUTE, 1.2)
path(game, "M-52 -16 h10 v11 h11 v10 h-11 v11 h-10 V5 h-11 V-5 h11Z", INK, 1.2, INK)
for x, y in [(47,-12), (59,0), (47,12), (35,0)]:
    dot(game, x, y, 5, RED if x >= 47 else INK)
use(game, "firework", 0, 4, .218)
path(game, "M0 4 V13", INK, 1.9)

cube = icon(3)
path(cube, "M0 -66 L64 -36 V32 L0 66 -64 32 V-36Z", INK, 2, FILL)
path(cube, "M-64 32 L0 0 64 32 M0 0 V-66", MUTE, 1.2, stroke_dasharray="4 4")
use(cube, "specimen", -39, -46, .325)
path(cube, "M-64 -36 L0 -5 64 -36 M0 -5 V66", INK, 1.6)

slides = icon(4)
path(slides, "M0 27 V57 M-34 61 L0 27 34 61", INK, 2.6)
box(slides, -70, -51, 140, 90, PAPER, INK, 2)
box(slides, -75, -56, 150, 7, INK)
box(slides, -75, 37, 150, 5, INK)
path(slides, "M-55 -24 H-17", RED, 4)
path(slides, "M-55 -8 H-9 M-55 3 H-20 M-55 14 H-14", INK, 2)
use(slides, "specimen", -3, -41, .26)

web = icon(5)
box(web, -78, -52, 156, 104, PAPER, INK, 2.2, rx=5)
path(web, "M-78 -32 H78", INK, 1.6)
for x in (-66, -56, -46):
    dot(web, x, -42, 2.6, RED if x == -66 else INK)
path(web, "M-26 -42 H60", RULE, 2)
box(web, -67, -22, 67, 64, FILL, "none")
use(web, "specimen", -60.5, -22, .22)
path(web, "M13 -10 H62", INK, 4)
path(web, "M13 3 H65 M13 12 H52", MUTE, 1.8)
box(web, 12, 24, 33, 10, RED, "none", rx=2)


def render():
    svg_file = ROOT / "result.svg"
    ET.indent(svg)
    ET.ElementTree(svg).write(svg_file, encoding="utf-8", xml_declaration=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, args=["--disable-background-networking"])
        page = browser.new_page(viewport={"width": 1600, "height": 900},
                                device_scale_factor=1, offline=True)
        requests = []
        page.on("request", lambda request: requests.append(request.url))
        page.goto(svg_file.as_uri())
        page.evaluate("document.fonts.ready")
        metrics = page.evaluate("""() => {
          const bounds = (n) => {
            const {x,y,width,height} = n.getBoundingClientRect();
            return [x,y,x+width,y+height].map(Math.round);
          };
          return {
            text: [...document.querySelectorAll('text')].map(t=>[t.textContent,...bounds(t)]),
            vectorOnly: !document.querySelector('image,foreignObject,script'),
            local: [...document.querySelectorAll('use')].every(n=>n.href.baseVal.startsWith('#') &&
                     document.getElementById(n.href.baseVal.slice(1))),
            art: [...document.querySelectorAll('svg > g, #dream > g, #possible-outputs > g')]
                 .map(n=>[n.id,...bounds(n)])
          };
        }""")
        png = ROOT / "result.png"
        page.screenshot(path=str(png), full_page=False)
        page.goto(png.as_uri())
        pixels = page.evaluate("""() => {
          const img=document.images[0], c=document.createElement("canvas");
          c.width=img.naturalWidth; c.height=img.naturalHeight;
          const ctx=c.getContext("2d"); ctx.drawImage(img,0,0);
          const d=ctx.getImageData(0,0,c.width,c.height).data;
          const inkRows=(x,y,r,b)=>{
            const rows=[];
            for(let j=y;j<b;j++) for(let i=x;i<r;i++) {
              if(d[(j*c.width+i)*4+1]<140) {rows.push(j);break;}
            }
            return rows;
          };
          const quote=inkRows(52,242,202,319), line=inkRows(52,319,202,361);
          return {size:[c.width,c.height],quote_clearance_px:line[0]-quote.at(-1)-1,
                  label_ink_rows:Array.from({length:6},(_,i)=>
                     inkRows(90+245*i,810,280+245*i,855).length)};
        }""")
        browser.close()
    texts = metrics.pop("text")
    print(json.dumps(texts, ensure_ascii=False))
    print(metrics.pop("art"))
    assert requests == [svg_file.as_uri(), png.as_uri()] and all(metrics.values())
    assert pixels["size"] == [1600, 900] and min(pixels["label_ink_rows"]) >= 14
    assert pixels["quote_clearance_px"] >= 10
    assert all(0 <= l < r <= 1600 and 0 <= t < b <= 900 for _, l, t, r, b in texts)
    for i, (name, l, t, r, b) in enumerate(texts):
        for other, x, y, u, v in texts[:i]:
            if other == "“":  # Large opening quote has blank descender space; inspect actual ink above.
                continue
            assert min(r,u) <= max(x,l) or min(b,v) <= max(y,t), (name, other)
    assert [t[0] for t in texts if t[0] in OUTPUTS] == OUTPUTS
    notes = {
        "brief": BRIEF,
        "source": "draw.py",
        "render": "Offline Python Playwright Chromium, direct SVG, 1600x900 viewport, device scale 1.",
        "checks": {
            "png_sampling": pixels,
            "readability": "Checked text bounds and raster ink spacing. Adjusted quote spacing, thumbnail crops and code padding.",
            "native_text_nodes": len(texts), "output_labels_in_order": OUTPUTS,
            "web_text_id": "label-web", "all_text_within_canvas": True,
            "no_external_requests": True, "local_vector_art": True,
            "five_static_images": [g.get("id") for g in dream],
            "selected": "candidate-4, repeated as specimen in Select and Execute",
            "feedback": "Vermilion return from Execute to the Code panel under Realize."
        },
        "limitations": [
            "Live text uses local system fonts with fallbacks; metrics can vary in other viewers.",
            "The code excerpt and rendered preview illustrate the workflow, not a running application."
        ]
    }
    (ROOT / "notes.json").write_text(json.dumps(notes, ensure_ascii=False, indent=2)+"\n")


if __name__ == "__main__":
    render()
