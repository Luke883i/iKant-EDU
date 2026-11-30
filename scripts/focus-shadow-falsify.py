#!/usr/bin/env python3
"""Physical mutations in separate temporary Git source copies, never the work tree.
Every mutant is accepted as KILLED only by a named failing target test; syntax
errors, timeouts and missing tests do not count as kills. Structural masks do
not count as independent code mutants.
"""
import hashlib,json,subprocess,tempfile,shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
PATH='scripts/focus-shadow-ticket.mjs'
BASE=(ROOT/PATH).read_text()
SHA=hashlib.sha256(BASE.encode()).hexdigest()
CASES=[
 ('purpose_not_checked',"p.purpose!=='shadow:focus'","false",'FOCUS2A-D2'),
 ('subject_not_checked','p.subject!==subject','false','FOCUS2A-D3'),
 ('principal_not_checked','p.principal!==principal','false','FOCUS2A-D3'),
 ('session_not_checked','p.session!==session','false','FOCUS2A-D3'),
 ('claim_not_checked','p.claim_id!==focusClaimId','false','FOCUS2A-D3'),
 ('revocation_not_checked','revocation.revokedNonces.has(p.nonce)','false','FOCUS2A-D5'),
 ('nonce_replay_not_checked','revocation.usedNonces.has(p.nonce)','false','FOCUS2A-D5'),
 ('revocation_authority_ignored','revocation.authoritative!==true','false','FOCUS2A-D5'),
 ('expiry_ignored','time>=expires','false','FOCUS2A-D4'),
 ('not_yet_valid_ignored','time<issued','false','FOCUS2A-D4'),
 ('signature_check_disabled',"if(!valid)return 'SIGNATURE_INVALID'","if(false)return 'SIGNATURE_INVALID'",'FOCUS2A-D2'),
 ('request_sha_ignored','p.request_sha256!==sha(query)','false','FOCUS2A-D6'),
 ('state_version_ignored','p.state_seq!==lens.seq||p.state_sha256!==lens.state_sha256','false','FOCUS2A-D6'),
 ('exact_scope_check_removed',"lens.focus.status!=='LOCAL_EXACT_MATCH_NOT_AUTHORIZED'",'false','FOCUS2A-D7'),
 ('false_human_authorization','human_authorization_attested:false','human_authorization_attested:true','FOCUS2A-D1'),
 ('permission_granted','writer_count_added:0,permission_granted:false','writer_count_added:0,permission_granted:true','FOCUS2A-D1'),
 ('production_override','production_enabled:false','production_enabled:true','FOCUS2A-D1'),
 ('writer_added','writer_count_added:0','writer_count_added:1','FOCUS2A-D1'),
 ('false_scientific_success',"scientific_benefit:'NOT_MEASURED'","scientific_benefit:'PROVEN'",'FOCUS2A-D1'),
 ('tampering_accepted',"if(examined!=='CRYPTOGRAPHICALLY_BOUND_SHADOW_ONLY')","if(false)",'FOCUS2A-D2'),
]

def run(mutant):
 with tempfile.TemporaryDirectory(prefix='ikant-focus-physical-') as name:
  root=Path(name)
  shutil.copytree(ROOT/'src',root/'src')
  (root/'scripts').mkdir()
  (root/'test').mkdir()
  for file in ('src/core.mjs','src/cognitive-backlog.mjs','src/ontology.json','ontology.json','package.json',
               'scripts/focus-shadow-ticket.mjs','scripts/focus-shadow-100k.mjs','test/focus-shadow-ticket.test.mjs'):
   p=ROOT/file
   if p.is_file():shutil.copy2(p,root/file)
  (root/PATH).write_text(mutant)
  return subprocess.run(['node','--test','test/focus-shadow-ticket.test.mjs'],cwd=root,capture_output=True,text=True,timeout=25)

baseline=run(BASE)
if baseline.returncode:raise SystemExit('BASELINE_REJECTED '+baseline.stdout[-1100:]+baseline.stderr[-500:])
results=[]
for i,(name,old,new,expected) in enumerate(CASES):
 if BASE.count(old)!=1:raise SystemExit('NON_UNIQUE_MUTANT_ANCHOR '+name+' count='+str(BASE.count(old)))
 out=run(BASE.replace(old,new,1))
 named='not ok' in out.stdout and expected in out.stdout
 killed=out.returncode!=0 and named and 'SyntaxError' not in out.stdout and 'ERR_MODULE_NOT_FOUND' not in out.stdout
 results.append({'id':name,'killed':killed,'oracle':expected,'exit_code':out.returncode})
 if not killed:print('SURVIVOR',name,out.stdout[-900:],out.stderr[-200:])
if hashlib.sha256((ROOT/PATH).read_bytes()).hexdigest()!=SHA:raise SystemExit('TARGET_SOURCE_MUTATED')
res={'schema':'ikant-shadow-physical-source-mutants/1','total':len(CASES),'killed':sum(r['killed'] for r in results),'survivors':[r['id'] for r in results if not r['killed']],
     'source_restored':True,'finite_actual_source_mutations':True,'results':results}
print(json.dumps(res,indent=2))
if res['survivors']:raise SystemExit(1)
