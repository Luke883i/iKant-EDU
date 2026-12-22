#!/usr/bin/env python3
"""Received OneShell /3 reference journey; no native UI, real grants or network."""
import argparse,base64,hashlib,importlib.util,json,os,pathlib,socket,subprocess,sys,tempfile,threading,time
ROOT=pathlib.Path(__file__).resolve().parents[1]

def load(p):
 s=importlib.util.spec_from_file_location('os133_'+p.stem,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m

def run(archive,head,digest,verifier):
 checks=[]
 def ck(label,ok):
  assert ok,label;checks.append(label)
 with tempfile.TemporaryDirectory(prefix='os133-received-') as td:
  w=pathlib.Path(td);root=w/'source';v=load(verifier);r=v.verify_and_extract(archive,head,digest,root)
  ck('exact_current_profile',r['files']==36 and r['handoff_host']['profile']=='FIELD3_HOST_EXTENSION/3')
  c=load(root/'scripts/session-host-carrier.py');s=c.authenticated_stage_zero(archive,digest,head,w/'second-read',root/'scripts/verify-session-handoff.py');ck('stage0_carrier_readback',s==r)
  ext=c.load_field_compiler(root,r,head);ck('compiler_bound',len(ext)==3)
  for name in ('oneshell-consumer.py','oneshell-last-mile.py'):
   p=root/'scripts'/name;b=p.read_bytes();p.write_bytes(b+b'\n# negative readback fixture\n')
   try:
    try:c.load_field_compiler(root,r,head)
    except c.GuardError as e:ck('reject_modified_'+name,str(e)=='FIELD_COMPONENT_MISMATCH')
    else:raise AssertionError('unbound component '+name)
   finally:p.write_bytes(b)
  ext=c.load_field_compiler(root,r,head)
  brand=load(root/'scripts/host-brand-plan.py');a=brand.v3_handoff_assets(root,head=head,trusted_head=head);ck('canonical_assets',set(a['assets'])=={'logo','voice'} and all(brand.brand.checked(k,b) for k,b in a['assets'].items()))
  child=c.Carrier(w/'carrier',root,head,'os133-received-lab',lock_path=root/'source-lock.json',env={},field_extension=ext)
  try:
   ck('node_bootstrap',child.next(15)['status']=='PASS_SCOPED');child.diary('status');ck('diary_status',child.next(15)['event']=='diary_status');child.opt_out();ck('explicit_opt_out',child.next(15)['status']=='OPTED_OUT')
   f=child.field_plan();ck('ready',f['plan']['phase']=='READY');m=load(root/'scripts/oneshell-last-mile.py');scope=dict(expected_plan_sha256=f['plan_sha256'],head=head,trusted_head=head,frame_id='os133-received-lab',assets=a['assets'],metadata=a['metadata'],rights={'logo':True,'voice':True},surface='isolated-reference',configuration='1.0.133',public_fetch_allowed=True,public_attempt_authorized=True)
   packet=m.prepare(f,local_preview_authorized=True,**scope);ck('determinism',packet==m.prepare(f,local_preview_authorized=True,**scope));view=packet['consumer']['recipe']['view'];ck('six_slots',view['order']==['ESITO','A','B','PROVA','EDGE','NEXT'] and view['A']=='');ck('six_safe_next',len(view['NEXT']['proposals'])==6 and all(not p['dispatch'] and p['revalidate'] for p in view['NEXT']['proposals']));ck('native_boundary',packet['native_visibility']=='NOT_ATTESTED' and packet['authority']==0 and all(row['native']['visibility']=='NOT_ATTESTED' for row in packet['roles']))
   ck('html_digest',hashlib.sha256(packet['consumer']['html'].encode()).hexdigest()==packet['consumer']['html_sha256'])
   # Exercise two real original Core turns on the same received carrier, not a fabricated FIELD event.
   pin_keys=('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')
   pin={k:child.projection_status()[k] for k in pin_keys}
   # Exercise the actual same-UID socket, not an external manually rebuilt scope.
   worker=threading.Thread(target=c.serve_local,args=(child,),daemon=True);worker.start()
   port=child.directory/'port'
   for _ in range(100):
    if port.exists():break
    time.sleep(.02)
   def reference(frame,obs=None,allowed=True,expected=pin,uncertain=False):
    with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as conn:
     conn.settimeout(15);conn.connect(str(port));conn.sendall((json.dumps({'op':'oneshell_reference','expectedPin':expected,'frameId':frame,'ownerObservation':obs,'localPreviewAuthorized':allowed,'pendingOriginal':False,'uncertainEffect':uncertain})+'\n').encode())
     with conn.makefile('rb') as f:return json.loads(f.readline())
   before=child.projection_status();offline=reference('offline-ready')
   ck('offline_reference_deterministic',offline==reference('offline-ready') and child.projection_status()==before)
   ck('offline_canonical_no_raw',offline['consumer']['html'].count('data:image/png;base64,')==2 and all(r['local']['selection']=='LOCAL_IMAGE_SELECTED' and r['uri_candidate'] is None for r in offline['roles']) and all(r['uri'] is None and r['local_embedded'] is True for r in offline['consumer']['recipe']['roles']))
   ck('offline_no_native_grant',offline['native_visibility']=='NOT_ATTESTED' and offline['authority']==0 and offline['effect']=='NONE')
   ck('offline_exact_asset_bytes',all('data:image/png;base64,'+base64.b64encode(data).decode() in offline['consumer']['html'] for data in a['assets'].values()))
   isolated=dict(scope,surface='verified-local-reference',local_reference_only=True,public_fetch_allowed=False,public_attempt_authorized=False)
   no_raw=m.prepare(f,local_preview_authorized=True,**isolated);ck('offline_packet_matches_plan',no_raw['consumer']['recipe']['view']==offline['consumer']['recipe']['view'])
   invalid=dict(isolated,metadata={});ck('offline_requires_bound_metadata',all(r['local']['selection']!='LOCAL_IMAGE_SELECTED' for r in m.prepare(f,local_preview_authorized=True,**invalid)['roles']))
   blocked=dict(isolated,denied=('all',));ck('offline_respects_denial',all(r['local']['selection']!='LOCAL_IMAGE_SELECTED' for r in m.prepare(f,local_preview_authorized=True,**blocked)['roles']))
   try:m.prepare(f,local_preview_authorized=True,**dict(isolated,public_fetch_allowed=True))
   except ValueError:ck('offline_reject_raw_scope_mixing',True)
   else:raise AssertionError('local scope mixed with RAW')
   denied=reference('offline-denied',allowed=False);ck('offline_permission_denial','data:image/png;base64,' not in denied['consumer']['html'] and all(r['local']['selection']!='LOCAL_IMAGE_SELECTED' for r in denied['roles']))
   ck('offline_wrong_pin',reference('offline-wrong-pin',expected={**pin,'epoch':'wrong'})['status']=='BLOCKED_OR_UNCERTAIN')
   helper=root/'scripts/oneshell-consumer.py';original_bytes=helper.read_bytes();helper.write_bytes(original_bytes+b'\n# changed after launch\n')
   try:ck('offline_reject_postlaunch_drift',reference('offline-drift')['status']=='BLOCKED_OR_UNCERTAIN')
   finally:helper.write_bytes(original_bytes)
   for i,question in enumerate(('Sei cosciente?','Quali sono i limiti di una ricevuta locale?'),1):
    request_id='os133-turn-'+str(i);child.turn(question,request_id,pin);event=child.next(15)
    if event.get('schema')==c.ENVELOPE:
     child.complete('Risposta di laboratorio: una ricevuta locale non prova una verifica indipendente.');event=child.next(15)
    receipt=event['owner_receipt'];ck('fresh_owner_'+str(i),event['status']=='PASS_SCOPED' and event['new_turn'] is True and event['source_git_head']==head and receipt['request_id']==request_id and receipt['turn']==i)
    diary=child.next(15);ck('matched_diary_'+str(i),diary['request_id']==request_id and diary['reason']=='DIARY_EXPLICIT_OPT_OUT')
    fresh=child.field_plan();ck('admitted_field_'+str(i),fresh['plan']['phase']=='ADMITTED')
    observed={'head':event['source_git_head'],'new_turn':event['new_turn'],**{k:receipt[k] for k in ('turn','seq','answer_sha256','request_sha256','state_sha256')}}
    live_scope=dict(scope,expected_plan_sha256=fresh['plan_sha256'],frame_id=request_id)
    live=m.prepare(fresh,owner_observation=observed,local_preview_authorized=True,**live_scope)
    original=event['oneshell']['slots']['A'];view=live['consumer']['recipe']['view']
    ck('original_A_'+str(i),bool(original) and view['A']==original==event['visual']['slots']['A'] and hashlib.sha256(original.encode()).hexdigest()==receipt['answer_sha256'])
    ck('same_pin_'+str(i),{k:child.projection_status()[k] for k in pin_keys}==pin)
    ck('cached_A_empty_'+str(i),m.prepare(fresh,local_preview_authorized=True,**live_scope)['consumer']['recipe']['view']['A']=='')
    try:m.prepare(fresh,owner_observation={**observed,'turn':i+1},local_preview_authorized=True,**live_scope)
    except ValueError:ck('reject_wrong_fresh_owner_'+str(i),True)
    else:raise AssertionError('wrong fresh owner accepted')
    ck('no_native_claim_'+str(i),live['native_visibility']=='NOT_ATTESTED' and live['authority']==0 and live['new_turn'] is False)
    before=child.projection_status();actual=reference(request_id,observed)
    ck('socket_original_A_'+str(i),actual['consumer']['recipe']['view']['A']==original and actual['consumer']['html'].count('data:image/png;base64,')==2)
    ck('socket_cached_empty_'+str(i),reference(request_id)['consumer']['recipe']['view']['A']=='')
    ck('socket_wrong_owner_'+str(i),reference(request_id,{**observed,'turn':i+1})['status']=='BLOCKED_OR_UNCERTAIN')
    ck('socket_uncertain_no_new_A_or_assets_'+str(i),reference(request_id,observed,uncertain=True)['consumer']['recipe']['view']['A']=='' and all(r['local']['selection']!='LOCAL_IMAGE_SELECTED' for r in reference(request_id,observed,uncertain=True)['roles']))
    ck('socket_read_only_'+str(i),child.projection_status()==before)

  finally:child.close()
  env={k:val for k,val in os.environ.items() if k in ('PATH','HOME','LANG','TZ')};diagdir=w/'diagnostic';res=subprocess.run([sys.executable,'-I',str(root/'scripts/session-host-carrier.py'),'--directory',str(diagdir),'--archive',str(archive),'--expected-archive-sha256',digest,'--head',head,'--session','os133-diag','--operator-readiness-only','CANARY'],capture_output=True,text=True,env=env,timeout=30)
  ck('canary_unprovisioned_exit',res.returncode==2);report=json.loads(res.stdout);ck('no_cognitive_runtime',report['cognitive_runtime_started'] is False and not diagdir.exists() and report['authority']==0);ck('no_grant',report['focus']['reason']=='FOCUS_MODE_NOT_PROVISIONED')
 return {'schema':'oneshell-133-received-test/1','head':head,'archive_sha256':digest,'checks':checks,'scope':'RECEIVED_LOCAL_REFERENCE_ONLY','authority':0,'native_visibility':'NOT_ATTESTED','operator_grant':'NOT_OBSERVED'}

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--archive',type=pathlib.Path,required=True);p.add_argument('--head',required=True);p.add_argument('--digest',required=True);p.add_argument('--out',type=pathlib.Path,required=True);p.add_argument('--verifier',type=pathlib.Path,default=ROOT/'scripts/verify-session-handoff.py');a=p.parse_args();r=run(a.archive.resolve(),a.head,a.digest,a.verifier.resolve());a.out.write_text(json.dumps(r,indent=2)+'\n');print('OneShell 1.0.133 received reference checks:',len(r['checks']))
