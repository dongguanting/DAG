"""Replay browser contracts in isolated copies; never alter a guide or archived test."""
import argparse
import hashlib
import json
import random
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
TASKS = json.loads((ROOT / 'archive' / 'extension.json').read_bytes())['tasks']
RECEIPTS = ROOT / 'archive' / 'extension-checks.json'


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def verify(task, arm):
    key = arm + '/' + task['id']
    folder = ROOT / key
    program = folder / 'index.html'
    preview = folder / 'preview.png'
    checks = folder / 'checks.py'
    json.loads((folder / 'notes.json').read_bytes())
    with Image.open(preview) as im, Image.open(folder/'cover.webp') as cover:
        assert im.size == cover.size == tuple(map(int, task['size'].split('x'))), key
        assert im.convert('L').getextrema()[1] - im.convert('L').getextrema()[0] > 40
    with tempfile.TemporaryDirectory() as directory:
        copy = Path(directory) / key
        shutil.copytree(folder, copy, ignore=shutil.ignore_patterns('sheet.jpg', 'selection.json'))
        start = time.monotonic()
        run = subprocess.run([sys.executable, '-B', 'checks.py'], cwd=copy, text=True,
                             capture_output=True, timeout=240)
        duration = round(time.monotonic()-start, 3)
        if run.returncode:
            print(run.stdout, run.stderr)
            run.check_returncode()
    print(key, 'passed', duration, flush=True)
    return dict(passed=True, sha256=digest(program), preview_sha256=digest(preview),
                checks_sha256=digest(checks), cover_sha256=digest(folder/'cover.webp'),
                check_elapsed_s=duration)


def contact_sheet(blind):
    """A/B order varies per brief. No priors or method labels in the A/B pass."""
    arms = ['llm','dag'] if blind else ['diffusion','gad']
    font = ImageFont.load_default(size=21)
    sheet = Image.new('RGB',(1344,2*660+4*408),'#ecebe7')
    draw = ImageDraw.Draw(sheet)
    order = {}
    y = 0
    for task in TASKS:
        case = task['id']
        pair = arms[:]
        if blind:
            random.Random('follow-up:'+case).shuffle(pair)
        order[case] = pair
        height = 660 if task['domain']=='Image' else 408
        for col, arm in enumerate(pair):
            src = ROOT/arm/case/'preview.png' if blind else ROOT/'h3'/case/(arm+'.png')
            with Image.open(src) as im:
                im.thumbnail((650,height-40), Image.Resampling.LANCZOS)
                x = 672*col+(672-im.width)//2
                sheet.paste(im,(x,y+32))
                label = 'AB'[col] if blind else arm
                draw.text((x,y+4), case+'  /  '+label, font=font, fill='black')
        y += height
    file = ROOT/'archive'/('extension-pairs.jpg' if blind else 'extension-stills.jpg')
    sheet.save(file,quality=94,subsampling=0)
    if blind:
        (ROOT/'archive'/'pair-order.json').write_text(json.dumps(order,indent=2))
    print(file)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--sheet',choices=['pairs','stills'])
    parser.add_argument('--arm', choices=['llm','dag'])
    parser.add_argument('cases',nargs='*')
    args = parser.parse_args()
    if args.sheet:
        contact_sheet(args.sheet=='pairs')
    else:
        receipts = json.loads(RECEIPTS.read_bytes()) if RECEIPTS.exists() else {}
        for task in TASKS:
            if args.cases and task['id'] not in args.cases:
                continue
            for arm in ([args.arm] if args.arm else ['llm','dag']):
                receipts[arm+'/'+task['id']] = verify(task,arm)
                RECEIPTS.write_text(json.dumps(receipts,indent=2))
