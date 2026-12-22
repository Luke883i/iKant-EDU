#!/usr/bin/env python3
"""Physical source mutations, no signed fixtures or positive admission claims."""
import argparse, json, pathlib, subprocess, sys, tempfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
TEST=ROOT/'test/canary-automatic-turn-test.py'
FILES={'carrier':ROOT/'scripts/session-host-carrier.py','continuity':ROOT/'scripts/host-continuity.py','broker':ROOT/'scripts/focus-operator-broker.py'}
M=[
 ('skip_automatic_route','carrier',"elif self.focus_launch_mode=='CANARY':self.preparation_owner.automatic_focus_turn(self,text,request_id,expected_pin,canonical)","elif self.focus_launch_mode=='CANARY':pass"),
 ('clear_pending_before_dispatch','carrier',"            self.focus_pending=None\n            self.pending =", "            self.pending ="),
 ('stale_A_during_uncertainty','carrier',"if self.focus_pending:\n                    frame=module.empty_frame('NO_NEW_A','Pubblicazione CANARY da riconciliare.',snapshot=snapshot,**kw)","if False:\n                    frame=module.empty_frame('NO_NEW_A','Pubblicazione CANARY da riconciliare.',snapshot=snapshot,**kw)"),
 ('skip_diary_publication_gate','carrier',"self.boot and not self.focus_pending and self.focus_query is None and not self.pending and not self.diary_command", "self.boot and self.focus_query is None and not self.pending and not self.diary_command"),
 ('skip_original_text','carrier',"self.pending = {'event': 'turn', 'text': text, 'requestId': request_id,", "self.pending = {'event': 'turn', 'text': text.strip(), 'requestId': request_id,"),
 ('ignore_post_binding_continuity','continuity',"if assess(q['expectedPin'],observed)!='SAME_PROCESS_LOCAL_OBSERVATION':raise ValueError('FOCUS_BINDING_CONTINUITY')","if False:raise ValueError('FOCUS_BINDING_CONTINUITY')"),
 ('skip_prewrite','continuity',"    c._save() # durable before any external publication attempt", "    pass # omit prewrite"),
 ('treat_unknown_as_definite','continuity',"if status!='PUBLICATION_REPORTED':raise ValueError('FOCUS_PUBLICATION_UNCERTAIN')", "if status!='PUBLICATION_REPORTED':return"),
 ('skip_recheck','continuity',"after=_automatic_binding(c,q,normalize)\n        if after!=b", "after=b\n        if after!=b"),
 ('ignore_recheck_drift','continuity',"if after!=b:raise ValueError('FOCUS_BINDING_CHANGED')", "if False:raise ValueError('FOCUS_BINDING_CHANGED')"),
 ('ignore_reply_correlation','continuity',"if not _publication_reply_matches(reply,request):raise ValueError('FOCUS_PUBLICATION_UNCORRELATED')", "if False:raise ValueError('FOCUS_PUBLICATION_UNCORRELATED')"),
 ('skip_reconciliation_gate','continuity',"if c.focus_pending['request']!=q or c.focus_pending['status']!='READBACK_READY':raise ValueError('FOCUS_PUBLICATION_RECONCILE_SAME_ID')", "if False:raise ValueError('FOCUS_PUBLICATION_RECONCILE_SAME_ID')"),
 ('readback_reissues','continuity',"_automatic_reply(c,p['envelope'],readback=True)", "_automatic_reply(c,p['envelope'],readback=False)"),
 ('ignore_readback_continuity','continuity',"if assess(p['request']['expectedPin'],observed)!='SAME_PROCESS_LOCAL_OBSERVATION':raise ValueError('FOCUS_RECONCILIATION_CONTINUITY')", "if False:raise ValueError('FOCUS_RECONCILIATION_CONTINUITY')"),
 ('skip_sharing_scope','continuity',"or cfg['sharing_scope']!='OPERATOR_APPROVED_MINIMIZED_BINDING'", "or False"),
 ('skip_session_scope','continuity',"or cfg['session']!=session or cfg['principal']", "or False or cfg['principal']"),
 ('skip_readiness','continuity',"if observed!={**query,'schema':'ikant-focus-operator-readiness/1','status':'OPERATOR_CHANNEL_SCOPED','authority':0,'turn_authorization':'NOT_ATTESTED'} or type(observed.get('authority')) is not int:", "if False:"),
 ('skip_broker_readiness_scope','broker',"require(q==expected,'READINESS_SCOPE')", "pass"),
 ('fake_broker_ready','broker',"require(observed=={'preflight':'PREFLIGHT_SCOPED','delivery':False},'READINESS_NOT_SCOPED')", "pass"),
 ('skip_socket_epoch_check','continuity',"if expected_identity is not None and (s.st_dev,s.st_ino)!=expected_identity:raise ValueError('FOCUS_CHANNEL_EPOCH_DRIFT')","if False:raise ValueError('FOCUS_CHANNEL_EPOCH_DRIFT')"),
 ('skip_channel_pin','continuity',"expected_identity=cfg['socket_identity']", "expected_identity=None"),
]

def run(paths):
    return subprocess.run([sys.executable,'-I','-B',str(TEST),*[x for k,p in paths.items() for x in ('--'+k,str(p))]],capture_output=True,text=True,timeout=20)
def check(r):
    if r.returncode!=0:raise RuntimeError('POSITIVE_CONTROL_FAILED:'+r.stderr[-1600:])
    return json.loads(r.stdout)
def main():
    p=argparse.ArgumentParser();p.add_argument('--report');a=p.parse_args();orig={k:v.read_text() for k,v in FILES.items()};base=check(run(FILES));rows=[]
    with tempfile.TemporaryDirectory(prefix='n8-physical-') as td:
        d=pathlib.Path(td)
        for name,key,old,new in M:
            if orig[key].count(old)!=1:raise RuntimeError('ANCHOR:'+name)
            target=d/(key+'.py');s=orig[key].replace(old,new,1);compile(s,str(target),'exec');target.write_text(s)
            r=run({**FILES,key:target});killed=r.returncode!=0 and 'AssertionError:' in r.stderr
            rows.append({'id':name,'status':'KILLED' if killed else 'SURVIVED_OR_UNQUALIFIED','counterexample':next((x for x in r.stderr.splitlines() if 'AssertionError:' in x),None),'exit':r.returncode})
        target=d/'neutral.py';target.write_text(orig['continuity']+'\n# neutral formatting control\n');neutral=check(run({**FILES,'continuity':target}))
    restored=check(run(FILES));report={'baseline':base,'restored':restored,'neutral':neutral,'mutants':rows,'sources_unchanged':all(p.read_text()==orig[k] for k,p in FILES.items()),'real_grant':'NOT_RUN'}
    if a.report:pathlib.Path(a.report).write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report));assert all(x['status']=='KILLED' for x in rows) and report['sources_unchanged'] and base==restored==neutral,'PHYSICAL_CAMPAIGN_OPEN'
if __name__=='__main__':main()
