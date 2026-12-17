"""Editorial framework plate for the DAG research blog (pure vector SVG, clean white ground)."""
from math import sin
from xml.etree import ElementTree as ET

from draw import (HERE, MONO, add, dot, end, grad, out, oval, path, rect, start,
                  text, url, use)

BG = "#ffffff"
CARD = "#faf9f7"
INK = "#141414"
INK_2 = "#525252"
RULE = "#d6d3cc"
RULE_SOFT = "#e7e4de"
ACCENT = "#b94322"
TEAL_DARK = "#193038"
TEAL_MID = "#274750"
SAGE_DARK = "#243e3a"
SAGE_MID = "#3b5f57"


def arrow(d, feedback=False):
    marker = "return" if feedback else "arrow"
    path(d, ACCENT if feedback else INK, 2.05 if feedback else 1.7,
         extra=f' marker-end="url(#{marker})"')


def defs_clean():
    add("<defs>")
    # Warm alpine sunrise palette
    grad("skyWarm", "fff7ea fce2bf f3ba85 e79662", "0 0 0 1")
    grad("sunGlow", "ffd584 f08642 c94724", "0.3 0 0.7 1")
    grad("sunHalo", "f5a358/.55 e77c3c/.18 e77c3c/0", radial=True)
    grad("snowLit", "fffdf9 fdebd4 f4d3b0", "0 0 1 1")
    grad("rockShade", "2c4f5a 1d3841 13252c", "0 0 0.8 1")
    grad("farPeak", "959fa4 667a84", "0 0 0 1")
    grad("valleyGrad", "446960 28443e 1a302d", "0 0 0 1")
    grad("studyWash", "ffffff f6f5f2", "0 0 0 1")
    grad("studyPick", "fffaf6 f9efe7", "0 0 0 1")
    # Scenario card gradients (clean neutral + warm)
    grad("sky", "15212a 29424b 785d45 d29855", ".5 0 .3 1")
    grad("halo", "ffc75c/.72 db561e/.28 ff6117/0", radial=True)
    grad("shadow", "141414/.22 141414/.06 141414/0", radial=True)
    grad("metal", "25201c 80411a e19a54 4b2713 241912", "0 0 1 0")
    grad("silver", "2a2825 605d58 b7b2aa f8f6f2 e7e3da", "0 1 .5 0")
    grad("lamplight", "7c2810 ba4516 f38d38 ffc978 fff2bf", ".46 0 .5 1")
    grad("graphite", "33302c 6c675f bbb5aa e6e2d9 f8f6f2")
    add(
        '<pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">'
        '<path d="M0 20V0H20" fill="none" stroke="#e4e2dc" stroke-width="0.9"/></pattern>'
    )
    for name, color in [("arrow", INK), ("return", ACCENT)]:
        add(f'<marker id="{name}" viewBox="0 0 13 14" refX="12" refY="7" '
            f'markerWidth="12" markerHeight="13" orient="auto" markerUnits="userSpaceOnUse">')
        path("M2 1.5L11.5 7 2 12.5", color, 1.85)
        add("</marker>")
    add('<clipPath id="clip-art"><rect x="0" y="0" width="220" height="262" rx="6"/></clipPath>')
    add('<clipPath id="clip-coding"><rect x="0" y="0" width="333" height="326" rx="6"/></clipPath>')
    add('<clipPath id="clip-poster-art"><rect x="18" y="64" width="228" height="218" rx="2"/></clipPath>')
    for k in range(5):
        add(f'<clipPath id="clip-s{k}"><rect x="0" y="0" width="66" height="248" rx="3"/></clipPath>')
    alpine_art()
    poster()
    add("</defs>")


