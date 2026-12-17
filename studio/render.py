"""Render deterministic canvas frames for the gallery (Playwright + ffmpeg)."""
from pathlib import Path
from base64 import b64decode
import subprocess
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
# Preserve the exact hashed pilot build used for the recorded trial.
source = (root.parent/'dag/gum/index.html').read_text()
assert source.count('if(touch){') == 1
live = (source[:source.index('  if(touch){')] +
        source.split('  if(touch){')[1].split('  }else if(!moved){')[0] +
        source[source.index(" }\n if(['paused','lost'"):]).replace(
    "pointers.set(e.pointerId,x<ux/2?-1:1);return",
    """const dir=x<ux/2?-1:1;
  pointers.set(e.pointerId,dir);
  const tap=Symbol();pointers.set(tap,dir);
  setTimeout(()=>pointers.delete(tap),110);return""")
(root/'bounce.html').write_text(live)
films = ['chase', 'reef', 'fleet']
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page()
    for name in sys.argv[1:] or films + ['arena', 'sprint', 'run', 'fan', 'chip']:
        page.goto('about:blank')
        page.goto((root/'player.html').as_uri()+'#'+name)
        page.evaluate('started=true;draw(1.45)')
        (root/f'{name}.webp').write_bytes(b64decode(page.evaluate(
            "canvas.toDataURL('image/webp',.91).split(',')[1]")))
        if name not in films:
            continue
        with subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate','30',
                               '-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','18',
                               '-movflags','+faststart',str(root/f'{name}.mp4')],stdin=subprocess.PIPE) as proc:
            for frame in range(300):
                proc.stdin.write(b64decode(page.evaluate(
                    "t=>{draw(t);return canvas.toDataURL('image/jpeg',.96).split(',')[1]}",frame/30)))
        if proc.returncode:
            raise RuntimeError(name)
    browser.close()
