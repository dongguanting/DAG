"""Offline end-to-end test of the streamlined 5-section Research Blog."""
from pathlib import Path
from urllib.parse import urlparse, unquote
import json
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
data = json.loads((ROOT / 'archive' / 'results.json').read_text())
tasks = data['tasks']
errors = []


def links(page):
    for url in page.locator('a').evaluate_all('(a)=>a.map(el=>el.href.baseVal||el.href)'):
        if url.startswith('file:'):
            assert Path(unquote(urlparse(url).path)).is_file(), url


def source(page, selector, path, attribute='src'):
    assert page.locator(selector).get_attribute(attribute) == page.evaluate('path=>asset(path)', path), (selector, path)


def cover(task, method):
    name = '1.svg' if method == 'dag' and task['domain'] == 'Slides' else 'cover.webp'
    return f"{method}/{task['id']}/{name}"


def check_figure(p):
    plate = 'figure/dag/framework.svg'
    url = plate if packed else plate+'?v=1217-review'
    source(p, '#heroFigure img', url)
    p.locator('#heroFigure').click()
    source(p, '#inside img', url)
    p.locator('.close').click()
    raw = (ROOT/plate).read_bytes()
    assert all(label in raw.decode() for label in ('Text prompt','Dream','Diffusion','N images','LLM · Top-K','Realize','LLM Visual Coding','One brief',
               'CANDIDATE SCENARIOS', 'id="executed-poster"', 'RIDGELINE'))
    assert raw.count(b'id="scenario-') == 6 and b'<image' not in raw
    assert not p.locator('#contrast,#figurePrompt,#draftRow,#quad').count()
    assert 'Shared brief' not in p.locator('.routes').text_content()
    assert len(p.locator('.routes figcaption').inner_text().split()) <= 20


