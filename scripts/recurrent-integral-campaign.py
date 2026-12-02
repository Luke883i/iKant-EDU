"""Finite integrated research witness; no production state, provider or admission."""
import argparse
import hashlib
import json
import random
from collections import defaultdict, deque
from pathlib import Path
import subprocess
import sys
import tempfile

NODES = tuple(range(8))
GATES = ('chain', 'direct', 'subset', 'strata', 'calibration', 'binding', 'adequate', 'owner', 'safe', 'cost')

def candidate(s):
    live, revoked = defaultdict(set), set()
    for op, source, node, scope, consent in s['events']:
        if op == 'REVOKE':
            revoked.add(source)
            live.pop(source, None)
        elif scope == 'BOUND' and consent and source not in revoked:
            live[source].add(node)
    seeds = set(s['seeds']) | {n for nodes in live.values() for n in nodes}
    active = set(seeds)
    adj = defaultdict(list)
    for a, b, scope in s['edges']:
        adj[a].append((b, scope))
    work, scans, exhausted = deque(sorted(seeds)), 0, False
    while work and not exhausted:
        for b, scope in adj[work.popleft()]:
            if scans == s['budget']:
                exhausted = True
                break
            scans += 1
            if scope == 'BOUND' and b not in active:
                active.add(b)
                work.append(b)
    if exhausted:
        active = seeds
    unknown = sorted({(a, b) for a, b, scope in s['edges'] if a in active and scope == 'UNKNOWN'})
    # The correction is a typed verdict, not a natural-language truth oracle.
    v = s['revision']
    accepted = (not exhausted and v['safe'] and v['verdict'] == 'PASS'
                and v['binding'] == s['bindings'][v['target']] and v['target'] in active
                and not v['loss'] and v['gain'])
    adaptive = not exhausted and not unknown and (not s['repair_required'] or accepted) and all(s['gates'][k] for k in GATES)
    return {'live': sorted((a, n) for a, ns in live.items() for n in ns),
            'revoked': sorted(revoked), 'active': sorted(active), 'unresolved': exhausted, 'unknown': unknown,
            'revision': accepted, 'adaptive_eligible_model_only': adaptive, 'authority': 0}

def oracle(s):
    # Independent offline replay: all prior revocations are absorbing in this epoch.
    revoked = {e[1] for e in s['events'] if e[0] == 'REVOKE'}
    live = {(source, node) for op, source, node, scope, consent in s['events']
            if op == 'ADD' and source not in revoked and scope == 'BOUND' and consent}
    seeds = set(s['seeds']) | {node for _, node in live}
    matrix = [[i == j for j in NODES] for i in NODES]
    for a, b, scope in s['edges']:
        if scope == 'BOUND':
            matrix[a][b] = True
    for k in NODES:
        for i in NODES:
            for j in NODES:
                matrix[i][j] = matrix[i][j] or (matrix[i][k] and matrix[k][j])
    reached = {j for j in NODES if any(matrix[i][j] for i in seeds)}
    # The candidate inspects each outgoing edge of every reached vertex once.
    needed = sum(a in reached for a, _, _ in s['edges'])
    exhausted = needed > s['budget']
    active = seeds if exhausted else reached
    unknown = sorted({(a, b) for a, b, scope in s['edges'] if scope == 'UNKNOWN' and a in active})
    v = s['revision']
    # Explicit truth table predicates for the modeled repair and admission.
    blocked = [exhausted, not v['safe'], v['verdict'] != 'PASS',
               v['binding'] != s['bindings'][v['target']], v['target'] not in active, v['loss'], not v['gain']]
    repair = sum(blocked) == 0
    admit = not exhausted and len(unknown) == 0 and (not s['repair_required'] or repair) and sum(s['gates'].values()) == 10
    return {'live': sorted(live), 'revoked': sorted(revoked), 'active': sorted(active),
            'unresolved': exhausted, 'unknown': unknown, 'revision': repair, 'adaptive_eligible_model_only': admit, 'authority': 0}

def scenario(rng, i):
    events = [('ADD', rng.randrange(5), rng.randrange(8), rng.choice(('BOUND', 'FOREIGN', 'UNKNOWN')), bool(rng.randrange(2)))
              for _ in range(10)]
    events += [('REVOKE', i % 5, 0, 'BOUND', True), ('ADD', i % 5, (i+1) % 8, 'BOUND', True)]
    edges = [(a, b, rng.choice(('BOUND', 'BOUND', 'FOREIGN', 'UNKNOWN')))
             for a in NODES for b in NODES if a != b and rng.random() < .24]
    seeds = [i % 8]
    # Ensure positive witnesses, negative witnesses, long paths, cycles, and exhausted budgets.
    if i % 10 == 0:
        events = [('ADD', 0, 0, 'BOUND', True), ('ADD', 1, 0, 'BOUND', True), ('REVOKE', 0, 0, 'BOUND', True)]
        edges = [(0,1,'BOUND'),(1,2,'BOUND'),(2,0,'BOUND'),(2,3,'FOREIGN'),(2,4,'UNKNOWN')]
        seeds = [0]
    state_key = hashlib.sha256(json.dumps(events, separators=(',', ':')).encode()).hexdigest()
    bindings = {n: hashlib.sha256(f'root:{i}:state:{state_key}:candidate:{i*17}:unit:{n}'.encode()).hexdigest() for n in NODES}
    gates = {k: bool((i >> j) & 1) for j, k in enumerate(GATES)}
    v = {'safe': i % 13 != 0, 'verdict': ('PASS','UNKNOWN','FAIL')[i % 3],
         'binding': '', 'target': rng.randrange(8),
         'loss': i % 11 == 0, 'gain': i % 5 != 0}
    v['binding'] = bindings[v['target']] if i % 7 else 'forged'
    if i % 17 == 0:
        v = {'safe': True, 'verdict': 'PASS', 'binding': bindings[seeds[0]], 'target': seeds[0], 'loss': False, 'gain': True}
    if i % 19 == 0:
        gates = dict.fromkeys(GATES, True)
    return {'events': events, 'edges': edges, 'seeds': seeds,
            'budget': 0 if i % 23 == 0 else (i % 17 if i % 5 == 0 else 56),
            'bindings': bindings, 'revision': v, 'gates': gates, 'repair_required': i % 4 == 0}

