"""Draw the Pavo plate. Coordinates are relative to the bird's vertical axis."""
from math import atan2, cos, degrees, hypot, radians, sin
from pathlib import Path
from random import Random

out = Path(__file__).parent
rng = Random(812)
rand = rng.uniform
lines = []
emit = lines.append


def n(x):
    return f"{x:.2f}".rstrip("0").rstrip(".")


def xy(x, y):
    return f"{n(x)} {n(y)}"


def path(d, fill="none", stroke="none", width=1, opacity=1, extra=""):
    s = "" if stroke == "none" else f' stroke="{stroke}" stroke-width="{n(width)}"'
    a = "" if opacity == 1 else f' opacity="{n(opacity)}"'
    emit(f'<path d="{d}" fill="{fill}"{s}{a}{extra}/>')


def group(name="", transform="", extra=""):
    tag = f' id="{name}"' if name else ""
    t = f' transform="{transform}"' if transform else ""
    emit(f"<g{tag}{t}{extra}>")


def end():
    emit("</g>")


def use(name, x=0, y=0, a=0, w=1, h=None, opacity=1):
    h = w if h is None else h
    t = f"translate({xy(x, y)})"
    if a:
        t += f" rotate({n(a)})"
    if w != 1 or h != 1:
        t += f" scale({xy(w, h)})"
    op = "" if opacity == 1 else f' opacity="{n(opacity)}"'
    emit(f'<use xlink:href="#{name}" transform="{t}"{op}/>')


def mirror(name):
    use(name)
    use(name, w=-1, h=1)


def grad(name, stops, pos="0 0 0 1", radial=False):
    kind = "radialGradient" if radial else "linearGradient"
    attrs = ("cx", "cy", "r", "fx", "fy") if radial else ("x1", "y1", "x2", "y2")
    coords = " ".join(f'{k}="{v}"' for k, v in zip(attrs, pos.split()))
    emit(f'<{kind} id="{name}" {coords}>')
    for t, col, *alpha in stops:
        op = f' stop-opacity="{alpha[0]}"' if alpha else ""
        emit(f'<stop offset="{t}" stop-color="{col}"{op}/>')
    emit(f"</{kind}>")


def paint(name):
    return f"url(#{name})"


def strokes(batches):
    for (color, weight, alpha), ds in batches.items():
        path("".join(ds), stroke=color, width=weight, opacity=alpha)


def plume_vane(name, tint, count):
    """Fine curving barbs on the two sides of a single rachis."""
    group(name)
    path("M0 0Q-29 -170 -36 -348Q-34 -380 0 -420Q34 -380 36 -348Q29 -170 0 0",
         paint("frond"), opacity=.62)
    batches = {}
    for side in (-1, 1):
        for i in range(count):
            f = (i + rand(.1, .85)) / count
            y = -397 * f
            spread = (4 + 37*f**.7) * (1 - .67 * max(0, (f-.86)/.14)**1.6)
            w = side * spread * rand(.84, 1.08)
            l = 5 + (24 + rand(-6, 8))*f**.62
            bend = side * rand(-4, 4)
            key = (rng.choice(tint), rng.choice([.38, .52, .69]), rng.choice([.45, .7, .92]))
            d = (f"M{xy(0,y)}C{xy(w*.44,y-l*.49)} {xy(w*.73,y-l*.29)} {xy(w*.92,y-l*.86)}"
                 f"S{xy(w+bend,y-l*1.56)} {xy(w+bend*1.6,y-l*rand(1.69,2.27))}")
            batches.setdefault(key, []).append(d)
    strokes(batches)
    path("M-1.35 0L0 -406L1.35 0Z", "#05171d")
    path("M-.88 0L0 -398L.88 0Z", paint("quill"))
    path("M.25 -12L0 -333", stroke="#fff1b7", width=.27, opacity=.86)
    end()


