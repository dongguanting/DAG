"""Six follow-up cases; keep the original queue and ledger immutable."""
import argparse
import fcntl
import json
import os
import sys

import h3
from h3 import ROOT, check, encoded, sha

LEDGER = "extension-ledger.json"


def plan():
    extra = json.loads((ROOT/'archive'/'extension.json').read_bytes())
    tasks = extra['tasks']
    check([t['id'] for t in tasks] == ['koi','rail','planetary','lens','gum','glider'])
    directions = json.loads((ROOT/'archive'/'cases.json').read_bytes())['directions']
    jobs = []
    for task in tasks:
        check(task['size'] == ('896x1152' if task['domain']=='Image' else '1280x736'))
        for i,direction in enumerate(directions,1):
            jobs.append(h3.job(task,'dag',i,direction))
        jobs.extend(h3.job(task,group) for group in ('diffusion','gad'))
    for job in jobs:
        job['parameters']['response_format'] = 'url'
    check(len({j['output'] for j in jobs}) == len(jobs) == 42)
    return dict(protocol=extra['protocol'], jobs=jobs,
                reserve_micro_cny=sum(j['reserve_micro_cny'] for j in jobs))


def original_cost():
    queue=h3.plan()
    check(encoded(queue)==(ROOT/'archive'/'queue.json').read_bytes())
    state=h3.load_state(queue)
    total=sum(r['reserve_micro_cny'] for r in h3.held_entries(state))
    for j in queue['jobs']:
        record=state['attempts'][j['output']]
        check(record['status']=='complete' and record['sha256']==sha((ROOT/j['output']).read_bytes()))
        value=h3.usage_cost(j,record['usage'])
        check(value==record['usage_estimate_micro_cny']<=j['reserve_micro_cny'])
        total+=value
    return total


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--run', nargs='+', choices=('dag','diffusion','gad'))
    parser.add_argument('--hold-timeout-utc',type=int)
    args=parser.parse_args()
    fd=os.open(ROOT, os.O_RDONLY | os.O_DIRECTORY)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        prior=original_cost()
        queue=plan()
        path=ROOT/'archive'/'extension-queue.json'
        ledger=ROOT/'h3'/LEDGER
        if not path.exists():
            check(not args.run and not ledger.exists())
            h3.save(path,encoded(queue),replace=False)
        check(path.read_bytes()==encoded(queue), 'changed follow-up queue')
        if not ledger.exists():
            check(not args.run, 'initialize offline before running')
            h3.save(ledger, encoded(dict(queue_sha256=sha(encoded(queue)),attempts={})),replace=False)
        state=h3.load_state(queue,LEDGER)
        holds=sum(r['reserve_micro_cny'] for r in h3.held_entries(state))
        if args.hold_timeout_utc is not None:
            check(args.hold_timeout_utc>0 and args.run)
            holds+=sum(r['reserve_micro_cny'] for r in state['attempts'].values() if r['status']=='reserved')
        # Like the base cohort, count verified work at validated usage and keep
        # the full allocation for every outstanding job and every lost response.
        remaining=queue['reserve_micro_cny']
        for j in queue['jobs']:
            r=state['attempts'].get(j['output'])
            if r and r['status']=='complete':
                cost=h3.usage_cost(j,r['usage'])
                check(cost==r['usage_estimate_micro_cny']<=r['reserve_micro_cny']==j['reserve_micro_cny'])
                check(sha((ROOT/j['output']).read_bytes())==r['sha256'])
                remaining-=j['reserve_micro_cny']-cost
        ceiling=prior+holds+remaining
        prior_holds=sum(r['reserve_micro_cny'] for r in h3.held_entries(h3.load_state(h3.plan())))
        check(prior_holds+holds<=15_000_000, 'reconcile outstanding requests across cohorts')
        print(f"Prior meters + holds: {prior/1e6:.6f}; including all follow-up allocations: {ceiling/1e6:.6f} CNY",flush=True)
        check(ceiling<=45_000_000, 'reconcile held charges before continuing')
        for i,group in enumerate(args.run or []):
            h3.run(queue, group, 42, project_file=True, local_cap=True, url_transport=True,
                   ledger_name=LEDGER, prior_cost=prior, timeout_hold=None if i else args.hold_timeout_utc,
                   guide_scale=.75 if group=='gad' else 1)
        h3.report(h3.load_state(queue,LEDGER))
    finally:
        os.close(fd)


if __name__=='__main__':
    try:
        main()
    except h3.Stop as exc:
        sys.exit(f"Stopped: {exc}")
    except Exception as exc:
        sys.exit(f"Stopped: {type(exc).__name__}; check ledger before retrying.")