def alpine_art():
    """Warm sunlit alpine landscape (220 x 262 coordinate space) used in Select & Poster."""
    start(extra='id="alpine-art"')
    # Warm dawn sky
    rect(0, 0, 220, 262, url("skyWarm"))
    # Subtle topographic sky contour arcs
    for d in (
        "M-10 34Q54 14 114 38T230 22",
        "M-10 56Q62 34 126 58T230 42",
        "M-10 80Q68 58 134 80T230 66",
        "M-10 104Q72 86 142 104T230 92",
        "M120 -6Q156 26 226 16",
        "M148 -6Q176 16 226 4",
    ):
        path(d, "#c9743c", 0.85, op=0.28)
    # Soft atmospheric sun halo & warm rising sun
    oval(146, 86, 76, 76, url("sunHalo"))
    dot(146, 86, 40, url("sunGlow"))
    # Soft horizontal warm dawn cloud wisps
    path("M14 96H68M172 110H212M28 118H74", "#fff6e5", 2.2, op=0.55)
    # Far sunlit alpine range
    path("M-4 176L36 116L74 148L108 124L154 156L194 112L224 146V264H-4Z", None, fill=url("farPeak"), op=0.62)
    path("M36 116L18 158L44 148L56 134Z", None, fill="#fae5cb", op=0.72)
    path("M194 112L174 148L196 142Z", None, fill="#fae5cb", op=0.72)
    # Main monumental sunlit central alpine peak
    path("M-6 212L42 156L62 164L104 82L148 152L176 134L226 196V266H-6Z", None, fill=url("rockShade"))
    # Sunlit warm snow facets on left / windward faces
    path("M104 82L62 164L42 156L-6 212L58 196L86 160L104 128L114 146L104 82Z", None, fill=url("snowLit"))
    path("M104 82L84 134L98 128L90 166L114 142L104 82Z", None, fill="#f7dec0", op=0.75)
    path("M176 134L148 152L166 172L184 156Z", None, fill="#f6dfc2", op=0.82)
    # Crisp ridge highlight edge
    path("M42 156L62 164L104 82L148 152L176 134", "#fff5e4", 0.9, op=0.7)
    # Midground warm pine foothills
    path("M-6 212Q56 184 118 206T226 190V266H-6Z", None, fill=url("valleyGrad"))
    # Sunlit warm rim along the valley crest
    path("M-4 212Q56 184 118 206T224 190", "#e7b887", 1.1, op=0.65)
    # Foreground darker pine slope
    path("M-6 236Q64 212 134 234T226 222V266H-6Z", None, fill=SAGE_DARK)
    # Minimalist pine silhouettes on the ridge shoulders
    for px, py, ph in ((18, 206, 17), (30, 202, 21), (43, 205, 15), (186, 198, 19), (199, 195, 22), (211, 199, 16)):
        path(f"M{px} {py-ph}L{px-5} {py}H{px+5}Z", None, fill="#192e2b")
    # Winding golden-terracotta alpine trail
    path("M48 264Q76 238 104 228T142 198Q152 186 136 174", "#b94322", 4.2, op=0.92)
    path("M48 264Q76 238 104 228T142 198Q152 186 136 174", "#ffd39c", 1.8, op=0.92)
    # Trail waypoint beacons
    dot(104, 228, 3.3, "#fffaf0", ACCENT, 1.5)
    dot(142, 198, 2.8, "#fffaf0", ACCENT, 1.4)
    end()


def poster():
    """Clean warm gallery-cream editable travel poster (264 x 336)."""
    start(extra='id="print"')
    rect(0, 0, 264, 336, "#fcf9f3", "#24373e", 1.6, 4)
    rect(9, 9, 246, 318, "none", "#d6cab7", 0.9, 2)
    text(132, 46, "RIDGELINE", 27, color=TEAL_DARK, space=2.6, style='font-weight="600"')
    path("M24 55H240", "#d6cab7", 0.95)
    # Clipped warm landscape plate
    start(extra='clip-path="url(#clip-poster-art)"')
    use("alpine-art", "translate(18 58) scale(1.036 0.87)")
    end()
    rect(18, 64, 228, 218, "none", "#24373e", 0.85, 2)
    path("M24 294H240", "#d6cab7", 0.95)
    text(24, 315, "2,410 M", 14.5, "start", ACCENT, 1.3, style=f'font-family="{MONO}" font-weight="600"')
    text(240, 315, "ALPINE STUDIES", 11.5, "end", TEAL_MID, 1.4, style='font-weight="600"')
    end()


