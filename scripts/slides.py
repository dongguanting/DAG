"""Text-only presentation arm: render one scene description to DrawingML and SVG."""
from pathlib import Path
from html import escape
from math import cos, sin, pi
from io import BytesIO
import json
import random
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_SHAPE_TYPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN, MSO_AUTO_SIZE
from pptx.util import Pt

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT/'archive'/'cases.json').read_text())
U = 9525

def px(x):
    return round(x * U)

def color(hexcode):
    return RGBColor.from_string(hexcode.upper())

class Page:
    def __init__(self, deck, bg, ink):
        self.ink = ink
        self.page = deck.slides.add_slide(deck.slide_layouts[6])
        self.shapes = self.page.shapes
        fill = self.page.background.fill
        fill.solid()
        fill.fore_color.rgb = color(bg)
        self.svg = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">',
                    f'<rect width="1280" height="720" fill="#{bg}"/>']

    def paint(self, obj, fill, stroke=None, sw=1):
        obj.shadow.inherit = False
        if fill:
            obj.fill.solid()
            obj.fill.fore_color.rgb = color(fill)
        else:
            obj.fill.background()
        if stroke:
            obj.line.color.rgb = color(stroke)
            obj.line.width = px(sw)
        else:
            obj.line.fill.background()

    def rect(self, x, y, w, h, fill):
        self.paint(self.shapes.add_shape(MSO_SHAPE.RECTANGLE, px(x), px(y), px(w), px(h)), fill)
        self.svg.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#{fill}"/>')

    def circle(self, x, y, r, fill=None, stroke=None, sw=1):
        self.paint(self.shapes.add_shape(MSO_SHAPE.OVAL, px(x-r), px(y-r), px(2*r), px(2*r)), fill, stroke, sw)
        self.svg.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{"#"+fill if fill else "none"}" stroke="{"#"+stroke if stroke else "none"}" stroke-width="{sw}"/>')

    def poly(self, pts, fill):
        pts = [(round(x), round(y)) for x,y in pts]
        builder = self.shapes.build_freeform(*pts[0], scale=U)
        builder.add_line_segments(pts[1:], close=True)
        self.paint(builder.convert_to_shape(),fill)
        self.svg.append('<polygon points="'+' '.join(f'{x},{y}' for x,y in pts)+f'" fill="#{fill}"/>')

    def text(self, x, y, label, size=24, col=None, font='Arial', bold=False, width=None):
        col = col or self.ink
        w = width or (1260-x)
        tb = self.shapes.add_textbox(px(x),px(y),px(w),px(size*1.23))
        tb.name = label[:48]
        tf = tb.text_frame
        tf.word_wrap = False
        tf.auto_size = MSO_AUTO_SIZE.NONE
        tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
        tf.vertical_anchor = MSO_ANCHOR.MIDDLE
        p = tf.paragraphs[0]
        p.alignment = PP_ALIGN.LEFT
        p.space_after = p.space_before = Pt(0)
        run = p.add_run()
        run.text = label
        run.font.name = font
        run.font.size = Pt(.75*size)
        run.font.bold = bold
        run.font.color.rgb = color(col)
        self.svg.append(f'<text x="{x}" y="{y+size*.96}" font-family="{font}" font-size="{size}" font-weight="{700 if bold else 400}" fill="#{col}">{escape(label)}</text>')

def orbit(deck,k):
    p=Page(deck,'09152D','EDF4FF')
    rng=random.Random(144)
    for _ in range(95):
        p.circle(rng.randint(592,1258),rng.randint(32,688),rng.uniform(.7,1.7),'92ABC7')
    for i in range(1,9):
        p.circle(927,355,i*36,None,'83DBFF' if i==5 else '344B69',2 if i==5 else 1)
    p.circle(927,355,78,'F3AF51')
    p.circle(908,340,51,'FFC775')
    p.circle(1107,355,12,'FFFFFF')
    if k==1:
        p.rect(1105,170,4,172,'99F7FF')
        p.poly([(1095,175),(1119,175),(1107,152)],'99F7FF')
        p.rect(1034,353,60,4,'FFAC67')
        p.poly([(1015,355),(1036,343),(1036,367)],'FFAC67')
        p.text(1126,155,'v',24,'99F7FF')
        p.text(1033,369,'a',24,'FFAC67')
    if k==2:
        p.circle(927,355,288,None,'FFAC67',2)
        p.circle(927,67,11,'FFAC67')
    p.text(64,48,'ASTRONOMY     /     ORBITAL NOTES',16,'86C6EF','Courier New',True)
    p.text(64,162,['Falling','Velocity','Wider path,'][k],84,font='Georgia')
    p.text(64,250,['in circles.','turns.','slower orbit.'][k],84,font='Georgia')
    p.text(67,434,['A moving satellite falls inward.','Velocity points along the tangent.','At fixed central mass, increasing'][k],26)
    p.text(67,472,['The surface curves away below it.','Acceleration points to the center.','the radius lowers circular speed.'][k],26)
    p.text(64,636,['01   /   CONTINUOUS FALL','02   /   VECTOR DIRECTIONS','03   /   v = √(GM/r)'][k],18,'86C6EF','Courier New')
    return p

