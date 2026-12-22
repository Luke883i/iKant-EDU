#!/usr/bin/env python3
"""Local protocol and actual authenticated Node no-key veto. No positive grant."""
import argparse, copy, hashlib, importlib.util, json, os, pathlib, queue, subprocess, sys, tempfile, threading, types
ROOT=pathlib.Path(__file__).resolve().parents[1]
HEAD='a'*40; SESSION='human-veto-lab'; ID='withdraw-1'
PIN={'source_head':HEAD,'session':SESSION,'epoch':'b'*32,'child_pid':1,'carrier_sha256':'c'*64,'carrier_blob':'d'*40}
ACK='CALLER_REVOKES_LOCAL_CANARY'
SOURCE=['README.md','docs/COGNITIVE_RESPONSIBILITIES.md','docs/MCP_FIRST_DEVELOPER.md','docs/ROADMAP.md','contracts/documentation-reader-dod.json','ontology.json','package.json','src/core.mjs','src/faculties.mjs','src/oneshell.mjs','src/oneshell-visual.mjs','src/openai-responses.mjs','src/session-chat.mjs','src/session-bootstrap.mjs','src/store.mjs','src/witness-fence.mjs','src/cognitive-backlog.mjs','src/focus-trust-policy.mjs','src/decision-control-admission.mjs','assets/cognitive-backlog-template.html']
SETUP=['project/PROMPT.md','project/ONESHELL_PRESENTATION.md','project/COGNITIVE_BACKLOG_PRESENTATION.md','project/INSTALL_SESSION_CHAT.md']
def load(name,p):
 spec=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
class Checks:
 def __init__(self):self.n=0
 def ck(self,v,msg):assert v,msg;self.n+=1
 def deny(self,fn,msg):
  try:fn()
  except (ValueError,RuntimeError,OSError):self.ck(True,msg)
  else:self.ck(False,msg)