def landscape_study(idx, x0, selected=False):
    """Five serene, varied monochrome-warm landscape compositions for Stage 02 (Dream)."""
    w, h = 66, 248
    start(f"translate({x0} 212)", f'id="proposal-{idx+1}"')
    rect(0, 0, w, h, url("studyPick" if selected else "studyWash"),
         ACCENT if selected else "#c9c4bc", 1.3 if selected else 1.0, 3)
    start(extra=f'clip-path="url(#clip-s{idx})"')
    line_c = "#8a6a55" if selected else "#8a867e"
    mid_c = "#68787f" if selected else "#9e9a92"
    dark_c = "#2a454d" if selected else "#595753"
    deep_c = "#1e3534" if selected else "#3d3c39"
    sun_c = "#df7947" if selected else "#c9c3b8"

    if idx == 0:
        # 01: Twin peaks reflected in a still lake
        dot(46, 56, 9, sun_c, op=0.65)
        path("M-2 152L18 92L34 128L48 82L68 152Z", None, fill=dark_c, op=0.72)
        path("M18 92L10 152H26Z", None, fill="#f3f1ed", op=0.65)
        path("M48 82L40 152H54Z", None, fill="#f3f1ed", op=0.55)
        rect(0, 152, w, 96, "#e5e3de", extra=' opacity="0.65"')
        path("M-2 152L18 204L34 174L48 214L68 152Z", None, fill=mid_c, op=0.35)
        for ry in (166, 180, 196, 214, 230):
            path(f"M6 {ry}H60", "#ffffff", 1.1, op=0.6)
    elif idx == 1:
        # 02 (Selected): Central sunlit peak + warm rising sun + winding ridge trail
        for sy in (34, 52, 72):
            path(f"M-4 {sy}Q33 {sy-12} 70 {sy+2}", "#d98c54", 0.75, op=0.4)
        dot(46, 72, 13, sun_c, op=0.9)
        path("M-2 162L14 118L34 142L54 108L68 148V250H-2Z", None, fill=mid_c, op=0.45)
        path("M-4 190L31 86L56 156L68 142V250H-4Z", None, fill=dark_c)
        path("M31 86L10 176L28 158L36 122Z", None, fill="#fff7ea", op=0.88)
        path("M-4 196Q32 178 68 190V250H-4Z", None, fill=deep_c)
        path("M16 250Q28 220 38 206T44 176", "#e47e45", 1.9, op=0.92)
    elif idx == 2:
        # 03: Sunlit stepped canyon mesas & winding river
        dot(20, 50, 10, sun_c, op=0.6)
        path("M-2 128H24L30 144H68V250H-2Z", None, fill=mid_c, op=0.52)
        path("M-2 160H14L20 146H48L54 166H68V250H-2Z", None, fill=dark_c, op=0.78)
        path("M-2 194H68V250H-2Z", None, fill=deep_c, op=0.82)
        path("M34 160Q20 182 40 202T24 250", "#f4f2ee", 4.2, op=0.78)
    elif idx == 3:
        # 04: Lone misty summit above soft drifting valley mist
        dot(33, 52, 11, sun_c, op=0.55)
        path("M-2 178L33 88L68 178Z", None, fill=dark_c, op=0.72)
        path("M33 88L16 178H34Z", None, fill="#f5f3ef", op=0.65)
        path("M-4 156Q18 148 36 156T70 152V176H-4Z", None, fill="#ffffff", op=0.68)
        path("M-4 176Q22 168 42 176T70 172V198H-4Z", None, fill="#ffffff", op=0.78)
        path("M-2 204Q33 190 68 204V250H-2Z", None, fill=deep_c, op=0.78)
    else:
        # 05: Rolling sunlit hills & pine valley
        dot(48, 56, 10, sun_c, op=0.6)
        path("M-2 140Q22 114 48 134T70 126V250H-2Z", None, fill=mid_c, op=0.48)
        path("M-2 168Q26 146 52 166T70 160V250H-2Z", None, fill=dark_c, op=0.7)
        path("M-2 200Q24 184 50 198T70 192V250H-2Z", None, fill=deep_c, op=0.88)
        for px, py, ph in ((14, 198, 18), (24, 194, 22), (52, 196, 17)):
            path(f"M{px} {py-ph}L{px-4} {py}H{px+4}Z", None, fill="#2e2d2b", op=0.82)

    # Subtle framing study index tag at bottom-left
    text(9, 238, f"0{idx+1}", 10.5, "start", "#ffffff" if idx != 0 else INK_2, 0.5,
         style=f'font-family="{MONO}" opacity="0.88"')
    end()
    if selected:
        # Crisp vermilion selection brackets
        path(f"M-2 14V-2H14M{w-14} -2H{w+2}V14M-2 {h-14}V{h+2}H14M{w-14} {h+2}H{w+2}V{h-14}", ACCENT, 2.5)
    end()


