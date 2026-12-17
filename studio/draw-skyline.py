"""Generate the two self-contained editions of Shenzhen, using only vector paths."""
from math import cos, radians, sin
from pathlib import Path
from random import Random

out = Path(__file__).resolve().parent
rng = Random(5505)
rand, uniform, choice = rng.random, rng.uniform, rng.choice
svg = []
emit = svg.append


def n(v):
    return f"{v:.2f}".rstrip("0").rstrip(".")


def paint(c):
    return c if c.startswith("#") else f"url(#{c})"


def group(name):
    emit(f'<g id="{name}">')


def end():
    emit("</g>")


def path(d, c, opacity=1):
    emit(f'<path fill="{paint(c)}" opacity="{n(opacity)}" d="{d}"/>')


def poly(points, c, opacity=1):
    path("M" + " ".join(f"{n(x)},{n(y)}" for x, y in points) + "Z", c, opacity)


def box(x, y, w, h):
    return f"M{n(x)} {n(y)}h{n(w)}v{n(h)}h-{n(w)}Z"


def rect(x, y, w, h, c, opacity=1):
    path(box(x, y, w, h), c, opacity)


def dot(x, y, r, c, opacity=1):
    emit(f'<circle cx="{n(x)}" cy="{n(y)}" r="{n(r)}" fill="{paint(c)}" opacity="{n(opacity)}"/>')


def grad(name, stops, direction='x2="0" y2="1"', radial=False):
    kind = "radialGradient" if radial else "linearGradient"
    emit(f'<{kind} id="{name}" {direction}>')
    for offset, c, *alpha in stops:
        emit(f'<stop offset="{offset}%" stop-color="{c}" stop-opacity="{alpha[0] if alpha else 1}"/>')
    emit(f"</{kind}>")


def star(x, y, w, h, color, a=1):
    poly([(x, y-h), (x+w*.16, y-h*.14), (x+w, y), (x+w*.16, y+h*.14),
          (x, y+h), (x-w*.16, y+h*.14), (x-w, y), (x-w*.16, y-h*.14)], color, a)


ivory, gold, ink = "#fff6d9", "#edbd68", "#060e29"
emit('<svg xmlns="http://www.w3.org/2000/svg" width="896" height="1152" viewBox="0 0 896 1152" role="img" aria-labelledby="title">')
emit('<title id="title">SHENZHEN — Dusk on the bay</title>')
emit('<defs><clipPath id="opening"><rect x="40" y="40" width="816" height="1072"/></clipPath>')
grad("foil", [(0, "#aa722a"), (13, "#efc96e"), (26, "#c99438"), (47, "#ffe69a"),
              (64, "#ca963e"), (81, "#f5cf78"), (100, "#a86c23")], 'x2="1" y2=".45"')
grad("sky", [(0, "#182451"), (27, "#384578"), (49, "#656e9e"),
             (69, "#a4a1bd"), (84, "#f7baa3"), (100, "#ffbd72")])
grad("sun", [(0, "#f24b43"), (33, "#ff7156"), (62, "#ff9f69"), (100, "#ffe195")])
grad("halo", [(0, "#ffa368", .5), (62, "#ff8d69", .23), (100, "#ff9c71", 0)], "", True)
grad("arch", [(0, "#0b1235"), (43, "#132b52"), (86, "#075379"), (100, "#157fac")])
grad("rib", [(0, "#225587"), (64, "#2785bb"), (74, "#4db9d5"), (100, "#3973ad", 0)])
grad("glass", [(0, "#080f2b"), (55, "#10294a"), (100, "#173759")])
grad("near", [(0, "#162345"), (100, "#070e29")])
grad("sea", [(0, "#234061"), (11, "#172e55"), (46, "#101f44"), (81, "#080e28"), (100, "#050b23")])
grad("ember", [(0, "#ff9732"), (48, "#ffce6a", .7), (100, "#ff663c", 0)], "", True)
grad("sunwake", [(0, "#ff9968", .95), (48, "#fa9265", .5), (100, "#ff6943", 0)])
# Only these stops change between plates. The cyan enamel in the arch is fixed.
colors = {
    "L1": ("#0589d4", "#d72a3e"),
    "L2": ("#0bcbf3", "#ff4c48"),
    "L3": ("#6decff", "#ff8870"),
    "L4": ("#cbffff", "#ffbf9b"),
}
grad("wash", [(0, "L1", 0), (23, "L1", .08), (56, "L1", .57), (86, "L2", .96), (100, "L3")])
grad("lit", [(0, "L3", .45), (57, "L3", .85), (100, "L4")])
grad("edge", [(0, "L4"), (21, "L2"), (100, "L3")])
grad("lamp", [(0, "L4"), (100, "L3")])
grad("wake", [(0, "L3"), (16, "L2", .93), (55, "L1", .53), (100, "L1", 0)])
grad("spark", [(0, "L4"), (28, "L3", .88), (100, "L2", 0)])
emit("</defs>")

