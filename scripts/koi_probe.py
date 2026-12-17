"""Two H3 image edits of the original, verified Countercurrent stills. Offline by default."""
import argparse
import fcntl
import json
import os
import sys

import extend
import h3
from h3 import ROOT, check, encoded, sha

LEDGER = 'koi-ledger.json'
PROMPT = ('Recolor only the vermilion koi to vivid ocean blue (#168AFF), preserving its scale '
          'texture, shading and silhouette. Keep the ivory koi (including any red markings), '
          'water, foam, lettering, date, background and framing unchanged. Do not add text.')


def plan():
    tasks = json.loads((ROOT/'archive'/'extension.json').read_bytes())['tasks']
    task = next(t for t in tasks if t['id']=='koi')
    jobs = []
    for arm in ('diffusion','gad'):
        job = h3.job(task,'gad')
        job.update(group='edit_'+arm, guide=f'h3/koi/{arm}.png',
                   output=f'h3/koi/edit_{arm}.png', prompt=PROMPT)
        job['parameters']['response_format']='url'
        jobs.append(job)
    return dict(protocol='Countercurrent · local color edit', guide='JPEG 85, full frame at 75% scale', jobs=jobs)


def run(args):
    prior = extend.original_cost()
    old = extend.plan()
    check(encoded(old)==(ROOT/'archive'/'extension-queue.json').read_bytes())
    state = h3.load_state(old,extend.LEDGER)
    for j in old['jobs']:
        r = state['attempts'][j['output']]
        check(r['status']=='complete' and r['sha256']==sha((ROOT/j['output']).read_bytes()))
        value = h3.usage_cost(j,r['usage'])
        check(value==r['usage_estimate_micro_cny']<=r['reserve_micro_cny']==j['reserve_micro_cny'])
        prior += value
    def held(s):
        return sum(r['reserve_micro_cny'] for r in h3.held_entries(s))
    prior += held(state)
    queue = plan()
        manifest = ROOT/'archive'/'koi-queue.json'
    ledger = ROOT/'h3'/LEDGER
    if not manifest.exists():
        check(not args.run and not ledger.exists())
        h3.save(manifest,encoded(queue),replace=False)
    check(manifest.read_bytes()==encoded(queue))
    if not ledger.exists():
        check(not args.run)
        h3.save(ledger,encoded(dict(queue_sha256=sha(encoded(queue)),attempts={})),replace=False)
    current = h3.load_state(queue,LEDGER)
    holds = held(current)
    if args.hold_timeout_utc:
        check(args.run and args.hold_timeout_utc>0)
        holds += sum(r['reserve_micro_cny'] for r in current['attempts'].values() if r['status']=='reserved')
    allocation = sum(j['reserve_micro_cny'] for j in queue['jobs'])
    check(prior+holds+allocation<=45_000_000,'cumulative budget exceeded')
    check(held(h3.load_state(h3.plan()))+held(state)+holds+allocation<=15_000_000,'hold guard exceeded')
    print('Prior + holds + two allocations:',(prior+holds+allocation)/1e6,'CNY',flush=True)
    if args.run:
        for i,j in enumerate(queue['jobs']):
            check(state['attempts'][j['guide']]['sha256']==sha((ROOT/j['guide']).read_bytes()))
            h3.run(queue,j['group'],1,project_file=True,local_cap=True,url_transport=True,
                   ledger_name=LEDGER,prior_cost=prior,guide_scale=.75,
                   timeout_hold=args.hold_timeout_utc if not i else None)
    h3.report(h3.load_state(queue,LEDGER))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--run',action='store_true')
    parser.add_argument('--hold-timeout-utc',type=int)
    args=parser.parse_args()
    fd=os.open(ROOT,os.O_RDONLY|os.O_DIRECTORY)
    try:
        fcntl.flock(fd,fcntl.LOCK_EX|fcntl.LOCK_NB)
        run(args)
    except h3.Stop as exc:
        sys.exit(str(exc))
    except Exception as exc:
        sys.exit(f'{type(exc).__name__}: verify the ledger before continuing')
    finally:
        os.close(fd)
