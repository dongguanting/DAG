"""Rebuild the editable prints and local thumbnails from the original generated JPEGs."""
from pathlib import Path
from math import sin, cos, pi
from random import Random
from PIL import Image
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
gold = '#d8ae60'
def print_svg(kind, edited):
    parts = ['<svg xmlns="http://www.w3.org/2000/svg" width="750" height="1000" viewBox="0 0 750 1000">',
             '<defs><radialGradient id="sky"><stop stop-color="#124759"/><stop offset="1" stop-color="#051023"/></radialGradient>',
             '<linearGradient id="bird"><stop stop-color="#092154"/><stop offset=".4" stop-color="#137ecc"/><stop offset="1" stop-color="#081031"/></linearGradient></defs>',
             '<rect width="750" height="1000" fill="url(#sky)"/>']
    add=parts.append
    def ellipse(x,y,w,h,fill):
        add(f'<ellipse cx="{x}" cy="{y}" rx="{w}" ry="{h}" fill="{fill}"/>')
    def line(x,y,u,v,color=gold):
        add(f'<path d="M{x:.2f} {y:.2f}L{u:.2f} {v:.2f}" stroke="{color}"/>')
    if kind=='skyline':
        rand=Random(2)
        ellipse(520,321,151,151,'#ff976d')
        for i in range(240):
            ellipse(rand.randrange(750),rand.randrange(360),1,1,'#ffd5ab')
        for row in range(3):
            for i in range(26):
                x=i*30-10; y=rand.randrange(430,615)+row*47
                add(f'<rect x="{x}" y="{y}" width="32" height="{740-y}" fill="{["#345072","#1b314a","#081629"][row]}"/>')
                for j in range(y+6,740,9):
                    line(x+4,j,x+rand.randrange(6,29),j,rand.choice(['#ffae69','#5dbbce','#345072']))
        accent='#ff556d' if edited else '#84efff'
        for x,y,w in [(135,296,38),(290,122,55),(435,354,41),(614,224,44)]:
            add(f'<path d="M{x-w} 740L{x-w*.48} {y+65}L{x} {y}L{x+w*.48} {y+65}L{x+w} 740Z" fill="#08172b" stroke="{accent}" stroke-width="3"/>')
            for j in range(y+72,740,8):
                r=w*(.45+.53*(j-y)/(740-y));line(x-r,j,x+r,j,accent)
        for i in range(1800):
            x=rand.randrange(750);y=rand.randrange(746,977)
            line(x,y,x+rand.randrange(2,26),y,rand.choice([accent,'#e18164','#365573','#143552']))
        title='SHENZHEN'
    else:
        dream=kind=='dag'
        if dream:
            for i in range(81):
                a=pi*i/80
                line(375,327,375+303*cos(a),327-265*sin(a))
            ellipse(375,327,115,115,gold);ellipse(375,327,110,110,'#bd732f')
            ellipse(375,327,107,107,'#ffe39a')
        for n,r in [(31,329),(25,266),(19,204),(13,147)]:
            for i in range(n):
                a=(i/(n-1)-.5)*(219 if dream else 290)
                if dream:a=180+a*.79
                add(f'<g transform="translate(375 {469 if dream else 422}) rotate({a:.2f})">')
                add(f'<path d="M0 0 Q-93 -{r+43} 0 -{r+40} Q93 -{r+43} 0 0" fill="#095448" stroke="#bf9656"/>')
                for k in range(8,r-20,7):
                    for d in [-1,1]:
                        line(0,-k,d*34*sin(k*pi/r),-k-23,'#308371')
                line(0,0,0,-r)
                for w,h,col in [(25,34,gold),(20,29,'#00a59b'),(16,22,'#132861'),(10,16,'#060d27')]:
                    ellipse(0,-r,w,h,col)
                add('</g>')
        add('<g id="plumage" fill="'+('#d95852' if edited else 'url(#bird)')+'" stroke="#ebc579" stroke-width="2">')
        add('<path d="M375 632C218 539 363 439 352 327Q375 284 398 327C387 439 532 539 375 632Z"/><circle cx="375" cy="314" r="32"/></g>')
        for d in [-1,1]:
            ellipse(375+d*14,312,7,6,'#fff5c0');ellipse(375+d*13,313,4,5,'#07182a')
        for i in range(-4,5):
            line(375,284,375+i*11,244+i*i);ellipse(375+i*11,244+i*i,5,8,'#27bdc4')
        add('<path d="M365 324H385L375 351Z" fill="#ffc875"/>')
        title='PAVO'
    for p in [15,24]:
        add(f'<rect x="{p}" y="{p}" width="{750-2*p}" height="{1000-2*p}" fill="none" stroke="{gold}" stroke-width="2"/>')
    y=121 if kind=='skyline' else 932
    add(f'<text x="375" y="{y}" text-anchor="middle" font-family="Georgia,serif" letter-spacing="14" font-size="73" fill="#ffe6b4">{title}</text></svg>')
    return ''.join(parts)

for kind in ['llm','dag','skyline']:
    for edit in [False,True]:
        (root/(kind+('-edit' if edit else '')+'.svg')).write_text(print_svg(kind,edit))
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page(viewport={'width':750,'height':1000})
    page.goto((root/'llm.svg').as_uri())
    page.screenshot(path=root/'guide.png')
    browser.close()
