"""Offline captures from the actual artifacts. No model calls."""
import argparse
import hashlib
import importlib.util
import io
import json
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def save_record(folder, record):
    (folder/'demo.json').write_text(json.dumps(record,indent=2)+'\n')


def capture_game(browser):
    folder=ROOT/'dag/gum'
    spec=importlib.util.spec_from_file_location('gum',folder/'checks.py')
    gum=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(gum)
    run=gum.Run(browser,1280,736)
    clip=folder/'run.mp4'
    writer=imageio_ffmpeg.write_frames(str(clip),(1280,736),fps=30,codec='libx264',
                                      output_params=['-crf','18','-movflags','+faststart'],quality=None)
    writer.send(None)
    trace=[]
    try:
        run.keyboard.down("ArrowRight")
        for frame in range(109):
            state=run.step(4)
            trace.append([frame,state['mode'],state['score'],state['contact']])
            with Image.open(io.BytesIO(run.page.screenshot())) as image:
                writer.send(image.convert('RGB').tobytes())
        run.keyboard.up("ArrowRight")
        assert state['mode']=='clear' and state['score']==5, state
    finally:
        writer.close()
        run.close()
    save_record(folder,dict(source_sha256=digest(folder/'index.html'),video_sha256=digest(clip),
        input='Hold ArrowRight for 436 ticks from a fresh level. No gameplay state injected.',
        clock='120 ticks/s, one actual Chromium screenshot every four ticks, 30 fps.',
        columns=['frame','mode','score','platform_index'],trace=trace))


def capture_prints(browser):
    for arm,control,button in [('dag','#hue','#save'),('llm','#color','button')]:
        folder=ROOT/arm/'koi'
        page=browser.new_page(viewport={'width':1000,'height':600},offline=True)
        page.goto((folder/'index.html').as_uri())
        for version in ('before','after'):
            if version=='after':
                page.locator(control).fill('#168aff')
                page.evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')
            with page.expect_download() as dl:
                page.locator(button).first.click()
            file=folder/(version+'.png')
            dl.value.save_as(file)
            with Image.open(file) as im:
                assert im.size==(1792,2304)
                preview=im.convert('RGB').resize((896,1152),Image.Resampling.LANCZOS)
                if version=='before':
                    assert np.array_equal(np.asarray(preview),np.asarray(Image.open(folder/'preview.png').convert('RGB')))
                else:
                    preview.save(folder/'edited.webp',quality=89)
        page.close()


def measure():
    results={}
    for arm in ('dag','llm','gad','diffusion'):
        code=arm in ('dag','llm')
        paths=[ROOT/arm/'koi'/name for name in ('before.png','after.png')] if code else [
            ROOT/'h3/koi'/(prefix+arm+'.png') for prefix in ('','edit_')]
        a,b=[np.asarray(Image.open(path).convert('RGB'),dtype=np.int16) for path in paths]
        assert a.shape==b.shape
        delta=np.max(abs(a-b),axis=-1)
        assert delta.max()>16
        band=len(delta)//10
        border=np.concatenate((delta[:band],delta[-band:]))
        results[arm]=dict(before_sha256=digest(paths[0]),after_sha256=digest(paths[1]),
            size=[a.shape[1],a.shape[0]],band_rows=band,band_pixels=border.size,
            changed=int((delta>16).sum()),band_changed=int((border>16).sum()),
            band_exact_differences=int((border!=0).sum()))
    report=dict(change='Vermilion fish to ocean blue (#168AFF).',
        metric='Share of pixels in the top and bottom 10% of each unscaled RGB export changing by >16 in any channel. Each method starts from its own print. H3 includes guide resampling, JPEG compression and regeneration. The bands are not a segmentation of all non-fish pixels.',
        methods=results)
    print(json.dumps(report,indent=2))
    (ROOT/'archive'/'koi-edit.json').write_text(json.dumps(report,indent=2)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('action',choices=['game','prints','measure'])
    action=p.parse_args().action
    if action=='measure':
        measure()
    else:
        with sync_playwright() as pw:
            browser=pw.chromium.launch()
            (capture_game if action=='game' else capture_prints)(browser)
            browser.close()