def check_story(p):
    controls=p.locator('#stageSteps button')
    assert controls.count()==7
    fold=next(t for t in tasks if t['id']=='fold')
    assert p.locator('.ovQuote').inner_text().strip()
    assert p.locator('.studyStrip button').count()==5
    source(p,'.studyStrip .picked img',fold['proposals'][fold['choice']['selected']-1])
    # Story auto-plays when scrolled onscreen; test pausing and resuming safely.
    p.locator('#story').scroll_into_view_if_needed()
    p.wait_for_function("document.getElementById('story').classList.contains('running')")
    p.locator('#playStory').click()
    assert 'Play' in p.locator('#playStory').inner_text()
    p.emulate_media(reduced_motion="reduce")
    controls.first.click()
    p.evaluate("""async () => {
        const frame=window.requestAnimationFrame;
        const play=document.getElementById('playStory');
        window.requestAnimationFrame=callback=>frame(time=>callback(time-500));
        play.click();
        await new Promise(resolve=>frame(()=>frame(resolve)));
        window.requestAnimationFrame=frame;
        play.click();
    }""")
    assert controls.first.get_attribute('aria-pressed')=='true'
    assert 'Play' in p.locator('#playStory').inner_text()
    p.locator('.studyStrip .picked').click()
    p.locator('#inside [data-pick="1"]').click()
    source(p,'.proof img',fold['proposals'][0])
    p.locator('.close').click()
    p.locator('.flowRun').click()
    source(p,'#inside iframe','dag/fold/index.html')
    p.frame_locator('#inside iframe').locator('canvas').first.wait_for()
    p.locator('.close').click()
    for width,height in ((390,844),(768,1024),(1280,800),(1440,990)):
        p.set_viewport_size({'width':width,'height':height})
        heights=[]
        for i in range(7):
            controls.nth(i).click()
            assert controls.nth(i).get_attribute('aria-pressed')=='true'
            p.wait_for_function('[...document.querySelectorAll("#stageArt img")].every(img=>img.naturalWidth>0)')
            assert p.locator('#story').evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(width,i)
            assert p.locator('#stageArt').evaluate('e=>e.scrollHeight<=e.clientHeight+1'),(width,i)
            assert p.locator('#stageTitle').inner_text().startswith(controls.nth(i).inner_text())
            heights.append(p.locator('#story').evaluate('e=>e.offsetHeight'))
            if i in (0,1,2):
                assert p.locator('.studyStrip button').evaluate_all('els=>els.length===5 && new Set(els.map(e=>e.offsetTop)).size===1')
            if i==1:
                assert p.locator('.denoise figcaption').all_text_contents()==['t = 1000 · Noise','t = 350 · Denoise','t = 0 · Decode']
            if i==2:
                source(p,'.anchorPair img',fold['proposals'][fold['choice']['selected']-1])
            if i==3:
                source(p,'#stageArt video','dag/fold/run.mp4')
                source(p,'.logicRow .logicOutput img','llm/fold/cover.webp')
                source(p,'.dag .logicInput img',fold['proposals'][fold['choice']['selected']-1])
                assert 'sweep' in p.locator('.dag .snippet').inner_text()
            if i==5:
                source(p,'.gamePair img',fold['media']['gad'])
                source(p,'.gamePair video','dag/fold/run.mp4')
        assert max(heights)-min(heights)<=1,(width,heights)
        assert p.locator('[data-scene]').count()==5
        for scene,ident in enumerate(('rail','gum','canopy','ridge','chase')):
            p.locator(f'[data-scene="{scene}"]').click()
            if ident=='chase':
                source(p,'#scenePair figure img',p.evaluate('STUDIO.chase.proposals[STUDIO.chase.pick-1]'))
                source(p,'#scenePair video','studio/dag-chase.mp4')
                continue
            task=next(t for t in tasks if t['id']==ident)
            source(p,'#scenePair figure img',task['proposals'][task['choice']['selected']-1])
            if ident=='gum':
                source(p,'#scenePair video','dag/gum/run.mp4')
            else:
                source(p,'#scenePair button img',cover(task,'dag'))
            p.wait_for_function('[...document.querySelectorAll("#scenePair img")].every(img=>img.naturalWidth>0)')
        p.locator('[data-scene]').last.click()
        p.locator('#playStory').click()
        p.wait_for_function('document.querySelector("#stageArt video").currentTime>0')
        p.locator('#playStory').click()
        controls.first.click()
    bib = p.locator('#bib').text_content()
    assert (ROOT/'DAG.bib').read_text().strip()==bib
    assert "https://dongguanting.github.io/DAG/" in bib
    assert 'Dong, Guanting and Sheng, Leheng and Zhou, Wei and Hu, Yuyang' in bib
    title='Diffusion as Dreamer LLM Generator as Realizer'
    assert p.title()==' '.join(p.locator('h1').inner_text().split())==title
    assert p.locator('h1 + .idea').text_content()=='Diffusion-Augmented Generation (DAG) uses diffusion-generated artifacts to inspire visual coding.'
    assert 'implicit generative retrieval' in p.locator('.rationale').inner_text()
    assert 'GAD' not in p.locator('.opening').inner_text()
    assert 'title  = {{'+title+'}}' in bib
    assert p.locator('#instance .settings dt').all_text_contents()==[
        'LLM Visual Coding','Diffusion Generation','LLM Generation Augmented Diffusion (GAD)',
        'Diffusion-Augmented LLM Generation (DAG, ours)']
    assert p.locator('meta[name=citation_title]').get_attribute('content')==title
    assert p.locator('meta[name=citation_author]').evaluate_all('items=>items.map(m=>m.content)')==['Guanting Dong','Leheng Sheng','Wei Zhou','Yuyang Hu']
    assert p.locator('.byline span').all_inner_texts()==['Guanting Dong','Leheng Sheng','Wei Zhou','Yuyang Hu']
    for i,name in enumerate(('guanting','leheng','wei','yuyang'),1):
        selector=f'.byline span:nth-child({i}) img'
        source(p,selector,f'web/authors/{name}.webp')
        assert p.locator(selector).evaluate('e=>e.naturalWidth===192&&e.naturalHeight===192')
    p.evaluate('''Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.copied=text}})''')
    p.locator('#copyBib').click()
    assert p.evaluate('window.copied')==bib