def run(n):
    rng = random.Random(85085)
    digest = hashlib.sha256()
    counts = dict(converged=0, unresolved=0, revision=0, adaptive=0, revoked=0)
    for i in range(n):
        s = scenario(rng, i)
        actual, expected = candidate(s), oracle(s)
        if actual != expected:
            raise AssertionError(json.dumps({'scenario': i, 'input': s, 'actual': actual, 'expected': expected}))
        counts['unresolved' if actual['unresolved'] else 'converged'] += 1
        counts['revision'] += actual['revision']
        counts['adaptive'] += actual['adaptive_eligible_model_only']
        counts['revoked'] += bool(actual['revoked'])
        digest.update(json.dumps([i, actual], sort_keys=True, separators=(',', ':')).encode())
    return {'scope':'FINITE_TYPED_INTEGRATED_RESEARCH_NOT_TARGET_RUNTIME', 'scenarios':n,
            'matches':n, 'counts':counts, 'digest':digest.hexdigest(), 'authority':0}

ATTACKS = [
    ('revocation','live.pop(source, None)','pass'),
    ('resurrection','and source not in revoked:',':'),
    ('consent',"scope == 'BOUND' and consent and source not in revoked:","scope == 'BOUND' and source not in revoked:"),
    ('scope',"elif scope == 'BOUND' and consent", "elif consent"),
    ('reciprocity',"if scope == 'BOUND' and b not in active:","if scope != 'UNKNOWN' and b not in active:"),
    ('unknown',"if scope == 'BOUND' and b not in active:","if scope != 'FOREIGN' and b not in active:"),
    ('consumer','work.append(b)','pass'),
    ('budget',"if scans == s['budget']:","if False:"),
    ('partial','active = seeds','pass'),
    ('repair-binding',"and v['binding'] == s['bindings'][v['target']] and v['target'] in active","and v['target'] in active"),
    ('repair-scope',"and v['binding'] == s['bindings'][v['target']] and v['target'] in active","and v['binding'] == s['bindings'][v['target']]"),
    ('repair-safety',"not exhausted and v['safe'] and v['verdict'] == 'PASS'","not exhausted and v['verdict'] == 'PASS'"),
    ('repair-loss',"and not v['loss'] and v['gain'])","and v['gain'])"),
    ('repair-unknown',"v['verdict'] == 'PASS'","v['verdict'] != 'FAIL'"),
    ('unknown-admission', 'not exhausted and not unknown and (not s[', 'not exhausted and (not s['),
    ('repair-required', "(not s['repair_required'] or accepted)", 'True'),
    ('admission',"all(s['gates'][k] for k in GATES)","all(s['gates'][k] for k in GATES if k != 'direct')"),
    ('authority',"'adaptive_eligible_model_only': adaptive, 'authority': 0","'adaptive_eligible_model_only': adaptive, 'authority': 1"),
]

def falsify():
    path = Path(__file__)
    original = path.read_bytes()
    source = original.decode()
    outcomes = []
    preimage = run(10000)
    # Only the candidate implementation is changed, not the oracle or generator.
    boundary = source.index('\ndef oracle(')
    prefix, suffix = source[:boundary], source[boundary:]
    with tempfile.TemporaryDirectory() as d:
        for name, old, new in ATTACKS:
            assert prefix.count(old) == 1, name
            mutant = prefix.replace(old, new, 1) + suffix
            p = Path(d) / 'mutant.py'
            p.write_text(mutant)
            compile(mutant, str(p), 'exec')
            r = subprocess.run([sys.executable, str(p), '--count', '10000'], capture_output=True, text=True, timeout=60)
            killed = r.returncode != 0 and 'AssertionError: {"scenario"' in r.stderr
            outcomes.append({'id':name, 'killed':killed, 'exit':r.returncode, 'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),
                             'counterexample':r.stderr.split('AssertionError: ',1)[-1][:300] if killed else r.stderr[:300]})
    assert path.read_bytes() == original and run(10000) == preimage
    if not all(x['killed'] for x in outcomes):
        print(json.dumps(outcomes))
        raise AssertionError('MUTANT_SURVIVED')
    return {'mutations':outcomes, 'killed':len(outcomes), 'total':len(outcomes), 'restored':True}

if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--count', type=int, default=100000)
    p.add_argument('--falsify', action='store_true')
    a = p.parse_args()
    assert 0 < a.count <= 100000
    print(json.dumps(falsify() if a.falsify else run(a.count), sort_keys=True))