rect(0, 0, 896, 1152, "foil")
group("hammered-gold")
for shade in ("#885321", "#fff7bf", "#fff2b2", "#985627"):
    flecks = []
    for _ in range(2250):
        x, y = uniform(0, 896), uniform(0, 40)
        if rand() < .5:
            x, y = y, uniform(0, 1152)
        if rand() < .5:
            x, y = 896-x, 1152-y
        flecks.append(box(x, y, uniform(.3, 2.1), uniform(.4, 1.8)))
    path("".join(flecks), shade, .16)
for inset, width, color in [(9, 1.1, "#996124"), (11, 1, "#ffe8a5"), (31, 1.4, "#b37a2e"),
                            (36, 2, "#ffe8a2"), (39, 2.5, "#875321")]:
    emit(f'<rect x="{inset}" y="{inset}" width="{896-2*inset}" height="{1152-2*inset}" fill="none" stroke="{color}" stroke-width="{width}"/>')
for x, y in [(21, 21), (875, 21), (21, 1131), (875, 1131)]:
    poly([(x-10,y), (x,y-10), (x+10,y), (x,y+10)], "#a67430")
    star(x,y,9,9,"#ffea9c")
end()
emit('<g clip-path="url(#opening)">')
rect(40, 40, 816, 745, "sky")
dot(448, 618, 420, "halo")
dot(448, 617, 252, "sun")
for i in range(10):
    y = 551 + i*13
    dx = (252**2 - (617-y)**2)**.5
    rect(448-dx, y, dx*2, 1 + i*.27, "#ffd197", .12+i*.016)
for _ in range(122):
    x, y = uniform(50,846), uniform(205,568)
    if (x-448)**2+(y-617)**2 > 277**2:
        dot(x,y,uniform(.34,1.05),ivory,uniform(.2,.62))
for x,y,s in [(263,312,4), (599,293,3), (747,468,4), (160,443,2.7), (470,270,2)]:
    star(x,y,s,s*1.6,ivory,.9)

# Fan vault: each bay is built in the local vertical axis through the sun.
group("gilded-fan-vault")
for j in range(-10,11):
    emit(f'<g transform="rotate({j*8.6:.1f} 448 627)">')
    poly([(388,-145),(508,-145),(479,215),(417,215)], "arch")
    for k in range(10):
        y = 213-39*k
        span = (627-y)*.075
        rect(448-span,y,2*span,1.9 if k == 0 else .95,gold,.94 if k == 0 else .78)
        rect(448-span,y+2,span*2,.9,"#86cae7",.58)
        for row in range(4):
            d = []
            for l in range(-6,7):
                if rand() > .25:
                    d.append(box(448+l*span/8-1.3, y-9-row*6, uniform(.65,3.4),uniform(.6,1.55)))
            if d:
                path("".join(d), choice(["#9cd1e1","#97d3ee","#ffdc95"]), uniform(.34,.72))
    end()
for j in range(-10,10):
    emit(f'<g transform="rotate({(j+.5)*8.6:.1f} 448 627)">')
    path("M431 -144H465L454 222L448 278L442 222Z","#142d5b")
    path("M437 -144H459L450 255L448 281L446 255Z","rib")
    path("M430 -144L434 -144L442 216L443 249L440 215Z","#ffda7d")
    path("M462 -144L465 -144L456 215L453 249L454 216Z","#d29e50")
    path("M448 199L450 219L448 265L446 219Z","#a9e5ed",.73)
    star(448,282,1.8,3.8,ivory,.81)
    end()