def check_examples(p):
    assert p.evaluate("""()=>['.idea','.byline','#story','.routes','#instance','#edits','#cases','#evidence','#references'].map(s=>
        document.querySelector(s).getBoundingClientRect().top).every((y,i,ys)=>!i||y>ys[i-1])""")
    ids = p.locator('#exampleList option:enabled').evaluate_all('options=>options.map(o=>o.value)')
    featured = ['monkey-king','fan','laguna-run','sunrooms','orrery-steps','glider','signal']
    assert ids == featured + [t['id'] for t in tasks if t['id'] not in featured]
    assert p.locator('#demoTabs button').evaluate_all('bs=>bs.map(b=>b.dataset.example)') == featured
    assert p.locator('#demoTabs [aria-pressed=true]').get_attribute('data-example')=='monkey-king'
    assert p.locator('.demoCaption strong').last.inner_text()=='DAG'
    p.locator('#instance').scroll_into_view_if_needed()
    def choose(arm):
        p.locator(f'#example [data-compare="{arm}"]').click()
        assert p.locator('#example [data-compare][aria-pressed=true]').get_attribute('data-compare')==arm
        assert p.locator('#example .demoArt').evaluate_all('bs=>bs.map(b=>b.dataset.arm)')==[arm,'dag']
    def notes(record,selected):
        p.locator('.demoNotes summary').click()
        assert p.locator('.demoNotes .textPrompt p').text_content()==record['brief']
        assert p.locator('.demoNotes .picks img').count()==5
        p.wait_for_function('Array.from(document.querySelectorAll(".demoNotes img")).every(img=>img.naturalWidth>0)')
        source(p,'.demoNotes .winner img',record['proposals'][selected-1])
        p.locator('.demoNotes summary').click()
    for ident in featured:
        p.locator(f'[data-example="{ident}"]').click()
        assert p.locator(f'[data-example="{ident}"]').get_attribute('aria-pressed')=='true'
        if ident in {t['id'] for t in tasks}:
            # Featured pilot projects use the normal pilot viewer, tested below.
            assert p.locator('.demoAction button').get_attribute('data-case') == ident
            continue
        data=p.evaluate('k=>STUDIO[k]',ident)
        source(p,'.demoAction a',data['outputs']['dag'],'href')
        notes(data,data['pick'])
        for arm in ('diffusion','gad','reference','llm'):
            choose(arm)
            views=data.get('turnarounds',{})
            if arm in views:
                for i in range(3):
                    p.locator(f'.demoAngles [data-angle="{i}"]').click()
                    p.wait_for_function('''i=>[...document.querySelectorAll(".demoTriple")].filter(img=>
                      img.naturalWidth && getComputedStyle(img).objectPosition===i*50+"% 50%").length===2''',arg=i)
                for m in (arm,'dag'):
                    source(p,f'.demoArt[data-arm="{m}"] img',views[m])
            else:
                assert not p.locator('.demoAngles').is_visible()
                file=data['proposals'][data['pick']-1] if arm=='reference' else data['outputs'][arm]
                art=p.locator(f'.demoArt[data-arm="{arm}"]')
                if arm=='llm':
                    media=art.locator('img,video')
                    source(p,f'.demoArt[data-arm="{arm}"] :is(img,video)',data['covers'][arm],
                           'poster' if media.evaluate('e=>e.tagName==="VIDEO"') else 'src')
                elif file.endswith('.mp4'):
                    assert art.locator('video').get_attribute('data-film')==file
                else:
                    source(p,f'.demoArt[data-arm="{arm}"] img',file)
    for t in tasks:
        ident=t['id']
        p.select_option('#exampleList',ident)
        assert p.locator('#example h3').inner_text()==t['title']
        notes(t,t['choice']['selected'])
        for method in ('diffusion','gad','reference','llm'):
            choose(method)
            if method=='reference':
                source(p,'.codePair [data-arm=reference] img',t['proposals'][t['choice']['selected']-1])
            elif method!='llm':
                file=t['media'][method]
                if file.endswith('.mp4'):
                    # data-film holds the source path until playback resolves the URL.
                    assert p.locator(f'.codePair [data-arm="{method}"] video').get_attribute('data-film') == file
                else:
                    source(p,f'.codePair [data-arm="{method}"] img',file)
        if t['domain']=='Slides':
            for number in (1,2,3):
                p.locator(f'[data-pair="{number}"]').click()
                for method in ('dag','llm'):
                    source(p,f'.codePair [data-arm="{method}"] img',f'{method}/{ident}/{number}.svg')
        else:
            for method in ('dag','llm'):
                source(p,f'.codePair [data-arm="{method}"] img',cover(t, method))
        p.wait_for_function('Array.from(document.querySelectorAll("#example img")).every(img=>img.naturalWidth>0)')
        if ident=='canopy':
            p.locator('.demoNotes summary').click()
            p.locator('#example .winner').click()
            p.locator('.close').click()
            p.locator('#example .codePair [data-arm="dag"]').click()
            assert p.locator('[data-method="dag"]').get_attribute('aria-pressed')=='true'
            source(p, '#slide', 'dag/canopy/3.svg')
            p.locator('[data-method="llm"]').click()
            source(p, '#slide', 'llm/canopy/3.svg')
            p.locator('.close').click()
    p.locator('[data-example="monkey-king"]').click()
    p.locator('.demoAngles [data-angle="1"]').click()
    p.locator('#langToggle').click()
    assert p.locator('#example h3').inner_text()=='孙悟空 · 美猴王'
    assert p.locator('.demoCaption strong').last.inner_text()=='DAG'
    assert p.locator('.demoAngles [aria-pressed=true]').inner_text()=='侧面'
    p.locator('#langToggle').click()


