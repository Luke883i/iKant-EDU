from pathlib import Path
import tempfile,subprocess,shutil,json,time,re
root=Path(__file__).resolve().parents[1]
mutations=[
 ('remove_answer_hash_gate','src/cognitive-backlog.mjs','r.answer_sha256!==sha(answer)||','false||'),
 ('remove_visual_A_gate','src/cognitive-backlog.mjs','v.slots?.A!==answer||','false||'),
 ('remove_source_head_gate','src/cognitive-backlog.mjs','h.source_head!==head||','false||'),
 ('remove_native_claim_gate','src/cognitive-backlog.mjs',"x.native_chat_delivery!=='NOT_ATTESTED'||",'false||'),
 ('remove_external_truth_gate','src/cognitive-backlog.mjs',"r.external_truth!=='NOT_ATTESTED'||",'false||'),
 ('remove_privacy_redaction','src/cognitive-backlog.mjs','if(!includeAnswers)delete result.answer;',"if(false)delete result.answer;"),
 ('change_source_blob_pin','src/cognitive-backlog.mjs',None,'0'*40),
 ('remove_sixth_function','assets/cognitive-backlog-template.html','"name":"Dare una risposta"', '"name":"Dare una replica"'),
 ('remove_no_run_browser_gate','assets/cognitive-backlog-template.html',"render(MODEL.turns.length-1);", "render(1);"),
 ('tamper_host_owner','project/COGNITIVE_BACKLOG_PRESENTATION.md','No seventh OneShell region','Seventh OneShell slot'),
]
# The node test suite must be executable against real modified physical source.
# Owner Markdown is checked by contract test only when that test has an oracle; record survivors honestly.
results=[]
for key,rel,needle,replacement in mutations:
 with tempfile.TemporaryDirectory(prefix='cb-v3-mutant-') as tmp:
  dst=Path(tmp)/'repo';shutil.copytree(root,dst,ignore=shutil.ignore_patterns('.git','dist','node_modules'))
  file=dst/rel;s=file.read_text()
  # First prove the original owned target test is green against physical source.
  pre=subprocess.run(['node','--test','test/cognitive-backlog-v3.test.mjs'],
                     cwd=dst,capture_output=True,text=True,timeout=25)
  if pre.returncode!=0:
   results.append({'id':key,'status':'INVALID_BASELINE_ORACLE','exit':pre.returncode})
   continue
  if key=='change_source_blob_pin':
   pins=re.findall(r"'src/core\\.mjs':'([0-9a-f]{40})'",s)
   if len(pins)!=1:raise ValueError('Owner core pin absent or ambiguous')
   needle=pins[0]
  if not needle or s.count(needle)!=1:raise ValueError('Mutant anchor absent or ambiguous '+key)
  file.write_text(s.replace(needle,replacement,1))
  p=subprocess.run(['node','--test','test/cognitive-backlog-v3.test.mjs'],
                   cwd=dst,capture_output=True,text=True,timeout=25)
  results.append({'id':key,'status':'KILLED' if p.returncode!=0 else 'SURVIVED','exit':p.returncode})
report={'schema':'ikant-cognitive-backlog-v3-physical-mutants/1','count':len(results),'killed':sum(x['status']=='KILLED' for x in results),'survivors':[x['id'] for x in results if x['status']=='SURVIVED'],'results':results}
# Do not write mutable evidence to the repository or upload user data to CI.
# The JSON result is printed to stdout and can be captured by an authorized runner.
print(json.dumps(report,sort_keys=True))
if report['killed']!=report['count']:raise SystemExit('COGNITIVE_BACKLOG_PHYSICAL_FALSIFICATION_NOT_ALL_KILLED')
