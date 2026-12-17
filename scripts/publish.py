"""Make offline previews, verify provenance and publish a file://-safe data bundle."""
import argparse
import hashlib
import io
import json
from pathlib import Path

from PIL import Image, ImageOps
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
read = lambda name: json.loads((ROOT / name).read_text())
digest = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
protocol = read('archive/cases.json')
followup = read('archive/extension.json')
added = {t['id'] for t in followup['tasks']}
tasks = protocol['tasks'] + followup['tasks']

def capture():
    overview = Image.new('RGB',(1200, ((len(tasks)+2)//3)*224),'#edece6')
    sheets = Image.new('RGB',(1200,5*226),'#eee')
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        ctx=browser.new_context(viewport={'width':1280,'height':720},offline=True)
        for i,t in enumerate(tasks):
            folder=ROOT/'llm'/t['id']
            page=ctx.new_page()
            errors=[]
            page.on('pageerror',lambda exc: errors.append(str(exc)))
            page.on('request',lambda req: errors.append(req.url) if req.url.startswith('http') else None)
            is_slide=t['domain']=='Slides'
            for j in range(3 if is_slide else 1):
                name=f'{j+1}.svg' if is_slide else 'index.html'
                page.goto((folder/name).as_uri())
                page.evaluate('document.fonts.ready')
                page.wait_for_timeout(150 if is_slide else 850)
                assert not errors, (name,errors)
                if is_slide:
                    assert page.evaluate('''()=>[...document.querySelectorAll('text')].every(t=>{
                      let b=t.getBBox(); return b.x>=0 && b.x+b.width<=1280 && b.y>=0 && b.y+b.height<=720
                    })'''), t['id']
                im=Image.open(io.BytesIO(page.screenshot())).convert('RGB')
                if j==0:
                    output=folder/'preview.png'
                    if not output.exists() and t['id'] not in added:
                        im.save(output)
                if is_slide:
                    sheets.paste(im.resize((396,223)),(j*400,(i-4)*226))
            page.close()
            source=folder/('before.png' if i<2 else 'preview.png')
            with Image.open(source) as img:
                pic=img.convert('RGB')
                pic.thumbnail((1280,1350),Image.Resampling.LANCZOS)
                if t['id'] not in added:
                    pic.save(folder/'cover.webp',quality=89)
                overview.paste(ImageOps.fit(pic,(396,220)),((i%3)*400,(i//3)*224))
            if i<2:
                with Image.open(folder/'after.png') as img:
                    img.thumbnail((1280,1350),Image.Resampling.LANCZOS)
                    img.save(folder/'edited.webp',quality=89)
        browser.close()
    overview.save(ROOT/'archive/atlas.jpg',quality=90)
    sheets.save(ROOT/'archive/slides.jpg',quality=90)

def publish():
    queue=read('archive/queue.json')
    queue['jobs'] += read('archive/extension-queue.json')['jobs'] + read('archive/koi-queue.json')['jobs']
    records, held, held_list = {}, {}, []
    for prefix in ('','extension-','koi-'):
        ledger=read('h3/'+prefix+'ledger.json')
        if ledger['queue_sha256']!=digest(ROOT/'archive'/(prefix+'queue.json')):
            raise ValueError('Ledger does not match queue')
        assert records.keys().isdisjoint(ledger['attempts'])
        records.update(ledger['attempts'])
        held.update(ledger.get('held',{}))
        held_list.extend(ledger.get('held_list',[]))
    checks=read('archive/extension-checks.json')
    baseline=read('archive/baseline-checks.json')
    assert len({t['id'] for t in tasks})==len(tasks)
    def valid(key):
        entry=records.get(key)
        if not entry or entry['status']!='complete':
            return False
        if digest(ROOT/key)!=entry['sha256']:
            raise ValueError(f'Invalid file: {key}')
        return True
    if not valid("h3/bloom/01.png"):
        raise ValueError("This edition requires the verified first still and private ledger. Read the published archive/results.json in offline copies.")
    single=ROOT/'archive/single/bloom'
    probe=dict(reference_sha256=digest(ROOT/'h3/bloom/01.png'),
               program_sha256=digest(single/'index.html'),pool_size=1,scored=False,
               checks=read(single/'notes.json')['checks'])
    for t in tasks:
        ident=t['id']
        t['round']='follow-up' if ident in added else 'pilot'
        base=ROOT/'llm'/ident
        deck=t['domain']=='Slides'
        doc=base/('slides.pptx' if deck else 'index.html')
        notes=read(base/'notes.json')
        if deck:
            assert len(notes['checks'])==3
            t['texts']=sum(r['texts'] for r in notes['checks'])
            t['vectors']=sum(r['vectors'] for r in notes['checks'])
        else:
            assert (base/'checks.py').exists()
        assert (base/'preview.png').exists()
        t['program_sha256']=digest(doc)
        if ident=='bloom':
            t['edit_ms']=notes['evidence']['median_click_redraw_ms']
            t['pixel_check']=notes['evidence']['rgb_comparison']
        if ident=='phase':
            t['edit_ms']=notes['checks']['edits']['median_edit_render_ms']
            t['gravity']=notes['checks']['physics']
        if ident=='gum':
            run=read('dag/gum/demo.json')
            assert digest(ROOT/'dag/gum/index.html')==run['source_sha256']
            assert digest(ROOT/'dag/gum/run.mp4')==run['video_sha256']
            assert run['trace'][-1][1:3]==['clear',5]
        if ident=='koi':
            t['color_probe']=read('archive/koi-edit.json')
            for arm,stats in t['color_probe']['methods'].items():
                for side in ('before','after'):
                    path=(ROOT/arm/'koi'/(side+'.png') if arm in ('dag','llm') else
                          ROOT/'h3/koi'/(('edit_' if side=='after' else '')+arm+'.png'))
                    assert digest(path)==stats[side+'_sha256']
        t['proposals']=[]
        t['media']={}
        t['meters']=[]
        t['prompts']=[]
        for j in queue['jobs']:
            key=j['output']
            if j['case']!=ident:
                continue
            complete=valid(key)
            assert complete, key
            t['prompts'].append(dict(group=j['group'], name=Path(key).stem, prompt=j['prompt'],
                status='Received' if complete else 'Unresolved' if key in records else 'Planned'))
            if key not in records:
                continue
            if key in held:
                t['meters'].append(dict(output=key+' · timeout, billing unknown',seconds=None,
                                        cny=None,tokens=None,reserve=held[key]['reserve_micro_cny']/1e6))
            for hitem in held_list:
                if hitem.get('output')==key:
                    t['meters'].append(dict(output=key+' · timeout, billing unknown',seconds=None,
                                            cny=None,tokens=None,reserve=hitem['reserve_micro_cny']/1e6))
            r=records[key]
            if j['guide']:
                assert r['guide_sha256']==digest(ROOT/j['guide']), j['guide']
                j['guide_sha256']=r['guide_sha256']
                t['prompts'][-1].update(guide=j['guide'],guide_sha256=r['guide_sha256'])
            t['meters'].append(dict(output=key+('' if complete else ' · unresolved'),
                seconds=r['completed_utc']-r['started_utc'] if complete else None,
                cny=r['usage_estimate_micro_cny']/1e6 if 'usage_estimate_micro_cny' in r else None,
                tokens=r.get('usage',{}).get('total_tokens'),usage=r.get('usage'),
                reserve=r['reserve_micro_cny']/1e6,sha256=r.get('sha256')))
            if not complete:
                continue
            if j['group']=='dag':
                t['proposals'].append(j['output'])
            else:
                t['media'][j['group']]=j['output']
        verdict=ROOT/'dag'/ident/'selection.json'
        if verdict.exists():
            answer=read(verdict)
            assert len(t['proposals'])==5 and answer['selected'] in range(1,6)
            assert len(answer['reasons'])==5 and all(answer['reasons'])
            assert digest(ROOT/t['proposals'][answer['selected']-1])==answer['sha256']
            t['choice']=answer
        # Producing five pictures or a program is not an evaluation.
        if ident in added:
            for arm in ('llm','dag'):
                folder = ROOT/arm/ident
                rec = checks[arm+'/'+ident]
                assert rec['passed'] and rec['sha256']==digest(folder/'index.html')
                for field,name in [('preview','preview.png'),('cover','cover.webp'),('checks','checks.py')]:
                    assert rec[field+'_sha256']==digest(folder/name), (folder,name)
            receipt=checks['llm/'+ident]
        else:
            receipt=baseline[ident]
        if receipt['sha256']!=t['program_sha256'] or not receipt['passed']:
            raise ValueError(f'Re-run baseline checks for {ident}')
        t['results']={'llm':'full'}
        for method in ['dag','diffusion','gad']:
            audit=ROOT/'archive/reviews'/ident/f'{method}.json'
            if not audit.exists():
                continue
            entry=read(audit)
            if method=='dag':
                assert t.get('choice')
                product=ROOT/'dag'/ident/doc.name
                assert product.is_file() and (product.parent/'notes.json').is_file()
                if deck:
                    assert all((product.parent/f'{i}.svg').is_file() for i in range(1,4))
            else:
                product=ROOT/t['media'][method]
            assert entry['sha256']==digest(product) and entry['evidence'].strip()
            assert entry['rating'] in ['full','partial','unsupported']
            t['results'][method]=entry['rating']
            t.setdefault('reviews',{})[method]=entry['evidence']
        assert len(t['results'])==4 and len(t['proposals'])==5 and t.get('choice'), ident
    all_attempts=list(records.values())+list(held.values())+list(held_list)
    data=dict(tasks=tasks,attempts=len(all_attempts),single_reference=probe,
              figure=read('figure/log.json'), transfer=read('archive/transfer/log.json'),
              instructions={k:protocol[k] for k in ('llm_brief','judge_brief','realizer_brief')},
              followup={k:v for k,v in followup.items() if k!='tasks'},
              proposals=sum(len(t['proposals']) for t in tasks),
              reviewed=sum(len(t['results']) for t in tasks),
              reserved=sum(r['reserve_micro_cny'] for r in all_attempts)/1e6,
              costs=sum(r.get('usage_estimate_micro_cny',0) for r in records.values())/1e6,
              metered=sum('usage_estimate_micro_cny' in r for r in records.values()),
              selection=read('archive/study/selection.json'),probe=read('archive/study/probe.json'))
    data['unresolved_holds']=sum(r['reserve_micro_cny'] for r in all_attempts if r['status']!='complete')/1e6
    assert data['costs']+data['unresolved_holds']<=50
    for key in records:
        if not key.endswith('.png'):
            continue
        webp=(ROOT/'web'/key).with_suffix('.webp')
        webp.parent.mkdir(parents=True,exist_ok=True)
        if not webp.exists() or webp.stat().st_mtime<(ROOT/key).stat().st_mtime:
            with Image.open(ROOT/key) as im:
                im.convert('RGB').save(webp,quality=89,method=4)
    bib=(ROOT/'index.html').read_text().split('<pre id="bib">')[1].split('</pre>')[0]
    (ROOT/'DAG.bib').write_text(bib+'\n')
    (ROOT/'archive/results.json').write_text(json.dumps(data,indent=2,ensure_ascii=False))
    (ROOT/'site/data.js').write_text('window.PILOT = '+json.dumps(data,ensure_ascii=False)+';\n')
    print(f"{data['reviewed']}/{4*len(tasks)} reviewed; {data['proposals']}/{5*len(tasks)} H3 proposals.")
    print('Estimated usage',data['costs'],'unresolved holds',data['unresolved_holds'])

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--capture',action='store_true',help='Regenerate baseline previews.')
    if parser.parse_args().capture:
        capture()
    publish()