def check_studio(p):
    cases=p.evaluate('window.STUDIO')
    assert len(cases)==48
    for name,data in cases.items():
        assert set(data['outputs']) == {'dag','llm','diffusion','gad'}, name
        if data.get('field'):
            assert set(data['programs']) == {'dag','llm'}, name
            for path in data['programs'].values():
                assert (ROOT / urlparse(path).path).is_file(), path
                if packed:
                    assert p.evaluate('path=>asset(path).startsWith("blob:")', path), path
        p.evaluate('id=>openStudio(id)',name)
        assert p.locator('#inside [data-view]').count()==len(data['outputs'])
        assert p.locator('#inside .picks img').count()==len(data['proposals'])
        if data['pick']:
            source(p,'#inside .picks .winner img',data['proposals'][data['pick']-1])
        for arm in ('dag','llm','diffusion','gad'):
            if arm not in data['outputs']: continue
            if arm!='dag':
                p.locator(f'#inside [data-view="{arm}"]').click()
            path=data['outputs'][arm]
            if '.html' in path:
                p.wait_for_function("document.activeElement.tagName==='IFRAME'")
                f=p.locator('#inside iframe').element_handle().content_frame()
                if data.get('domain')=='Web':
                    f.locator('button').first.wait_for(state='attached')
                else:
                    f.locator('canvas').first.wait_for()
                assert f.evaluate('document.body.scrollWidth<=innerWidth+1')
                for key in ('ArrowLeft','ArrowRight'):
                    p.keyboard.press(key)
            else:
                source(p,'#inside .present > *',path)
                if path.endswith('.mp4'):
                    p.wait_for_function('document.querySelector("#inside .present video").currentTime>0')
                else:
                    p.locator('#inside .present img').evaluate('img=>img.decode()')
            if 'edits' in data:
                p.locator('[data-state="after"]').click()
                edit_path=data['edits'][arm]
                if '.html' in edit_path:
                    f=p.locator('#inside iframe').element_handle().content_frame()
                    f.locator('canvas').first.wait_for()
                elif edit_path.endswith('.mp4'):
                    source(p,'#inside .present video',edit_path)
                else:
                    source(p,'#inside .present img',edit_path)
                    p.locator('#inside .present img').evaluate('img=>img.decode()')
                p.locator('[data-state="before"]').click()
        p.locator('.close').click()
    assert not p.locator('#pavo,#editScene,#plumage,#prints').count()
    assert p.locator('#galleryWall .wallCard').count() >= 48
    assert not p.locator('#galleryWall [data-studio="reef"], #heroBackdrop [data-studio="reef"]').count()


