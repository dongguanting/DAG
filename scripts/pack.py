"""Bundle an offline reading copy and a self-contained reproduction directory."""
import base64
import json
import mimetypes
import re
import zipfile
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent
TOP=set("""index.html gallery.html DAG.bib README.md README.zh-CN.md
site/gallery.css site/gallery.js site/viewer.js site/i18n.js site/paper.js site/story.js site/trials.js site/paper.css site/reveal.js site/reveal-data.js site/data.js
web/authors/guanting.webp web/authors/leheng.webp web/authors/wei.webp web/authors/yuyang.webp
archive/results.json archive/cases.json archive/queue.json archive/H3.md
archive/extension.json archive/extension-queue.json archive/extension-checks.json
archive/koi-queue.json archive/koi-edit.json archive/extension-pairs.jpg archive/extension-stills.jpg
archive/pair-order.json archive/editorial.json archive/baseline-checks.json archive/atlas.jpg archive/slides.jpg archive/preview.png
scripts/h3.py scripts/test_h3.py scripts/slides.py scripts/publish.py scripts/verify.py
scripts/extend.py scripts/verify_extension.py scripts/koi_probe.py scripts/demo_media.py
scripts/check_blog.py scripts/pack.py scripts/dag_audit.py""".split())
data=json.loads((ROOT/'archive/results.json').read_text())
files=set(TOP)
# Include the public recipe runners, never local credentials or generated runs.
for pattern in ('*.py','README.md','requirements.txt','setup.sh','.env.example',
                'prompts/*.txt','examples/*.py','examples/recipes/*.json'):
    files.update(str(p.relative_to(ROOT)) for p in (ROOT/'dag_pipeline').glob(pattern))
files.update(str(p.relative_to(ROOT)) for p in (ROOT/'web/bg').glob('*')
             if p.suffix in {'.mp4','.jpg'})
files.update(str(p.relative_to(ROOT)) for p in (ROOT/'gallery-assets').rglob("*")
             if p.suffix in {'.woff2','.txt','.mp4','.webp'})
files.update('studio/'+p.name for p in (ROOT/'studio').iterdir()
             if p.suffix in {'.py','.html','.svg','.webp','.jpg','.mp4','.png','.js','.json'})
for section in ('studio/field','studio/ext'):
    files.update(str(p.relative_to(ROOT)) for p in (ROOT/section).rglob('*')
                 if p.is_file() and p.suffix in {'.html','.css','.js','.svg','.webp','.mp4','.pdf','.txt'})
files.add('archive/studio-queue.json')
files.update('web/'+key[:-4]+'.webp' for t in data['tasks']
             for key in [*t['proposals'],*t['media'].values()] if key.endswith('.png'))
for section in ('figure','archive/transfer'):
    files.update(str(p.relative_to(ROOT)) for p in (ROOT/section).rglob('*')
                 if p.suffix in {'.html','.json','.py','.png','.webp','.jpg','.svg'} and p.is_file())
files.update(str(p.relative_to(ROOT)) for p in (ROOT/'archive/single/bloom').glob('*')
             if p.suffix in {'.html','.json','.py','.png','.webp','.jpg'})
for t in data['tasks']:
    files.update(t['proposals'])
    files.update(t['media'].values())
    for method in ['llm','dag','archive/reviews']:
        folder=ROOT/method/t['id']
        for p in folder.glob('*'):
            if p.suffix in {'.mp4','.png','.svg','.webp','.py','.json','.pptx','.zip','.html','.js','.jpg','.obj','.scad','.md'}:
                files.add(str(p.relative_to(ROOT)))
files.update(str(p.relative_to(ROOT)) for p in (ROOT/'archive/study').glob('*')
             if p.suffix in {'.png','.webp','.json','.py','.js','.svg'})

def read(name):
    path=ROOT/name
    assert path.resolve()==path and ROOT in path.resolve().parents
    raw=path.read_bytes()
    if name.endswith('notes.json'):
        raw=raw.replace(str(ROOT).encode(),b'pilot')
    if path.suffix in {'.md','.json','.js','.html','.py'}:
        assert not re.search(rb'sk-api-[\w-]{18,}',raw),name
    return raw

def in_reader(k):
    if k.startswith(('web/bg/', 'gallery-assets/thumbs/')):
        return True
    if k.startswith(('studio/field/', 'studio/ext/')) and k.endswith('.js'):
        return True
    if k.startswith('studio/'):
        return not k.endswith(('.py','.png','.js','.json','.jpg'))
    if k.startswith('web/authors/') or k=='figure/dag/framework.svg':
        return True
    if k in {'archive/cases.json','archive/queue.json','archive/extension.json','archive/extension-queue.json','archive/editorial.json','README.md','archive/results.json','archive/H3.md'}:
        return True
    if k.startswith('h3/'):
        return True
    if k.startswith(('llm/','dag/')):
        return Path(k).name in {'notes.json','index.html','before.mp4','after.mp4','run.mp4',
            'before.png','after.png','slides.pptx','1.svg','2.svg','3.svg','cover.webp','edited.webp'}
    return False