def vector_wireframe():
    """Stage 04 (Realize): Clean geometric vector construction of the selected alpine landscape."""
    start("translate(976 199) scale(.84)", 'id="visual-coding"')
    start(extra='clip-path="url(#clip-coding)"')
    rect(0, 0, 333, 326, url("grid"))
    # Clean vector construction scaled cleanly inside the blueprint brackets
    start("translate(42 22) scale(1.13 0.87)")
    # Dashed topographic sky splines
    for d in ("M8 34Q68 16 124 38T214 24", "M8 62Q72 42 134 62T214 48"):
        path(d, "#8c969c", 0.95, extra=' stroke-dasharray="4 4"')
    # Sun circle + radius guide + center crosshair
    dot(146, 86, 40, "#fff6ec", ACCENT, 1.4, op=0.92)
    path("M146 86L176 58", ACCENT, 1.0, extra=' stroke-dasharray="3 3"')
    path("M140 86H152M146 80V92", ACCENT, 1.1)
    # Mountain ridge wireframe polylines & internal facet edges
    path("M6 212L42 156L62 164L104 82L148 152L176 134L214 190", TEAL_DARK, 1.55)
    path("M104 82L86 160L58 196M104 82L114 146L90 166M148 152L166 172", "#5c6d75", 1.0)
    # Valley curves
    path("M6 212Q58 184 118 206T214 192", "#475569", 1.25)
    path("M6 236Q64 214 134 234T214 222", "#64748b", 1.0, extra=' stroke-dasharray="5 3"')
    # Trail Bezier path + tangent handle
    path("M48 258Q76 236 104 228T142 198Q152 186 136 174", ACCENT, 1.85)
    path("M84 234L124 222", ACCENT, 0.85, op=0.7)
    dot(84, 234, 2.3, ACCENT)
    dot(124, 222, 2.3, ACCENT)
    # Vector vertex anchor handles on key peaks & trail nodes
    for vx, vy in ((42, 156), (62, 164), (104, 82), (148, 152), (176, 134), (104, 228), (142, 198)):
        rect(vx - 3.3, vy - 3.3, 6.6, 6.6, BG, ACCENT, 1.45)
    end()
    # Bounding box crop brackets
    path("M34 52V18H68M265 18H299V52M34 228V262H68M265 262H299V228", ACCENT, 1.45)
    for cx in (34, 299):
        for cy in (18, 262):
            rect(cx - 3.8, cy - 3.8, 7.6, 7.6, BG, ACCENT, 1.5)
    # Sleek code ribbon
    rect(0, 278, 333, 48, "#1b1d21")
    path("M0 278H333", "#cfcbc2", 0.9)
    text(166, 309, "drawRidge(peaks, sun, trail)", 17.5, color="#ffdcb8", style=f'font-family="{MONO}"')
    end()
    rect(0, 0, 333, 326, "none", "#cfcbc2", 1.1, 6)
    end()


