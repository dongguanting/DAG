"""Render the filament-flower DAG plate. Run `python3 draw.py` with local Playwright."""
import json
import math
import random
import re
from html import escape
from pathlib import Path
from xml.etree import ElementTree

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
INK, RED, PAPER = "#282623", "#cc3617", "#fcf9f2"
SERIF = "Baskerville,Times New Roman,Liberation Serif,serif"
MONO = "Menlo,Consolas,Liberation Mono,monospace"
out = []
add = out.append
warp = 0


def f(n):
    return str(round(n, 1)).removesuffix(".0")


def raw_pt(z):
    return f(z.real) + " " + f(z.imag)


def ripple(z):
    """A small continuous displacement shared by ribs, silhouettes and hatching."""
    if not warp:
        return z
    x, y = z.real, z.imag
    scale = warp * (.59+.41*min(1,abs(y-243)/65))
    return z+scale*complex(1.68*math.sin(.136*y+.05*x)+.46*math.sin(.44*y-.17*x),
                           2*math.sin(.141*x-.056*y)+.47*math.cos(.33*x+.17*y))


def pt(z):
    return raw_pt(ripple(z))


def start(transform="", extra=""):
    add(f'<g transform="{transform}" {extra}>' if transform else f'<g {extra}>')


def end():
    add("</g>")


def path(d, color=INK, w=.8, fill="none", op=1, extra=""):
    stroke = f' stroke="{color}" stroke-width="{w}"' if color else ""
    opacity = f' opacity="{op}"' if op != 1 else ""
    add(f'<path d="{d}"{stroke} fill="{fill}"{opacity}{extra}/>')


def dot(x, y, r, fill=INK, color=None, w=1, op=1):
    stroke = f' stroke="{color}" stroke-width="{w}"' if color else ""
    add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{fill}"{stroke} opacity="{op}"/>')