def press(deck,k):
    p=Page(deck,'F6F2E7','161619')
    red,blue='FB4A23','1F41D1'
    p.text(60,45,'THE SECOND INK',22,bold=True)
    p.text(1020,45,f'PRINT LAB  /  0{k+1}',18,bold=True)
    p.rect(60,94,1160,3,p.ink)
    if k==0:
        for i in range(6):
            p.rect(716+i*77,145,45,204,blue)
            p.circle(738+i*77,467,36,red)
    elif k==1:
        for i in range(3):
            for j in range(3):
                p.circle(755+i*163,188+j*151,62,blue)
                p.circle(779+i*163,202+j*151,56,red)
                p.circle(779+i*163,202+j*151,29,'F6F2E7')
    else:
        p.circle(865,337,175,blue)
        p.circle(1031,337,175,red)
        # Geometric intersection of equal circles, shown as a third printed tone.
        a=1.07662
        arc=[(865+175*cos(a*i/24),337+175*sin(a*i/24)) for i in range(-24,25)]
        p.poly(arc+[(1896-x,y) for x,y in reversed(arc)],'512152')
    p.text(54,150,['TWO','OFF','OVER'][k],115,bold=True)
    p.text(54,261,['INKS.','SET.','PRINT.'][k],115,bold=True)
    p.text(63,453,['Separate the artwork into two plates.','Shift one plate. Look for the fringe.','Overlap makes a third color.'][k],25)
    p.text(63,489,['Each plate carries a single ink.','Align the marks to remove it.','The result depends on ink and paper.'][k],25)
    p.rect(60,604,1160,3,p.ink)
    for x in (60,1182):
        p.rect(x,650,38,2,p.ink)
        p.rect(x+18,632,2,38,p.ink)
    p.text(121,637,'WORKSHOP     /     C O L O R     S T U D I E S',17,font='Courier New')
    return p

def canopy(deck,k):
    p=Page(deck,'F0EBD7','193D2F')
    hues=['93A856','1C5742','D89943']
    p.rect(660,0,620,720,['DDDDAE','C8D2AB','DDD1B2'][k])
    p.circle(975,341,258,['F6DE7A','F7E4B8','F6EDD4'][k])
    def leaflet(x,y,angle,length,width,fill):
        def at(u,v):
            return (x+u*cos(angle)-v*sin(angle),y+v*cos(angle)+u*sin(angle))
        edge=[(i/14*length,width*sin(pi*i/14)**.81) for i in range(15)]
        p.poly([at(u,v) for u,v in edge]+[at(u,-v) for u,v in reversed(edge[1:-1])],fill)
        p.poly([at(0,-1),at(length*.92,0),at(0,2)],'F0D992')
    for j in range(10):
        x,y=974+14*(j-5),647-j*50
        for side in [-1,1]:
            leaflet(x,y,-.55 if side==1 else pi+.55,221-abs(j-4)*22,40 if k==0 else 30,hues[(j+side+k)%3])
    p.poly([(896,720),(907,720),(1040,144)],'164238')
    p.text(68,48,'A FIELD GUIDE    /    FOREST FLOORS',17,font='Courier New')
    p.text(68,157,'0'+str(k+1),32,hues[1],font='Georgia')
    p.text(64,236,['Canopy','Understory','Forest floor'][k],83,font='Georgia')
    p.text(68,390,['The upper crowns intercept daylight.','Gaps in the canopy open and close.','Fallen leaves cover the ground.'][k],26)
    p.text(68,435,['Trace the exposed edges of the leaves.','Look for patches of filtered light.','Look for seedlings in the light gaps.'][k],26)
    p.rect(68,618,505,1,p.ink)
    p.text(68,640,['01   DIRECT LIGHT','02   DAPPLED LIGHT','03   DEEP SHADE'][k],16,bold=True)
    return p

def tempo(deck,k):
    p=Page(deck,'17141E','EEEEDA')
    lemon,lilac='DEF74F','BEA7FF'
    p.text(65,52,'OFF BEAT   /   LISTENING LAB',21,lemon,bold=True)
    p.text(1113,52,f'0{k+1} : 03',21,lilac,bold=True)
    p.text(57,117,['PULSE','OFFBEATS','SYNCOPATE'][k],142,lemon,bold=True)
    for i,ch in enumerate('1+2+3+4+'):
        x=126+146*i
        p.text(x-12,321,ch,33,lilac if i%2 else p.ink,bold=True)
        active=(i%2==k) if k<2 else i in (0,3,6)
        if active:
            p.circle(x,455,59,lemon if k!=1 else lilac)
            p.circle(x,455,13,p.ink)
        else:
            p.circle(x,455,23,None,lilac,2)
    p.rect(64,565,1146,1,lilac)
    p.text(64,604,['Count four even beats. Clap on the numbers.','Keep counting. Move each clap to the “+”.','Clap on 1, the “+” after 2, then 4. Keep the pulse steady.'][k],30)
    return p