def pipeline():
    stages = [
        (137, "Input", "Text prompt"),
        (469, "Dream", "Diffusion"),
        (795, "Select", "LLM · Top-K"),
        (1116, "Realize", "LLM Visual Coding"),
        (1432, "Execute", "Editable poster"),
    ]
    for i, (x, name, role) in enumerate(stages, 1):
        path(f"M{x-73} 48h45M{x+28} 48h45", RULE, 1.05)
        text(x, 55, f"0{i}", 18.5, color=ACCENT, space=1, style=f'font-family="{MONO}" font-weight="500"')
        text(x, 110, name, 44, color=INK, style='font-weight="600"')
        text(x, 151, role, 27, color=ACCENT, style='font-style="italic"')

    # 01: Text prompt brief card
    start("translate(31 207)", 'id="text-prompt"')
    rect(0, 0, 212, 258, BG, "#cfc9be", 1.2, 6)
    rect(1, 1, 210, 44, CARD, r=5)
    path("M0 45H212", "#dcd7ce", 1)
    text(18, 29, "BRIEF", 15.5, "start", ACCENT, 2.2, style=f'font-family="{MONO}" font-weight="600"')
    for j, line in enumerate(("Design a warm", "Ridgeline poster", "with sunlit peaks,", "a rising sun, and", "a valley trail.")):
        text(18, 86 + j * 31, line, 23.5, "start", INK, style='font-style="italic"')
    end()

    arrow("M255 336H284")

    # 02: Diffusion candidate pool (5 serene landscape studies)
    start(extra='id="diffusion-pool"')
    for idx in range(5):
        landscape_study(idx, 293 + idx * 72, selected=(idx == 1))
    end()

    arrow("M654 336H679")

    # 03: Selected full-color warm alpine landscape
    start("translate(685 205)", 'id="selected"')
    rect(0, 0, 220, 262, BG, "#d4cec4", 1.1, 7)
    start(extra='clip-path="url(#clip-art)"')
    use("alpine-art", "")
    end()
    rect(0, 0, 220, 262, "none", "#c9c1b5", 1.0, 6)
    end()

    arrow("M915 336H953")

    # 04: Realize (LLM Visual Coding wireframe + code)
    vector_wireframe()

    arrow("M1269 336H1299")

    # 05: Execute (Editable poster)
    use("print", "translate(1313 185) scale(.9)", ' id="executed-poster"')

    # Stage captions
    text(137, 537, "One brief", 24, color=INK_2)
    text(469, 537, "N images · N = 5", 24, color=INK_2)
    text(795, 537, "K = 1 · Study 02", 24, color=INK_2)
    text(1116, 537, "Generate code", 24, color=INK_2)
    text(1432, 537, "Render & test", 24, color=INK_2)

    # Feedback loop
    arrow("M1432 552V566Q1432 583 1416 583H1132Q1116 583 1116 566V552", True)
    rect(1177, 562, 194, 40, BG)
    text(1274, 590, "Inspect & update", 23.5, color=ACCENT, style='font-style="italic"')


def film():
    rect(-100, -62, 200, 124, "#242527", INK, 1, 5)
    rect(-95, -48, 190, 96, url("sky"))
    for i in range(12):
        for y in (-58, 52):
            rect(-92 + i * 16, y, 8, 6, BG, r=1)
        x, y = -82.5 + 15 * i, 13 + sin(i * 0.85) * 17
        path(f"M{x} -48V{y}", "#f0e7d6", 1)
        dot(x, y, 6.8, url("metal"), "#ffca7c", 0.6)
        dot(x - 2, y - 3, 1.6, BG)


def lantern():
    rect(-98, -61, 196, 122, url("sky"), "#2a3338", 1.5, 6)
    dot(59, -36, 12, "#ffedbd")
    for i, color in enumerate(("#777565", "#334447", "#17252a")):
        start(f"translate(0 {i*17})")
        path(f"M-97 {21-i*17}L-72 -8L-60 3L-34 -24L3 9L33 -11L59 5L97 -17V{57-i*17}H-97Z",
             "#97937a", 0.6, color)
        end()
    oval(-40, -16, 40, 40, url("halo"))
    path("M-56 -29Q-40 -39 -24 -29L-32 -3H-48Z", "#e1863a", 1.7, url("lamplight"))
    path("M-40 -33V-3M-49 -31L-45 -3M-31 -31L-35 -3", "#813b17", 0.8)
    for i in range(7):
        x, y = -10 + 15 * i, 5 + sin(i * 0.88) * 11
        oval(x, y, 8, 8, url("halo"))
        dot(x, y, 2.4, "#ffe99c")


