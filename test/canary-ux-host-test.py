#!/usr/bin/env python3
"""N6 private read-only protocol and exact received-subset journey. No grants/keys."""
import argparse, copy, hashlib, importlib.util, json, os, pathlib, signal, socket, subprocess, sys, tempfile, threading, time, unicodedata, re
ROOT=pathlib.Path(__file__).resolve().parents[1]
ACK='CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY'
ROWS=[dict(claimId='beta',statement='Case Beta has an ordinary independent attestation',sourceId='beta-source',sourceType='document',relation='SUPPORT'),dict(claimId='alpha',statement='Case Alpha shows a disputed operational record',sourceId='alpha-source',sourceType='document',relation='CONTRADICT')]
HEAD='a'*40

def load(p):
 spec=importlib.util.spec_from_file_location('ux_n6',p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m

def norm(t):return re.sub(r'\s+',' ',unicodedata.normalize('NFKC',t)).strip()
def sha(t):return hashlib.sha256(t.encode()).hexdigest()
def addr(b):return sha(json.dumps({k:b[k] for k in ('principal','session','claimId','requestSha256','stateSha256','stateSeq')},sort_keys=True,separators=(',',':')))

def sample():
 q={'text':'  Explain\tclaim  ','requestId':'question','session':'lab'};prior={'seq':2,'turn':0,'state_sha256':'b'*64}
 e={'schema':'ikant-focus-binding/1','source_head':HEAD,'request_id':q['requestId'],'mode':'CANARY','principal':'session-chat-local','session':'lab','claimId':'beta','requestSha256':sha(norm(q['text'])),'stateSha256':prior['state_sha256'],'stateSeq':2,'address':None,'rawRequestSha256':sha(q['text']),'turn':0,'status':'BINDING_CANDIDATE_NOT_AUTHORIZED','authority':0,'new_turn':False,'answer':None,'oneshell':None,'external':'NOT_ATTESTED'};e['address']=addr(e)
 return q,prior,e

def structural(m):
 n=0
 def ck(b,label):
  nonlocal n
  assert b,label;n+=1
 q,prior,e=sample();match=lambda z:m.focus_binding_matches(z,q,prior,HEAD,'CANARY',norm)
 ck(match(e),'valid shape only, NOT a grant')
 for k in e:
  altered=dict(e);del altered[k];ck(not match(altered),'missing '+k)
 ck(not match({**e,'extra':'x'}),'extra')
 for k,v in {'schema':'bad','source_head':'c'*40,'request_id':'other','mode':'SHADOW','principal':'other','session':'foreign','claimId':'?','requestSha256':'f'*64,'stateSha256':'d'*64,'stateSeq':3,'address':'a'*64,'rawRequestSha256':'a'*64,'turn':1,'status':'AUTHORIZED','authority':False,'new_turn':True,'answer':'fake','oneshell':{},'external':'ATTESTED'}.items():
  a={**e,k:v};
  if k in ('principal','session','claimId','requestSha256','stateSha256','stateSeq'):a['address']=addr(a)
  ck(not match(a),'altered '+k)
 ck(not match({**e,'stateSeq':True}),'boolean seq');ck(not match({**e,'turn':False}),'boolean turn')
 ck(not match({**e,'status':'NO_BINDING'}),'no binding cannot carry address')
 ck(match({**e,'status':'NO_BINDING','address':None,'claimId':None}),'negative owner read')
 ck(not m.focus_binding_matches(e,q,{'seq':3,'turn':0},HEAD,'CANARY',norm),'stale seq')
 ck(not m.focus_binding_matches(e,q,{'seq':2,'turn':0,'state_sha256':'f'*64},HEAD,'CANARY',norm),'stale digest')
 ck(not m.focus_binding_matches(e,{**q,'text':q['text']+' '},prior,HEAD,'CANARY',norm),'raw text change even same normalized hash')
 # Startup planning only; abstract positive preflight is a shape test, not a real grant.
 base=dict(mode='CANARY',diary_disposition='OPTED_OUT',source_verified=True,operator_observed=False,preflight=None)
 def plan(**kw):return m.plan_focus_launch(**{**base,**kw})
 ck(plan()=='CANARY_BLOCKED_EXPLICIT_BASELINE_CHOICE','missing operator')
 for k,v,want in [('unresolved',True,'RECONCILE_SAME_ID'),('lost',True,'RECOVER_OR_STOP'),('live',True,'KEEP_LIVE_PIN'),('source_verified',False,'VERIFY_SOURCE'),('diary_disposition','UNDECIDED','DIARY_CHOICE_OR_GRANT_REQUIRED'),('mode',None,'CHOOSE_MODE')]:ck(plan(**{k:v})==want,k)
 ck(plan(mode='SHADOW')=='FRESH_LAUNCH_CANDIDATE_SHADOW','explicit shadow');ck(plan(mode='OFF')=='FRESH_LAUNCH_CANDIDATE_OFF','explicit off')
 pf={'schema':'ikant-focus-launch-preflight/1','mode':'CANARY','status':'PREFLIGHT_SCOPED','authority':0,'ledger':'GENESIS_ONLY','admitted':False,'ledger_write':False,'turn_authorization':'NOT_ATTESTED'}
 ck(plan(operator_observed=True,preflight=pf)=='FRESH_LAUNCH_CANDIDATE_CANARY','abstract gate satisfaction only')
 for k,v in [('schema','bad'),('mode','SHADOW'),('status','UNKNOWN'),('authority',False),('admitted',True),('ledger_write',True),('turn_authorization','ATTESTED')]:ck(plan(operator_observed=True,preflight={**pf,k:v})=='CANARY_BLOCKED_EXPLICIT_BASELINE_CHOICE','preflight '+k)
 ck(plan(operator_observed=1,preflight=pf)=='CANARY_BLOCKED_EXPLICIT_BASELINE_CHOICE','typed operator')
 ck(plan(operator_observed=True,preflight={**pf,'ledger':'NOT_INSPECTED'})=='CANARY_BLOCKED_EXPLICIT_BASELINE_CHOICE','preflight ledger')
 ck(plan(operator_observed=True,preflight={**pf,'grant':True})=='CANARY_BLOCKED_EXPLICIT_BASELINE_CHOICE','preflight extra')
 empty={**e,'stateSeq':0};empty['address']=addr(empty);ck(not m.focus_binding_matches(empty,q,{'seq':0,'turn':0},HEAD,'CANARY',norm),'no candidate on empty initial state')
 request=m._publication_envelope(e);ck(set(request)=={'schema','source_head','request_id','principal','session','claimId','requestSha256','stateSha256','stateSeq','address'},'minimized envelope');ck(q['text'] not in json.dumps(request),'no raw request');ck('ticket' not in request,'no ticket')
 reply={'schema':'ikant-focus-publication/1','source_head':HEAD,'request_id':'question','address':e['address'],'status':'DENIED'}
 ck(m._publication_reply_matches(reply,request),'negative response shape')
 for k,v in [('schema','bad'),('source_head','c'*40),('request_id','other'),('address','c'*64),('status','AUTHORIZED')]:ck(not m._publication_reply_matches({**reply,k:v},request),'reply '+k)
 ck(not m._publication_reply_matches({**reply,'grant':True},request),'extra grant rejected')
 # Test a hypothetical publication report only in parser; cannot authorize a turn.
 ck(m._publication_reply_matches({**reply,'status':'PUBLICATION_REPORTED'},request),'report is not grant')
 return n

def orchestration(m):
 # Hypothetical observations exercise the adapter only; no runtime, keys,
 # tickets, signatures, state seed or grants are generated by this harness.
 n=0
 def ck(b,label):
  nonlocal n
  assert b,label;n+=1
 q,prior,e=sample();pin={"source_head":HEAD,"session":"lab","epoch":"c"*32,"child_pid":123,"carrier_sha256":"d"*64,"carrier_blob":"e"*40}
 p={**pin,"schema":"ikant-host-field-status/1","authority":0,"native_ui_attested":False,"child_alive":True,"journal_readback":"MATCHED_LOCAL_READBACK","failed":False,"pending":False,"reconciling":False,"diary_control_pending":False,"delivery_gap":False,"phase":"TERMINAL","diary_mode":"OPTED_OUT","focus_read_pending":False,"prepared_state":prior,"focus_launch":{"mode_requested":"CANARY"},"focus_preflight_at_launch":{"status":"PREFLIGHT_SCOPED"}}
 first={'status':'OBSERVATION_ONLY','binding':e,'authority':0,'new_turn':False};pub={'schema':'ikant-focus-publication/1','source_head':HEAD,'request_id':q['requestId'],'address':e['address'],'status':'PUBLICATION_REPORTED'}
 saved=m.observe,m._private_exchange
 def run(*,projection=p,read=first,reply=pub,after=first,share=True):
  calls=[];auth=[];reads=0
  def exchange(port,obj,uid,timeout):
   nonlocal reads
   calls.append((port,copy.deepcopy(obj)))
   if port=='carrier':
    reads+=1;return copy.deepcopy(read if reads==1 else after)
   if isinstance(reply,Exception):raise reply
   return copy.deepcopy(reply)
  m.observe=lambda port:{'projection':copy.deepcopy(projection)};m._private_exchange=exchange
  try:r=m.request_focus_publication(carrier_port='carrier',expected_pin=pin,text=q['text'],request_id=q['requestId'],broker_port='operator',broker_uid=0,sharing_authorizer=lambda x:auth.append(x) or share)
  finally:m.observe,m._private_exchange=saved
  assert r['authority']==0 and r['turn_authorization']=='NOT_ATTESTED' and r['new_turn'] is False and r['automatic_retry'] is False
  assert all(x[1].get('op')=='focus_binding' for x in calls if x[0]=='carrier')
  return r['status'],calls,auth
 for label,kwargs,want,ncalls in [
  ('busy',{'projection':{**p,'pending':True}},'SESSION_BLOCKED',0),
  ('shadow',{'projection':{**p,'focus_launch':{'mode_requested':'SHADOW'}}},'BASELINE_ONLY',0),
  ('preflight missing',{'projection':{**p,'focus_preflight_at_launch':None}},'BASELINE_ONLY',0),
  ('stale state',{'read':{**first,'binding':{**e,'stateSha256':'f'*64}}},'BINDING_UNAVAILABLE',1),
  ('no binding',{'read':{**first,'binding':{**e,'status':'NO_BINDING','claimId':None,'address':None}}},'NO_BINDING',1),
  ('no sharing grant',{'share':False},'OPERATOR_SHARING_NOT_AUTHORIZED',1),
  ('denied',{'reply':{**pub,'status':'DENIED'}},'DENIED',2),
  ('subject consent',{'reply':{**pub,'status':'REQUIRES_SUBJECT_CONSENT'}},'REQUIRES_SUBJECT_CONSENT',2),
  ('unavailable',{'reply':{**pub,'status':'UNAVAILABLE'}},'UNAVAILABLE',2),
  ('wrong reply',{'reply':{**pub,'request_id':'foreign'}},'PUBLICATION_NOT_ATTESTED',2),
  ('lost reply',{'reply':OSError('lost')},'PUBLICATION_NOT_ATTESTED',2),
  ('report stale',{'after':{**first,'binding':{**e,'stateSeq':3}}},'BINDING_CHANGED_OR_UNAVAILABLE',3),
  ('report current',{},'PUBLICATION_REPORTED_CORE_RECHECK_REQUIRED',3)]:
  status,calls,auth=run(**kwargs);ck(status==want and len(calls)==ncalls,label)
  ck(sum(x[0]=='operator' for x in calls)<=1,label+' no retry')
  for port,body in calls:
   if port=='operator':ck('text' not in body and 'ticket' not in body and 'rawRequestSha256' not in body,label+' minimized')
 return n

def mutate(path):
 orig=path.read_text();baseline=structural(load(path))+orchestration(load(path));out={}
 lesions={
 'binding_schema':("e['schema']!='ikant-focus-binding/1' or ",''),
 'head':("e['source_head']!=head or ",''),
 'request':("e['request_id']!=q['requestId'] or ",''),
 'session':("e['session']!=q['session'] or ",''),
 'principal':("e['principal']!='session-chat-local' or ",''),
 'mode':(" or e['mode']!=mode",''),
 'answer':("e['answer'] is not None or ",''),
 'authority':("type(e['authority']) is not int or ",''),
 'external':(" or e['external']!='NOT_ATTESTED'",''),
 'raw':("e['rawRequestSha256']!=_hash(q['text']) or ",''),
 'normalized':("if normalize is not None and e['requestSha256']!=_hash(normalize(q['text'])):return False","if False:return False"),
 'state_seq':("e['stateSeq']!=prior['seq'] or ",''),
 'state_hash':("('state_sha256' in prior and prior['state_sha256']!=e['stateSha256'])","False"),
 'address':("return e['address']==_hash(json.dumps(body,sort_keys=True,separators=(',',':'),ensure_ascii=False))","return True"),
 'launch_source':("if source_verified is not True:return 'VERIFY_SOURCE'","if False:return 'VERIFY_SOURCE'"),
 'launch_live':("if live is not False:return 'KEEP_LIVE_PIN'","if False:return 'KEEP_LIVE_PIN'"),
 'launch_diary':("if diary_disposition not in ('READY_SCOPED','OPTED_OUT'):return 'DIARY_CHOICE_OR_GRANT_REQUIRED'","if False:return 'DIARY_CHOICE_OR_GRANT_REQUIRED'"),
 'launch_operator':("operator_observed is not True or ",''),
 'launch_admitted':("preflight.get('admitted') is not False or ",''),
 'reply_address':(" and reply['address']==request['address']",''),
 'reply_grant':("set(reply)=={'schema','source_head','request_id','address','status'} and ",''),
 'empty_state':("if prior['seq']==0:return False", "if False:return False"),
 'launch_ledger':("or preflight.get('ledger') not in ('GENESIS_ONLY','WATERMARK_CHECK_DEFERRED_TO_CORE') ",''),
 'sharing':("if not callable(sharing_authorizer) or sharing_authorizer(dict(request)) is not True:return result('OPERATOR_SHARING_NOT_AUTHORIZED')","if False:return result('OPERATOR_SHARING_NOT_AUTHORIZED')"),
 'report_drift':("if after!=first:return result('BINDING_CHANGED_OR_UNAVAILABLE')","if False:return result('BINDING_CHANGED_OR_UNAVAILABLE')"),
 'report_authority':("'turn_authorization':'NOT_ATTESTED','new_turn':False","'turn_authorization':'ATTESTED','new_turn':False"),

 }
 try:
  for name,(a,b) in lesions.items():
   # Some inherited functions have analogous conditions; mutate the N6 suffix only.
   prefix,body=orig.split('# CANARY UX:',1);assert body.count(a)==1,(name,body.count(a));path.write_text(prefix+'# CANARY UX:'+body.replace(a,b));compile(path.read_text(),str(path),'exec')
   try:structural(load(path));orchestration(load(path))
   except AssertionError as ex:out[name]={'result':'KILLED','counterexample':str(ex)}
   else:out[name]={'result':'SURVIVED'}
  path.write_text(orig+'\n# neutral test\n');assert structural(load(path))+orchestration(load(path))==baseline
 finally:path.write_text(orig)
 assert structural(load(path))+orchestration(load(path))==baseline
 return baseline,out

def call(port,obj):
 with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as s:
  s.settimeout(4);s.connect(str(port));s.sendall((json.dumps(obj,ensure_ascii=False)+'\n').encode());raw=s.makefile('rb').readline(1048577)
 return json.loads(raw)
def poll(port):
 for _ in range(500):
  e=call(port,{'op':'next'}).get('event')
  if e is not None:return e
  time.sleep(.02)
 raise AssertionError('no child event')

def journey(root,archive,head,digest,allowed=True):
 n=0
 def ck(b,label):
  nonlocal n
  assert b,label;n+=1
 with tempfile.TemporaryDirectory(prefix='ux-n6-journey-') as td:
  d=pathlib.Path(td)/'carrier';env={k:v for k,v in os.environ.items() if k in ('PATH','HOME','LANG','LC_ALL','TZ','SYSTEMROOT')};env.update(IKANT_FOCUS_MODE='SHADOW',IKANT_DIARY_AUTO_ENABLED='0')
  cmd=[sys.executable,'-I','-B',str(root/'scripts/session-host-carrier.py'),'--directory',str(d),'--archive',str(archive),'--expected-archive-sha256',digest,'--head',head,'--session','ux-n6-journey','--operator-focus-env']
  if allowed:cmd+=['--operator-k2-preparation']
  p=subprocess.Popen(cmd,cwd=root,env=env,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,start_new_session=True)
  try:
   port=d/'port'
   for _ in range(400):
    if port.exists():break
    assert p.poll() is None,('early exit '+p.stderr.read().decode() if p.poll() is not None else '');time.sleep(.025)
   ck(port.exists(),'socket');boot=poll(port);ck(boot['status']=='PASS_SCOPED','original boot')
   def status():return call(port,{'op':'projection_status'})['projection']
   q=status();pin={k:q[k] for k in ('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')};journal=d/'journal.json'
   raw='  Explain\t'+ROWS[0]['statement']+'  ';obj={'op':'focus_binding','text':raw,'requestId':'question','expectedPin':pin}
   def deny(o,label):
    old=journal.read_bytes();ck(call(port,o)['status']=='BLOCKED_OR_UNCERTAIN',label);ck(journal.read_bytes()==old,label+' journal')
   deny(obj,'before diary');ck(call(port,{'op':'opt_out'})['status']=='CONTROL_ATTEMPTED','diary optout');ck(poll(port)['status']=='OPTED_OUT','observed optout')
   if not allowed:deny(obj,'lane not authorized');return {'assertions':n,'allowed':False,'actual_turns':0}
   old=journal.read_bytes();r=call(port,obj);ck(r['binding']['status']=='NO_BINDING','empty binding');ck(r['binding']['stateSeq']==0 and r['binding']['turn']==0,'empty seq');ck(journal.read_bytes()==old,'read-only journal');ck(call(port,{'op':'next'})['event'] is None,'no queued A')
   for i,data in enumerate(ROWS):
    ck(call(port,{'op':'prepare_evidence','requestId':'k2-'+str(i),'data':data,'expectedPin':pin,'ack':ACK})['status']=='DISPATCH_ATTEMPTED','explicit preparation');r=poll(port);ck(r['status']=='APPLIED' and r['seq']==i+1 and r['turn']==0,'preparation no turn')
   prior=status()['prepared_state'];old=journal.read_bytes();r=call(port,obj);e=r['binding'];ck(r['status']=='OBSERVATION_ONLY' and e['status']=='BINDING_CANDIDATE_NOT_AUTHORIZED','real owner binding');ck(e['stateSha256']==prior['state_sha256'] and e['stateSeq']==2 and e['turn']==0,'same state');ck(e['rawRequestSha256']==sha(raw) and e['requestSha256']==sha(norm(raw)) and e['address']==addr(e),'request and address');ck(e['new_turn'] is False and e['answer'] is None and e['authority']==0,'no admission');ck(journal.read_bytes()==old,'no journal write');ck(call(port,obj)==r,'repeat read unchanged');ck(journal.read_bytes()==old,'same journal');ck(call(port,{'op':'next'})['event'] is None,'no queued event');
   deny({**obj,'expectedPin':{**pin,'epoch':'0'*32}},'wrong pin');deny({**obj,'requestId':'k2-0'},'reused K2 ID');deny({**obj,'ticket':{}},'undeclared grant');deny({**obj,'text':'\u0000'},'invalid text');
   # Actual carrier SHADOW must never contact an operator; no keys or grants.
   m=load(root/'scripts/host-continuity.py');calls=[]
   op=m.request_focus_publication(carrier_port=port,expected_pin=pin,text=raw,request_id='question',broker_port=pathlib.Path(td)/'absent',broker_uid=os.geteuid(),sharing_authorizer=lambda r:calls.append(r) or True)
   ck(op['status']=='BASELINE_ONLY' and op['turn_authorization']=='NOT_ATTESTED' and not calls,'no service request in SHADOW')
   ck(call(port,{'op':'turn','text':raw,'requestId':'question','expectedPin':pin})['status']=='DISPATCH_ATTEMPTED','original dispatch once')
   owner=poll(port)
   if owner.get('event')=='host_language_request':
    ck(call(port,{'op':'complete','answer':'Isolated test response: attributed claims do not attest external truth.'})['status']=='COMPLETION_ATTEMPTED','host relay');owner=poll(port)
   receipt=owner['owner_receipt'];ck(owner['status']=='PASS_SCOPED' and owner['oneshell']['slots']['A']==owner['visual']['slots']['A'],'original A');ck(receipt['request_sha256']==e['requestSha256'] and receipt['seq']==3 and receipt['turn']==1,'exact correlated turn');ck('focus_selection' not in owner,'no false effect');diary=poll(port);ck(diary['reason']=='DIARY_EXPLICIT_OPT_OUT','diary');
   q=status();ck(q['phase']=='TERMINAL' and q['journal_readback']=='MATCHED_LOCAL_READBACK' and not q['focus_read_pending'],'terminal');deny(obj,'used request cannot bind again');fresh=call(port,{**obj,'requestId':'fresh'})['binding'];ck(fresh['stateSeq']==3 and fresh['turn']==1 and fresh['address']!=e['address'],'stale publication invalidation');
   return {'assertions':n,'allowed':True,'preparations':2,'actual_turns':1,'positive_canary':'NOT_RUN_NO_GRANT','read_only_journal':'UNCHANGED'}
  finally:
   if p.poll() is None:
    os.killpg(p.pid,signal.SIGTERM)
    try:p.wait(timeout=5)
    except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait(timeout=5)
   p.stderr.close()

def private_negative(m):
 # Real AF_UNIX transport and denial only. No signed context or simulated grant.
 q,prior,e=sample();request=m._publication_envelope(e);received=[]
 with tempfile.TemporaryDirectory(prefix='ux-n6-broker-deny-') as td:
  port=pathlib.Path(td)/'broker';os.chmod(td,0o700)
  with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as server:
   server.bind(str(port));os.chmod(port,0o600);server.listen(1);server.settimeout(3)
   def run():
    s,_=server.accept()
    with s:
     received.append(json.loads(s.makefile('rb').readline(8193)));reply={'schema':'ikant-focus-publication/1','source_head':HEAD,'request_id':request['request_id'],'address':request['address'],'status':'DENIED'};s.sendall((json.dumps(reply)+'\n').encode())
   t=threading.Thread(target=run,daemon=True);t.start();r=m._private_exchange(port,request,os.geteuid(),2);t.join(3)
   assert not t.is_alive() and received==[request] and r['status']=='DENIED' and m._publication_reply_matches(r,request)
   os.chmod(port,0o666)
   try:m._private_exchange(port,request,os.geteuid(),1)
   except ValueError:pass
   else:raise AssertionError('unsafe socket accepted')
   assert len(received)==1
 return 3

def main():
 p=argparse.ArgumentParser();p.add_argument('--archive',required=True);p.add_argument('--head',required=True);p.add_argument('--digest',required=True);p.add_argument('--out',required=True);a=p.parse_args();archive=pathlib.Path(a.archive).resolve()
 with tempfile.TemporaryDirectory(prefix='ux-n6-received-') as td:
  root=pathlib.Path(td)/'verified';v=load(ROOT/'scripts/verify-session-handoff.py');assert v.verify_and_extract(archive,a.head,a.digest,root)['files']==34
  path=root/'scripts/host-continuity.py';n,mutants=mutate(path);neg=private_negative(load(path));journeys=[journey(root,archive,a.head,a.digest,False),journey(root,archive,a.head,a.digest,True)]
 result={'schema':'canary-ux-n6-local-evidence/1','authority':0,'structural_assertions':n,'mutants':mutants,'private_negative_assertions':neg,'journeys':journeys,'neutral':'SURVIVED','restored':'PASS','positive_canary':'NOT_RUN_NO_REAL_GRANT'};pathlib.Path(a.out).write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result));assert all(x['result']=='KILLED' for x in mutants.values()),'mutants survived'
if __name__=='__main__':main()