def check_gallery(p):
    for selector in ('.galleryLink', '.galleryBrowse'):
        assert p.locator(selector).get_attribute('href') == 'gallery.html'
    expected = set(p.evaluate('Object.keys(STUDIO)')) | {t['id'] for t in tasks}
    p.locator('.galleryLink').click()
    p.wait_for_selector('#projectGrid a')
    cards = p.locator('#projectGrid a')
    assert cards.count() == len(expected)
    assert set(cards.evaluate_all('els=>els.map(a=>a.hash.slice(1))')) == expected
    p.locator('#projectGrid img').evaluate_all(
        'els=>Promise.all(els.map(img=>{img.loading="eager";return img.decode()}))')
    for width in (1440, 768, 390, 320):
        p.set_viewport_size({'width': width, 'height': 850})
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
    p.locator('#langToggle').click()
    assert p.locator('#wordmark').inner_text() == '画廊'
    assert p.locator('#featureSteps button').count() == 4
    for i,ident in enumerate(('orrery-steps','column-wheel','laguna-run','reef')):
        p.locator('#featureSteps button').nth(i).click()
        assert p.locator('#launch').get_attribute('href').endswith('#'+ident)
    p.locator('#featureSteps button').first.click()
    p.click('#showFilm')
    p.wait_for_function('document.querySelector("#screening video").currentTime>0')
    p.keyboard.press('Escape')
    p.wait_for_function('document.querySelector("#screening video").paused')
    p.click('#launch')
    p.wait_for_selector('#inspector[open] iframe')
    assert p.url.endswith('#orrery-steps')
    p.click('.close')
    p.wait_for_function('!location.hash')
    p.click('[data-mode="llm"]')
    assert cards.first.locator('img').get_attribute('src').endswith('-llm.webp')
    p.click('[data-mode="dag"]')
    p.locator('#categoryMenu').select_option('3D')
    p.locator('#query').fill('键盘')
    assert cards.count() == 1
    cards.first.click()
    p.wait_for_selector('#inspector[open] iframe')
    assert p.url.endswith('#modular-keyboard')
    assert p.locator('.methodStrip button').count()==4
    assert not p.locator('.methodStrip :is(video,img)').count()
    p.locator('[data-view="diffusion"]').click()
    p.locator('.present img').evaluate('img=>img.decode()')
    p.go_back()
    p.wait_for_selector('#inspector', state='hidden')
    assert cards.count() == 1
    p.locator('#query').fill('no-such-project')
    p.locator('#noResults button').click()
    assert cards.count() == len(expected)
    p.set_viewport_size({'width': 1440, 'height': 900})
    p.locator('[data-category="Slides"]').click()
    cards.first.click()
    p.locator('[data-slide="2"]').click()
    p.locator('#slide').evaluate('img=>img.decode()')
    p.locator('.close').click()
    p.wait_for_function('!location.hash')
    for ident in ['leaf-portrait','princeton-portrait','monkey-king']:
        p.goto((ROOT / 'gallery.html').as_uri()+'#'+ident)
        p.click('#seeViews')
        assert p.locator('#inside [data-view="dag"]').inner_text() == 'DAG'
        assert p.locator('.viewSheets img').count() == 2
        p.locator('.viewSheets img').evaluate_all('els=>Promise.all(els.map(img=>img.decode()))')
        p.click('[data-view="llm"]')
        p.click('#seeViews')
        assert p.locator('.viewSheets img').count() == 1
        p.locator('.viewSheets img').evaluate('img=>img.decode()')
        p.click('.close')
        p.wait_for_function('!location.hash')
    p.goto((ROOT / 'gallery.html').as_uri()+'#monument')
    p.wait_for_selector('#inspector[open] iframe')
    p.locator('.close').click()
    p.wait_for_function('!location.hash')
    links(p)