def lamp():
    oval(0, 58, 86, 11, url("shadow"))
    rect(-39, 32, 78, 25, url("silver"), "#2a2b2d", 1, 4)
    rect(-32, -33, 64, 70, url("lamplight"), "#2a2b2d", 1.2)
    for i in range(-28, 31, 5):
        path(f"M{i} -30V35", "#a65315", 1.15)
    for j in range(36):
        t = j / 36
        x, y = -83 + 166 * t, 47 - 95 * t + 19 * t * t
        path(f"M{-38+32*t} -67L{x} {y}l5 -3L{-37+32*t} -67Z", "#4c3727", 0.78,
             url("graphite") if j % 2 else "#f1d4a7")


def deck():
    rect(-94, -58, 188, 106, "#f7f3eb", "#24373e", 1.4, 3)
    dot(43, -27, 17, "#df9642")
    path("M-96 -59H96M-96 49H96M0 49V65M-26 66H26", "#24373e", 2.6)
    for i, (x, y) in enumerate([(-90, -33), (-56, -46), (72, -4), (90, 12),
                                (-5, -25), (-78, 1), (28, -18)]):
        a = x * 0.46
        path(f"M{a} 46Q{x-24} 12 {x} {y}Q{x+26} 9 {a} 46Z", "#f2ece0", 1,
             ("#7c8754", "#c6773d", "#244d46")[i % 3])
        path(f"M{a} 46L{x} {y}", BG, 0.85)


def site():
    rect(-97, -61, 194, 122, BG, "#24373e", 1.5, 6)
    rect(-96, -60, 192, 19, "#f5f5f3", r=5)
    path("M-97 -41H97", "#d4d2cc", 1.1)
    for i, color in enumerate((ACCENT, "#e19c4b", "#5c806a")):
        dot(-86 + 12 * i, -51, 3.2, color)
    dot(48, -17, 17, "#e88a48")
    path("M-26 19L3 -9L13 -1L34 -32L74 9L88 -4V19Z", "#24373e", 1, "#254549")
    path("M-15 15L3 -9L13 -1L34 -32L25 -5L34 -11L49 5L34 -1L29 7L16 1Z", None, fill="#fff8ee")
    path("M-85 -22H-26M-85 -13H-45", INK, 3.8)
    path("M-85 0H-44M-85 7H-53M-85 30H85M20 39H85M20 48H58", "#5a5c60", 1.35)
    rect(-85, 38, 55, 12, ACCENT, r=5)


def scenes():
    path("M42 629H575M1025 629H1558", RULE, 1.1)
    text(800, 637, "CANDIDATE SCENARIOS", 22.5, color=INK, space=2.4, style='font-weight="600"')
    icons = (lambda: use("print", "translate(-56 -71) scale(.425)"), film, lantern, lamp, deck, site)
    for i, (icon, label) in enumerate(zip(icons, ("Image", "Video", "Game", "3D", "Slides", "Web"))):
        x = 165 + 241 * i
        start(f"translate({x} 741)", f'id="scenario-{label.lower()}"')
        icon()
        end()
        text(x, 854, label.upper(), 20.5, color=INK, space=1.8, style='font-weight="600"')
        if i < 5:
            path(f"M{x+120} 678v130", RULE, 1.0, extra=' stroke-dasharray="2 5"')


def build():
    out.clear()
    add('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" '
        'viewBox="0 0 1600 900" font-family="Iowan Old Style, Baskerville, Georgia, Liberation Serif, serif" '
        'stroke-linejoin="round" stroke-linecap="round" role="img" aria-labelledby="title desc">'
        '<title id="title">Diffusion-Augmented Generation</title>'
        '<desc id="desc">A text prompt guides diffusion to dream up N alpine landscape stills. An LLM selects the top K study for visual coding. '
        'Running the code produces an editable Ridgeline poster. The same approach applies to other scenarios.</desc>')
    defs_clean()
    rect(0, 0, 1600, 900, BG)
    pipeline()
    scenes()
    add("</svg>")
    svg = "\n".join(out)
    ET.fromstring(svg)
    (HERE / "framework.svg").write_text(svg, encoding="utf-8")


if __name__ == "__main__":
    build()