def eye():
    group("ocellus")
    path("M0 45C-14 24 -35 7 -26 -20Q-12 -35 0 -57Q12 -35 26 -20C35 7 14 24 0 45",
         paint("aura"))
    path("M0 30C-6 18 -24 12 -20 -9C-18 -24 -6 -23 0 -38C6 -23 18 -24 20 -9C24 12 6 18 0 30",
         paint("eyeLeaf"))
    batches = {}
    for side in (-1, 1):
        for i in range(36):
            t = i / 36
            x = side * (25.5-21*t + rand(-1.2, 1.2))
            y = 37 - t * 52 + rand(-1, 1)
            v = rand(-6, 6)
            d = (f"M{xy(0,y)}C{xy(x*.5,y-18)} {xy(x*1.1,-1)} {xy(x*.94,-15+v)}"
                 f"S{xy(x*.53+v,-37)} {xy(x*1.29+v,-43+rand(-14,13))}")
            key = (rng.choice(["#05977b", "#a2bd62", "#60a94d", "#036353", "#f3c16c", "#092e32"]),
                   rng.choice([.36, .58]), rng.choice([.5, .83]))
            batches.setdefault(key, []).append(d)
    strokes(batches)
    shape = "M0 -23C7 -23.4 15.9 -12 15.9 -.4C15.9 9.2 10 14 0 20C-10 14 -15.9 9.2 -15.9 -.4C-15.9 -12 -7 -23.4 0 -23Z"
    path(shape, paint("malachite"), "#082921", .93)
    path(shape, stroke="#cee275", width=.55, extra=' transform="scale(.94)"')
    path("M0 -19C7 -18.8 13.2 -9.6 13.2 -.2C13.2 8 6.1 13.7 0 14.4C-6.1 13.7 -13.2 8 -13.2 -.2C-13.2 -9.6 -7 -18.8 0 -19Z",
         paint("bronze"), "#141f27", 1.05)
    path("M-12 1C-12 -10 -5 -18 0 -18C6 -18 12 -8 12.3 1M-10.6 -4Q-8 -15 0 -16",
         stroke="#ffdf81", width=.76)
    path("M-10.8 1C-10.8 -9.7 10.8 -10.3 10.8 1C10.8 7.8 4.4 10.5 0 11.5C-4.4 10.5 -10.8 7.8 -10.8 1Z",
         paint("lagoon"), "#5b330f", .72)
    path("M0 3.7C-1 3.8 -1 8 -4.4 7.6C-7.6 7.1 -9.2 3.6 -8.4 .1C-6.9 -6.4 6.9 -6.4 8.4 .1C9.2 3.6 7.6 7.1 4.4 7.6C1 8 1 3.8 0 3.7Z",
         paint("sapphire"), "#09184c", .55)
    path("M-7.9 .3C-6 -5.2 5.7 -5.2 7.6 0M-6 8Q-1 10 .1 5Q1.3 10 6 8",
         stroke="#58e1ef", width=.56)
    path("M-12 7Q-6 15 0 15Q7 15 12 7M-9 13L0 18L9 13", stroke="#eeca56", width=.46)
    end()


def spine():
    """A gilt central rib with alternating notches and a comb of fine veins."""
    group("giltSpine")
    path("M-2 0Q-1.8 -230 0 -407Q1.8 -230 2 0", "#071521", opacity=.9)
    path("M-1 0L-.65 -335L0 -408L.75 -335L1.15 0", paint("quill"))
    path("M.15 -20V-381", stroke="#fff6d1", width=.44)
    for side in (-1, 1):
        for phase, color in enumerate(("#f8d689", "#9b723e", "#eee5b1")):
            ds = []
            for i in range(phase+9, 108, 3):
                y = -i*3.75+side
                w = side*(4+i*.147+sin(i*.63)*1.8)
                ds.append(f"M{xy(-.42*side,y)}Q{xy(w*.76,y-6)} {xy(w,y-14-i*.067)}")
            path("".join(ds), stroke=color, width=.49, opacity=.82)
    end()