end()

group("mountains-and-distance")
path("M40 679L86 654L117 659L168 623L222 667L270 655L326 698L428 658L518 675L643 624L717 654L786 629L856 660V770H40Z","#64668c",.7)
for layer, c in enumerate(["#52658b", "#364970", "#263658"]):
    x = 40
    while x < 856:
        w = uniform(8,28)
        y = uniform(619,702) + layer*24
        rect(x,y,w,773-y,c)
        rect(x+w*.7,y,w*.3,773-y,"#a4bbd5",.19)
        if rand() > .5:
            rect(x+w*.2,y-5,w*.48,5,c)
        x += w+uniform(1,6)
end()


def windows(left, right, top, base, pitch, strength, panel=False):
    """Rows of alternately lit bays and longer mechanical floors."""
    tones = ["#b9c6dc", "#ffcf83", "#f8e4bb", "#8599bc"]
    if strength:
        tones += ["lit", "edge", "lit"]
    grids = [[] for _ in tones]
    y = top + 4
    while y < base-2:
        x = left + 2
        if panel and rand() < .14:
            grids[-1].append(box(x,y,(right-x-2)*uniform(.47,1),1.2))
        else:
            while x < right-3:
                if rand() < (.63 if strength else .4):
                    i = rng.randrange(len(tones))
                    w = min(uniform(.85,pitch*.8), right-x-1)
                    grids[i].append(box(x,y,w,uniform(.65,1.55)))
                x += pitch
        y += pitch*1.21
    for c, d in zip(tones, grids):
        if d:
            path("".join(d),c,uniform(.42,.96) if strength else uniform(.42,.82))


def tower(x, y, w, light, crown="flat", base=762):
    r = x+w
    m = x+w*.5
    roofs = {
        "flat": [(x,y),(r,y)],
        "hip": [(x,y),(x+5,y-8),(r-5,y-8),(r,y)],
        "peak": [(x,y),(m,y-w*.31),(r,y)],
        "slope": [(x,y),(r-9,y),(r,y+19)],
        "step": [(x,y),(x+5,y-7),(x+5,y-69),(r-5,y-69),(r-5,y-17),(r,y-12)],
    }
    pts = roofs[crown]+[(r,base),(x,base)]
    poly(pts,"glass" if light else "near")
    if light:
        poly(pts,"wash",light)
    cut = x+w*.72
    rect(cut,y,r-cut,base-y,"#050e2b",.31)
    rect(x,y,1.1,base-y,"edge" if light else "#98a6c5",.64 if light else .26)
    rect(cut,y,.9,base-y,"edge" if light else "#6d779b",.4)
    start = y+19 if crown == "slope" else y
    if crown == "step":
        windows(x+5,r-5,y-69,y-9,3.75,light,True)
        rect(x+6,y-67,w-12,1.2,gold,.65)
    if crown in ("hip","flat","peak"):
        rect(x+1,y+1,w-2,1,"edge" if light else "#8099bd",.48)
    for i in range(start+2,base,17):
        rect(x+.7,i,w-1.4,.9,"#050e32",.45)
    windows(x,r,start,base,3.65,light,True)


group("skyline")
for args in [(86,590,30,.54,"hip"),(153,616,18,0),(180,604,36,0),(238,580,39,.91,"peak"),
             (305,568,25,.79),(382,675,57,.45),(444,598,41,.46,"slope"),
             (502,511,43,.99,"step"),(564,532,44,.88,"hip"),(659,623,42,.66),
             (724,632,22,.29),(779,598,31,.12),(824,664,23,.49)]:
    tower(*args)
rect(255.9,558,1.1,11,"#fae5ac")
rect(289,510,1,38,ivory)
star(289.5,511,1.8,4,ivory)
tower(283,550,17,.98)
path("M285 550V541L289.5 536L295 541V550Z","glass")
rect(287,541,2,8,"lamp")
rect(291,541,2.1,8,"edge")
tower(555,622,65,.99,"hip")
tower(386,650,44,.72,"slope")
tower(494,660,34,.85)
end()