def oval(x, y, rx, ry, fill, op=1):
    add(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{fill}" opacity="{op}"/>')


def rect(x, y, w, h, fill="none", edge=None, sw=1, r=0, extra=""):
    stroke = f' stroke="{edge}" stroke-width="{sw}"' if edge else ""
    add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"{stroke}{extra}/>')


def use(name, transform, extra=""):
    add(f'<use href="#{name}" transform="{transform}"{extra}/>')


def text(x, y, txt, size=21, anchor="middle", color=INK, space=0, style=""):
    add(f'<text x="{x}" y="{y}" fill="{color}" text-anchor="{anchor}" font-size="{size}" '
        f'letter-spacing="{space}" {style}>{escape(txt)}</text>')


def title(x, y, name, qualifier="", size=21, color=RED):
    suffix = f' <tspan fill="{color}">({qualifier})</tspan>' if qualifier else ""
    add(f'<text x="{x}" y="{y}" text-anchor="middle" font-size="{size}" '
        f'letter-spacing="1.15" fill="{INK}" font-weight="600">{name}{suffix}</text>')


def grad(name, colors, coords="0 1 0 0", radial=False):
    tag = "radialGradient" if radial else "linearGradient"
    axes = "" if radial else " ".join(f'{k}="{v}"' for k, v in zip(("x1", "y1", "x2", "y2"), coords.split()))
    add(f'<{tag} id="{name}" {axes}>')
    for i, color in enumerate(colors.split()):
        parts = color.split("/")
        opacity = parts[1] if len(parts) > 1 else 1
        add(f'<stop offset="{i/(len(colors.split())-1):.3f}" stop-color="#{parts[0]}" stop-opacity="{opacity}"/>')
    add(f'</{tag}>')


def url(name):
    return f"url(#{name})"


def cubic(a, b, c, d, t):
    u = 1 - t
    return u**3*a + 3*t*u*u*b + 3*t*t*u*c + t**3*d


def points(row):
    return [complex(x, y) for x, y in zip(row[::2], row[1::2])]


def segment(ps):
    if not warp:
        return "C"+" ".join(map(raw_pt, ps[1:]))
    # Interpolate the displaced surface with short, continuous cubic spans.
    n = min(12, max(2, math.ceil(sum(abs(b-a) for a,b in zip(ps,ps[1:]))/13)))
    nodes = [ripple(cubic(*ps, i/n)) for i in range(n+1)]
    tangents = [(ripple(cubic(*ps, (i+.1)/n))-ripple(cubic(*ps, (i-.1)/n)))/.6 for i in range(n+1)]
    return "C"+" ".join(raw_pt(v) for i in range(n) for v in
                        (nodes[i]+tangents[i], nodes[i+1]-tangents[i+1], nodes[i+1]))


def curve(ps):
    return "M"+pt(ps[0])+segment(ps)


def mix(a, b, t):
    return [p + (q-p)*t for p, q in zip(a, b)]


def closed(a, b):
    return curve(a)+segment(b[::-1])+"Z"


# Each lance is two cubic boundaries sharing a tip. Inner ribs follow the same
# ruled surface, so they turn with the petal even over the recurved lips.
REAR = [
    (450,251, 442,187,383,194,385,152, 401,176,454,170),
    (450,248, 439,193,399,185,406,141, 406,174,446,145),
    (450,247, 447,183,411,167,428,127, 451,151,453,169),
    (450,241, 439,170,471,149,451,118, 476,139,450,195),
    (458,242, 454,188,439,140,478,120, 457,141,500,163),
    (454,251, 463,179,488,139,507,120, 517,156,490,177),
    (454,254, 473,200,504,156,525,151, 514,169,511,210),
    (457,246, 486,190,536,159,553,166, 524,178,534,207),
    (448,251, 432,199,396,226,382,185, 401,200,433,179),
    (451,263, 450,206,533,220,547,190, 542,225,474,227),
]
MIDDLE = [
    (453,253, 461,192,403,166,428,130, 422,164,471,144),
    (456,246, 461,179,439,139,460,116, 457,144,493,180),
    (453,254, 434,191,502,175,497,132, 525,157,463,200),
    (450,264, 461,191,507,209,524,160, 526,217,480,201),
    (449,256, 429,210,392,208,385,154, 402,176,456,175),
    (451,253, 454,190,426,190,424,153, 443,170,478,182),
    (453,257, 470,194,490,202,517,169, 509,211,480,203),
    (448,256, 453,217,415,208,416,175, 444,191,464,205),
]
LIPS = [
    (450,260, 425,189,393,225,391,245, 403,227,424,212),
    (391,245, 385,260,409,276,418,257, 406,267,397,259),
    (418,257, 421,252,413,247,410,255, 414,245,422,254),
    (453,260, 466,212,544,200,554,242, 531,217,484,233),
    (554,242, 561,268,530,281,521,265, 537,276,548,253),
    (521,265, 517,258,529,251,531,260, 525,255,523,261),
    (454,252, 484,191,529,217,541,172, 520,193,487,182),
    (541,172, 557,162,565,178,556,186, 558,172,551,169),
    (556,186, 550,188,549,178,555,177, 552,179,551,185),
    (446,269, 471,228,508,229,510,263, 495,235,476,255),
    (510,263, 509,276,497,277,495,269, 500,275,506,271),
    (449,270, 443,226,414,228,405,245, 415,220,448,217),
    (447,266, 462,222,429,209,447,172, 448,192,494,195),
]
STEM = [
    (397,350, 422,302,399,257,383,271, 409,250,428,293),
    (400,345, 426,303,432,276,412,274, 431,273,438,286),
    (396,354, 423,316,434,289,425,248, 446,272,429,304),
    (400,349, 434,289,490,275,505,291, 480,287,451,304),
    (414,331, 436,304,480,302,498,316, 482,312,460,329),
    (403,345, 447,303,488,259,502,292, 483,283,478,306),
    (502,292, 511,306,530,296,522,283, 535,300,506,314),
    (398,351, 431,308,439,285,452,237, 450,283,442,309),
    (429,305, 447,270,422,257,431,241, 428,258,460,259),
    (430,306, 443,277,464,244,494,247, 475,250,468,275),
    (430,304, 445,281,460,256,475,253, 469,273,446,282),
]
FEELERS = [
    (451,221,398,115,427,97,438,100), (452,230,423,174,433,131,441,107),
    (448,204,409,135,399,121,416,94), (448,221,434,158,391,161,395,121),
    (445,217,415,134,386,181,381,164), (454,207,440,175,445,94,463,95),
    (457,222,489,158,465,104,458,100), (450,230,475,137,490,81,495,124),
    (455,212,485,162,522,121,506,100), (454,221,467,167,542,114,515,169),
    (460,240,493,178,551,115,559,134), (456,241,509,172,543,133,554,146),
    (464,221,504,175,498,149,520,121), (453,247,457,164,493,134,482,111),
    (442,227,424,184,379,165,384,136), (451,227,434,149,395,126,395,107),
    (449,229,415,162,383,223,378,176), (455,220,470,160,489,163,484,141),
    (461,232,500,193,548,238,551,200), (451,251,498,194,552,261,514,270),
    (451,235,484,176,537,95,530,147), (452,228,474,195,511,120,535,121),
    (448,221,456,179,461,102,479,109), (454,240,449,161,432,102,421,131),
    (451,244,454,193,401,116,396,137), (451,229,434,179,386,201,389,150),
    (457,229,484,206,528,112,557,133), (459,226,469,176,495,95,489,116),
]
GRASSES = [
    (396,354,440,282,362,292,399,279), (399,343,418,309,373,310,393,288),
    (396,347,413,320,402,303,401,296), (402,345,439,283,405,260,410,267),
    (401,345,438,280,450,338,491,314), (406,339,439,302,474,349,497,313),
    (405,340,448,303,467,349,478,331), (410,339,436,314,445,343,467,336),
    (404,342,461,279,482,291,476,260), (423,319,456,275,491,280,484,253),
    (397,354,411,328,445,336,448,348), (401,346,401,321,388,308,386,341),
    (398,347,412,319,430,312,435,324), (400,347,408,312,375,288,392,280),
]


def lance(row, palette, n, rng, wire=False, hatch=False):
    p, b, c, q, d, e = points(row)
    left, right = [p, b, c, q], [p, e, d, q]
    base, dark, middle, light = palette
    path(closed(left, right), dark, .84 if n > 8 else 1.2, base)
    if wire:
        for i in range(1, 3):
            path(curve(mix(left, right, i/3)), middle, .6)
        for t in (.3, .5, .7, .86):
            u, v = cubic(*left, t), cubic(*right, t)
            path("M"+pt(u)+"Q"+pt((u+v)/2+(q-p)*.018)+" "+pt(v), middle, .5)
        return
    tilt = rng.choice([-1, 1])
    for i in range(n):
        t = (i+rng.uniform(.2, .8))/n
        lo, hi = max(0, t-.035), min(1, t+.035)
        a = mix(left, right, t)
        a[1] += (e-b)*rng.uniform(-.07, .07)
        a[2] += (d-c)*rng.uniform(-.035, .035)
        color = dark if (t-.5)*tilt < -.22 else middle if i % 3 else light
        path(curve(a), color, f(rng.uniform(.38, .9) if n > 8 else rng.uniform(.85, 1.55)), op=f(rng.uniform(.45, .95)))
        if n > 8 and i % 3 == 1:
            w = mix(left, right, lo)
            v = mix(left, right, hi)
            tip = cubic(*a, rng.uniform(.4, .85))
            path(closed([p, cubic(*w,.22), cubic(*w,.33), tip],
                        [p, cubic(*v,.2), cubic(*v,.29), tip]), None, fill=dark, op=.6)
    if hatch:
        for i in range(21):
            t = .14+i*.035
            u = rng.uniform(.15, .45)
            a, b = (left, right) if tilt == 1 else (right, left)
            v = cubic(*a, t)
            z = cubic(*mix(a, b, u), t-.055)
            path("M"+pt(v)+"Q"+pt((v+z)/2+(q-p)*.01)+" "+pt(z), dark, .42, op=.65)


def tendril(row, dark, light, rng, weight=1, knob=False):
    a = points(row)
    w = weight * complex(.7, -.34)
    b = [a[0]+w*.3, a[1]+w, a[2]-w*.5, a[3]]
    path(closed(a, b), dark, f(.45*weight), light)
    if knob:
        tip = ripple(a[-1])
        dot(tip.real, tip.imag, rng.uniform(.9, 1.6)*weight, dark)
        dot(tip.real-.3, tip.imag-.35, .45*weight, light)


def flower(name, mode):
    global warp
    warp = .89 if mode == "fire" else .83 if mode == "ink" else .54
    start(extra=f'id="{name}"')
    rng = random.Random(767)
    wire = mode == "wire"
    full = mode == "fire"
    gray = mode in ("ink", "wire")
    ink = "#302921" if gray else "#611b07"
    mid = "#595750" if gray else "#cb3b09"
    pale = "#fffaf0" if gray else "#ffe3a4"
    stem = (url("graphite" if gray else "sepia"), "#33281f", "#75634e", "#fff6da")
    if wire:
        stem = (PAPER, "#3d3935", "#7e756e", PAPER)
    for row in GRASSES[:9 if wire else None]:
        tendril(row, stem[1], stem[3], rng, 1 if full else 1.45)
        if full:
            for _ in range(2):
                tendril([v + rng.uniform(-3, 3) for v in row], stem[2], stem[3], rng, .62)
    for i, row in enumerate(STEM[:8]):
        if i in (0, 1, 4) and not wire:
            colors = (PAPER, *stem[1:])
            n = 2
        else:
            colors = stem
            n = 11 if full else 4
        lance(row, colors, n, rng, wire)
    for i, row in enumerate(FEELERS):
        if wire and i % 2:
            continue
        tendril(row, mid if i % 4 else ink, pale, rng, 1 if full or wire else 1.55, True)
        if full:
            tendril([v+rng.uniform(-4, 4) for v in row], "#c85829", PAPER, rng, .65)
    for layer, rows in enumerate((REAR, MIDDLE, LIPS)):
        for i, row in enumerate(rows):
            if wire:
                base = PAPER
            elif gray:
                base = url("graphite")
            else:
                base = url(("amber", "copper", "flame", "copper", "amber")[(i+2*layer)%5])
            colors = (base, ink, mid, pale)
            if full and (layer == 0 or (layer == 2 and i in (0, 1, 3, 4, 7, 12))):
                colors = (url("lightpetal"), "#a0380f", "#e55b16", "#fff2c9")
            long = abs(points(row)[0]-points(row)[3]) > 44
            count = (16 if long else 8) if full else (5 if long else 2)
            lance(row, colors, count, rng, wire, full and long and (layer or i % 2))
            if long and not wire:
                # Flyaway fibers lift off each curled outer edge.
                p, b, c, q, d, e = points(row)
                for side in ([p, b, c, q], [p, e, d, q]):
                    w = (side[2]-side[1])*1j
                    w = w / max(1, abs(w)) * (1 if side[1] == b else -1)
                    for j in range(2 if full else 1):
                        strand = [p, side[1]+w*rng.uniform(-10, 10), side[2]+w*rng.uniform(-7, 14),
                                  q+w*rng.uniform(-4, 6)+complex(2,-3)]
                        path(curve(strand), colors[1+j], .48 if full else .84, op=.86)
                if full and layer > 0:
                    vein = mix([p,b,c,q],[p,e,d,q],.43)
                    flare = mix([p,b,c,q],[p,e,d,q],.6)
                    path(closed(vein, flare),None,fill="#fff1c2",op=.43)
    if full:
        for row in ((449,252,455,202,433,183,433,145),(451,263,438,224,408,218,395,234),
                    (452,253,455,211,488,189,506,149),(449,254,476,222,526,194,548,178),
                    (450,248,470,211,448,198,454,167),(449,232,433,208,410,199,408,165)):
            for _ in range(3):
                tendril([v+rng.uniform(-6,6) for v in row], "#f58d38", "#fff5cc", rng, .86)
        # Engraved shadows meet at the throat; the tips fade over the lips.
        for row in ((448,266, 452,237,416,210,402,223, 425,206,448,236),
                    (448,267, 464,223,428,202,437,181, 430,211,467,210),
                    (448,269, 453,232,473,218,466,195, 479,221,457,224),
                    (448,269, 459,229,500,187,528,182, 502,189,467,231),
                    (448,269, 467,219,511,224,531,229, 504,224,466,233)):
            lance(row, (url("throat"), "#612009", "#8d3214", "#fda342"), 10, rng)
        for row in ((445,251,427,193,369,244,404,263), (460,248,497,193,562,228,546,261),
                    (452,247,468,207,544,154,558,174), (441,279,487,237,489,246,505,255)):
            for i in range(6):
                a = [v+rng.uniform(-6,6) for v in row]
                tendril(a, "#a63309" if i % 3 else "#ffb043", "#fff3d4", rng, .77)
    for row in STEM[8:]:
        lance(row, stem, 12 if full else 4, rng, wire)
    if not wire:
        for i in range(11 if full else 5):
            row = [rng.uniform(393, 409), rng.uniform(342, 357), 429, rng.uniform(294, 328),
                   rng.uniform(440, 465), rng.uniform(261, 294), rng.uniform(444, 464), rng.uniform(240, 273)]
            tendril(row, stem[1], PAPER, rng, .74)
        for row in ((450,251,466,196,502,146,497,125), (449,249,473,171,435,163,439,126),
                    (452,254,465,212,514,178,528,155), (446,247,448,216,409,196,398,156),
                    (451,266,483,225,522,204,535,206), (448,249,426,173,389,202,387,174)):
            tendril(row, pale, PAPER, rng, 1.25)
    warp = 0
    end()


def definitions():
    add("<defs>")
    grad("flame", "35160d 942007 e7480c ff8d33 fff0c6")
    grad("copper", "40160c 8a2108 c93509 ec5917 ffa652")
    grad("amber", "502318 ae4210 f1771d ffc27b fff0cd")
    grad("lightpetal", "55170a ba380f fa9344 ffce91 fff3d8")
    grad("throat", "231607 541b09 941d06 a52d0e/.6 d0571f/.12")
    grad("graphite", "28251f 645f55 b6ad9d e2daca fbf8ef")
    grad("silver", "211e1a 55524c b1aba3 fffbf4 e9e1d1", "0 1 .5 0")
    grad("sepia", "29241e 4b3223 8b431c dc803f fed6ab", ".1 1 .7 0")
    grad("study", "fffdf6 f5efe4 e5dbca", ".7 0 .25 1")
    grad("lamplight", "74240e b64014 f58c36 ffc874 fff2bb", ".46 0 .5 1")
    grad("lampbase", "ffde8e e66c23 7e2a0b 552411", ".45 0 .5 1")
    grad("metal", "221915 7e3b13 e19851 45220f 23170f", "0 0 1 0")
    grad("halo", "ffc75c/.75 db561e/.32 ff6117/0", radial=True)
    grad("shadow", "372517/.65 4f331e/.15 443021/0", radial=True)
    grad("sky", "0f1820 263c43 705a42 c99350", ".5 0 .3 1")
    grad("path", "ffd08e c48848 483c30")
    add('''<pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
    <path d="M0 20V0H20" fill="none" stroke="#b6ad99" stroke-width=".9" opacity=".64"/></pattern>
    <pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse">
    <path d="M0 4L4 0" stroke="#533f28" stroke-width=".6" opacity=".36"/></pattern>
    <filter id="grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".46" numOctaves="3" seed="21" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/></filter>''')
    for name, color in [("arrow", INK), ("return", RED)]:
        add(f'<marker id="{name}" viewBox="0 0 13 14" refX="12" refY="7" markerWidth="13" markerHeight="14" orient="auto" markerUnits="userSpaceOnUse">')
        path("M2 1L12 7 2 13", color, 1.9)
        add("</marker>")
    add('<clipPath id="window"><rect width="100" height="226"/></clipPath>')
    flower("bloom", "fire")
    flower("drawing", "ink")
    flower("mesh", "wire")
    add("</defs>")


def study(i):
    """Four alternative profiles plus a sketch of the selected silhouette."""
    global warp
    rng = random.Random(i+825)
    start(f"translate({39+105*i} 240)", f'id="proposal-{i+1}"')
    rect(0, 0, 100, 226, url("study"))
    start(extra='clip-path="url(#window)"')
    for j in range(92):
        x = rng.uniform(0, 94)
        y = rng.uniform(13, 236)
        path(f"M{f(x)} {f(y)}l{f(rng.uniform(2,8))} -12", "#77684f", .42, op=.25)
    oval(40, 205, 58, 24, url("shadow"), .64)
    for _ in range(45):
        x = rng.gauss(30, 13)
        y = rng.gauss(204, 8)
        path(f"M{f(x)} {f(y)}l{f(rng.uniform(6,43))} {f(-rng.uniform(0,8))}", "#413827", .64, op=.38)
    palette = (url("graphite"), "#342e28", "#6b645b", "#fff9e8")
    if i == 3:
        use("drawing", "translate(49 121) scale(.49 .75) translate(-467 -231)")
    else:
        warp = .78
        start("translate(4 0) scale(.92 1)")
        # degree of openness, tip inclination, height of whorl, length, splay
        aperture, lean, y, h, radius = [(1.14,-9,113,72,35), (.72,8,124,89,45),
                                       (2.23,5,88,52,41), (1.34,-3,119,85,41)][i if i < 3 else 3]
        x = 50+lean*.5
        foot = 32 if i in (1, 2) else 53
        cx = 85 if i in (0, 2) else 24
        for n in range(12):
            row = (foot+rng.uniform(-6, 6), 219+rng.uniform(-7, 6), cx+rng.uniform(-6, 7), 173,
                   49-lean+rng.uniform(-9, 5), 139, x+rng.uniform(-2, 2), y-5)
            tendril(row, "#45382a", "#c9beaa", rng, .8)
        for n in range(7):
            k = (-1)**n
            z = 203-n*8
            a = 46+(6 if cx > 40 else -4)
            peak = rng.uniform(55, 83) if k > 0 else rng.uniform(6, 32)
            row = (a, z, a+k*9, z-41, peak-k*5, z-26, peak+k*8, z-48,
                   peak-k*3, z-12, a+k*12, z-26)
            lance(row, palette, 4, rng)
        for j in range(17):
            theta = (j/8-1)*min(1.7, aperture+.36)
            u = x+math.sin(theta)*radius+lean/2
            v = y-(h+rng.uniform(6, 31))*math.cos(theta)
            row = (x, y, x+math.sin(theta)*22, y-34, u+rng.uniform(-19, 19), v-12, u, v)
            tendril(row, "#393027", "#9b8d74", rng, .78, True)
        for j in range(14):
            t = ((j%7)/3-1)*aperture+(-.26 if i == 0 else .18 if i == 1 else 0)
            length = h*(1 if j < 7 else .65)*rng.uniform(.83, 1.1)
            dx = math.sin(t)*radius*(1 if j < 7 else .9)
            dy = -length*math.cos(t) - (12*math.sin(t) if i == 0 else 0)
            tip = x+dx+lean*math.cos(t)
            yp = y+dy
            a = math.cos(t)*rng.uniform(7, 12)
            b = math.sin(t)*rng.uniform(7, 15)
            row = (x,y+8, x-a*.35+dx*.2,y-26-b, tip-a*1.2,yp-dy*.15-b, tip,yp,
                   tip+a,yp-dy*.24+b, x+a+dx*.5,y-13+b)
            lance(row, palette, 5, rng)
        if i in (0, 4):
            for s in [-1, 1]:
                row = (x,y+14, x+s*12,y-19, x+s*45,y-25, x+s*41,y+6,
                       x+s*33,y-10, x+s*11,y-4)
                lance(row, palette, 5, rng)
                tendril((x+s*41,y+6,x+s*38,y+20,x+s*23,y+5,x+s*35,y+4),
                        INK, PAPER, rng, 1.8)
        warp = 0
        end()
    end()
    rect(0, 0, 100, 226, "none", "#655d50", 1.2)
    if i == 3:
        path("M0 16V0H16M84 0H100V16M0 210V226H16M84 226H100V210", RED, 2.5)
    end()


def arrow(d, feedback=False):
    marker = "return" if feedback else "arrow"
    path(d, RED if feedback else INK, 2.15 if feedback else 1.75,
         extra=f' marker-end="url(#{marker})"')


def prompt():
    start(extra='id="prompt"')
    path("M51 77H49Q40 77 40 68V46Q40 37 49 37H80Q89 37 89 46V68Q89 77 80 77H63L51 88ZM51 49H77M51 57H77M51 65H66", RED, 2)
    text(39, 117, "TEXT PROMPT", 21, "start", space=1.1, style='font-weight="600"')
    text(39, 149, "“a filament flower", 25, "start", style='font-style="italic"')
    text(39, 179, "unfolding in still air”", 25, "start", style='font-style="italic"')
    arrow("M270 136H353")
    end()
    title(299, 221, "DREAM", "5 STATIC IMAGES", 19, INK)
    for i in range(5):
        study(i)
    arrow("M568 348H601")
    title(739, 117, "SELECT", "1 IMAGE")
    use("bloom", "translate(736 354) scale(1.55 1.57) translate(-470 -225)", ' id="selected"')
    arrow("M876 348H907")


def realize():
    title(1136, 117, "REALIZE", "CODE")
    start("translate(989 138)", 'id="realize"')
    rect(0, 0, 310, 350, url("grid"), "#ccc3b2", .95)
    path("M68 32H271V176H217V326H68ZM68 32V248H108L217 326M0 174H310M165 0V350",
         "#968e80", .92)
    path("M113 117L132 28L160 14L198 22L224 37L257 125M68 238L112 217L189 256L236 189L271 176", "#847e74", .88)
    for i, (x,y) in enumerate([(68,32),(114,32),(132,28),(160,14),(198,22),(224,37),(271,32),(271,176),
                              (68,248),(217,326),(68,176),(217,176),(68,326),(236,189),(112,217),(189,256)]):
        if i in (11,12,13,14,15):
            rect(x-2.5, y-2.5, 5, 5, PAPER, "#615b52", .94)
        else:
            dot(x, y, 3.4, PAPER, "#484540", 1.2)
    use("mesh", "translate(169 179) scale(1.1 1.12) translate(-462 -225)")
    end()
    start(extra='id="source-code"')
    rect(914, 232, 142, 208, PAPER)
    for i, line in enumerate(("# filament.py", "petals = 5", "fibers = 120", "curl = 1.618", "spread = 2.4")):
        text(922, 257+26*i, line, 15.5, "start", INK, 0,
             f'font-family="{MONO}" font-weight="{600 if i == 0 else 500}"')
    path("M934 388H969L976 395V429L969 436H934L927 429V395ZM927 412H976"
         "M941 394L935 400 941 406M962 394L968 400 962 406M954 394L948 406"
         "M941 418L935 424 941 430M962 418L968 424 962 430M954 418L948 430", INK, 1.7)
    end()
    rect(1257, 291, 123, 39, PAPER)
    rect(1265, 364, 119, 36, PAPER)
    text(1329, 318, "θ(t) = t sin(βt)", 20, style='font-style="italic"')
    text(1329, 390, "r(t) = γ · t", 20, style='font-style="italic"')
    arrow("M1301 348H1407")


def execute():
    start("translate(1421 165)", 'id="gear"')
    for i in range(8):
        start(f"rotate({45*i})")
        path("M-4 -10L-3 -14H3L4 -10", RED, 1.7)
        end()
    dot(0, 0, 10.5, "none", RED, 1.8)
    dot(0, 0, 6.5, "none", RED, 1.3)
    end()
    title(1500, 172, "EXECUTE", size=20)
    start("translate(1482 314)", 'id="lamp"')
    oval(0, 71, 75, 16, url("shadow"))
    rng = random.Random(394)
    for i in range(100):
        x, y = rng.gauss(-6, 24), rng.gauss(70, 4)
        path(f"M{f(x)} {f(y)}l{rng.randint(2,10)} -2", "#482b14", .6, op=.54)
    oval(0, 68, 35, 9, INK)
    for y, rx, fill in ((66,34,"metal"),(64,32,"lampbase"),(62,30,"metal")):
        oval(0, y, rx, 7, url(fill))
    path("M-67 0L-17 -78L0 -88L17 -78L67 0L12 60L0 63L-12 60Z", "#431a0b", 2.3, url("lamplight"))
    path("M-67 0Q0 11 67 0L12 60Q0 66 -12 60Z", "#421806", 1.75, url("lampbase"))
    for i in range(-7, 7):
        a, b = math.sin(i*math.pi/14), math.sin((i+1)*math.pi/14)
        c = (a+b)/2
        for t, v, color in [(a,c,"#792409"), (c,b,"#fff6c3")]:
            def fold(k, lift):
                return [complex(k*17, -78-3*k*k-lift), complex(k*67, 6-6*k*k-lift),
                        complex(k*12, 62-2*k*k-lift)]
            p, q = fold(t, 2 if t == c else 0), fold(v, 2 if v == c else 0)
            path("M"+" ".join(map(pt, p+q[::-1]))+"Z", None, fill=color, op=.31)
            path("M"+" ".join(map(pt, p)), "#501f0b" if t != c else "#ffdd96", .95 if t != c else .64, op=.88)
    path("M-17 -78L0 -88L17 -78Q0 -71 -17 -78Z", INK, 1.2, url("metal"))
    path("M0 -88V-75M-10 -77L0 -87L10 -77M-67 0Q0 12 67 0", "#63300f", 1.2)
    path("M-15 59Q0 66 15 59L14 63Q0 70 -14 63Z", INK, 1, url("metal"))
    end()
    start(extra='id="execution-feedback"')
    arrow("M1482 408V484Q1482 516 1450 516H982Q951 516 951 485V445", True)
    text(1232, 551, "EXECUTION FEEDBACK", 20, color=RED, space=1.5, style='font-weight="600"')
    text(1232, 578, "check · update · rerun", 22, color="#af3218", style='font-style="italic"')
    end()


def ornament():
    rng = random.Random(87)
    pal = (PAPER, "#3c372e", "#786e5e", PAPER)
    start("translate(35 654)", 'id="flower-sprig"')
    path("M0 0Q15 -42 76 -40M20 -24Q13 -31 17 -42M37 -33Q49 -39 47 -56M21 -25L49 -22", INK, 1.8)
    for row in ((16,-27, 0,-40,14,-48,14,-59, 24,-47,26,-36),
                (43,-36, 28,-55,46,-61,46,-73, 54,-58,59,-49),
                (31,-28, 47,-35,62,-22,64,-12, 50,-18,42,-13),
                (18,-23, 25,-29,35,-21,36,-16, 29,-18,24,-15),
                (68,-39, 71,-55,92,-61,93,-47, 88,-40,79,-41),
                (68,-39, 85,-44,94,-47,99,-38, 94,-31,83,-26),
                (68,-39, 76,-38,80,-34,91,-30, 83,-18,70,-29)):
        lance(row, pal, 3, rng)
    end()
    start("translate(1463 865)", 'id="leaf-sprig"')
    path("M0 0Q66 -21 83 -88M34 -15L22 -43M53 -31L87 -44M69 -51L94 -64", INK, 1.9)
    for row in ((31,-16, 13,-30,14,-49,24,-64, 31,-46,40,-38),
                (30,-15, 51,-25,65,-15,78,-11, 64,-4,47,-2),
                (55,-33, 75,-59,93,-47,110,-46, 94,-43,84,-27),
                (63,-45, 45,-67,56,-79,55,-96, 73,-82,75,-65),
                (70,-53, 77,-77,92,-76,111,-89, 105,-75,100,-58),
                (81,-82, 72,-97,80,-112,85,-126, 96,-111,98,-93)):
        lance(row, pal, 4, rng)
    end()


def video():
    rect(-79,-65,158,134, "#373836", INK, 1.6, 4)
    rect(-61,-58,122,120, url("study"), INK, 1.5)
    for y in range(-57, 60, 17):
        for x in (-75, 65):
            rect(x, y, 10, 11, PAPER, "#100e0e", .8, 1.2)
    path("M-76 -63H76M-76 66H76", "#a49e92", 1)
    oval(1,51,59,12,url("shadow"))
    use("bloom", "translate(0 5) scale(.53 .421) translate(-469 -225)")


def game():
    rng = random.Random(742)
    rect(-92,-64,184,132,"#3b3731", INK, 2, 5)
    rect(-88,-60,176,124,url("sky"),"#a69777",.85,2)
    for _ in range(69):
        dot(rng.uniform(-86,86),rng.uniform(-57,12),rng.uniform(.25,.91),"#f5dea6",op=rng.uniform(.4,.9))
    dot(-57,-38,9,"#f9eab4")
    dot(-53,-40,8,"#203039")
    for _ in range(19):
        x, y = rng.uniform(-81,-34), rng.uniform(-36,-24)
        path(f"M{f(x)} {f(y)}h{rng.randint(4,26)}", "#f4ca7d", .85, op=.57)
    for i, color in enumerate(("#474942","#313c38","#1e302f","#131f1f")):
        ps = [complex(-88+j*4, rng.uniform(-6,6)+11*i+9*math.sin(j/5+2*i)) for j in range(45)]
        path("M-88 64L"+" ".join(map(pt, ps))+"V64Z",None,fill=color)
        path("M"+" ".join(map(pt, ps)), "#dba562", .62, op=.67)
    for _ in range(28):
        x = rng.choice([rng.uniform(-82,-40),rng.uniform(60,82)])
        y = rng.uniform(26,52)
        h = rng.uniform(15,48)
        path(f"M{f(x)} {f(y-h)}l-4 {f(h*.6)}h2l-4 {f(h*.4)}h12l-4 {f(-h*.4)}h2Z",
             None, fill=rng.choice(["#1c2723","#101e1f","#161e1a"]))
    path("M-40 64Q-47 52 -9 50T16 38L35 38Q49 49 9 53T-3 64Z",None, fill=url("path"))
    oval(35, -5, 60, 65, url("halo"))
    oval(28, 37, 47, 10, url("halo"))
    use("bloom", "translate(40 -4) scale(.41 .37) translate(-469 -225)")
    for _ in range(130):
        x, y = rng.uniform(-84,82), rng.uniform(28,62)
        path(f"M{f(x)} {f(y)}h{rng.randint(1,4)}", "#ffbd5f", .9, op=rng.uniform(.25,.72))
    for _ in range(27):
        dot(rng.uniform(5,75),rng.uniform(-47,25),rng.uniform(.5,1.26),"#f9bc57")


def sculpture():
    rng = random.Random(536)
    pal = (url("silver"), "#292720", "#77746b", "#fffdf8")
    arrow("M-68 60V3")
    arrow("M-68 60L-4 84 72 55")
    path("M-68 60L-4 42 72 55", INK, 1.1)
    dot(-68,60,3.2)
    dot(-4,84,3.2)
    oval(2,61,35,10,url("shadow"))
    oval(0,59,17,5,INK)
    oval(0,56,17,5,url("silver"))
    path("M-14 55Q0 46 -8 20H8Q0 46 14 55Q0 60 -14 55Z", INK, 1.25, url("silver"))
    for row in ((0,36, -11,-7,-62,-32,-65,-30, -55,-61,-17,-25),
                (0,34, -1,-20,-48,-8,-29,-71, 6,-52,8,-13),
                (0,36, 6,-25,11,-58,54,-51, 34,-31,53,-11),
                (0,36, -12,-20,-19,-59,7,-79, 33,-64,27,-23),
                (0,40, -15,-21,-57,0,-59,-20, -11,-24,-10,-4),
                (0,40, 8,0,40,-37,68,-7, 36,-10,20,15),
                (0,40, -4,-4,-20,-7,-15,-36, 12,-34,10,-5),
                (0,44, 14,15,10,-14,42,-12, 19,6,37,26),
                (0,43, -29,26,-14,-4,-50,1, -21,-11,5,11)):
        lance(row, pal, 9, rng, hatch=True)


def slides():
    rect(-76,-63,152,115, PAPER, INK, 1.5)
    rect(-82,-68,164,5, url("silver"), INK, 1.6, 1.2)
    rect(-82,49,164,5, url("silver"), INK, 1.6, 1.2)
    rect(-2,54,4,18, "#a6a097", INK)
    dot(0,73,6,url("silver"),INK,1.7)
    use("drawing", "translate(-31 -6) scale(.39 .366) translate(-469 -225)")
    rect(20,-39,45,69, "none", INK,1.3)
    for i, h in enumerate([10,18,14,27]):
        rect(26+9*i,-h,5,h,url("hatch"),INK,.93)
    path("M25 1H60M26 10H58M26 16H58M26 22H50", INK, 1)


def web():
    rect(-85,-67,170,140, "#f5f0e7", INK, 1.7, 6)
    path("M-85 -45H85", INK, 1.4)
    for i, color in enumerate((RED, "#df9b4c", "#6e8467")):
        dot(-72+14*i,-56,4,color,INK,.85)
    rect(-78,-37,25,102,"#45443f",INK,1.1,2)
    for y in [-28,-18,-8,2,12]:
        path(f"M-73 {y}h15", "#bdb5a3", 1.5)
    rect(-45,-37,121,102,url("study"),"#998f7d",1.1,2)
    use("bloom", "translate(16 15) scale(.48 .356) translate(-469 -225)")


OUTPUTS = ("Image", "Video", "Game", "3D", "Slides", "Web")


def outputs():
    start(extra='id="outputs"')
    ornament()
    path("M198 618H635M965 618H1542", "#554e42", 1.15)
    for j in range(8):
        dot(153+6*j,618,1.95-.12*j)
    text(800,625,"SIX POSSIBLE OUTPUTS",21,space=2.9,style='font-weight="600"')
    for x in (291,525,779,1016,1253):
        path(f"M{x} 655v155","#5d564d",1.28,extra=' stroke-dasharray="2 5"')
    icons = (lambda: use("drawing", "scale(.83 .61) translate(-469 -225)"),
             video, game, sculpture, slides, web)
    for x, name, icon in zip((165,408,652,897,1134,1374),OUTPUTS,icons):
        start(f"translate({x} 723)",f'id="icon-{name.lower()}"')
        icon()
        end()
        text(x,840,name,22,space=1.5,style='font-weight="600" style="text-transform:uppercase"')
    end()


def build():
    out.clear()
    add(f'''<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"
        viewBox="0 0 1600 900" role="img" aria-labelledby="title desc"
        font-family="{SERIF}" stroke-linecap="round" stroke-linejoin="round">
        <title id="title">Diffusion-Augmented Generation</title>
        <desc id="desc">A text prompt inspires five static flower studies. One is selected and realized as code. Execution feeds back to code. Possible outputs: Image, Video, Game, 3D, Slides, Web.</desc>''')
    definitions()
    rect(0,0,1600,900,PAPER)
    rect(0,0,1600,900,"#aaa",extra=' opacity=".065" filter="url(#grain)"')
    prompt()
    realize()
    execute()
    outputs()
    add("</svg>")
    return "\n".join(out)


def render():
    svg = build()
    root = ElementTree.fromstring(svg)
    labels = [e.text for e in root.iter("{http://www.w3.org/2000/svg}text")]
    assert all(labels.count(n) == 1 for n in OUTPUTS)
    ids = [e.attrib["id"] for e in root.iter() if "id" in e.attrib]
    assert len(ids) == len(set(ids))
    assert set(re.findall(r'(?:href="|url\()#([\w-]+)',svg)) <= set(ids)
    assert len([s for s in ids if s.startswith("proposal-")]) == 5
    assert all(s.startswith("#") for s in re.findall(r'href="(.*?)"',svg))
    assert not any(x in svg for x in ("<image", "<foreignObject", "base64"))
    (HERE/"result.svg").write_text(svg, encoding="utf-8")
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width":1600, "height":900}, offline=True, device_scale_factor=1)
        page.goto((HERE/"result.svg").as_uri())
        boxes = page.evaluate("""async () => {
            await document.fonts.ready;
            return [...document.querySelectorAll("text")].map(t => {
                const r=t.getBoundingClientRect();
                return [t.textContent, r.x,r.y,r.right,r.bottom];
            });
        }""")
        page.screenshot(path=str(HERE/"result.png"))
        browser.close()
    for i,(s,x,y,r,b) in enumerate(boxes):
        assert 0 < x < r < 1600 and 0 < y < b < 900, s
        for t,l,top,right,bottom in boxes[:i]:
            assert x >= right or r <= l or y >= bottom or b <= top, (s,t)
    notes = {
        "title": "Diffusion-Augmented Generation",
        "canvas": [1600,900],
        "svg_bytes": len(svg.encode()),
        "brief_checks": {
            "stages": ["Text prompt", "Dream (5 static images)", "Select (1 image)", "Realize (code)", "Execute"],
            "feedback": "Vermilion arrow from execution back up into the code glyph.",
            "proposals": "Four different petal profiles and the selected fourth study, marked by red corners.",
            "outputs": list(OUTPUTS),
            "validation": f"Parsed SVG, local references only, no embedded images; {len(boxes)} SVG text boxes in bounds without mutual overlap in offline Playwright Chromium.",
        },
        "edit_hooks": ["REAR, MIDDLE, LIPS, STEM, FEELERS: flower control points", "study(): proposal shapes", "realize(), execute(): code, lamp and feedback", "outputs(): six output icons and spacing"],
        "limitations": ["System serif and monospace fonts may vary across platforms.", "The code and equations are illustrative excerpts, not a complete renderer.", "SVG paper texture uses native feTurbulence; viewers without filters can omit the grain."],
    }
    (HERE/"notes.json").write_text(json.dumps(notes,indent=2)+"\n",encoding="utf-8")
    print(notes["svg_bytes"],"bytes,", len(boxes), "text elements")


if __name__ == "__main__":
    render()
