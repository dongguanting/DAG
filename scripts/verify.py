"""Serial native-delivery checks. No provider requests or model inference."""
import hashlib
import json
import subprocess
import sys
from pathlib import Path
from time import monotonic
from slides import verify, DATA, ROOT

def run():
    audit=ROOT/'archive'/'baseline-checks.json'
    results={}
    for task in DATA['tasks']:
        start=monotonic()
        folder=ROOT/'llm'/task['id']
        deck=task['domain']=='Slides'
        doc=folder/('slides.pptx' if deck else 'index.html')
        record={'sha256':hashlib.sha256(doc.read_bytes()).hexdigest(),'passed':False}
        results[task['id']]=record
        if deck:
            record['round_trip']=verify(doc.read_bytes())
            record['passed']=True
        else:
            check=subprocess.run([sys.executable,'-B','checks.py'],cwd=folder,capture_output=True,text=True)
            record['stdout']=check.stdout
            if check.returncode:
                record['failure']=check.stderr
            record['passed']=check.returncode==0
        record['check_elapsed_s']=round(monotonic()-start,3)
        audit.write_text(json.dumps(results,indent=2))
        print(task['id'],record['passed'],record['check_elapsed_s'],flush=True)
    if not all(r['passed'] for r in results.values()):
        raise SystemExit('Review failures in baseline-checks.json before publishing.')

if __name__=='__main__':
    run()