def tail():
    # Paired ranks of long, glinting pinions that run behind the eye coverts.
    group("fanSide")
    for angle in [4, 12, 20, 27, 34, 42, 50, 58, 65, 72, 80, 88, 95, 102, 109, 116, 123]:
        length = min(540, 307 / sin(radians(angle)), 176 / max(.01, -cos(radians(angle))))
        use("darkVane", 0, 490, angle, rand(.87, 1.16), length/400, .7)
    for a, length in [(8, 510), (24, 528), (37, 483), (50, 376), (62, 328),
                      (74, 294), (86, 284), (98, 280), (110, 285), (121, 272), (132, 189)]:
        use("litVane", 0, 486, a, length/453, length/400, .94)
    end()
    mirror("fanSide")

    # x, y, proportion of full-grown eye, inclination from vertical.
    rows = [
        [(0, 56, 1.13, 0), (163, 89, 1.12, 24), (248, 186, 1.12, 42)],
        [(73, 126, 1.06, 12), (134, 184, 1.05, 25), (171, 263, 1.04, 40),
         (242, 295, 1.03, 53)],
        [(0, 165, 1.02, 0), (51, 223, 1, 13), (86, 289, .97, 23),
         (149, 351, .98, 50), (226, 365, 1.01, 62)],
        [(0, 274, .94, 0), (33, 326, .86, 14), (92, 359, .87, 36),
         (171, 418, .91, 69), (224, 477, .98, 86)],
        [(0, 365, .8, 0), (42, 387, .79, 23), (84, 418, .75, 48),
         (140, 448, .83, 72), (210, 527, .91, 99)],
        [(39, 429, .65, 34), (77, 459, .67, 59), (141, 481, .77, 88),
         (224, 584, .94, 111)],
        [(29, 447, .55, 39), (67, 490, .65, 82), (92, 524, .7, 108),
         (49, 511, .54, 102)]
    ]
    for i, row in enumerate(rows):
        for x, y, size, _ in row:
            root = 493 - i * 2
            angle = degrees(atan2(x, root-y))
            scale = hypot(x, root-y)/400
            for sign in (-1, 1) if x else (1,):
                use("greenVane", 0, root, sign*angle, sign*size*.97, scale, .73)
    for angle, length in [(6, 496), (16, 506), (28, 540), (42, 405), (55, 332),
                          (78, 270), (94, 268), (105, 267), (119, 275), (128, 196)]:
        for sign in (-1, 1):
            use("giltSpine", 0, 493, sign*angle, sign, length/400, .91)
    for row in rows:
        for x, y, size, a in row:
            for sign in (-1, 1) if x else (1,):
                use("ocellus", sign*x, y, sign*a, sign*size, size)
    mirror("trainHem")


def hem():
    group("trainHem")
    path("M20 539Q124 616 260 620L260 677Q122 648 25 593Z", paint("hemGreen"))
    # Silky pendulous fringe, bounded at the top by a scalloped band.
    batches = {}
    for i in range(454):
        x = 33 + i*.5
        t = (x-33)/227
        y = 577 + 82*t**.63
        l = rand(9, 26) + rand(0, 19) * (i % 4 == 0)
        dx = rand(-11, 3)
        d = f"M{xy(x+6,y-9)}C{xy(x+dx-3,y+4)} {xy(x+3,y+l*.72)} {xy(x+dx,y+l)}"
        key = (rng.choice(["#062826", "#096045", "#20845b", "#198263", "#87a748", "#023835"]),
               rng.choice([.48, .82, 1.32]), rng.choice([.59, .9]))
        batches.setdefault(key, []).append(d)
    strokes(batches)
    for x, y, size in [(243, 654, .99), (201, 645, .95), (162, 635, .9), (129, 624, .83),
                       (102, 615, .73), (80, 606, .62), (63, 596, .55), (48, 585, .5)]:
        a = degrees(atan2(x, 485-y))
        use("greenVane", 0, 485, a, size*.91, hypot(x, y-485)/400, .88)
        use("ocellus", x, y, a, size, size*.97)
    end()


def scale_motif():
    group("mantleScale")
    path("M-4.8 -7Q-11.7 5 0 13Q11.7 5 4.8 -7Q0 -13 -4.8 -7Z",
         paint("mantle"), "#03181d", 1.13)
    path("M-6 2Q-6 8 0 11Q6 8 6 2M-5.1 -1Q-4.5 6 0 8Q4.8 5 5 -1M0 -7V9",
         stroke="#d6cc69", width=.56)
    path("M-5 -2L0 4L5 -2M-4 -5L0 1L4 -5M-5 4L0 7L5 4", stroke="#132c2b", width=.6)
    end()
    group("mantleSide")
    path("M2 444Q18 426 26 439C45 464 38 514 48 558L41 601L0 600Z", "#031f26")
    for k in reversed(range(15)):
        y = 441 + k*9.1
        w = 24 + 18*(k/14)**.6
        for j in (3, 2, 1, 0):
            x = w - 2 - j*9 - (k%2)*3
            if x > 4:
                use("mantleScale", x, y - j*2.6, -24+j*3, .88+(k%2)*.05, .86+k*.029)
    end()
    group("breastTuft")
    path("M-5 -4Q-4 4 0 7Q4 4 5 -4Q2 2 0 3Q-2 2 -5 -4", "#01091c", opacity=.43)
    path("M-5 -5Q-4 2 0 5Q4 2 5 -5M-3.6 -6Q-2 1 0 2Q2 1 3.6 -6M0 -4L-.2 4",
         stroke="#f3fffa", width=.44, opacity=.56)
    end()