group("ping-an")
path("M337 750L342 468L348 441L363 400L378 441L384 468L389 750Z","glass")
path("M337 750L342 468L348 441L363 400L378 441L384 468L389 750Z","wash")
path("M363 401L348 442H378Z","edge")
path("M343 468L352 444L355 740L337 750Z","#060d33",.21)
path("M372 443L383 468L389 750L372 740Z","#071034",.32)
path("M342 468L348 441L353 436L346 469L341 748H338Z","edge",.67)
path("M378 441L384 468L388 748H385L380 468L373 443Z","edge",.66)
path("M361.8 406L363 355L364.2 406Z",ivory)
star(363,402,3.5,9,ivory)
star(363,360,2,4,ivory)
rect(349,441,28,1.7,"lamp")
for i in range(7):
    x = 348+i*5
    rect(x,463,1,269,"edge",.38)
for i in range(67):
    y = 470+i*4
    w = 37+i*.115
    rect(363-w/2,y,w,1.2,"#071233",.46)
    if i%6 == 0:
        rect(363-w/2,y-1,w,1,"lit",.89)
windows(344,382,466,712,3.3,1)
for i in range(3):
    path(f"M{346+i*6} 468L363 {445+i*7}L{380-i*6} 468L363 {447+i*7}Z","lit",.68)
end()

group("waterfront")
for args in [(43,697,53,0),(80,668,33,0,"hip"),(126,664,42,0),(168,699,31,0),
             (206,650,31,0),(239,680,33,0),(270,698,32,0,"hip"),(324,721,35,.15),
             (355,721,25,0),(382,720,38,0),(485,739,61,0),(562,730,35,0,"hip"),
             (632,681,37,0),(667,684,49,0),(755,643,43,0,"hip"),(795,711,31,0),(809,693,54,0)]:
    tower(*args,base=770)
x = 38
while x < 857:
    y, w = uniform(733,762), uniform(19,63)
    if 396 < x < 551:
        y = uniform(748,755)
    rect(x,y,w,778-y,ink)
    rect(x+w*.15,y-3,w*.42,4,ink)
    windows(x,x+w,y,769,3.35,0)
    x += w-.5
rect(40,763,816,17,ink)
for x in [67,84,111,140,169,189,215,240,268,293,317,343,367,391,579,603,634,666,702,729,764,798,827]:
    y = uniform(755,764)
    rect(x-.6,y,1.2,769-y,gold,.56)
    dot(x,y,6,"ember",.44)
    star(x,y,3.2,5,"#ffca73")
    dot(x,y,1.5,"#ffe8ad")
for x in range(402,560,7):
    dot(x,765,12,"ember",.5)
    rect(x,760,2.8,6,"#ffb94a")
    dot(x+1,761,1.3,ivory)
rect(40,776,816,2,"foil",.71)
end()

# Each ripple band carries the silhouette of its own tower and touches the
# next one. Width contracts and displacement grows with distance from shore.
group("harbour")
rect(40,779,816,333,"sea")


def reflection(x, w, height, c, alpha):
    y = 0
    left, right = [], []
    while y < height:
        t = y/height
        dx = uniform(-1,1)*(1.7+4*t)
        span = max(1,w*(.51-.09*t)+uniform(-1,1)*(1.5+3*t))
        h = uniform(1.4,3.6)+t*4
        left.extend([(x+dx-span,780+y),(x+dx-span+.8,780+y+h*.82)])
        right.extend([(x+dx+span,780+y),(x+dx+span-.7,780+y+h*.82)])
        y += h
    poly(left+right[::-1],c,alpha)


reflection(459,507,87,"sunwake",.59)
for x,w,h in [(66,54,70),(124,61,114),(184,50,118),(220,30,103),(275,32,115),
              (365,52,228),(465,49,111),(524,47,194),(586,70,174),(642,26,91),
              (719,30,92),(777,49,125),(832,42,66)]:
    reflection(x,w,h,ink,.64)
for x,w,h,a in [(101,27,99,.42),(258,39,157,.78),(291,17,184,.69),(318,25,149,.72),
                (363,49,216,1),(408,40,115,.8),(466,40,122,.57),(524,44,193,.95),
                (588,65,168,.93),(680,37,94,.48),(739,18,63,.4),(795,21,100,.24)]:
    reflection(x,w,h,"wake",a)
    reflection(x-w*.25,w*.22,h*.74,"spark",a*.33)
    for i in range(19):
        t = rand()**1.7
        y = 782+t*h*.78
        width = uniform(.06,.48)*w
        rect(x+uniform(-w*.4,w*.4)-width*.5,y,width,uniform(.5,1.65),
             "lamp" if i%4 == 0 else ink, uniform(.21,.64)*(1-t))
