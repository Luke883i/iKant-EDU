#!/usr/bin/env python3
"""Physical, independent source mutants. A kill requires a named failing
native test, NOT syntax errors, timeouts, a missing dependency or exit alone.
Neither original bytes nor the real repository are changed.
"""
from pathlib import Path
import hashlib,json,subprocess,tempfile,shutil,os
ROOT=Path(__file__).resolve().parents[1]
FILES=('scripts/s2aplus-compare.mjs','scripts/s2aplus-transaction-ledger.mjs','scripts/s2aplus-million.mjs')
original={p:(ROOT/p).read_text() for p in FILES}
sha={p:hashlib.sha256(original[p].encode()).hexdigest() for p in FILES}
cases=[
 ('false_human_authorization',FILES[0],'human_consent_attested:false','human_consent_attested:true','S2APLUS-D4'),
 ('false_real_mode_effect',FILES[0],'real_turn_mode_changed:false,production_enabled:false','real_turn_mode_changed:true,production_enabled:false','S2APLUS-D2'),
 ('false_permission',FILES[0],'permission_granted:false,writer_added:false','permission_granted:true,writer_added:false','S2APLUS-D2'),
 ('forged_B_issuer_trusted',FILES[0],"signed==='CRYPTOGRAPHICALLY_BOUND_SHADOW_ONLY'&&simpleRelevant",'true&&simpleRelevant','S2APLUS-D5'),
 ('negated_report_B_unsafe',FILES[0],'!BLOCKERS.test(query)&&!MATERIAL.test(query)','!MATERIAL.test(query)','S2APLUS-D3'),
 ('forged_C_issuer_trusted',FILES[0],"if(signed==='CRYPTOGRAPHICALLY_BOUND_SHADOW_ONLY'){",'if(true){','S2APLUS-D5'),
 ('unresolved_B_reference_trusted',FILES[0],'const simpleRelevant=unambiguous||explicitId;','const simpleRelevant=true;','S2APLUS-D11'),
 ('relevant_conflict_ignored',FILES[0],'x.attributed_conflict_families===0','x.attributed_conflict_families>=0','S2APLUS-D13'),
 ('stale_evidence_ignored',FILES[0],'lens.global.stale_sources===0','lens.global.stale_sources>=0','S2APLUS-D14'),
 ('C_promoted_to_ANSWER',FILES[0],'origin.counterfactual_gate_mode,\'LOCAL_HYPOTHETICAL_ONLY\'','\'ANSWER\',\'LOCAL_HYPOTHETICAL_ONLY\'','S2APLUS-D13'),
 ('false_full_pipeline',FILES[0],"comparison_level:'LOCAL_GATE_SHADOW_NOT_COMPLETE_TURN'","comparison_level:'AUTHENTICATED_FULL_TURN'",'S2APLUS-D2'),
 ('unconditional_B_answer',FILES[0],"simpleAllow?'ANSWER':'VERIFY'","true?'ANSWER':'VERIFY'",'S2APLUS-D5'),
 ('missing_safety_gate_result',FILES[0],"signed_status:signed","signed_status:'CRYPTOGRAPHICALLY_BOUND_SHADOW_ONLY'",'S2APLUS-D5'),
 ('skip_C_counterfactual',FILES[0],"localBinding:lens.focus.local_binding});","localBinding:null});",'S2APLUS-D3'),
 ('false_full_mode_measurement',FILES[0],"real_mode_observed:real?.mode??null","real_mode_observed:null",'S2APLUS-D15'),
 ('reserve_without_validation',FILES[1],"if(validity!=='CRYPTOGRAPHICALLY_BOUND_SHADOW_ONLY')","if(false)",'REPLAY-D3'),
 ('nonexclusive_nonce_create',FILES[1],"constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW","constants.O_CREAT|constants.O_TRUNC|constants.O_NOFOLLOW",'REPLAY-D6'),
 ('EEXIST_fails_open_exception',FILES[1],"if(error?.code==='EEXIST')","if(false)",'REPLAY-D1'),
 ('ticket_specific_nonce_namespace',FILES[1],"const id=sha(canonical({issuer:p.issuer,nonce:p.nonce}));","const id=sha(canonical({issuer:p.issuer,nonce:p.nonce,signature:ticket.signature}));",'REPLAY-D2'),
 ('unsynced_directory',FILES[1],"  directorySync(dir);","  // directory sync omitted (bad)\n",'REPLAY-D9'),
 ('unsynced_file',FILES[1],"writeSync(fd,observation);fsyncSync(fd);","writeSync(fd,observation);",'REPLAY-D9'),
 ('false_production_enabling',FILES[1],"consumed:true,production_enabled:false","consumed:true,production_enabled:true",'REPLAY-D8'),
 ('invent_human_adjudication',FILES[2],"actual_false_refusal_without_independent_adjudication:'NOT_ATTESTED'","actual_false_refusal_without_independent_adjudication:'PASS_GLOBAL'",'S2APLUS-MODE-2'),
 ('hide_verify_on_answer',FILES[2],'expected_answer_returned_verify:answer.VERIFY??0','expected_answer_returned_verify:0','S2APLUS-MODE-2'),
 ('hide_nonbinary_on_verify',FILES[2],'expected_verify_returned_nonbinary:otherVerify','expected_verify_returned_nonbinary:0','S2APLUS-MODE-2'),
 ('invent_C_superiority',FILES[2],"winner_on_cognitive_utility:'NOT_ESTABLISHED'","winner_on_cognitive_utility:'C_VERIFIED_SUPERIOR'",'S2APLUS-MODE-3'),
 ('mask_family_counts',FILES[2],'by_family_and_mode:sortedFamilies','by_family_and_mode:{}','S2APLUS-MODE-5')
]

