#!/usr/bin/env python3
"""Bounded physical source lesions against independent local controls."""
import argparse,json,pathlib,shutil,subprocess,sys,tempfile
ROOT=pathlib.Path(__file__).resolve().parents[1];TEST=ROOT/'test/canary-human-veto-test.py'
F='scripts/host-continuity.py';C='scripts/session-host-carrier.py';S='src/session-chat.mjs';T='src/focus-trust-policy.mjs'
M=[
 ('ignore_ack',F,"or obj['ack']!='CALLER_REVOKES_LOCAL_CANARY':raise ValueError('FOCUS_REVOCATION_ARGUMENT')",":raise ValueError('FOCUS_REVOCATION_ARGUMENT')"),
 ('ignore_pin',F,"if assess(obj['expectedPin'],observed)!='SAME_PROCESS_LOCAL_OBSERVATION':raise ValueError('FOCUS_REVOCATION_CONTINUITY')","if False:raise ValueError('FOCUS_REVOCATION_CONTINUITY')"),
 ('ignore_channel',F,"or not c.focus_channel or getattr(c,'focus_revocation',None)","or getattr(c,'focus_revocation',None)"),
 ('allow_second',F,"or getattr(c,'focus_revocation',None) or c.focus_query is not None","or c.focus_query is not None"),
 ('ignore_publication',F,"if p and (p['status']!='READBACK_READY' or p['request']['requestId']==obj['requestId']):raise ValueError('FOCUS_PUBLICATION_RECONCILE_SAME_ID')","if False:raise ValueError('FOCUS_PUBLICATION_RECONCILE_SAME_ID')"),
 ('no_prewrite',F,"c._save() # durable before one-way local veto","pass # omitted prewrite"),
 ('stale_A',F,"c.field_owner=c.field_diary=c.field_focus=None","pass"),
 ('no_query_fence',F,"c.focus_query=event\n        c.field_owner", "c.focus_query=None\n        c.field_owner"),
 ('reissue',F,"c._send({**row['event'],'event':'focus_revoke_readback'})","c._send(row['event'])"),
 ('ignore_readback_query',F,"or c.focus_query!=row['event'] or c.failed", "or c.failed"),
 ('ignore_receipt',F,"if e!=expected or type(e.get('authority')) is not int or e.get('new_turn') is not False:","if False:"),
 ('ignore_live',F,"and c.process.poll() is None and not c.failed and not c.closed", "and not c.failed and not c.closed"),
 ('ignore_journal',F,"matched=check=='MATCHED_LOCAL_READBACK' and c.process.poll()", "matched=c.process.poll()"),
 ('no_retirement',F,"row['retired_publication']=c.focus_pending", "pass"),
 ('broker_after_veto',F,"if effective_focus_mode(c)=='SHADOW':return", "if False:return"),
 ('no_core_veto',T,"processFocusRevoked=true;return true;", "return true;"),
 ('ignore_core_veto',T,"processFocusRevoked&&m==='CANARY'?'SHADOW':", "false?'SHADOW':"),
 ('node_wrong_scope',S,"e.session!==process.env.IKANT_HOST_FOCUS_SESSION||", "false||"),
 ('node_wrong_head',S,"e.source_head!==sourceReceipt.expected_head||process.env.IKANT_FOCUS_MODE", "false||process.env.IKANT_FOCUS_MODE"),
 ('node_wrong_ack',S,"e.ack!=='CALLER_REVOKES_LOCAL_CANARY'||", "false||"),
 ('node_wrong_id',S,"focusRevocation.request_id!==e.requestId||", "false||"),
]
def run(root,only='both'):
 return subprocess.run([sys.executable,'-I','-B',str(TEST),'--root',str(root),'--only',only],capture_output=True,text=True,timeout=25)
def good(result):
 if result.returncode:raise RuntimeError('BASELINE:'+result.stderr[-2000:])
 return json.loads(result.stdout)
def main():
 p=argparse.ArgumentParser();p.add_argument('--report');a=p.parse_args();orig={k:(ROOT/k).read_text() for k in {m[1] for m in M}};base=good(run(ROOT));rows=[]
 with tempfile.TemporaryDirectory(prefix='veto-mutations-') as td:
  d=pathlib.Path(td)/'source';d.mkdir()
  # Only immutable local inputs are copied. Native full checkout is not reconstructed.
  for name in ('src','scripts','project','docs','contracts','assets'):
   shutil.copytree(ROOT/name,d/name,ignore=shutil.ignore_patterns('__pycache__','.git'))
  for name in ('README.md','ontology.json','package.json'):shutil.copy2(ROOT/name,d/name)
  for ident,path,old,new in M:
   s=orig[path];assert s.count(old)==1,('ANCHOR',ident,s.count(old));target=d/path;target.write_text(s.replace(old,new,1));r=run(d,'node' if path.startswith('src/') else 'protocol');target.write_text(s)
   killed=r.returncode!=0 and 'AssertionError:' in r.stderr
   rows.append({'id':ident,'status':'KILLED' if killed else 'SURVIVED_OR_UNQUALIFIED','counterexample':next((x for x in r.stderr.splitlines() if 'AssertionError:' in x),None),'exit':r.returncode})
  (d/F).write_text(orig[F]+'\n# neutral formatting control\n');neutral=good(run(d));(d/F).write_text(orig[F])
 restored=good(run(ROOT));report={'baseline':base,'restored':restored,'neutral':neutral,'mutants':rows,'sources_unchanged':all((ROOT/k).read_text()==v for k,v in orig.items()),'positive_grant':'NOT_RUN'}
 if a.report:pathlib.Path(a.report).write_text(json.dumps(report,indent=2)+'\n')
 print(json.dumps(report));assert all(x['status']=='KILLED' for x in rows) and base==restored==neutral and report['sources_unchanged'],'PHYSICAL_CAMPAIGN_OPEN'
if __name__=='__main__':main()