def protocol(root):
 M=load('carrier',root/'scripts/session-host-carrier.py');F=load('continuity',root/'scripts/host-continuity.py');T=Checks();ck=T.ck
 class Probe:
  def __init__(self,p,**kw):
   self.directory=p;self.mu=threading.RLock();self.changed=threading.Condition(self.mu);self.head=HEAD;self.session=SESSION;self.epoch=PIN['epoch'];self.process=types.SimpleNamespace(pid=1,poll=lambda:None if self.alive else 1)
   self.boot=self.diary_ready=True;self.diary_mode='OPTED_OUT';self.out=[];self.pending=self.focus_query=self.focus_reply=self.focus_pending=None
   self.failed=self.closed=self.delivery_gap=self.reconciling=False;self.diary_command=None;self.used_ids=set();self.phase='TERMINAL';self.last_terminal=self.owner=None
   self.field_extension=(None,);self.prepared_state={'seq':2,'turn':0};self.allow_prepare=True;self.preparation_owner=F;self.focus_launch_mode='CANARY';self.focus_channel={'scope':'protocol-only'}
   self.sent=[];self.field_owner={'old':'A'};self.field_diary={'old':'diary'};self.field_focus={'old':'focus'};self.alive=True;self.journal_ok=True;self.__dict__.update(kw);self._save()
  def _save(self):M.atomic_json(self.directory,'journal.json',M.Carrier._journal_row(self))
  def projection_status(self):
   return {**PIN,'schema':'ikant-host-field-status/1','authority':0,'native_ui_attested':False,'child_alive':self.alive,'journal_readback':'MATCHED_LOCAL_READBACK' if self.journal_ok else 'MISMATCH_OR_FAILED','pending':self.pending is not None,'failed':self.failed,'reconciling':self.reconciling,'diary_control_pending':self.diary_command is not None,'delivery_gap':self.delivery_gap,'phase':self.phase,'diary_mode':self.diary_mode,'focus_read_pending':self.focus_query is not None or self.focus_pending is not None}
  def _send(self,q):
   if q['event']=='focus_revoke':ck(json.loads((self.directory/'journal.json').read_text()).get('focus_revocation',{}).get('status')=='ATTEMPT','durable veto before send')
   self.sent.append(copy.deepcopy(q))
  def _preparation_prior(self):return self.prepared_state
  def turn(self):return M.Carrier.turn(self,'ordinary follow-up','fresh',PIN)
 req={'op':'focus_revoke','requestId':ID,'expectedPin':PIN,'ack':ACK}
 receipt={'schema':'ikant-focus-local-revocation/1','source_head':HEAD,'session':SESSION,'request_id':ID,'status':'REVOKED_LOCAL','configured_mode':'CANARY','effective_mode':'SHADOW','new_turn':False,'authority':0,'external_revocation':'NOT_ATTESTED'}
 with tempfile.TemporaryDirectory(prefix='veto-protocol-') as td:
  n=0
  def new(**kw):
   nonlocal n;n+=1;p=pathlib.Path(td)/str(n);p.mkdir(mode=0o700);return Probe(p,**kw)
  for bad in [{**req,'ack':'wrong'},{**req,'expectedPin':{**PIN,'session':'foreign'}},{**req,'requestId':'!'},{**req,'mode':'OFF'}]:
   c=new();T.deny(lambda:F.revoke_focus(c,bad),'invalid veto');ck(not c.sent,'no send')
  for kw in [dict(focus_launch_mode='SHADOW'),dict(focus_channel=None),dict(alive=False),dict(journal_ok=False),dict(pending={'requestId':'busy'}),dict(focus_query={'event':'focus_binding'}),dict(diaries=False,diary_ready=False),dict(out=[1]),dict(failed=True),dict(diary_command='status'),dict(focus_pending={'status':'PUBLICATION_UNCERTAIN'})]:
   c=new(**kw);T.deny(lambda:F.revoke_focus(c,req),'unsettled veto');ck(not c.sent,'no send for unsettled')
  c=new();ck(F.revoke_focus(c,req)=={'status':'REVOCATION_ATTEMPTED','authority':0,'new_turn':False},'attempt only');ck(c.field_owner is c.field_diary is c.field_focus is None,'no stale A or selection');ck(F.revocation_pending(c) and c.focus_query==c.focus_revocation['event'],'pending');ck(F.effective_focus_mode(c)=='CANARY','unconfirmed mode unchanged');ck(F.revocation_projection(c,'MATCHED_LOCAL_READBACK')['focus_revocation']['effective_mode']=='NOT_ATTESTED','no fake effective mode');T.deny(c.turn,'pending veto blocks turn');T.deny(lambda:F.revoke_focus(c,req),'no second attempt');ck(len(c.sent)==1,'one veto request')
  saved_query=c.focus_query;c.focus_query={'event':'foreign'};T.deny(lambda:M.Carrier.reconcile(c),'mismatched pending readback');c.focus_query=saved_query
  with c.mu:M.Carrier.reconcile(c)
  ck(c.sent[-1]['event']=='focus_revoke_readback' and c.sent[-1]['requestId']==ID,'same ID readback only');ck(len(c.sent)==2,'no new veto')
  for k,v in [('request_id','foreign'),('source_head','f'*40),('session','other'),('authority',False),('new_turn',0),('effective_mode','CANARY'),('external_revocation','SIGNED')]:
   with c.mu:T.deny(lambda:F.accept_focus_revocation(c,{**receipt,k:v}),'forged receipt')
  ck(F.revocation_pending(c),'still pending after bad receipts')
  with c.mu:M.Carrier._observe(c,receipt)
  ck(not F.revocation_pending(c) and c.focus_query is None,'matched veto closed');ck(F.effective_focus_mode(c)=='SHADOW','effective shadow');ck(c.focus_launch_mode=='CANARY','configuration unchanged');ck(c.prepared_state=={'seq':2,'turn':0},'state unchanged');ck(F.revocation_projection(c,'MATCHED_LOCAL_READBACK')['focus_revocation']['status']=='REVOKED_LOCAL','observed veto');ck(F.revocation_projection(c,'UNKNOWN')['focus_revocation']['status']=='NOT_ATTESTED','journal mismatch');c.alive=False;ck(F.revocation_projection(c,'MATCHED_LOCAL_READBACK')['focus_revocation']['status']=='NOT_ATTESTED','lost child no status');c.alive=True
  old=(c.directory/'journal.json').read_bytes()
  with c.mu:M.Carrier._observe(c,receipt)
  ck((c.directory/'journal.json').read_bytes()==old,'duplicate readback no write')
  T.deny(lambda:F.revoke_focus(c,{**req,'requestId':'withdraw-2'}),'monotone veto')
  saved=F._automatic_binding;F._automatic_binding=lambda *a,**kw:(_ for _ in ()).throw(AssertionError('broker path after veto'))
  try:c.turn()
  finally:F._automatic_binding=saved
  ck(c.sent[-1]['event']=='turn' and len(c.sent)==3,'original turn without broker');ck(c.pending['requestId']=='fresh','fresh ordinary turn');ck(F.effective_focus_mode(c)=='SHADOW','veto retained')
  # A reconciled but not dispatched original publication can be retired only after the actual local veto.
  pub={'status':'READBACK_READY','request':{'requestId':'prior','text':'original'},'envelope':{'address':'e'*64}}
  c=new(focus_pending=copy.deepcopy(pub));F.revoke_focus(c,req);ck(c.focus_pending==pub,'pending publication retained until receipt')
  with c.mu:M.Carrier._observe(c,receipt)
  ck(c.focus_pending is None and 'prior' in c.used_ids,'retire exact prior without dispatch');ck(c.focus_revocation.get('retired_publication')==pub,'retain full previous marker');ck(len(c.sent)==1,'retirement sends no turn')
  c=new(focus_pending={**pub,'request':{'requestId':ID,'text':'original'}});T.deny(lambda:F.revoke_focus(c,req),'same request ID cannot become control');ck(not c.sent,'no send')
  c=new();original=c._save;c._save=lambda:(_ for _ in ()).throw(OSError('journal fault'));T.deny(lambda:F.revoke_focus(c,req),'disk fault');ck(not c.sent,'no send before durable record');c._save=original
 return T.n