def check_program(p, task, method):
    root = f"{method}/{task['id']}"
    if task['domain'] == 'Slides':
        for i in range(1, 4):
            p.locator(f'[data-slide="{i}"]').click()
            source(p, '#slide', f'{root}/{i}.svg')
            p.wait_for_function('document.getElementById("slide").naturalWidth>0')
        with p.expect_download() as download:
            p.locator('#inside a[download]').click()
        assert download.value.path().read_bytes() == (ROOT / root / 'slides.pptx').read_bytes()
    else:
        source(p, '#inside iframe', 'studio/bounce.html' if root=='dag/gum' else f'{root}/index.html')
        p.frame_locator('#inside iframe').locator('body').wait_for(state='attached')


def check_edits(p):
    p.locator('#edits').scroll_into_view_if_needed()
    p.wait_for_function('[...document.querySelectorAll(".wipeQuad img")].every(i=>i.naturalWidth>0)')
    quad = p.locator('#wipeQuad')
    arms = ['dag', 'llm', 'diffusion', 'gad']
    assert quad.locator('.wipeCell').evaluate_all('els=>els.map(e=>e.dataset.arm)') == arms
    assert quad.locator('.wipeCell[data-ours] .oursTag').inner_text() == 'OURS'
    assert p.locator('#ink').evaluate('e=>getComputedStyle(e).getPropertyValue("--x").trim()') == '50%'
    assert p.locator('.wipeQuad').evaluate('e=>getComputedStyle(e).gridTemplateColumns.split(" ").length') == 4
    assert p.locator('.wipeQuad').evaluate('e=>getComputedStyle(e).columnGap') == '14px'
    assert p.locator('#editTabs [data-etab]').count() == 7
    assert p.locator('#editPrompts').text_content().strip()
    for m in arms:
        base = f'studio/field/night-market-drawers/{m}'
        sel = f'.wipeCell[data-arm="{m}"]'
        for where, suffix in (('.wipe img:first-child', ''), ('.wipe .after', '-bun'),
                              ('.loupeLayer:not(.loupeAfter) img', ''), ('.loupeAfter img', '-bun')):
            source(p, sel + ' ' + where, base + suffix + '.webp')
        assert 'drift' in p.locator(f'{sel} .drift').inner_text()
    assert p.locator('#checkpoints button').all_inner_texts() == ['Sign', 'Lanterns', 'Stalls']
    assert p.locator('#checkpoints [aria-pressed=true]').inner_text() == 'Sign'
    quad.scroll_into_view_if_needed()
    # 0.0px alignment: four prints and four coaxial loupes share tops, bottoms and widths
    for selector in ('.wipeQuad .wipe', '.wipeQuad .loupe'):
        boxes = p.locator(selector).evaluate_all('els=>els.map(e=>{const r=e.getBoundingClientRect();return [r.top,r.bottom,r.width]})')
        assert len(boxes) == 4
        assert all(max(abs(b[i] - boxes[0][i]) for b in boxes) < .01 for i in range(3)), (selector, boxes)
    assert quad.evaluate('e=>e.clientWidth===e.parentElement.clientWidth')

    def wipe_state():
        return p.evaluate('''()=>({
            x:document.getElementById('ink').style.getPropertyValue('--x'),
            slider:+document.getElementById('reveal').value,
            clips:[...document.querySelectorAll('.wipe .after,.loupeAfter')].map(e=>getComputedStyle(e).clipPath),
            lines:[...document.querySelectorAll('.wipe .handle,.loupeSplit')].map(e=>{
                const cell=e.closest('.wipeCell').getBoundingClientRect();
                return +(e.getBoundingClientRect().left-cell.left).toFixed(2);
            })
        })''')

    # one --x drives 4 posters, 4 loupes, 8 wipe lines
    for value in ('25', '75', '50'):
        p.locator('#reveal').fill(value)
        s = wipe_state()
        assert s['x'] == value + '%' and s['slider'] == int(value), s
        assert len(s['clips']) == 8 and len(s['lines']) == 8
        assert len(set(s['clips'])) == 1 and max(s['lines']) - min(s['lines']) < .01, s
    # dragging any divider / handle moves all four prints and four loupes together
    handle = quad.locator('.wipeCell[data-arm="llm"] .handle').bounding_box()
    y = handle['y'] + handle['height'] / 2
    p.mouse.move(handle['x'], y)
    p.mouse.down()
    p.mouse.move(handle['x'] + 55, y, steps=6)
    p.mouse.up()
    s = wipe_state()
    assert s['x'] != '50%' and s['slider'] == round(float(s['x'][:-1])), s
    assert len(set(s['clips'])) == 1 and max(s['lines']) - min(s['lines']) < .01, s
    # ▷ Sweep: automatic 10%↔90% scan, stopped by another click or a manual drag
    p.locator('#sweep').click()
    assert p.locator('#sweep').get_attribute('aria-pressed') == 'true'
    p.wait_for_function("document.getElementById('ink').style.getPropertyValue('--x')!=='50%'")
    p.locator('#sweep').click()
    assert p.locator('#sweep').get_attribute('aria-pressed') == 'false'
    stopped = wipe_state()['x']
    p.wait_for_timeout(120)
    assert wipe_state()['x'] == stopped
    p.locator('#sweep').click()
    p.locator('#reveal').fill('50')
    assert p.locator('#sweep').get_attribute('aria-pressed') == 'false'
    assert wipe_state()['x'] == '50%'

    def aim_state():
        return p.evaluate('''()=>({
            uv:[...document.querySelectorAll('.wipeCell')].map(c=>[c.style.getPropertyValue('--u'),c.style.getPropertyValue('--v')].join(',')),
            zoom:[...document.querySelectorAll('.loupeLayer')].map(e=>getComputedStyle(e.firstElementChild).transform),
        })''')

    # three curated checkpoints drive each print's own viewfinder & loupe; hovering does NOT drift aim
    first = aim_state()
    assert len(first['zoom']) == 8 and len(first['uv']) == 4
    for i in range(3):
        p.locator(f'#checkpoints [data-point="{i}"]').click()
        assert p.locator(f'#checkpoints [data-point="{i}"]').get_attribute('aria-pressed') == 'true'
        assert p.locator('#checkpoints [aria-pressed=true]').count() == 1
        s = aim_state()
        if i:
            assert s['uv'] != first['uv'], s
    p.locator('#checkpoints [data-point="0"]').click()
    before_hover = aim_state()
    poster = quad.locator('.wipeCell[data-arm="gad"] .wipe').bounding_box()
    p.mouse.move(poster['x'] + poster['width'] * .78, poster['y'] + poster['height'] * .30)
    assert aim_state()['uv'] == before_hover['uv']

    for i in range(1,4):
        p.locator(f'#editTabs [data-etab="{i}"]').click()
        assert quad.locator('.wipeCell').count() == 4
        quad.locator('img').evaluate_all('els=>Promise.all(els.map(e=>{e.loading="eager";return e.decode()}))')
    for i, name in enumerate(('bh','brocade','tank'),4):
        p.locator(f'#editTabs [data-etab="{i}"]').click()
        videos = p.locator('#videoQuad video')
        assert videos.count() == 8
        for m in arms:
            prefix = 'diff' if m == 'diffusion' else m
            for phase in ['before','after']:
                source(p, f'#videoQuad video[data-arm="{m}"][data-phase="{phase}"]',
                       f'studio/ext/media/{prefix}-ve-{name}-{phase}.mp4')
        p.locator('#videoQuad').scroll_into_view_if_needed()
        p.wait_for_function('Array.from(document.querySelectorAll("#videoQuad video")).every(v=>v.readyState>=2)')
        p.locator('#seek').fill('2.5')
        p.wait_for_function('Array.from(document.querySelectorAll("#videoQuad video")).every(v=>v.paused&&Math.abs(v.currentTime-2.5)<.05)')
        p.locator('#both').click()
        p.wait_for_function('Array.from(document.querySelectorAll("#videoQuad video")).every(v=>!v.paused)')
    p.locator('#editTabs [data-etab="0"]').click()


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    p = browser.new_page(viewport={'width': 1440, 'height': 990}, offline=True, reduced_motion='no-preference')
    p.on('pageerror', lambda e: errors.append(e.stack or str(e)))
    p.on('request', lambda r: errors.append('remote ' + r.url) if r.url.startswith('http') else None)
    p.on('requestfailed', lambda r: errors.append(r.url) if 'ABORTED' not in r.failure else None)
    packed = '--packed' in sys.argv
    p.goto(((ROOT.parent / 'DAG-Research-Blog.html') if packed else (ROOT / 'index.html')).as_uri())
    p.set_default_timeout(30000)
    assert p.locator('#galleryWall .wallCard').count() >= 20
    assert p.locator('#references .refList li').count() >= 10
    assert p.locator('#matrix td').count() == 32
    assert not p.locator('#heroStats,#status,.meters,#bill').count()
    text = p.locator('body').inner_text()
    assert not any(label in text for label in ('¥', '56 / 56', '70 / 70', '6 Domains · 14 Cases'))
    if not packed and '--no-preview' not in sys.argv:
        p.screenshot(path=ROOT / 'archive' / 'preview.png')
    links(p)
    sources = p.evaluate('window.REVEAL_SOURCES')
    assert sources
    for path, code in sources.items():
        assert (ROOT / path).read_text() == code, path
    check_story(p)
    check_figure(p)
    check_examples(p)
    p.locator('#matrixSwitch button').last.click()
    assert 'Static render' in p.locator('#matrix').inner_text()
    p.locator('#matrixSwitch button').first.click()
    for task in tasks:
        ident = task['id']
        p.evaluate('id=>inspect(id,"dag")', ident)
        for method in ('dag', 'llm', 'diffusion', 'gad'):
            tab = p.locator(f'[data-method="{method}"]')
            if method != 'dag':
                tab.click()
            assert tab.get_attribute('aria-pressed') == 'true'
            assert p.locator('#inside .briefBox > p').text_content() == task['brief']
            if method in ('llm', 'dag'):
                check_program(p, task, method)
            else:
                source(p, '#inside .present > *', task['media'][method])
            if method == 'dag':
                assert p.locator('#inside .picks img').count() == 5
                assert p.locator('#inside .selection li').all_text_contents() == task['choice']['reasons']
            if method in task.get('reviews', {}):
                assert not p.locator('#inside .review').is_visible()
                assert p.locator('#inside .review').text_content() == task['reviews'][method]
            links(p)
        p.locator('.close').click()
    check_edits(p)
    check_studio(p)
    demos=p.evaluate('Object.values(STUDIO).map(d=>Object.keys(d.outputs).length)')
    for size in [(1920, 1080), (1280, 800), (1024, 768), (768, 1024), (390, 844)]:
        p.set_viewport_size({'width': size[0], 'height': size[1]})
        assert p.evaluate('document.documentElement.scrollWidth<=window.innerWidth'), size
        assert p.locator('.bylineNote').evaluate('e=>e.offsetHeight<=42&&getComputedStyle(e).display==="block"')
        assert p.locator('.codePair button').evaluate_all('els=>els.length===2 && els[0].offsetTop===els[1].offsetTop'), size
        # The seven featured cases wrap to four plus three on phones.
        rows = p.locator('#demoTabs button').evaluate_all('els=>els.map(e=>e.offsetTop)')
        assert [rows.count(top) for top in sorted(set(rows))] == ([4,3] if size[0]<=600 else [7]), size
    if not packed:
        check_gallery(p)
    browser.close()
assert not errors, errors
print('Blog checks passed:', 'packed' if packed else 'directory', f'· {len(tasks)+len(demos)} cases · {len(tasks)*4+sum(demos)} tabs · 5 viewports')