for x in [67,84,111,140,189,236,266,318,394,445,472,493,579,602,629,667,691,716,768,802,830]:
    length = uniform(25,82)
    for j in range(15):
        t = j/15
        w = uniform(1,6)+t*3
        rect(x-w/2+uniform(-1,1)*(1+t*4),784+t*length,w,uniform(.7,2.8),
             choice([ivory,gold,"#ff8461"]),uniform(.62,1)*(1-t))
for i in range(510):
    x,y = uniform(40,856),uniform(780,970)
    w = uniform(3,36)*(1+(y-780)/220)
    poly([(x,y),(x+w*.48,y-.62),(x+w,y),(x+w*.24,y+.72)],
         choice(["#6d88ad",ink,ink,"#6783ad"]),uniform(.08,.52)*(1-(y-780)/200))
end()

# A small stepped sunrise cartouche replaces the stray typesetting instruction.
group("sunrise-ornament")
path("M150 967L401 965L414 970L401 968Z M746 967L495 965L482 970L495 968Z","foil")
path("M326 973H410L419 977H337Z M570 973H486L477 977H559Z","foil")
for j in range(-6,7):
    a = radians(j*12.5)
    h = 36 if j%2 == 0 else 29
    poly([(448+17*sin(a-.08),978-17*cos(a-.08)),(448+h*sin(a),978-h*cos(a)),
          (448+17*sin(a+.08),978-17*cos(a+.08))],"foil")
path("M433 978A15 15 0 0 1 463 978Z","foil")
rect(411,980,74,1.6,gold)
end()

# Drawn Roman capitals with fine serifs; no installed typeface is required.
glyphs = {
    "S": (70, "M62 2H65L66 28H63C59 12 50 4 35 4C24 4 16 10 16 19C16 28 23 33 41 41C62 50 69 60 69 73C69 92 53 102 35 102C21 102 15 96 10 96Q7 96 6 101H3L1 71H4C9 90 21 97 35 97C47 97 55 91 55 81C55 70 46 65 30 58C10 49 3 41 3 28C3 11 16 -2 35 -2C47 -2 53 4 58 4Q61 4 62 2Z"),
    "H": (99, "M1 0H43V3Q31 3 31 11V46H68V11Q68 3 56 3V0H98V3Q87 3 87 11V89Q87 97 98 97V100H56V97Q68 97 68 89V52H31V89Q31 97 43 97V100H1V97Q12 97 12 89V11Q12 3 1 3Z"),
    "E": (83, "M1 0H78L79 23H76Q72 5 54 5H31V46H47Q61 46 62 29H65V69H62Q61 51 47 51H31V88Q31 95 38 95H52Q73 95 80 73H83L78 100H1V97Q12 97 12 89V11Q12 3 1 3Z"),
    "N": (101, "M0 0H30L83 68V17Q83 3 69 3V0H101V3Q89 3 89 17V102H85L18 15V83Q18 97 32 97V100H0V97Q12 97 12 83V12Q7 4 0 3Z"),
    "Z": (84, "M6 0H83V3L23 95H53Q74 95 81 72H84L79 100H0V97L60 5H34Q11 5 6 27H3Z"),
}
emit('<g id="wordmark" aria-label="SHENZHEN" fill="#fff8df" transform="translate(61 1004) scale(1.03 .975)">')
cursor = 0
for letter in "SHENZHEN":
    width, outline = glyphs[letter]
    emit(f'<path transform="translate({cursor} 0)" d="{outline}"/>')
    cursor += width+4
end()
end()
emit("</svg>")
template = "\n".join(svg)
for plate, suffix in enumerate(("", "-edit")):
    data = template
    for token, palette in colors.items():
        data = data.replace(f'stop-color="{token}"', f'stop-color="{palette[plate]}"')
    (out / f"dag-skyline{suffix}.svg").write_text(data, encoding="utf-8")