def leg():
    group("shank")
    path("M5 599Q-2 615 8 635Q13 649 10 657Q9 662 11 665L11 700L17 700L17 665Q20 660 18 656Q16 646 23 635Q30 612 26 599Z",
         paint("limb"), "#110e17", 1)
    for y in range(625, 699, 3):
        w = 3.3 + max(0, 648-y)*.27
        path(f"M{xy(14-w,y)}q{xy(w,2.1)} {xy(2*w,0)}", stroke="#4c281d", width=.65)
        path(f"M{xy(14-w,y+.82)}q{xy(w,2.1)} {xy(2*w,0)}", stroke="#f1c475", width=.41)
    path("M8 627Q16 650 13 657L13.4 698", stroke="#ffd28c", width=.79)
    end()


def crest():
    group("aigrette")
    path("M0 0Q-1.1 -12 0 -24", stroke="#071420", width=1.9)
    path("M0 0Q-1.1 -12 0 -24", stroke="#daad62", width=.78)
    path("M0 -19L-3.6 -28Q0 -34 3.6 -28Z", paint("crestTips"), "#020d1d", .73)
    path("M-2.9 -28Q0 -31 2.9 -28M-1.9 -28L0 -22L2 -28", stroke="#9cdeb5", width=.43)
    end()


def facial_marks():
    group("cheek")
    path("M13 408Q11.6 414 7 414Q3 415 4 421L4 431Q5 438 8 434Q16 426 13 408Z", "#010c1b")
    path("M4.3 417Q5 413 8 413Q12 411 12 408Q14 414 9.4 415.2Q6.7 414.6 4.3 417Z", "#ffffe5")
    path("M5 421Q8 425 12.5 420Q12 427 7 432Q8.5 425 5 421Z", "#fff7d7")
    path("M5 419Q7.3 414 10.4 417Q11 422 6.3 421Z", paint("bronze"), "#000516", .55)
    emit('<circle cx="8.2" cy="418.8" r="1.98" fill="#030716"/><circle cx="7.53" cy="418.1" r=".66" fill="#fff"/>')
    path("M4 424Q6 428 5 436L2 430Z", "#15212c")
    end()