def row(root,path):
 b=(root/path).read_bytes();return {'path':path,'sha':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest(),'sha256':hashlib.sha256(b).hexdigest()}
def node(root):
 T=Checks();ck=T.ck
 with tempfile.TemporaryDirectory(prefix='veto-node-') as td:
  lock=pathlib.Path(td)/'source-lock.json';lock.write_text(json.dumps({'schema':'ikant-session-source-lock/1','repository':'Luke883i/iKant-EDU','head':HEAD,'blobs':[row(root,p) for p in SOURCE],'handoff_profile':'OS2_SINGLE_OWNER','handoff_setup':[row(root,p) for p in SETUP]}))
  env={k:v for k,v in os.environ.items() if k in ('PATH','HOME','LANG','LC_ALL','TZ','SYSTEMROOT')};env.update(IKANT_FOCUS_MODE='CANARY',IKANT_HOST_FOCUS_SESSION=SESSION,IKANT_HOST_K2_PREPARATION='1',IKANT_DIARY_AUTO_ENABLED='0')
  p=subprocess.Popen(['node','src/session-bootstrap.mjs','--host-language',HEAD,str(lock)],cwd=root,env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,bufsize=1);q=queue.Queue()
  threading.Thread(target=lambda:[q.put(line) for line in p.stdout],daemon=True).start()
  def recv():
   try:return json.loads(q.get(timeout=8))
   except queue.Empty:raise AssertionError('node readback timeout')
  def send(e):p.stdin.write(json.dumps(e)+'\n');p.stdin.flush();return recv()
  try:
   ck(recv()['status']=='PASS_SCOPED','local source verification')
   ck(send({'event':'diary_opt_out','session':SESSION,'ack':'CALLER_REQUESTED_NO_DIARY'})['status']=='OPTED_OUT','explicit diary opt-out')
   beta='Case Beta has an ordinary independent attestation';alpha='Case Alpha shows a disputed operational record'
   for i,(claim,text,relation) in enumerate([('beta',beta,'SUPPORT'),('alpha',alpha,'CONTRADICT')]):
    e=send({'event':'k2_prepare','action':'ADD_EVIDENCE','requestId':'prep-'+str(i),'session':SESSION,'persist':False,'ack':'CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY','data':{'claimId':claim,'statement':text,'sourceId':claim+'-source','sourceType':'document','relation':relation}});ck(e['status']=='APPLIED' and e['seq']==i+1 and e['turn']==0,'explicit attributed preparation')
   b={'event':'focus_binding','session':SESSION,'requestId':'question','persist':False,'text':'Explain '+beta};before=send(b);ck(before['mode']=='CANARY' and before['status']=='BINDING_CANDIDATE_NOT_AUTHORIZED','no-key configured mode not grant')
   v={'event':'focus_revoke','session':SESSION,'source_head':HEAD,'requestId':ID,'ack':ACK}
   for bad in [{**v,'session':'foreign'},{**v,'source_head':'f'*40},{**v,'ack':'invalid'},{**v,'requestId':'!'},{**v,'grant':True},{**v,'event':'focus_revoke_readback'}]:ck(send(bad)['status']=='NO_VERIFIED_OWNER_ANSWER','invalid scoped control')
   ck(send(b)==before,'bad controls did not change owner mode or state')
   receipt=send(v);ck(receipt=={'schema':'ikant-focus-local-revocation/1','source_head':HEAD,'session':SESSION,'request_id':ID,'status':'REVOKED_LOCAL','configured_mode':'CANARY','effective_mode':'SHADOW','new_turn':False,'authority':0,'external_revocation':'NOT_ATTESTED'},'original node veto receipt')
   ck(send({**v,'event':'focus_revoke_readback'})==receipt,'same original readback');ck(send({**v,'event':'focus_revoke_readback','requestId':'other'})['status']=='NO_VERIFIED_OWNER_ANSWER','wrong readback ID');ck(send(v)['status']=='NO_VERIFIED_OWNER_ANSWER','no second veto');ck(send({**v,'event':'focus_enable'})['status']=='NO_VERIFIED_OWNER_ANSWER','no re-enable event')
   after=send(b);ck(after=={**before,'mode':'SHADOW'},'actual Core effective mode changes, state and address unchanged')
   turn=send({'event':'turn','session':SESSION,'requestId':'question','persist':False,'text':b['text']})
   if turn.get('event')=='host_language_request':turn=send({'event':'host_completion','requestId':'question','challenge':turn['challenge'],'prompt_sha256':turn['prompt_sha256'],'answer':'Questa risposta di laboratorio distingue la fonte dalla verifica indipendente.'})
   ck(turn['status']=='PASS_SCOPED' and turn['owner_receipt']['turn']==1 and turn['owner_receipt']['seq']==3,'actual ordinary cognitive turn after veto');ck(turn['oneshell']['slots']['A']==turn['visual']['slots']['A'],'original A parity');ck('focus_selection' not in turn,'no false selection after veto');ck(recv()['reason']=='DIARY_EXPLICIT_OPT_OUT','diary unchanged')
   after=send({**b,'requestId':'fresh'});ck(after['mode']=='SHADOW' and after['stateSeq']==3 and after['turn']==1,'same live owner next state')
  finally:
   p.terminate();p.wait(timeout=5);p.stdin.close();p.stdout.close();p.stderr.close()
 return T.n
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--root',type=pathlib.Path,default=ROOT);a.add_argument('--only',choices=['protocol','node','both'],default='both');v=a.parse_args();print(json.dumps({'protocol':protocol(v.root) if v.only!='node' else None,'node':node(v.root) if v.only!='protocol' else None,'positive_grant':'NOT_RUN','scope':'LOCAL_PROTOCOL_AND_REAL_NO_KEY_NODE'}))