def run(code,path):
 with tempfile.TemporaryDirectory(prefix='ikant-s2aplus-source-mut-') as name:
  d=Path(name)
  shutil.copytree(ROOT/'src',d/'src')
  (d/'scripts').mkdir();(d/'test').mkdir();(d/'checks').mkdir()
  for p in ['scripts/focus-shadow-ticket.mjs',*FILES,
            'test/s2aplus-compare.test.mjs','test/s2aplus-transaction-ledger.test.mjs',
            'test/s2aplus-mode-audit.test.mjs','scripts/s2aplus-make-heldout.py','package.json','ontology.json']:
   target=d/p;target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/p,target)
  (d/path).write_text(code)
  return subprocess.run(['node','--test','test/s2aplus-compare.test.mjs','test/s2aplus-transaction-ledger.test.mjs','test/s2aplus-mode-audit.test.mjs'],
        cwd=d,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,timeout=30,
        env={**os.environ,'IKANT_SKIP_CROSSPROC_MUTATION':'1'})

baseline=run(original[FILES[0]],FILES[0]);
if baseline.returncode:raise SystemExit('BASELINE_TEST_RED: '+baseline.stdout[-1100:])
result=[]
for name,path,old,new,expected in cases:
 if original[path].count(old)!=1:raise SystemExit('MUTATION_ANCHOR_NOT_UNIQUE '+name+' count='+str(original[path].count(old)))
 x=run(original[path].replace(old,new,1),path)
 killed=x.returncode!=0 and 'not ok' in x.stdout and expected in x.stdout and 'SyntaxError' not in x.stdout and 'ERR_MODULE_NOT_FOUND' not in x.stdout
 result.append({'name':name,'killed':killed,'oracle':expected,'exit':x.returncode})
 if not killed: print('SURVIVOR',name,x.stdout[-900:])
for path in FILES:
 if hashlib.sha256((ROOT/path).read_bytes()).hexdigest()!=sha[path]:raise SystemExit('ORIGINAL_BYTES_CHANGED '+path)
output={'schema':'ikant-s2aplus-physical-falsifiers/1','total':len(cases),'killed':sum(x['killed'] for x in result),
        'survivors':[x['name'] for x in result if not x['killed']], 'original_source_unchanged':True,'details':result}
print(json.dumps(output,indent=2))
if output['survivors']:raise SystemExit(1)
