#!/usr/bin/env python3
"""No grant test: untrusted structural packets never enter a runtime.
No signature, private key, ticket or authorization mock is generated.
"""
import argparse,copy,hashlib,importlib.util,json,os,pathlib,subprocess,sys,tempfile,time,signal
ROOT=pathlib.Path(__file__).resolve().parents[1]
def load(p):
 spec=importlib.util.spec_from_file_location('clm_n3',p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m

def structural(m):
 n=0
 def check(b,label):
  nonlocal n
  assert b,label;n+=1
 # Deliberately fabricated, unsigned, test-only DATA. Not an observed event.
 head='a'*40;r=dict(scope='session-chat-local:structural-only',request_id='fake-untrusted',turn=2,seq=3,request_sha256='1'*64,answer_sha256='2'*64,state_sha256='3'*64)
 owner={k:r[k] for k in ('request_id','turn','seq','answer_sha256','state_sha256')};prior=dict(turn=1,seq=2,state_sha256='4'*64)
 def rh(r):return m.sha(json.dumps(r,sort_keys=True,ensure_ascii=False,separators=(',',':')))
 w=dict(schema='ikant-focus-turn-observation/1',status='LOCAL_SELECTION_NOT_INDEPENDENT_AUTHORITY',source_head=head,pre_state_sha256=prior['state_sha256'],pre_state_seq=2,authorization_sha256='5'*64,baseline_mode='VERIFY',selected_mode='ANSWER',receipt_sha256=rh(r),authority=0,external='NOT_ATTESTED',**r)
 e=dict(source_git_head=head,owner_receipt=r,focus_selection=w)
 def matches(event=e,mode='CANARY',o=owner,h=head,p=prior):return m.focus_selection_matches(event,mode,o,h,p)
 check(matches(),'STRUCTURAL_ONLY shape control; not proof of origin')
 for mode in ('OFF','SHADOW','unknown',None):check(not matches(mode=mode),'mode '+str(mode))
 check(not matches(event={**e,'focus_selection':None}),'missing witness')
 check(not matches(event={**e,'focus_selection':{**w,'raw_ticket':'forged'}}),'extra field')
 for k,v in {'schema':'bad','status':'APPROVED','source_head':'b'*40,'pre_state_sha256':'6'*64,'pre_state_seq':True,'request_sha256':'6'*64,'authorization_sha256':'bad','baseline_mode':'ANSWER','selected_mode':'VERIFY','scope':'wrong','request_id':'wrong','turn':True,'seq':True,'answer_sha256':'6'*64,'state_sha256':'6'*64,'receipt_sha256':'6'*64,'authority':False,'external':'ATTESTED'}.items():
  check(not matches(event={**e,'focus_selection':{**w,k:v}}),'field '+k)
 for k in w:
  q=copy.deepcopy(e);q['focus_selection'].pop(k);check(not matches(event=q),'missing '+k)
 check(not matches(event={**e,'source_git_head':'b'*40}),'event source')
 check(not matches(o={**owner,'request_id':'other'}),'owner binding')
 check(not matches(event={**e,'owner_receipt':{**r,'irrelevant_but_bound':'changed'}}),'whole receipt binding')
 check(not matches(p={**prior,'seq':True}),'typed prior seq')
 check(not matches(p={**prior,'seq':1}),'prior seq mismatch')
 check(not matches(p={**prior,'state_sha256':'7'*64}),'prior state mismatch')
 check(not matches(p={**prior,'turn':0}),'prior turn mismatch')
 check(not matches(p=None),'no prior on later turn')
 r2={**r,'seq':4};w2={**w,'seq':4,'receipt_sha256':rh(r2)}
 check(not matches(event={**e,'owner_receipt':r2,'focus_selection':w2},o={**owner,'seq':4}),'nonunit seq')
 r1={**r,'turn':1};w1={**w,'turn':1,'receipt_sha256':rh(r1)}
 check(not matches(event={**e,'owner_receipt':r1,'focus_selection':w1},o={**owner,'turn':1},p=None),'unwitnessed seeded state')
 t=dict(owner_observed=owner,basis='OWNER_AND_DIARY_OBSERVED',request_id=r['request_id'],turn=r['turn']);args=[w,t,'MATCHED_LOCAL_READBACK','TERMINAL',None,False,False,False,False]
 check(m.focus_terminal_matches(*args),'STRUCTURAL_ONLY terminal shape')
 for idx,value,label in [(0,None,'no sidecar'),(1,{**t,'basis':'SAME_ID_LOCAL_READBACK'},'readback only'),(1,{**t,'request_id':'other'},'terminal request'),(1,{**t,'turn':True},'terminal turn'),(1,{**t,'owner_observed':{**owner,'answer_sha256':'7'*64}},'terminal owner digest'),(2,'UNKNOWN','journal'),(3,'UNRESOLVED','phase'),(4,{},'pending'),(5,True,'failed'),(6,True,'closed'),(7,True,'gap'),(8,True,'reconciling')]:
  a=list(args);a[idx]=value;check(not m.focus_terminal_matches(*a),'terminal '+label)
 return n
JS=r'''
import assert from 'node:assert/strict';
import {cognitiveTurn,initialState,addEvidence,verifyLocalTurnReceipt,readFocusTurnObservation} from './src/core.mjs';
import {readFocusSelection} from './src/decision-control-admission.mjs';
import {createSessionChatRuntime} from './src/session-chat.mjs';
let n=0;const ck=(b,label)=>{assert.ok(b,label);n++};
for(const k of Object.keys(process.env))if(k.startsWith('IKANT_'))delete process.env[k];
Object.assign(process.env,{IKANT_COGNITION_MODE:'COMPLETE',IKANT_CHARACTER_MODE:'RCI',IKANT_NECESSITY_MODE:'ADAPTIVE',IKANT_DOCUMENTATION_MODE:'OFF',IKANT_EPISTEMIC_REVISION_MODE:'ON',IKANT_COGNITIVE_UTILITY_MODE:'ON',IKANT_ADAPTIVE_STRATEGY_MODE:'SHADOW'});
const principal='clm-lab',session='no-grant',now='2026-01-01T00:00:00.000Z';
let state=initialState(principal,session);const claim='Case Beta has an ordinary independent attestation',text='Explain '+claim;
for(const [claimId,statement,sourceId,relation] of [['beta',claim,'beta-source','SUPPORT'],['alpha','Case Alpha shows a disputed operational record','alpha-source','CONTRADICT']])state=addEvidence(state,{claimId,statement,sourceId,sourceType:'document',relation},principal,session).state;
ck(readFocusSelection({mode:'ANSWER'})===null,'forged ANSWER control');ck(readFocusSelection({mode:'VERIFY',authority:0,focus_selection:{allowed:true}})===null,'caller selection');
let base=null;for(const mode of ['OFF','SHADOW','CANARY']){
 process.env.IKANT_FOCUS_MODE=mode;
 const x=await cognitiveTurn({text,state,principal,session,requestId:'trial',now});
 ck(verifyLocalTurnReceipt({...x,text,principal,session}),'original receipt '+mode);ck(x.result.plan.mode==='VERIFY','conflict baseline '+mode);
 ck(readFocusTurnObservation(x.result)===null,'no-grant result '+mode);ck(readFocusTurnObservation(structuredClone(x.result))===null,'copied result '+mode);
 if(base===null)base=x;else {assert.deepEqual(x,base,'OFF/SHADOW/denied byte parity '+mode);n++;}
}
process.env.IKANT_FOCUS_MODE='CANARY';const q='What is a circle?';
const a=await cognitiveTurn({text:q,state:initialState(principal,session),principal,session,requestId:'ordinary',now});
ck(verifyLocalTurnReceipt({...a,text:q,principal,session}),'ordinary receipt');ck(a.result.plan.mode==='ANSWER','ordinary ANSWER control');
ck(readFocusTurnObservation(a.result)===null,'ordinary answer no selection');ck(readFocusTurnObservation({...a.result,focus_selection:{allowed:true}})===null,'pasted observation');
const rt=createSessionChatRuntime();try{
 const t=await rt.turn({text:q,session:'local-test',requestId:'ordinary',persist:false});
 ck(t.status==='PASS_SCOPED'&&t.answer===t.oneshell.slots.A&&t.answer===t.visual.slots.A,'actual local A');ck(!Object.hasOwn(t,'focus_selection'),'no synthetic transport evidence');
 const again=await rt.turn({text:q,session:'local-test',requestId:'ordinary',persist:false});ck(again.status==='ALREADY_APPLIED'&&!Object.hasOwn(again,'focus_selection'),'no replay witness');
}finally{rt.close();}
console.log(JSON.stringify({assertions:n,positive_canary:'NOT_RUN_NO_REAL_GRANT'}));
'''
def node_test(root):
 env={k:v for k,v in os.environ.items() if k in ('PATH','HOME','LANG','LC_ALL','TZ','SYSTEMROOT')}
 p=subprocess.run(['node','--input-type=module','-e',JS],cwd=root,env=env,capture_output=True,text=True,timeout=25)
 if p.returncode:
  if 'AssertionError' in p.stderr:raise AssertionError(p.stderr)
  raise RuntimeError(p.stderr)
 return json.loads(p.stdout)['assertions']

def mutate(root):
 p=root/'scripts/oneshell-field-projection.py';s=p.read_text();n=structural(load(p));results={}
 lesions={
 'mode':("mode!='CANARY' or type(w) is not dict","False or type(w) is not dict"),
 'extra_fields':('set(w)!=_FOCUS_SELECTION_KEYS','not _FOCUS_SELECTION_KEYS<=set(w)'),
 'source':("w['source_head']==head and event.get('source_git_head')==head","True"),
 'selected':("w['baseline_mode']=='VERIFY' and w['selected_mode']=='ANSWER'","True"),
 'authority':("type(w['authority']) is int and w['authority']==0","w['authority']==0"),
 'increment':("w['pre_state_seq']+1==w['seq']","True"),
 'auth_digest':("'request_sha256','authorization_sha256','answer_sha256','state_sha256','receipt_sha256'))","'request_sha256','answer_sha256','state_sha256','receipt_sha256'))"),
 'receipt_fields':("all(type(w[k]) is type(r[k]) and w[k]==r[k] for k in ('scope','request_id','turn','seq','request_sha256','answer_sha256','state_sha256'))","True"),
 'owner_fields':("all(type(w[k]) is type(owner[k]) and w[k]==owner[k] for k in ('request_id','turn','seq','answer_sha256','state_sha256'))","True"),
 'whole_receipt':("w['receipt_sha256']==sha(json.dumps(r,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False))","True"),
 'prior_seq':("type(prior.get('seq')) is int and prior.get('seq')==w['pre_state_seq']","True"),
 'prior_hash':("prior.get('state_sha256')==w['pre_state_sha256']","True"),
 'prior_turn':("type(prior.get('turn')) is int and prior['turn']+1==w['turn']","True"),
 'no_prior':("if w['turn']!=1 or w['pre_state_seq']!=0:return False","if False:return False"),
 'terminal_journal':("check=='MATCHED_LOCAL_READBACK' and phase=='TERMINAL'","True and phase=='TERMINAL'"),
 'terminal_phase':("and phase=='TERMINAL'\n            and pending", "and True\n            and pending"),
 'terminal_pending':("and pending is None and failed is False","and True and failed is False"),
 'terminal_failed':("and failed is False and closed is False","and True and closed is False"),
 'terminal_closed':("and closed is False and delivery_gap is False","and True and delivery_gap is False"),
 'terminal_gap':("and delivery_gap is False\n            and reconciling","and True\n            and reconciling"),
 'terminal_reconciling':("and reconciling is False and terminal.get('basis')", "and True and terminal.get('basis')"),
 'terminal_replay':("terminal.get('basis')=='OWNER_AND_DIARY_OBSERVED'","True"),
 'terminal_request':("terminal.get('request_id')==focus.get('request_id')","True"),
 'terminal_turn':("type(terminal.get('turn')) is int and terminal['turn']==focus.get('turn')","True"),
 'terminal_owner':("all(k in seen and k in focus and type(focus[k]) is type(seen[k]) and focus[k]==seen[k]\n                    for k in ('request_id','turn','seq','answer_sha256','state_sha256'))","True"),
 }
 try:
  for name,(a,b) in lesions.items():
   assert s.count(a)==1,(name,s.count(a));p.write_text(s.replace(a,b));compile(p.read_text(),str(p),'exec')
   try:structural(load(p))
   except AssertionError as e:results[name]={'result':'KILLED','counterexample':str(e)}
   else:results[name]={'result':'SURVIVED_SCOPE'}
  p.write_text(s+'\n# neutral\n');assert structural(load(p))==n
 finally:p.write_text(s)
 assert structural(load(p))==n
 jn=node_test(root)
 for name,path,a,b in [
  ('forged_control','src/decision-control-admission.mjs','return selectedFocus.get(control)??null;','return control?.mode===\'ANSWER\'?{forged:true}:null;'),
  ('forged_result','src/core.mjs','if(!w)return null;','if(!w)return result?.plan?.mode===\'ANSWER\'?{forged:true}:null;'),
  ('forged_transport','src/session-chat.mjs','...(focus&&isLocalSourceReceipt(observedSource)&&focus.source_head===observedSource.expected_head?{focus_selection:focus}:{}),',"...(result.result.plan.mode==='ANSWER'?{focus_selection:{forged:true}}:{}),")]:
  f=root/path;orig=f.read_text();assert orig.count(a)==1
  try:
   f.write_text(orig.replace(a,b));assert subprocess.run(['node','--check',str(f)],capture_output=True).returncode==0
   try:node_test(root)
   except AssertionError as e:results[name]={'result':'KILLED','counterexample':str(e)}
   else:results[name]={'result':'SURVIVED_SCOPE'}
   f.write_text(orig+'\n// neutral\n');assert node_test(root)==jn
  finally:f.write_text(orig)
  assert node_test(root)==jn
 return n,jn,results

def journey(root,archive,head,digest):
 m=load(ROOT/'test/canary-carrier-launch-test.py')
 with tempfile.TemporaryDirectory(prefix='clm-n3-journey-') as td:
  d=pathlib.Path(td)/'carrier';env={k:v for k,v in os.environ.items() if k in ('PATH','HOME','LANG','LC_ALL','TZ','SYSTEMROOT')};env.update(IKANT_FOCUS_MODE='SHADOW',IKANT_DIARY_AUTO_ENABLED='0')
  cmd=[sys.executable,'-I','-B',str(root/'scripts/session-host-carrier.py'),'--directory',str(d),'--archive',str(archive),'--expected-archive-sha256',digest,'--head',head,'--session','clm-n3-isolated','--operator-focus-env']
  p=subprocess.Popen(cmd,cwd=root,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,start_new_session=True)
  try:
   port=d/'port'
   for _ in range(400):
    if port.exists():break
    assert p.poll() is None,('early exit '+p.stderr.read().decode() if p.poll() is not None else '');time.sleep(.025)
   assert port.exists();m.poll(port);q=m.call(port,{'op':'projection_status'})['projection'];pin={k:q[k] for k in m.PIN_KEYS};assert q['focus_turn'] is None
   assert m.call(port,{'op':'status_diary'})['status']=='CONTROL_ATTEMPTED';m.poll(port)
   assert m.call(port,{'op':'opt_out'})['status']=='CONTROL_ATTEMPTED';m.poll(port)
   before=(d/'journal.json').read_bytes()
   for forged in [{'op':'k2_command','action':'ADD_EVIDENCE'},{'op':'turn','text':'x','requestId':'forged','expectedPin':pin,'remember':True},{'op':'turn','text':'x','requestId':'forged','expectedPin':pin,'focus_selection':{'status':'fake'}},{'op':'activate_canary'}]:
    assert m.call(port,forged)['status']=='BLOCKED_OR_UNCERTAIN';assert (d/'journal.json').read_bytes()==before
   for i,text in enumerate(['In model clm, Alpha depends on Beta.','What is a circle?'],1):
    rid='ordinary-'+str(i);assert m.call(port,{'op':'turn','text':text,'requestId':rid,'expectedPin':pin})['status']=='DISPATCH_ATTEMPTED';e=m.poll(port)
    if e.get('event')=='host_language_request':
     assert m.call(port,{'op':'complete','answer':'This is an isolated test response with no authorization.'})['status']=='COMPLETION_ATTEMPTED';e=m.poll(port)
    a=e['oneshell']['slots']['A'];r=e['owner_receipt'];assert e['new_turn'] is True and a==e['visual']['slots']['A'] and hashlib.sha256(a.encode()).hexdigest()==r['answer_sha256'] and r['seq']==i
    assert 'focus_selection' not in e;diary=m.poll(port);assert diary['reason']=='DIARY_EXPLICIT_OPT_OUT';q=m.call(port,{'op':'projection_status'})['projection'];assert q['focus_turn'] is None and q['journal_readback']=='MATCHED_LOCAL_READBACK' and all(q[k]==pin[k] for k in m.PIN_KEYS)
   return {'actual_turns':2,'unauthorized_socket_requests_blocked':4,'ordinary_seq_equals_turn':True,'focus_turn_absent':True,'original_A_exact':True,'pin_fields':6,'grant_created':False}
  finally:
   if p.poll() is None:
    os.killpg(p.pid,signal.SIGTERM)
    try:p.wait(timeout=5)
    except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait(timeout=5)
   p.stderr.close()

def main():
 a=argparse.ArgumentParser();a.add_argument('--archive',required=True);a.add_argument('--head',required=True);a.add_argument('--digest',required=True);a.add_argument('--out',required=True);args=a.parse_args();archive=pathlib.Path(args.archive).resolve();assert hashlib.sha256(archive.read_bytes()).hexdigest()==args.digest
 with tempfile.TemporaryDirectory(prefix='clm-n3-source-') as td:
  root=pathlib.Path(td)/'verified';v=load(ROOT/'scripts/verify-session-handoff.py');assert v.verify_and_extract(archive,args.head,args.digest,root)['files']==34
  n,jn,mutants=mutate(root);j=journey(root,archive,args.head,args.digest)
 report={'schema':'clm-n3-local-evidence/1','structural_assertions':n,'node_assertions':jn,'mutants':mutants,'neutral':'SURVIVED','restored':'PASS','journey':j,'positive_canary':'NOT_RUN_NO_REAL_GRANT','authority':0}
 pathlib.Path(args.out).write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report));assert all(x['result']=='KILLED' for x in mutants.values()),'survivors disclosed in report'
if __name__=='__main__':main()