def bird():
    mirror("shank")
    mirror("mantleSide")
    for i in range(-5, 6):
        use("aigrette", 0, 406, i*6.6, .94, 1.06-abs(i)*.028)
    body = ("M0 400C-11 400 -16.3 407 -13.7 421C-12 428 -6.1 434 -6.6 445"
            "C-9 472 -15 492 -22.7 522C-29 548 -45 565 -44 592C-44 619 -31 638 -17 627"
            "Q0 615 17 627C31 638 44 619 44 592C45 565 29 548 22.7 522"
            "C15 492 9 472 6.6 445C6.1 434 12 428 13.7 421C16.3 407 11 400 0 400Z")
    path(body, paint("breast"), "#000a18", 2.1)
    emit(f'<clipPath id="birdClip"><path d="{body}"/></clipPath>')
    group("plumage", extra=' clip-path="url(#birdClip)"')
    path(body, paint("neckGloss"))
    path(body, paint("belly"))
    # Each row of breast feathers fans outwards toward the shoulders.
    for row in range(31):
        t = row / 30
        y = 434 + 185*t**1.32
        half = min(46, 6 + 39*((y-434)/150)**1.38)
        step = 2.1 + 6.6*t
        for j in range(-6, 7):
            x = step*(j+(row%2)*.5)
            if abs(x) > half+4:
                continue
            use("breastTuft", x, y-6*(x/half)**2, -x*.76+rand(-6, 6),
                step*.1, .31+t*.69, rand(.1, .32)*(1-.77*t))
    # Tapered engraving marks break up the bands, following the contour.
    batches = {}
    for _ in range(1390):
        y = rand(434, 626)
        x = rand(-1, 1)*min(45, 8 + .22*(y-434))
        h = rand(3, 11)
        d = f"M{xy(x,y)}q{xy(x*.052,h*.46)} {xy(x*.06,h)}"
        key = (rng.choice(["#010619", "#031321", "#ffffff"]), rng.choice([.28, .41]), rng.choice([.06, .1, .15]))
        batches.setdefault(key, []).append(d)
    strokes(batches)
    path(body, "none", "#061229", 2, .72)
    path("M0 429Q-4 419 -9 413Q-16 410 -9 402Q0 396 9 402Q16 410 9 413Q4 419 0 429",
         paint("crown"))
    for i in range(6):
        for j in range(-4, 5):
            x = (j+.5*(i%2))*2.43
            if abs(x) < 11-i*1.48:
                use("breastTuft", x, 402+i*2.54, -x*3, .24, .25, .8)
    end()
    mirror("cheek")
    path("M0 423Q4 424 5 431L0 446L-5 431Q-4 424 0 423Z", paint("bill"), "#100f18", 1)
    path("M-4.3 431L0 428L4.3 431M0 429V443", stroke="#68361e", width=.49)
    path("M-.7 430L-.5 441M-3.7 430L-.3 424", stroke="#fff9dc", width=.81)
    path("M-3 428L-1.6 426M3 428L1.6 426", stroke="#35251e", width=1)


def title_and_frame():
    emit('<rect x="38" y="28" width="820" height="954" fill="none" stroke="url(#foil)" stroke-width="4.6"/>')
    emit('<rect x="44.6" y="34.6" width="806.8" height="940.8" fill="none" stroke="url(#foil)" stroke-width="1.8"/>')
    for x in [38, 858]:
        for y in [28, 982]:
            use("stud", x, y)
    group("title", "translate(448 1017) scale(1.58 1.5)", ' aria-label="PAVO"')
    ivory = "#fff6dc"
    path("M-94 0H-73C-50 -1 -48 12 -54 21Q-59 29 -79 28V45Q-79 50 -72 50V52H-94V50Q-87 50 -87 45V7Q-87 2 -94 2ZM-79 3V25C-66 27 -61 22 -61 14C-61 5 -67 2 -79 3Z",
         ivory, extra=' fill-rule="evenodd"')
    path("M-60 52V50Q-55 50 -52 43L-32 -1H-30L-11 44Q-8 50 -3 50V52H-24V50Q-17 50 -20 44L-24 34H-44L-48 44Q-51 50 -43 50V52ZM-42.7 30.6H-25.5L-34 10Z",
         ivory, extra=' fill-rule="evenodd"')
    path("M-17 0H5V2Q-2 2 0 7L14.5 41L28 8Q30 2 23 2V0H40V2Q35 2 32 8L12 53H10L-8 10Q-11 2 -17 2Z", ivory)
    path("M65 -1C101 -1.5 101 53 65 53C29 53.5 29 -.5 65 -1ZM64 2C40 2 43 50 66 50C90 50 87 2 64 2Z",
         ivory, extra=' fill-rule="evenodd"')
    end()


