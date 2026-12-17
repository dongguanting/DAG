"""Import original editorial images once; reproduce the four-file edit test offline."""
import argparse
import hashlib
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
RASTERS = ['dag-plate-directions', 'dag-direct-render', 'dag-guided-render',
           'dag-direct-relabel', 'dag-guided-relabel'] + ['dag-figure-'+x for x in 'abcde']
STYLES = [
    'A. Japanese woodblock botanical engraving in vermilion on ivory. Light, well-spaced serif headings over detailed expressive flowing art. No surrounding boxes.',
    'B. Negative space punctuated by five miniature black art prints, a luminous flower with lots of fine white glowing filaments on a deep charcoal stage, orange particles coalescing into code, Swiss labels.',
    'C. Swiss modernist cut paper, rhythm of indigo and orange modular geometric shapes, dynamic asymmetric grid. Clean and legible.',
    'D. An engineer’s blueprint with grid drafting marks and beautiful three-dimensional wireframes. Keep text sparse and legible.',
    'E. A restrained ivory scientific plate with a fan of five charcoal art prints on left, one exquisite oversized flame orange flower at center, wireframe flower with control handles over fine drafting paper and a tiny copper pleated lamp on right. Tactile etching, abundant negative space and quiet serif typography. No big title.'
]
REASONS = [
    'The woodcut has a distinctive edge, but its feedback line connects the selection and code stages instead of returning from execution.',
    'The black contact strips make the samples easy to count. The feedback line points down to the outputs.',
    'The clearest process arrows. The large corner ornaments compete with the small flower at the center.',
    'A precise grid and a convincing wireframe. Five equal boxes give the selected idea little emphasis.',
    'The red bloom draws the eye from five small studies into a construction drawing and a lamp. Keep that transformation. Correct the duplicated Realize label and reverse the feedback arrow.'
]


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def import_assets(folder):
    for stem in RASTERS:
        src = folder / (stem + '.jpg')
        with Image.open(src) as im:
            assert im.format == 'JPEG' and abs(im.width / im.height - 16/9) < .02
            im.verify()
        dest = ROOT / src.name
        if not dest.exists():
            with dest.open('xb') as out:
                out.write(src.read_bytes())
        assert sha(dest) == sha(src)


def rgb(path):
    with Image.open(path) as im:
        return np.array(im.convert('RGB'), dtype=np.int16)


def edit_svg(page, arm):
    folder = ROOT / arm
    page.goto((folder / 'result.svg').as_uri())
    page.evaluate('document.fonts.ready')
    assert not page.locator('image').count()
    labels = page.locator('text').all_text_contents()
    assert all(labels.count(s)==1 for s in ['Image','Video','Game','3D','Slides','Web'])
    before = np.array(Image.open(io.BytesIO(page.screenshot())).convert('RGB'))
    page.evaluate("""() => {
      const label = [...document.querySelectorAll('text')].find(n => n.textContent === 'Web');
      label.textContent = 'UI';
    }""")
    path = folder/'relabel.png'
    page.screenshot(path=path)
    # Use identical rendering conditions for both frames, independently of
    # the original generator's browser rasterization or font availability.
    Image.fromarray(before).save(folder/'original.png')
    return folder/'original.png', path


def measure(arm, original, edited):
    before, after = rgb(original), rgb(edited)
    assert before.shape == after.shape
    h,w,_ = before.shape
    delta = np.max(np.abs(before-after),axis=2)
    outside = np.ones((h,w),bool)
    outside[int(.8*h):, int(.8*w):] = False
    assert np.any(delta[~outside]>24)
    changed = (delta>24) & outside
    diff = np.full(before.shape, (27,26,31), np.uint8)
    diff[changed] = (255,134,83)
    diff[~outside] = (55,55,64)
    diff[(delta>24)&~outside] = (126,224,205)
    Image.fromarray(diff).save(ROOT/(arm+'-delta.png'))
    return dict(before=str(original.relative_to(ROOT.parent)), after=str(edited.relative_to(ROOT.parent)),
                delta='figure/'+arm+'-delta.png', width=w, height=h, outside=int(outside.sum()),
                changed=int(changed.sum()), exact=int((delta[outside]>0).sum()),
                percent=round(100*changed.sum()/outside.sum(),4), before_sha256=sha(original),
                after_sha256=sha(edited))


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--import-from',type=Path)
    args=parser.parse_args()
    if args.import_from:
        import_assets(args.import_from)
    brief=json.loads((ROOT/'direct/notes.json').read_text())['brief']
    log = dict(brief=brief, tool='Built-in image generator; model and architecture not reported.',
               llm='GPT-6.3 Astra', scope='Editorial supplement, not part of the MiniMax pilot.',
               directions_prompt='Create a concept art contact sheet of FIVE distinct super-wide panoramic editorial science illustration concepts stacked vertically with white gutters; each horizontal strip illustrates the metaphor: five little alternative imagined flowers become one exquisite filament flower, then a three-dimensional flowing contour wire drawing of that flower, then tiny objects in many forms. No text, letters, numbers, logos, no data. Direction A Japanese etched botanical print black ink and cinnabar on ivory, B luminous white fine filament poppy in a dark charcoal space with electric orange particles, C Swiss modernist indigo and orange paper geometry, D botanical blueprint with cyan wireframes, E a restrained warm ivory scientific plate with fan of 5 charcoal art prints on left, then a beautiful orange flame flower, fine wireframe flower on drafting paper and a tiny copper pleated lamp on right. This is just visual inspiration for a research website hand-coded SVG. Camera straight on, spare, elegant, highly detailed, each of five strips a different layout and style.',
               gad_prompt=brief+' Refine the supplied code render into a polished final figure. Preserve its layout, content and spatial relationships.',
               gad_guide_sha256=sha(ROOT/'direct/result.png'),
               candidates=[dict(id=s[0], prompt=brief+' '+s, reason=r,
                                path='figure/dag-figure-'+s[0].lower()+'.jpg',
                                sha256=sha(ROOT/('dag-figure-'+s[0].lower()+'.jpg'))) for s,r in zip(STYLES,REASONS)],
               selected='E', code_inputs={'direct':'Brief only','dag':'Brief and E only'},
               edit='Change only the last output label from “Web” to “UI”. Keep every other pixel unchanged, including the linework, typography, other labels, spacing and paper. Return the whole same 16:9 framework figure.',
               metric='Fraction of pixels outside the bottom-right fifth by fifth whose maximum absolute RGB channel difference exceeds 24/255. Within each pair: native resolution, no alignment. JPEG changes count. Code arms replace only the SVG text node; raster arms receive an image edit.',
               methods={})
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        page=browser.new_page(viewport={'width':1600,'height':900},offline=True)
        for arm in ('direct','dag'):
            log['methods'][arm]=measure(arm,*edit_svg(page,arm))
        browser.close()
    for arm,kind in [('image','direct'), ('gad','guided')]:
        log['methods'][arm]=measure(arm,ROOT/f'dag-{kind}-render.jpg',ROOT/f'dag-{kind}-relabel.jpg')
    (ROOT/'log.json').write_text(json.dumps(log,indent=2,ensure_ascii=False)+'\n')
    for k,v in log['methods'].items():
        print(k, v['width'],v['height'],v['changed'],v['outside'],v['percent'], 'exact',v['exact'])


if __name__=='__main__':
    main()