def span(deck,k):
    p=Page(deck,'F3EFE8','352E2C')
    p.text(60,50,'A ROOM IN LIGHT',16,bold=True)
    p.text(59,118,['The slit','The roof light','The courtyard'][k],70,font='Times New Roman')
    p.text(60,620,['A narrow opening draws a line across the floor.','An opening above brings daylight into the center.','A deep reveal shelters the edge of the court.'][k],22)
    p.text(1166,620,'0'+str(k+1),22,font='Georgia')
    p.rect(60,235,1160,334,'52443F')
    p.poly([(60,235),(600,235),(472,444),(60,569)],'BC8B66')
    p.poly([(472,444),(998,444),(1220,569),(60,569)],'907359')
    p.poly([(998,444),(998,235),(1220,235),(1220,569)],'CFAC87')
    if k==0:
        p.rect(594,235,40,209,'FFF6D3')
        p.poly([(594,444),(634,444),(1041,569),(875,569)],'F1CE99')
    if k==1:
        p.rect(690,235,214,37,'FFF6D3')
        p.poly([(690,272),(904,272),(758,444),(544,444)],'D9AF7D')
        p.poly([(544,444),(758,444),(794,502),(486,502)],'F4D2A1')
    if k==2:
        p.rect(510,235,437,209,'B1C7C3')
        p.rect(510,374,437,70,'E6C29C')
        p.poly([(510,444),(947,444),(1076,520),(760,520)],'F8DAAA')
        p.circle(715,362,57,'515D40')
        p.rect(710,362,8,82,'515D40')
    return p

def verify(binary):
    deck=Presentation(BytesIO(binary))
    assert len(deck.slides)==3
    report=[]
    for page in deck.slides:
        texts=[s for s in page.shapes if s.has_text_frame and s.text]
        artwork=[s for s in page.shapes if s.shape_type in (MSO_SHAPE_TYPE.FREEFORM,MSO_SHAPE_TYPE.AUTO_SHAPE)]
        assert len(texts)>=4 and len(artwork)>=3
        assert all(s.shape_type!=MSO_SHAPE_TYPE.PICTURE for s in page.shapes)
        for s in page.shapes:
            assert s.left>=0 and s.top>=0 and s.left+s.width<=deck.slide_width+px(1) and s.top+s.height<=deck.slide_height+px(1), s.name
        texts[0].text='Edited'
        artwork[0].left=px(9)
        report.append(dict(texts=len(texts),vectors=len(artwork),edited=[texts[0].shape_id,artwork[0].shape_id]))
    buf=BytesIO()
    deck.save(buf)
    for page, info in zip(Presentation(BytesIO(buf.getvalue())).slides,report):
        items={s.shape_id:s for s in page.shapes}
        a,b=info['edited']
        assert items[a].text=='Edited' and items[b].left==px(9)
    return report

def build(task):
    directory=ROOT/'llm'/task['id']
    directory.mkdir(exist_ok=True,parents=True)
    deck=Presentation()
    deck.slide_width,deck.slide_height=px(1280),px(720)
    deck.core_properties.author='DAG pilot / text-only'
    deck.core_properties.title=task['title']
    render={'orbit':orbit,'press':press,'canopy':canopy,'tempo':tempo,'span':span}[task['id']]
    for k in range(3):
        page=render(deck,k)
        (directory/f'{k+1}.svg').write_text('\n'.join(page.svg+['</svg>']))
    stream=BytesIO()
    deck.save(stream)
    report=verify(stream.getvalue())
    (directory/'slides.pptx').write_bytes(stream.getvalue())
    (directory/'notes.json').write_text(json.dumps({
        'generator':DATA['llm'],'condition':'text only','prompt':DATA['llm_brief'],'task':task,
        'checks':report,'verification':'Reopened native deck. Changed one text box and moved a vector per slide, saved a separate in-memory copy and checked both on reload. No raster slide backgrounds. All shape boxes on canvas.',
        'limitations':'SVG previews share the source geometry. PowerPoint font substitutions and layout have not been checked in desktop Office.'
    },indent=2))
    print(task['id'],[(s['texts'],s['vectors']) for s in report])

if __name__=='__main__':
    for item in DATA['tasks']:
        if item['domain']=='Slides':
            build(item)