def inks():
    grad("paper", [(0, "#0b2736"), (.59, "#04172b"), (1, "#050f22")], ".5 .44 .65", True)
    grad("foil", [(0, "#ab6528"), (.16, "#ffd87c"), (.33, "#c38c3d"), (.52, "#f9dc87"),
                  (.74, "#b1762e"), (.92, "#ffd376"), (1, "#ce9542")], "0 0 1 .67")
    grad("quill", [(0, "#ecd298"), (.46, "#deb362"), (.8, "#c59146"), (1, "#938359")])
    grad("frond", [(0, "#011925", 0), (.45, "#02121e", .81), (.68, "#031a1a", .65), (1, "#02202b", 0)], "0 0 1 0")
    grad("aura", [(0, "#8ebc36"), (.36, "#08764d", .9), (.69, "#07523c", .65), (1, "#032f2b", 0)], ".5 .56 .47", True)
    grad("eyeLeaf", [(0, "#16583b", 0), (.35, "#3ca455"), (.59, "#217347"), (1, "#064633", .3)])
    grad("malachite", [(0, "#1ccdaa"), (.45, "#008454"), (.71, "#63b63d"), (1, "#099775")])
    grad("bronze", [(0, "#fff18d"), (.28, "#df9a3f"), (.67, "#be671f"), (.93, "#efbc52"), (1, "#fff495")], "0 0 .42 1")
    grad("lagoon", [(0, "#006fc3"), (.47, "#00d4e2"), (.88, "#11e3de"), (1, "#52bb84")])
    grad("sapphire", [(0, "#000b26"), (.61, "#001858"), (1, "#012aa0")])
    grad("hemGreen", [(0, "#023f39", 0), (.54, "#076347", .86), (1, "#012d2d")])
    grad("mantle", [(0, "#e7cf62"), (.37, "#99ac44"), (.78, "#33874b"), (1, "#074838")], ".45 .21 .79", True)
    grad("limb", [(0, "#542714"), (.33, "#b56830"), (.48, "#edb66a"), (.7, "#985127"), (1, "#3e210e")], "0 0 1 0")
    grad("bill", [(0, "#a26831"), (.29, "#ffdf98"), (.5, "#fff6d4"), (.72, "#dfb26c"), (1, "#86421c")], "0 0 1 .03")
    grad("crestTips", [(0, "#039fad"), (.34, "#063875"), (1, "#000e2c")])
    # Only these four gradients are subject to the plumage color substitution.
    grad("breast", [(0, "@5"), (.25, "@4"), (.55, "@3"), (.82, "@2"), (1, "@1")], ".47 .49 .53", True)
    grad("neckGloss", [(0, "@6", .8), (.27, "@5", .53), (.67, "@3", .1), (1, "@1", 0)], ".47 .25 .36", True)
    grad("belly", [(0, "@1", 0), (.61, "@1", 0), (.85, "@1", .49), (1, "@0")])
    grad("crown", [(0, "@7"), (.38, "@6"), (.7, "@4"), (1, "@2")], ".45 .2 .76", True)


def compose():
    emit('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="896" height="1152" viewBox="0 0 896 1152" stroke-linejoin="round" stroke-linecap="round">')
    emit('<title>PAVO</title><desc>A peacock in full display, engraved in emerald and gold on midnight blue.</desc>')
    emit('<defs>')
    inks()
    emit('<clipPath id="plate"><rect x="44" y="34" width="808" height="942"/></clipPath>')
    group("stud")
    path("M0 -3.6L3.6 0L0 3.6L-3.6 0Z", "#ffe39a", "#a86526", .6)
    end()
    plume_vane("darkVane", ["#09362c", "#165740", "#638551", "#03252c", "#12312c"], 103)
    plume_vane("litVane", ["#ddae65", "#876d4a", "#50805d", "#ddba72", "#926a3e", "#1c5947"], 113)
    plume_vane("greenVane", ["#164733", "#1c7855", "#215548", "#a78d52", "#64804b", "#ebbe74"], 83)
    spine()
    eye()
    hem()
    scale_motif()
    leg()
    crest()
    facial_marks()
    emit("</defs>")
    emit('<rect width="896" height="1152" fill="url(#paper)"/>')
    group("illustration", extra=' clip-path="url(#plate)"')
    group("train", "translate(448 0) scale(1.64 1.403)")
    tail()
    end()
    group("peacock", "translate(448 0) scale(1.55 1.403)")
    bird()
    end()
    end()
    title_and_frame()
    emit("</svg>")


if __name__ == "__main__":
    compose()
    for suffix, palette in [
        ("", "020719 031032 031a62 032d9c 054dd7 0879e7 19abf4 6be5ee"),
        ("-edit", "250c19 521021 8c1724 be2c31 e94740 ff6554 ff9476 ffd2a2"),
    ]:
        svg = "\n".join(lines) + "\n"
        for i, color in enumerate(palette.split()):
            svg = svg.replace(f"@{i}", f"#{color}")
        (out / f"dag-pavo{suffix}.svg").write_text(svg, encoding="utf-8")
