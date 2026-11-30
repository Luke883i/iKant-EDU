#!/usr/bin/env python3
"""Physical source mutations in temporary, independent target-native Node copies.
Every mutation MUST fail a named existing test, not syntax parsing or timing.
No writes to target repo, Git history, credentials or application runtime.
"""
from pathlib import Path
import hashlib, json, os, shutil, subprocess, tempfile

ROOT=Path(__file__).resolve().parents[1]
CORE=ROOT/'src/core.mjs'
BASE=CORE.read_text()
BASE_SHA=hashlib.sha256(BASE.encode()).hexdigest()
CASES=[
 ('false_authority','authorized:false,external_truth_attested:false', 'authorized:true,external_truth_attested:false','FOCUS-D1'),
 ('false_real_execution','real_turn_mode_changed:false,permission_granted:false', 'real_turn_mode_changed:true,permission_granted:false','FOCUS-D1'),
 ('duplicate_focus_accepted','hits.length!==1', 'hits.length<1','FOCUS-D4'),
 ('forged_binding_accepted','localBinding!==null&&localBinding===lens.focus.local_binding','localBinding!==null','FOCUS-D5'),
 ('stale_binding_accepted','scope:state.scope,seq:state.seq,stateDigest,claim:byId.claim_id','scope:state.scope,claim:byId.claim_id','FOCUS-D5'),
 ('material_action_filter_removed',"!frame.action_requested&&!frame.needs.some(x=>['MISSING_MEDIA_INPUT','SENSOR_SEMANTICS_NOT_VERIFIED','FRESH_SOURCE','EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION'].includes(x));", "!frame.needs.some(x=>['MISSING_MEDIA_INPUT','SENSOR_SEMANTICS_NOT_VERIFIED','FRESH_SOURCE'].includes(x));",'FOCUS-D6'),
 ('stale_source_filter_removed',"'FRESH_SOURCE','EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION'", "'EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION'",'FOCUS-D6'),
]

def run(coded):
    with tempfile.TemporaryDirectory(prefix='ikant-self-lens-mutant-') as name:
        d=Path(name)
        shutil.copytree(ROOT/'src',d/'src')
        shutil.copy(ROOT/'ontology.json',d/'ontology.json')
        (d/'test').mkdir()
        shutil.copy(ROOT/'test/self-lens-focus.test.mjs',d/'test/self-lens-focus.test.mjs')
        shutil.copy(ROOT/'package.json',d/'package.json')
        (d/'src/core.mjs').write_text(coded)
        return subprocess.run(['node','--test','test/self-lens-focus.test.mjs'],cwd=d,
                              stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,timeout=25)

base=run(BASE)
if base.returncode!=0:
    raise SystemExit('BASELINE_TEST_FAILED '+base.stdout[-2400:])
results=[]
for name,old,new,expected in CASES:
    if BASE.count(old)!=1:raise SystemExit('UNIQUE_MUTATION_ANCHOR_FAILED '+name+':'+str(BASE.count(old)))
    process=run(BASE.replace(old,new,1))
    killed=process.returncode!=0 and 'not ok' in process.stdout and expected in process.stdout and 'SyntaxError' not in process.stdout
    results.append({'id':name,'killed_by_named_oracle':killed,'oracle':expected,'exit':process.returncode})
    if not killed:print('SURVIVOR',name,process.stdout[-800:])
if hashlib.sha256(CORE.read_bytes()).hexdigest()!=BASE_SHA:raise SystemExit('TARGET_SOURCE_MUTATED')
result={'schema':'ikant-self-lens-physical-mutants/1','total':len(CASES),'killed':sum(x['killed_by_named_oracle'] for x in results),'survivors':[x['id'] for x in results if not x['killed_by_named_oracle']], 'target_source_unchanged':True,'results':results}
print(json.dumps(result,indent=2))
if result['survivors']:raise SystemExit(1)