def reader_payload(k):
    """Keep single-file HTML fast & lightweight by WebP-encoding large H3/poster PNGs while preserving lossless PNGs in the zip."""
    raw = read(k)
    if k.startswith('studio/ext/app/') and k.endswith(('.html','.js')):
        # Blob URLs don't support query strings. Pass the app selector via the fragment.
        raw = raw.replace(b'location.search', b'location.hash.slice(1)')
        if k.endswith('.html'):
            # The three shared players also load scripts dynamically after startup.
            raw = re.sub(rb'\b(sc?)\.src=([^;]+);', rb'\1.src=packedScript(\2);', raw)
    if k.endswith('.png') and (k.startswith('h3/') or Path(k).name in {'before.png', 'after.png'}):
        from PIL import Image
        import io
        with Image.open(io.BytesIO(raw)) as im:
            im = im.convert('RGB')
            out = io.BytesIO()
            im.save(out, format='WEBP', quality=82, method=4)
            return 'image/webp', out.getvalue()
    mime = mimetypes.guess_type(k)[0] or "application/octet-stream"
    if k.endswith('.js'):
        mime = 'text/javascript;charset=utf-8'
    if k.endswith(('.py','.md','.json')):
        mime = 'text/plain;charset=utf-8'
    return mime, raw

def inline(name):
    return '<script>'+read(name).decode().replace('</script','<\\/script')+'</script>'

def package():
    doc=read('index.html').decode()
    # The single-document reader has only the embedded wall. The ZIP contains both pages.
    doc=re.sub(r'<a class="galleryBrowse"[^>]*>[^<]*</a>', '', doc)
    doc=doc.replace('href="gallery.html"', 'href="#cases"')
    doc=re.sub(r'\?v=[\w.-]+(?=")', '', doc)
    doc=doc.replace('<link rel="stylesheet" href="site/paper.css">','<style>'+read('site/paper.css').decode()+'</style>')
    scripts=re.findall(r'<script defer src="([^"]+)"></script>',doc)
    doc=re.sub(r'<script defer src="([^"]+)"></script>','',doc)
    doc=re.sub(r'(href|poster|src)="(?!https?:|data:|#)([^"]+)"',r'data-embed-\1="\2"',doc)
    resources={}
    for k in sorted(files):
        if not in_reader(k):
            continue
        mime, payload_bytes = reader_payload(k)
        resources[k]=(mime,base64.b64encode(payload_bytes).decode('ascii'))
    boot=r"""<script>
    (()=>{const files=RESOURCES,cache=new Map();
    const appRoot="studio/ext/app/";
    const appScripts=Object.keys(files).filter(k=>k.startsWith(appRoot)&&k.endsWith(".js"));
    function bundlePage(key,bytes){
      // Resolve dependencies against the original file tree before creating a blob.
      const base=new URL(key,"https://offline.invalid/");
      let page=new TextDecoder().decode(bytes);
      page=page.replace(/\b(src|href)\s*=\s*(["']?)([^"'\s<>]+\.(?:js|css)(?:\?[^"'\s<>]*)?)\2(?=[\s>])/g,
        (_,attr,q,path)=>attr+'="'+packedAsset(new URL(path,base).pathname.slice(1))+'"');
      if(key.startsWith(appRoot)&&page.includes("packedScript(")){
        const paths=Object.fromEntries(appScripts.map(k=>[k.slice(appRoot.length),packedAsset(k)]));
        const loader='const packedScript=path=>('+JSON.stringify(paths)+')[path.split("?")[0]];';
        page=page.replace("<head>","<head><script>"+loader+"<\/script>");
      }
      return page;
    }
    window.packedAsset=key=>{
      if(key.startsWith("blob:"))return key;
      const query=key.indexOf("?");
      if(query>=0)return packedAsset(key.slice(0,query))+"#"+key.slice(query);
      if(cache.has(key))return cache.get(key);
      if(!Object.hasOwn(files,key))throw Error('Missing reader asset '+key);
      const [mime,data]=files[key];
      // A file: reader and its blob: frames may have distinct opaque origins.
      if(key.endsWith(".js")||key.endsWith(".css"))return "data:"+mime+";base64,"+data;
      const binary=atob(data),buf=new Uint8Array(binary.length);
      for(let i=0;i<binary.length;i++)buf[i]=binary.charCodeAt(i);
      const body=key.endsWith(".html")?bundlePage(key,buf):buf;
      const url=URL.createObjectURL(new Blob([body],{type:mime}));
      cache.set(key,url);delete files[key];return url;
    };
    for(const attr of ['poster','src','href']){
      const tag='data-embed-'+attr;
      for(const el of document.querySelectorAll('['+tag+']')){
        if(el.hasAttribute('download'))el.download=el.getAttribute(tag).split('/').pop();
        el.setAttribute(attr,window.packedAsset(el.getAttribute(tag)));
      }
    }})();
    </script>""".replace("RESOURCES",json.dumps(resources))
    reader=ROOT.parent/'DAG-Research-Blog.html'
    reader.write_text(doc.replace('</body>',boot+''.join(inline(s) for s in scripts)+'</body>'))
    archive=ROOT.parent/'DAG-Pilot.zip'
    with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
        for name in sorted(files):
            z.writestr('pilot/'+name,read(name))
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
    for output in (reader,archive):
        print(output.name,round(output.stat().st_size/1e6,1),'MB')

if __name__=='__main__':
    package()
