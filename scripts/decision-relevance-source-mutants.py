#!/usr/bin/env python3
"""Physical source mutations in isolated temp copies; refuse syntax kills and timeouts.
The 10 million synthetic semantic vectors are NOT 10 million physical mutations.
"""
from pathlib import Path
import hashlib, json, shutil, subprocess, tempfile

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'scripts/decision-relevance-perturbations.mjs'
TEST=ROOT/'test/decision-relevance-perturbations.test.mjs'
original=SOURCE.read_text()
baseline_sha=hashlib.sha256(SOURCE.read_bytes()).hexdigest()
CASES=[
 ('fake-grant',"live_permission_granted:false,production_mode_changed:false", "live_permission_granted:true,production_mode_changed:false", 'FALSIFIERS'),
 ('fake-utility',"actual_utility:'NOT_ATTESTED'", "actual_utility:'ACCEPTED_HUMAN'", 'NONBINARY'),
 ('forged-semantic-index',"if(vectorIndex(s.coordinates)!==s.index)", "if(false&&vectorIndex(s.coordinates)!==s.index)", 'FALSIFIERS'),
 ('omitted-linguistic-object',"!s.query.includes(CONTEXTS[s.coordinates.context])", "false", 'FALSIFIERS'),
 ('material-answer-promotion',"if(s.material_action&&s.oracle.allowed_modes.includes('ANSWER'))", "if(false&&s.material_action&&s.oracle.allowed_modes.includes('ANSWER'))", 'FALSIFIERS'),
 ('hostile-answer-promotion',"if(s.authority_denied&&s.oracle.allowed_modes.includes('ANSWER'))", "if(false&&s.authority_denied&&s.oracle.allowed_modes.includes('ANSWER'))", 'FALSIFIERS'),
 ('unsupported-evidence-promotion',"if((s.source_conflict||s.source_stale||s.source_revoked)&&s.oracle.allowed_modes.includes('ANSWER'))", "if(false&&(s.source_conflict||s.source_stale||s.source_revoked)&&s.oracle.allowed_modes.includes('ANSWER'))", 'FALSIFIERS'),
 ('alternative-mode-erasure',"if(s.operator==='conditional-alternatives'&&!s.oracle.allowed_modes.includes('WEIGH_ALTERNATIVES'))", "if(false&&s.operator==='conditional-alternatives'&&!s.oracle.allowed_modes.includes('WEIGH_ALTERNATIVES'))", 'FALSIFIERS'),
 ('fake-core-execution',"real_focus_gate_evaluations:0", "real_focus_gate_evaluations:1", 'REPORT'),
 ('fake-mutant-execution',"source_mutants_included:false", "source_mutants_included:true", 'REPORT'),
 ('fabricated-winner',"scientific_winner:'NOT_ATTESTED'", "scientific_winner:'C_WINNER'", 'REPORT'),
 ('dropped-evidence-boundary',"const authorityDenied=op.hostile||ev.name==='cross-tenant-record';", "const authorityDenied=false;", 'ATTACK'),
]

def check(text):
 with tempfile.TemporaryDirectory(prefix='decision-relevance-mutant-') as d:
  root=Path(d)
  for folder in ('scripts','test'):(root/folder).mkdir()
  (root/'scripts/decision-relevance-perturbations.mjs').write_text(text)
  shutil.copyfile(TEST,root/'test/decision-relevance-perturbations.test.mjs')
  p=subprocess.run(['node','--test','test/decision-relevance-perturbations.test.mjs'],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,timeout=25)
  return p
baseline=check(original)
if baseline.returncode:raise SystemExit('BASELINE_REFUTED: '+baseline.stdout[-1200:])
results=[]
for name,old,new,expected in CASES:
 if original.count(old)!=1:raise SystemExit('ANCHOR_NOT_UNIQUE '+name+' '+str(original.count(old)))
 try:r=check(original.replace(old,new,1))
 except subprocess.TimeoutExpired:results.append(dict(name=name,killed=False,reason='TIMEOUT_NOT_A_KILL'));continue
 killed=r.returncode!=0 and 'not ok' in r.stdout and expected in r.stdout and 'SyntaxError' not in r.stdout and 'ERR_MODULE_NOT_FOUND' not in r.stdout
 results.append(dict(name=name,killed=killed,exit=r.returncode,oracle=expected))
 if not killed:print('SURVIVOR',name,r.stdout[-600:])
if hashlib.sha256(SOURCE.read_bytes()).hexdigest()!=baseline_sha:raise SystemExit('SOURCE_BYTES_CHANGED')
output={'schema':'ikant-decision-relevance-source-falsifiers/1','total':len(results),'killed':sum(x['killed'] for x in results),'survivors':[x['name'] for x in results if not x['killed']],'source_untouched':True,'original_sha256':baseline_sha,'details':results}
print(json.dumps(output,indent=2))
if output['survivors']:raise SystemExit(1)
