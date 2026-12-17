"""Freeze guide frames before the new generator sees any candidate."""
from pathlib import Path
import base64
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={'width':750, 'height':1000})
    for name in 'chase reef fleet arena sprint run fan chip pavo skyline'.split():
        path = root / f'guide-{name}.png'
        if path.exists():
            continue
        if name in ['pavo', 'skyline']:
            page.goto((root/('llm.svg' if name=='pavo' else 'skyline.svg')).as_uri())
            page.screenshot(path=path)
        else:
            page.goto('about:blank')
            page.goto((root/'player.html').as_uri()+'#'+name)
            data = page.evaluate('''() => {
                started = true;
                draw(game ? 1.45 : 0);
                return canvas.toDataURL().split(',')[1];
            }''')
            path.write_bytes(base64.b64decode(data))
    browser.close()
