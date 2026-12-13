#!/usr/bin/env python3
"""Finite *physical* post-turn mutations; fails if any semantic mutant survives.

Not an independent ChatGPT UI oracle. Requires native test runner + source tree.
"""
import pathlib
import shutil
import subprocess
import tempfile
import json
import sys
import os

ROOT=pathlib.Path(__file__).resolve().parents[1]
TEST='test/session-host-language.test.mjs'
MUTANTS=[
 ('drop_owner_output','src/session-chat.mjs','emit(original);','void original;'),
 ('drop_diary_event','src/session-chat.mjs','emit(item);','void item;'),
 ('disable_post_turn','src/session-chat.mjs','if(diaryAfterAccepted&&!diaryOptOut.has(a.session)){','if(false&&diaryAfterAccepted&&!diaryOptOut.has(a.session)){'),
 ('bypass_human_consent','src/cognitive-backlog.mjs',"if(userApproved!==true)return blocked('EXPLICIT_USER_APPROVAL_REQUIRED');","if(false&&userApproved!==true)return blocked('EXPLICIT_USER_APPROVAL_REQUIRED');"),
 ('bypass_operator_consent','src/cognitive-backlog.mjs',"if(operatorApproved!==true)return blocked('OPERATOR_PERMISSION_REQUIRED');","if(false&&operatorApproved!==true)return blocked('OPERATOR_PERMISSION_REQUIRED');"),
 ('cross_session_leak','src/cognitive-backlog.mjs',"if(session!==approvedSession)return blocked('CONSENT_SESSION_SCOPE_MISMATCH');","if(false&&session!==approvedSession)return blocked('CONSENT_SESSION_SCOPE_MISMATCH');"),
 ('unredact_answer','src/cognitive-backlog.mjs','createCognitiveBacklogFile({evidence,expectedHead,output});','createCognitiveBacklogFile({evidence,expectedHead,output,includeAnswers:true});'),
 ('forget_prior_turn','src/cognitive-backlog.mjs','const evidence=prior&&prior.turn===turn-1','const evidence=false&&prior&&prior.turn===turn-1'),
 ('invent_chat_link','src/cognitive-backlog.mjs','download_url:null,\n    authorization:','download_url:"https://example.invalid/forged",\n    authorization:'),
 ('skip_human_flag','src/session-bootstrap.mjs',"userApproved:process.env.IKANT_DIARY_USER_APPROVED==='1'","userApproved:true"),
 ('skip_operator_flag','src/session-bootstrap.mjs',"operatorApproved:process.env.IKANT_DIARY_OPERATOR_APPROVED==='1'","operatorApproved:true"),
 ('skip_session_grant','src/session-bootstrap.mjs',"approvedSession:process.env.IKANT_DIARY_APPROVED_SESSION??null","approvedSession:'trial'"),
 ('public_file_permission','src/cognitive-backlog.mjs',"{flag:'wx',mode:0o600}","{flag:'wx',mode:0o644}"),
]

def run(tested_dir):
 return subprocess.run(['node','--test','--test-name-pattern=AUTO V4',TEST],cwd=tested_dir,
  text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=12,
  env={**os.environ,'IKANT_DIARY_TEST_TIMEOUT_MS':'950'})

def main():
 baseline=run(ROOT)
 if baseline.returncode!=0:
  print('BASELINE_FAILED',baseline.stdout[-4000:]);return 2
 report=[]
 for name,path,needle,replacement in MUTANTS:
  with tempfile.TemporaryDirectory(prefix='ikant-physical-diary-') as t:
   dest=pathlib.Path(t)
   for entry in ('src','assets','test','project','contracts'):
    shutil.copytree(ROOT/entry,dest/entry)
   for entry in ('ontology.json','package.json'):
    shutil.copy2(ROOT/entry,dest/entry)
   f=dest/path
   old=f.read_text()
   if old.count(needle)!=1:
    print(f'INVALID_MUTATION {name}: anchor count {old.count(needle)}');return 2
   f.write_text(old.replace(needle,replacement,1))
   cp=subprocess.run(['node','--check',str(f)],cwd=dest,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
   if cp.returncode!=0:
    print(f'INVALID_MUTATION {name}: syntax failure');return 2
   after=run(dest)
   killed=after.returncode!=0
   report.append({'mutant':name,'killed':killed,'returncode':after.returncode})
   if not killed:
    print(json.dumps({'result':'SURVIVOR','survivor':name,'ledger':report}));return 1
 print(json.dumps({'schema':'ikant-diary-auto-physical-mutations/1','baseline':'PASS',
  'mutations':len(report),'killed':len(report),'survivors':0,'ledger':report},indent=2))
 return 0

if __name__=='__main__':
 sys.exit(main())
