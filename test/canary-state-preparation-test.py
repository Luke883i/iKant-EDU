#!/usr/bin/env python3
"""No-grant K2 reachability, actual verified local carrier and pure counterexamples."""
import argparse, copy, hashlib, importlib.util, json, os, pathlib, signal, subprocess, sys, tempfile, time
ROOT=pathlib.Path(__file__).resolve().parents[1]
def load(path):
 spec=importlib.util.spec_from_file_location('n4_test',path);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
ACK='CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY'
ROWS=[dict(claimId='beta',statement='Case Beta has an ordinary independent attestation',sourceId='beta-source',sourceType='document',relation='SUPPORT'),dict(claimId='alpha',statement='Case Alpha shows a disputed operational record',sourceId='alpha-source',sourceType='document',relation='CONTRADICT')]
HEAD='a'*40

def structural(m):
 n=0
 def ck(x,l):
  nonlocal n
  assert x,l;n+=1
 data=ROWS[0];ck(m.prepare_data(data,ACK),'valid data shape only');ck(m.prepare_data(ROWS[1],ACK),'contradiction data')
 for label,d,ack in [('ack',data,'wrong'),('extra',{**data,'ticket':None},ACK),('retract',{**data,'relation':'RETRACT'},ACK),('memory',{**data,'sourceType':'memory'},ACK),('typed',{**data,'observedAt':False},ACK),('required',{**data,'statement':None},ACK),('empty',{**data,'claimId':''},ACK),('long',{**data,'sourceBody':'x'*9000},ACK)]:ck(not m.prepare_data(d,ack),label)
 p=dict(requestId='command-1',data=data,session='lab');prior=dict(seq=0,turn=0)
 fp=hashlib.sha256(json.dumps(['ADD_EVIDENCE',data,'lab',False],ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
 e=dict(schema='ikant-edu-k2-preparation/1',status='APPLIED',basis='OWNER_COMMAND_OBSERVED',request_id='command-1',session='lab',source_git_head=HEAD,request_sha256=fp,new_turn=False,answer=None,oneshell=None,authority=0,external_truth='NOT_ATTESTED',seq=1,turn=0,state_sha256='1'*64)
 # Test-only untrusted data; never sent to any child or treated as a witness.
 ck(m.preparation_matches(e,p,prior,HEAD,False),'shape-only')
 ck(m.preparation_matches({**e,'basis':'SAME_ID_LOCAL_READBACK'},p,prior,HEAD,True),'same-id shape')
 for k,v in dict(schema='wrong',status='UNKNOWN',basis='SAME_ID_LOCAL_READBACK',request_id='other',session='other',source_git_head='b'*40,request_sha256='b'*64,new_turn=True,answer='fake',oneshell={},authority=False,external_truth='ATTESTED',seq=True,turn=False,state_sha256='bad').items():ck(not m.preparation_matches({**e,k:v},p,prior,HEAD,False),'field '+k)
 for k in e:
  altered=dict(e);del altered[k];ck(not m.preparation_matches(altered,p,prior,HEAD,False),'missing '+k)
 ck(not m.preparation_matches({**e,'extra':'x'},p,prior,HEAD,False),'extra')
 ck(not m.preparation_matches(e,p,{'seq':False,'turn':0},HEAD,False),'prior typed')
 ck(not m.preparation_matches(e,p,{'seq':1,'turn':0},HEAD,False),'prior seq')
 ck(not m.preparation_matches(e,p,{'seq':0,'turn':1},HEAD,False),'prior turn')
 ck(not m.preparation_matches(e,p,prior,HEAD,True),'original not readback')
 return n
JS=r'''
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyLocalSource} from './src/session-bootstrap.mjs';
import {createSessionChatRuntime} from './src/session-chat.mjs';
import {deriveSelfLens,evaluateFocusGateHypothesis,evaluateCausalLesion,understandIntent,cognitiveTurn,readFocusTurnObservation} from './src/core.mjs';
const lock=JSON.parse(readFileSync('source-lock.json')),source=verifyLocalSource({directory:process.cwd(),expectedHead:lock.head,sourceLock:lock});
const rt=createSessionChatRuntime({sourceReceipt:source});let n=0;const ck=(b,l)=>{assert.ok(b,l);n++};
const s='clm-n4-direct',principal='session-chat-local',rows=JSON.parse(process.env.CLM_TEST_ROWS),ack='CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY';
try{
 const commands=rows.map((data,i)=>({event:'k2_prepare',action:'ADD_EVIDENCE',data,requestId:'k2-'+i,session:s,persist:false,ack}));
 const first=await rt.prepareEvidence(commands[0]);ck(first.status==='APPLIED'&&first.seq===1&&first.turn===0&&first.new_turn===false&&first.answer===null&&first.oneshell===null&&first.authority===0&&first.external_truth==='NOT_ATTESTED','first receipt');
 const a=rt.vault.load(principal,s);const re=await rt.prepareEvidence({...commands[0],event:'k2_prepare_readback'},true);ck(re.status==='APPLIED'&&re.state_sha256===first.state_sha256&&re.basis==='SAME_ID_LOCAL_READBACK','same ID readback');assert.deepEqual(rt.vault.load(principal,s),a);n++;
 const unknown=await rt.prepareEvidence({...commands[0],event:'k2_prepare_readback',requestId:'missing'},true);ck(unknown.status==='NOT_ATTESTED'&&!Object.hasOwn(unknown,'state_sha256'),'unknown not a new effect');
 const mismatch=await rt.prepareEvidence({...commands[0],event:'k2_prepare_readback',data:{...commands[0].data,statement:'other attributed statement'}},true);ck(mismatch.status==='NOT_ATTESTED','same ID other data denied');
 await assert.rejects(rt.prepareEvidence(commands[0]),/K2_COMMAND_INVALID/);n++;assert.deepEqual(rt.vault.load(principal,s),a);n++;
 const second=await rt.prepareEvidence(commands[1]);ck(second.status==='APPLIED'&&second.seq===2&&second.turn===0,'second receipt');
 const old=await rt.prepareEvidence({...commands[0],event:'k2_prepare_readback'},true);ck(old.status==='NOT_ATTESTED','stale state not a current witness');
 const state=rt.vault.load(principal,s),text='Explain '+rows[0].statement,now=new Date().toISOString();
 const lens=deriveSelfLens(state,{principal,session:s,now,focusClaimId:'beta',query:text});
 ck(lens.state_sha256===second.state_sha256&&lens.seq===2&&lens.focus.status==='LOCAL_EXACT_MATCH_NOT_AUTHORIZED','real state digest and exact claim');
 const input={state,intent:understandIntent(text),psyche:state.psyche,now,cognitionMode:'COMPLETE'};
 const base=evaluateCausalLesion(input),hyp=evaluateFocusGateHypothesis(input,{focusClaimId:'beta',localBinding:lens.focus.local_binding});
 ck(base.mode==='VERIFY'&&base.integration.needs.length===1&&base.integration.needs[0]==='CONFLICT_RESOLUTION','baseline conflict only');
 ck(hyp.baseline_gate_mode==='VERIFY'&&hyp.counterfactual_gate_mode==='ANSWER'&&hyp.permission_granted===false&&hyp.real_turn_mode_changed===false,'real gate contrast without authorization');
 process.env.IKANT_FOCUS_MODE='CANARY';const x=await cognitiveTurn({text,state,principal,session:s,requestId:'no-grant',now});
 ck(x.result.plan.mode==='VERIFY'&&readFocusTurnObservation(x.result)===null,'no real grant means no selection');
 assert.deepEqual(rt.vault.load(principal,s),state);n++;
 console.log(JSON.stringify({assertions:n,actual_hypothesis:{baseline:base.mode,counterfactual:hyp.counterfactual_gate_mode,authority:0,permission:hyp.permission_granted},positive_canary:'NOT_RUN_NO_REAL_GRANT'}));
}finally{rt.close();}
'''
def node(root):
 env={k:v for k,v in os.environ.items() if k in ('PATH','HOME','LANG','LC_ALL','TZ','SYSTEMROOT')};env.update(IKANT_COGNITION_MODE='COMPLETE',IKANT_CHARACTER_MODE='RCI_PRAGMATIC',IKANT_FOCUS_MODE='SHADOW',IKANT_EPISTEMIC_REVISION_MODE='ON',IKANT_COGNITIVE_UTILITY_MODE='ON',IKANT_ADAPTIVE_STRATEGY_MODE='SHADOW',IKANT_DOCUMENTATION_MODE='OFF')
 env['CLM_TEST_ROWS']=json.dumps(ROWS)
 p=subprocess.run(['node','--input-type=module','-e',JS],cwd=root,env=env,capture_output=True,text=True,timeout=25)
 if p.returncode:
  if 'AssertionError' in p.stderr:raise AssertionError(p.stderr)
  raise RuntimeError(p.stderr)
 return json.loads(p.stdout)
def journey(root,archive,head,digest,allowed):
 m=load(ROOT/'test/canary-carrier-launch-test.py');n=0
 def ck(x,label):
  nonlocal n
  assert x,label;n+=1
 with tempfile.TemporaryDirectory(prefix='clm-n4-journey-') as td:
  d=pathlib.Path(td)/'carrier';env={k:v for k,v in os.environ.items() if k in ('PATH','HOME','LANG','LC_ALL','TZ','SYSTEMROOT')};env.update(IKANT_FOCUS_MODE='SHADOW',IKANT_DIARY_AUTO_ENABLED='0',IKANT_HOST_K2_PREPARATION='1')
  cmd=[sys.executable,'-I','-B',str(root/'scripts/session-host-carrier.py'),'--directory',str(d),'--archive',str(archive),'--expected-archive-sha256',digest,'--head',head,'--session','clm-n4-journey','--operator-focus-env']
  if allowed:cmd+=['--operator-k2-preparation']
  p=subprocess.Popen(cmd,cwd=root,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,start_new_session=True)
  try:
   port=d/'port'
   for _ in range(400):
    if port.exists():break
    assert p.poll() is None,('early exit '+p.stderr.read().decode() if p.poll() is not None else '');time.sleep(.025)
   ck(port.exists(),'socket');m.poll(port);q=m.call(port,{'op':'projection_status'})['projection'];pin={k:q[k] for k in m.PIN_KEYS}
   ck(q['preparation_available'] is allowed,'explicit launch selection');ck((b'IKANT_HOST_K2_PREPARATION' in m.proc_keys(q['child_pid'])) is allowed,'actual child filtered')
   def call(obj):return m.call(port,obj)
   def status():return call({'op':'projection_status'})['projection']
   def prep(i,**kw):return {'op':'prepare_evidence','requestId':'k2-'+str(i),'data':ROWS[i],'expectedPin':pin,'ack':ACK,**kw}
   def deny(obj,label):
    old=(d/'journal.json').read_bytes();ck(call(obj)['status']=='BLOCKED_OR_UNCERTAIN',label);ck((d/'journal.json').read_bytes()==old,label+' no mutation')
   deny(prep(0),'before diary');ck(call({'op':'opt_out'})['status']=='CONTROL_ATTEMPTED','optout');m.poll(port)
   deny(prep(0,ack='wrong'),'wrong ack');deny(prep(0,expectedPin={**pin,'child_pid':True}),'wrong pin');deny(prep(0,persist=True),'persist');deny(prep(0,data={**ROWS[0],'relation':'RETRACT'}),'mixed action');deny(prep(0,session='other'),'foreign session');deny({'op':'activate_canary'},'no activation')
   if not allowed:
    deny(prep(0),'disabled launch');return {'assertions':n,'allowed':False}
   for i in range(2):
    ck(call(prep(i))['status']=='DISPATCH_ATTEMPTED','explicit preparation');e=m.poll(port)
    ck(e['schema']=='ikant-edu-k2-preparation/1' and e['status']=='APPLIED' and e['seq']==i+1 and e['turn']==0 and e['new_turn'] is False and e['answer'] is None,'actual no-A receipt')
    q=status();ck(q['prepared_state']==e and q['journal_readback']=='MATCHED_LOCAL_READBACK' and q['phase']=='TERMINAL' and q['focus_turn'] is None and all(q[k]==pin[k] for k in m.PIN_KEYS),'same pin + observed prepared state')
    plan=call({'op':'field_plan','capability':'markdown_only'});ck(plan['plan']['phase']=='READY' and plan['plan']['A']=='','no current A')
    deny(prep(i),'no duplicate ID')
   text='Explain '+ROWS[0]['statement'];ck(call({'op':'turn','text':text,'requestId':'actual-turn','expectedPin':pin})['status']=='DISPATCH_ATTEMPTED','actual turn');e=m.poll(port)
   if e.get('event')=='host_language_request':
    ck(call({'op':'complete','answer':'Attributed evidence conflicts: verify before concluding. The claim is not independently verified.'})['status']=='COMPLETION_ATTEMPTED','relay');e=m.poll(port)
   a=e['oneshell']['slots']['A'];r=e['owner_receipt'];ck(e['new_turn'] is True and r['seq']==3 and r['turn']==1 and a==e['visual']['slots']['A'] and hashlib.sha256(a.encode()).hexdigest()==r['answer_sha256'] and 'focus_selection' not in e,'ordinary original A and no false effect')
   diary=m.poll(port);ck(diary['reason']=='DIARY_EXPLICIT_OPT_OUT','diary');q=status();ck(q['prepared_state'] is None and q['focus_turn'] is None and q['journal_readback']=='MATCHED_LOCAL_READBACK' and not q['pending'],'fresh terminal; prior preparation retired')
   return {'assertions':n,'allowed':True,'preparations':2,'actual_turns':1,'source_lock':34,'pin_fields':6,'positive_canary':'NOT_RUN_NO_REAL_GRANT'}
  finally:
   if p.poll() is None:
    os.killpg(p.pid,signal.SIGTERM)
    try:p.wait(timeout=5)
    except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait(timeout=5)
   p.stderr.close()
def main():
 p=argparse.ArgumentParser();p.add_argument('--archive',required=True);p.add_argument('--head',required=True);p.add_argument('--digest',required=True);p.add_argument('--out',required=True);a=p.parse_args();archive=pathlib.Path(a.archive).resolve();assert hashlib.sha256(archive.read_bytes()).hexdigest()==a.digest
 with tempfile.TemporaryDirectory(prefix='clm-n4-source-') as td:
  root=pathlib.Path(td)/'verified';v=load(ROOT/'scripts/verify-session-handoff.py');assert v.verify_and_extract(archive,a.head,a.digest,root)['files']==34
  f=root/'scripts/host-continuity.py';orig=f.read_text();n=structural(load(f));mutants={}
  lesions={'ack':("ack=='CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY' and ",''),'data_fields':('set(data)<=fields and ','') ,'relation':("data.get('relation') in ('SUPPORT','CONTRADICT')","True"),'source_type':("data.get('sourceType') in ('user','document')","True"),'scalar':('all(type(v) is str or v is None for v in data.values())','True'),'bound':("<=16384",'<=1000000'),'receipt_fields':('set(e)==keys and ','') ,'basis':("e['basis']==('SAME_ID_LOCAL_READBACK' if readback else 'OWNER_COMMAND_OBSERVED')",'True'),'request':("e['request_id']==pending['requestId'] and ",''),'session':("e['session']==pending['session'] and ",''),'head':("e['source_git_head']==head and ",''),'fingerprint':("e['request_sha256']==fp",'True'),'new_turn':("e['new_turn'] is False and ",''),'answer':("e['answer'] is None and ",''),'oneshell':("e['oneshell'] is None and ",''),'authority':("type(e['authority']) is int and e['authority']==0",'e[\'authority\']==0'),'external':("e['external_truth']=='NOT_ATTESTED'",'True'),'seq':("e['seq']==prior['seq']+1",'True'),'turn':("e['turn']==prior['turn']",'True'),'prior_type':("type(prior['seq']) is int and ",''),'state_digest':("re.fullmatch('[0-9a-f]{64}',e['state_sha256']) is not None",'True')}
  try:
   for name,(before,after) in lesions.items():
    assert orig.count(before)==1,(name,orig.count(before));f.write_text(orig.replace(before,after));compile(f.read_text(),str(f),'exec')
    try:structural(load(f))
    except AssertionError as ex:mutants[name]={'result':'KILLED','counterexample':str(ex)}
    else:mutants[name]={'result':'SURVIVED_SCOPE'}
   f.write_text(orig+'\n# neutral\n');assert structural(load(f))==n
  finally:f.write_text(orig)
  assert structural(load(f))==n
  j=node(root);journeys=[journey(root,archive,a.head,a.digest,False),journey(root,archive,a.head,a.digest,True)]
 result={'schema':'clm-n4-local-evidence/1','authority':0,'structural_assertions':n,'node':j,'mutants':mutants,'journeys':journeys,'neutral':'SURVIVED','restored':'PASS','positive_canary':'NOT_RUN_NO_REAL_GRANT'}
 pathlib.Path(a.out).write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result));assert all(x['result']=='KILLED' for x in mutants.values()),'survivors disclosed'
if __name__=='__main__':main()
