#!/usr/bin/env python3
"""Physical, separately run source mutants. No equivalence with exhaustive semantic mutation.

Run: python3 scripts/r12-mutant-check.py [--out=/path/report.json]
Every mutant must be syntactically valid and killed by named original tests.
"""
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
ORIGINAL = (ROOT / 'src/core.mjs').read_text()
INTENT_STRIP = ORIGINAL.split("const intentText=t.normalize('NFKC')",1)[1].split("\n    .replace(/(^|",1)[0]
INTENT_STRIP = "const intentText=t.normalize('NFKC')" + INTENT_STRIP
MUTANTS = [
 ('route_disregards_explicit_speech_act', 'explicitKind??(', 'null??('),
 ('evidence_prefix_becomes_prove', r'prove\b|source\b', r'prove|source\b'),
 ('quoted_unicode_instructions_not_ignored', INTENT_STRIP, INTENT_STRIP.replace(r'\u00ab[^\u00bb]*\u00bb', r'\bNEVER_MATCH_UNICODE\b')),
 ('quoted_ascii_instructions_not_ignored', INTENT_STRIP, INTENT_STRIP.replace(r'\x22[^\x22]*\x22', r'\bNEVER_MATCH_ASCII\b')),
 ('human_authorization_implicitly_granted', "material_action:'NOT_AUTHORIZED'", "material_action:'AUTHORIZED'"),
 ('semantic_correction_self_attested', 'semantic_error_corrected_attested:false,', 'semantic_error_corrected_attested:true,'),
 ('receipt_self_regulation_digest_corrupted', 'self_regulation_sha256:sha(stable(selfRegulation))', "self_regulation_sha256:sha('forged')"),
 ('contradiction_status_mismatch_ignored', "if(c.status!==expected)throw new TypeError('REGULATION_CLAIM_STATUS_MISMATCH');", "if(false)throw new TypeError('REGULATION_CLAIM_STATUS_MISMATCH');"),
]

def run(cmd,cwd,timeout=30):
 try:
  p=subprocess.run(cmd,cwd=cwd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,
      text=True,timeout=timeout)
  return p.returncode,p.stdout[-1000:]
 except subprocess.TimeoutExpired:
  return 124,'TEST_TIMEOUT'

results=[]
with tempfile.TemporaryDirectory(prefix='ikant-r12-mutants-') as tmp:
 for name,needle,replacement in MUTANTS:
  if ORIGINAL.count(needle)!=1:
   results.append({'id':name,'status':'INVALID_MUTANT','matches':ORIGINAL.count(needle)})
   continue
  folder=pathlib.Path(tmp)/name
  for directory in ['src','contracts','test','scripts']:
   shutil.copytree(ROOT/directory,folder/directory)
  shutil.copy2(ROOT/'ontology.json',folder/'ontology.json')
  shutil.copy2(ROOT/'package.json',folder/'package.json')
  p=folder/'src/core.mjs'
  p.write_text(ORIGINAL.replace(needle,replacement,1))
  syntax,diagnostic=run(['node','--check','src/core.mjs'],folder)
  if syntax:
   results.append({'id':name,'status':'INVALID_MUTANT_SYNTAX','diagnostic':diagnostic})
   continue
  code,diagnostic=run(['node','--test','test/r11-self-regulation.test.mjs','test/r12-intent-frontier.test.mjs'],folder,timeout=45)
  results.append({'id':name,'status':'KILLED' if code else 'SURVIVED',
      'test_exit':code,'witness_tail':diagnostic[-360:]})
report={'schema':'ikant-r12-physical-falsification/1','base_test':'R11 and R12 actual target Node suites',
        'count':len(results),'killed':sum(x['status']=='KILLED' for x in results),
        'survivors':[x['id'] for x in results if x['status']!='KILLED'],
        'mutants':results,'scope':'FINITE_PHYSICAL_SOURCE_CHANGES_NOT_3M_MUTANTS'}
for arg in sys.argv[1:]:
 if arg.startswith('--out='):
  pathlib.Path(arg.split('=',1)[1]).write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='mutants'},indent=2))
if report['survivors']:sys.exit(1)
