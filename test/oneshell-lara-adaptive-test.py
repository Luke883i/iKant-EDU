"""LARA/2 controlled adapter and multichannel selection. No real native adapter,
network, external grant, or user session. All alternative evidence is synthetic.
"""
import copy, hashlib, importlib.util, itertools, json, pathlib, sys, socket, threading, time
ROOT=pathlib.Path(__file__).resolve().parents[1]
ROLES=('logo','voice'); METHODS=('pinned_public_url','native_bytes','project_image_source')
PROFILE='1.0.136-lara2'; HEAD='dd0f36edfc425d9bc07f4daa85f008ad77114eb5'
ORDER=['ESITO','A','B','PROVA','EDGE','NEXT']
def load(p):
 s=importlib.util.spec_from_file_location('adaptive_'+p.stem,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def canon(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False).encode()
def sha(x):return hashlib.sha256(x).hexdigest()
def data(root,head):
 p=load(root/'scripts/host-brand-plan.py');a={r:(root/'assets/branding'/p.brand.SPECS[r][0]).read_bytes() for r in ROLES};m={r:dict(repository=p.brand.REPOSITORY,path='assets/branding/'+p.brand.SPECS[r][0],blob=p.brand.SPECS[r][1],size=len(a[r]),head=head) for r in ROLES};return p,a,m
def recipe(head=HEAD,phase='READY',eligible=True):
 return dict(schema='ikant-oneshell-frame/3.1',head=head,configuration=PROFILE,surface='project-fixture',frame_id='fixture',view=dict(order=ORDER,frame_count=1,identity={'new_image_attempt_eligible':eligible},A='fixture original' if phase=='ADMITTED' else '',phase=phase),layout=dict(order=ORDER,frame_count=1),roles=[],route_assurance='NO_PUBLIC_REFERENCE_ATTEMPT',authority=0,new_turn=False,native_visibility='NOT_ATTESTED')
def descriptor(p,role,method,head=HEAD,surface='project-fixture',adapter=None):
 return dict(role=role,method=method,adapter=adapter or method,head=head,surface=surface,configuration=PROFILE,asset_sha256=p.brand.SPECS[role][2],evidence_sha256='e'*64,handle=role+':'+method,authorized=True,qualification_observed=True)
def scope(p,rights=3,public=3,alts=15,refuted=(),denied=False,head=HEAD):
 return dict(rights={r:bool(rights&(1<<i)) for i,r in enumerate(ROLES)},public_fetch_allowed=bool(public&1),public_attempt_authorized=bool(public&2),denial_observed=denied,alternatives=[descriptor(p,r,m,head) for i,(r,m) in enumerate(itertools.product(ROLES,METHODS[1:])) if alts&(1<<i)],refuted=[dict(role=r,adapter=m,head=head,surface='project-fixture',configuration=PROFILE,evidence_sha256='f'*64,outcome='PREFLIGHT_UNAVAILABLE') for r,m in refuted])
def method(row):return row['transport']['method'] if row['transport'] else None

def capture_for(p,r,ad):
 return dict(binding={**{k:r[k] for k in ('head','frame_id','surface','configuration')},'recipe_sha256':sha(canon(r)),'plan_sha256':ad['plan_sha256']},channel='NATIVE_CLIENT_CAPTURE',frame_count=1,order=ORDER,overflow=False,images=[dict(role=x['role'],anchor=x['anchor'],transport=x['transport'],natural=list(p.brand.SPECS[x['role']][4]),geometry=[x['display_px']]*2,loaded=True,visible=True,alt_fallback=False,first=True,inside=True) for x in ad['anchors'] if x['transport'] is not None])

def fixture_reservation(r,ad):
 # Independent scenario-local authority fixture, never an actual native adapter.
 lock=threading.Lock();consumed=False
 def reserve(digest):
  nonlocal consumed
  with lock:
   if consumed or digest!=ad['plan_sha256']:return {'status':'BLOCKED_OR_UNCERTAIN'}
   consumed=True
   return dict(status='ADAPTIVE_PUBLICATION_RESERVED',frame_id=r['frame_id'],recipe_sha256=ad['base_recipe_sha256'],plan_sha256=digest)
 return reserve
def campaign(root=ROOT,quick=False):
 p,a,m=data(root,HEAD);r=recipe();counts={'cases':0,'mismatches':0,'both_selected':0,'partial':0,'none':0,'rescued_over_raw':0,'common_blocked':0};paths={x:0 for x in METHODS};families={};adapters=('raw-markdown',*METHODS[1:])
 # 4 rights x 4 public combinations x 16 alternative masks x 64 role-specific
 # negative masks x 8 common/uncertain flags = 131072 distinct combinations.
 # No random repetitions. The independent oracle uses a truth-table, not planner code.
 domain=itertools.product(range(4),range(4),range(16),range(64),range(8))
 if quick:domain=itertools.islice(domain,2048)
 for rights,public,alts,negative,flags in domain:
  denied=bool(flags&1);blocked=bool(flags&2);uncertain=bool(flags&4);r['view']['identity']['new_image_attempt_eligible']=not uncertain
  fences=[(role,adapter) for j,(role,adapter) in enumerate(itertools.product(ROLES,adapters)) if negative&(1<<j)]
  s=scope(p,rights,public,alts,fences,denied);c=p.adaptive_candidates(r,s,a,m,blocked=blocked);ad=p.adaptive_adoption(r,c)
  expected=[]
  for i,role in enumerate(ROLES):
   bits=[public==3,bool(alts&(1<<(2*i))),bool(alts&(1<<(2*i+1)))];valid=[bits[j] and not negative&(1<<(3*i+j)) for j in range(3)]
   expected.append(next((METHODS[j] for j in range(3) if valid[j]),None) if not flags and rights&(1<<i) else None)
  actual=[method(x) for x in ad['anchors']]
  assert actual==expected,('selection',rights,public,alts,negative,flags,actual,expected)
  # Verify that a common block suppresses *all* routes; no compensating native route.
  n=sum(x is not None for x in actual);counts['cases']+=1;counts['both_selected' if n==2 else 'partial' if n==1 else 'none']+=1
  if flags:counts['common_blocked']+=1
  raw=sum(1 for i in range(2) if not flags and rights&(1<<i) and public==3 and not negative&(1<<(3*i)))
  if n>raw:counts['rescued_over_raw']+=1
  for x in actual:
   if x:paths[x]+=1
  families[str(flags)]=families.get(str(flags),0)+1
 counts.update(domain=131072,paths=paths,flags=families,unique_tuples=counts['cases'],scope='EXHAUSTIVE_FINITE_SELECTION_NOT_CLIENT_RATE');return counts

def controls(root=ROOT):
 p,a,m=data(root,HEAD);r=recipe(phase='ADMITTED');checks=[]
 def ck(label,ok):assert ok,label;checks.append(label)
 def reject(label,fn,code):
  try:fn()
  except ValueError as e:ck(label,str(e)==code)
  else:raise AssertionError(label)
 def plan(s,old=None,used=(),fences=()):return p.adaptive_adoption(r,p.adaptive_candidates(r,s,a,m,refuted=fences),old,refuted=set(fences)|{(x['role'],x['adapter']) for x in s['refuted']},used=used)
 calls=[]
 def reader(label,result):
  def read():calls.append(label);return result
  return read
 ck('acquisition project first',p.adaptive_acquire('logo',{'zip':(True,reader('zip',a['logo'])),'project':(True,reader('project',a['logo']))})==('project',a['logo']) and calls==['project'])
 calls.clear();ck('acquisition unavailable then ZIP then Git',p.adaptive_acquire('logo',{'project':(True,reader('project',None)),'zip':(True,reader('zip',None)),'git':(True,reader('git',a['logo']))})==('git',a['logo']) and calls==['project','zip','git'])
 calls.clear();ck('source denial not queried',p.adaptive_acquire('logo',{'project':(False,reader('project',a['logo'])),'zip':(True,reader('zip',a['logo']))})[0]=='zip' and calls==['zip'])
 calls.clear();reject('corrupt source stops fallback',lambda:p.adaptive_acquire('logo',{'project':(True,reader('project',b'bad')),'zip':(True,reader('zip',a['logo']))}),'ADAPTIVE_SOURCE_CORRUPT');ck('no source substitution after corruption',calls==['project'])
 s=scope(p,public=0);ad=plan(s);ck('native bytes fallback for both',all(method(x)=='native_bytes' for x in ad['anchors']))
 s['alternatives'][0]['surface']='foreign';ck('foreign surface cannot qualify',method(plan(s)['anchors'][0])=='project_image_source')
 for field,value in [('head','a'*40),('configuration','foreign'),('asset_sha256','0'*64)]:
  s=scope(p,public=0,alts=1);s['alternatives'][0][field]=value;ck('foreign '+field,method(plan(s)['anchors'][0]) is None)
 for field in ('authorized','qualification_observed'):
  s=scope(p);s['alternatives'][0][field]=False;ck('explicit '+field+' required',not p.adaptive_scope_valid(s))
 s=scope(p,public=0,alts=0);ck('no invented alternative',all(method(x) is None for x in plan(s)['anchors']))
 s=scope(p);old=plan(s);used=p.adaptive_used(old);ck('RAW preferred',all(method(x)=='pinned_public_url' for x in old['anchors']))
 s=scope(p,refuted=[('logo','raw-markdown')]);new=plan(s,old,used);ck('prepublication route switch only affected role',method(new['anchors'][0])=='native_bytes' and new['anchors'][1]==old['anchors'][1] and p.adaptive_gain(old,new,{('logo','raw-markdown')}))
 reject('scope withdrawal not route refutation',lambda:plan(scope(p,rights=2),old,used),'ADAPTIVE_RETAINED_ROUTE_LOST')
 used|=p.adaptive_used(new);s=scope(p,refuted=[('logo','raw-markdown'),('logo','native_bytes')]);third=plan(s,new,used);ck('second independent alternative',method(third['anchors'][0])=='project_image_source' and third['anchors'][1]==old['anchors'][1]);used|=p.adaptive_used(third)
 s=scope(p,refuted=[('logo','raw-markdown'),('logo','native_bytes'),('logo','project_image_source')]);fourth=plan(s,third,used);ck('all exhausted retain eligible peer',method(fourth['anchors'][0]) is None and fourth['anchors'][1]==old['anchors'][1]);ck('no recycling a used method',plan(scope(p),fourth,used)['anchors'][0]['transport'] is None)
 bad=scope(p,refuted=[('all','raw-markdown')]);bad['refuted'][0]['surface']='foreign';reject('foreign negative cannot fence route',lambda:plan(bad),'ADAPTIVE_REFUTATION_SCOPE_MISMATCH')
 ck('common adapter failure spans both roles',all(method(x)=='native_bytes' for x in plan(scope(p,refuted=[('all','raw-markdown')]))['anchors']))
 ck('common denial fences all routes',all(method(x) is None for x in plan(scope(p,denied=True))['anchors']))
 ck('same pin negative carried across frames',all(method(x)=='native_bytes' for x in plan(scope(p),fences=[('all','raw-markdown')])['anchors']))
 # One actual adapter input, controlled egress. Exact draft is compared before invocation.
 mixed=plan(scope(p,refuted=[('logo','raw-markdown')]));out=[]
 exact=canon({'recipe':r,'adoption':mixed});sub=p.adaptive_publisher(r,mixed,expected_plan_sha256=mixed['plan_sha256'],assets=a,reserve=fixture_reservation(r,mixed),publish=lambda draft,orig:out.append((draft,orig)) or True)
 ck('legacy publisher cannot bypass adaptive gate',p.mna_publish_v31(r,expected_recipe_sha256=sha(canon(r)),draft=canon(r),publish=lambda *x:out.append(x) or True)['status']=='ADAPTIVE_CONTROLLED_BOUNDARY_REQUIRED' and not out)
 ck('draft omission caught before any call',sub(exact+b' ')=='ADAPTIVE_DRAFT_MISMATCH' and not out)
 ck('corrected actual draft one call',sub(exact)=='ADAPTIVE_CALL_RETURNED_NO_CAPTURE' and len(out)==1 and out[0][0]==exact and dict(out[0][1])==a)
 ck('second publication denied',sub(exact)=='ADAPTIVE_RETIRED' and len(out)==1)
 sub=p.adaptive_publisher(r,mixed,expected_plan_sha256=mixed['plan_sha256'],assets=a,reserve=fixture_reservation(r,mixed),publish=lambda *x:False);ck('uncertain callback never retried',sub(exact)=='ADAPTIVE_CALL_UNCERTAIN' and sub(exact)=='ADAPTIVE_RETIRED')
 sub=p.adaptive_publisher(r,mixed,expected_plan_sha256=mixed['plan_sha256'],assets=a,reserve=fixture_reservation(r,mixed),publish=lambda *x:True);ck('bounded draft correction',sub(b'wrong')=='ADAPTIVE_DRAFT_MISMATCH' and sub(b'wrong')=='ADAPTIVE_DRAFT_MISMATCH' and sub(exact)=='ADAPTIVE_RETIRED')
 reject('forged plan binding',lambda:p.adaptive_publisher(r,mixed,expected_plan_sha256='0'*64,assets=a,reserve=fixture_reservation(r,mixed),publish=lambda *x:True),'ADAPTIVE_BINDING_INVALID')
 bad=copy.deepcopy(r);bad['view']['A']='altered';reject('original A immutable',lambda:p.adaptive_publisher(bad,mixed,expected_plan_sha256=mixed['plan_sha256'],assets=a,reserve=fixture_reservation(r,mixed),publish=lambda *x:True),'ADAPTIVE_BINDING_INVALID')
 bad=dict(a,logo=b'bad');reject('exact original bytes mandatory',lambda:p.adaptive_publisher(r,mixed,expected_plan_sha256=mixed['plan_sha256'],assets=bad,reserve=fixture_reservation(r,mixed),publish=lambda *x:True),'ADAPTIVE_ASSET_INVALID')
 capture=dict(binding={**{k:r[k] for k in ('head','frame_id','surface','configuration')},'recipe_sha256':sha(canon(r)),'plan_sha256':mixed['plan_sha256']},channel='NATIVE_CLIENT_CAPTURE',frame_count=1,order=ORDER,overflow=False,images=[dict(role=x['role'],anchor=x['anchor'],transport=x['transport'],natural=list(p.brand.SPECS[x['role']][4]),geometry=[x['display_px']]*2,loaded=True,visible=True,alt_fallback=False,first=True,inside=True) for x in mixed['anchors']])
 ck('normalized capture not independent pixels',p.adaptive_capture(r,mixed,capture)=='NATIVE_CAPTURE_CONTENT_MATCHED_OBSERVER_UNATTESTED');bad=copy.deepcopy(capture);bad['images'][0]['visible']=False;ck('actual role content mismatch',p.adaptive_capture(r,mixed,bad)=='ADAPTIVE_CAPTURE_CONTENT_REFUTED');bad=copy.deepcopy(capture);bad['binding']['plan_sha256']='0'*64;ck('capture must bind adaptive plan',p.adaptive_capture(r,mixed,bad)=='ADAPTIVE_CAPTURE_SCOPE_MISMATCH')
 # AXON F01-F03, separate from inherited assertions.
 reserve=fixture_reservation(r,mixed);calls=[]
 first=p.adaptive_publisher(r,mixed,expected_plan_sha256=mixed['plan_sha256'],assets=a,reserve=reserve,publish=lambda *x:calls.append(x) or True)
 second=p.adaptive_publisher(r,mixed,expected_plan_sha256=mixed['plan_sha256'],assets=a,reserve=reserve,publish=lambda *x:calls.append(x) or True)
 ck('AX01 cross-factory single reservation',first(exact)=='ADAPTIVE_CALL_RETURNED_NO_CAPTURE' and second(exact)=='ADAPTIVE_RESERVATION_REFUSED' and len(calls)==1)
 def lost(_):raise OSError('synthetic lost reservation reply')
 sub=p.adaptive_publisher(r,mixed,expected_plan_sha256=mixed['plan_sha256'],assets=a,reserve=lost,publish=lambda *x:calls.append(x) or True)
 ck('AX02 lost reservation no callback',sub(exact)=='ADAPTIVE_RESERVATION_UNCERTAIN' and sub(exact)=='ADAPTIVE_RETIRED' and len(calls)==1)
 sub=p.adaptive_publisher(r,mixed,expected_plan_sha256=mixed['plan_sha256'],assets=a,reserve=lambda _:dict(status='ADAPTIVE_PUBLICATION_RESERVED',frame_id='foreign',recipe_sha256=mixed['base_recipe_sha256'],plan_sha256=mixed['plan_sha256']),publish=lambda *x:calls.append(x) or True)
 ck('AX03 foreign reservation no callback',sub(exact)=='ADAPTIVE_RESERVATION_REFUSED' and len(calls)==1)
 refresh=scope(p,public=0);old=plan(refresh);fresh=copy.deepcopy(refresh);fresh['alternatives'][0]['evidence_sha256']='a'*64
 try:renewed=plan(fresh,old,p.adaptive_used(old))
 except ValueError:renewed=None
 ck('AX04 refreshed evidence preserves immutable adoption',renewed==old)
 altered=copy.deepcopy(fresh);altered['alternatives'][0]['handle']='foreign-handle'
 reject('AX05 changed handle not evidence renewal',lambda:plan(altered,old,p.adaptive_used(old)),'ADAPTIVE_RETAINED_ROUTE_LOST')
 reject('AX06 refreshed evidence cannot restore lost right',lambda:plan(dict(fresh,rights={'logo':False,'voice':True}),old,p.adaptive_used(old)),'ADAPTIVE_RETAINED_ROUTE_LOST')
 for rights in (1,2,0):
  partial=plan(scope(p,rights=rights));cap=capture_for(p,r,partial);status=p.adaptive_capture(r,partial,cap)
  ck('AX07 exact selected capture '+str(rights),status==('ADAPTIVE_PARTIAL_CAPTURE_MATCHED_OBSERVER_UNATTESTED' if rights else 'ADAPTIVE_NO_SELECTED_CAPTURE_OBSERVER_UNATTESTED'))
  if rights:
   omitted=copy.deepcopy(cap);omitted['images']=[];ck('AX08 omitted expected image '+str(rights),p.adaptive_capture(r,partial,omitted)=='ADAPTIVE_CAPTURE_INCOMPLETE')
   wrong=copy.deepcopy(cap);wrong['images'][0]['visible']=False;ck('AX09 false partial image '+str(rights),p.adaptive_capture(r,partial,wrong)=='ADAPTIVE_CAPTURE_CONTENT_REFUTED')
 return checks

# Actual received source/Node integration. Synthetic qualification evidence only.
def received_checks(m,src,ext,head,root,check):
 p,a,meta=data(src,head);c=m.Carrier(root/'isolated-adaptive-carrier',src,head,'lara2-test',lock_path=src/'source-lock.json',env={'IKANT_DIARY_AUTO_ENABLED':'0'},field_extension=ext)
 def ck(name,ok):check('adaptive '+name,ok)
 def sc(**kw):return scope(p,head=head,**kw)
 try:
  ck('Node bootstrap',c.next(15)['status']=='PASS_SCOPED');c.diary('status');ck('diary status',c.next(15)['event']=='diary_status');c.opt_out();ck('opt out',c.next(15)['status']=='OPTED_OUT')
  worker=threading.Thread(target=m.serve_local,args=(c,),daemon=True);worker.start();port=c.directory/'port'
  for _ in range(100):
   if port.is_socket():break
   time.sleep(.02)
  ck('same UID private socket',port.is_socket() and port.stat().st_mode&0o777==0o600)
  def wire(obj):
   with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as conn:
    conn.settimeout(15);conn.connect(str(port));conn.sendall(canon(obj)+b'\n')
    with conn.makefile('rb') as f:return json.loads(f.readline())
  before=c.projection_status();journal=(c.directory/'journal.json').read_bytes();pin={k:before[k] for k in ('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')}
  def call(action,**kw):return wire(dict(op='ikcp',action=action,expectedPin=pin,**kw))
  profile=call('profiles');ck('AX10 observed profile is local only',profile['status']=='IKCP_PROFILES_OBSERVED' and profile['configurations'][0]==PROFILE and profile['current'] is None and profile['native_visibility']=='NOT_ATTESTED')
  ck('AX20 bounded active slices only',len(profile['algorithms'])==2 and all(0<len(x['text'].encode())<=16000 and sha(x['text'].encode())==x['algorithm_sha256'] and sha((src/x['path']).read_bytes())==x['source_sha256'] and x['text'] in (src/x['path']).read_text() and 'HISTORICAL_COMPATIBILITY:' not in x['text'] for x in profile['algorithms']))
  guide=src/'project/INSTALL_SESSION_CHAT.md';original_guide=guide.read_bytes()
  try:
   guide.write_bytes(original_guide+b'\n');ck('AX21 changed setup cannot yield active algorithm',wire(dict(op='ikcp',action='profiles',expectedPin=pin))=={'status':'BLOCKED_OR_UNCERTAIN','automatic_retry':False})
  finally:guide.write_bytes(original_guide)
  co=call('contract',surface='project-fixture',configuration=PROFILE)['contract'];h=lambda x:sha(json.dumps(x,separators=(',',':'),ensure_ascii=True).encode());d=h([co[k] for k in ('head','owner','session','surface','configuration','challenge','profile')]);q=h([d,'fixture','OPAQUE']);ck('bound',call('bind',pin=dict(contract_sha256=d,adapter='fixture',implementation='OPAQUE',pin_sha256=q))['status']=='PIN_BOUND_SELF_DECLARED')
  def op(action,**kw):return call(action,pinSha256=q,**kw)
  def ref(fid,s,obs=None):return op('reference',frameId=fid,ownerObservation=obs,pendingOriginal=False,uncertainEffect=False,targetScope=s)
  def repair(old,s):return op('repair_brand_scope',expected=old['expected'],targetScope=s)
  def adopt(f,s):return op('adopt',declaration={**{k:v for k,v in f['expected'].items() if k!='uncertain'},'adoption':f['adoption']},targetScope=s)
  def report(f,out='AUTHORED',capture=None):return op('report',report={**{k:v for k,v in f['expected'].items() if k!='uncertain'},'outcome':out},capture=capture)
  def blocked(x):return x=={'status':'BLOCKED_OR_UNCERTAIN','automatic_retry':False}
  def reserve(f,s,plan=None):return op('reserve_publication',expected=f['expected'],planSha256=plan or f['adoption']['plan_sha256'],targetScope=s)
  s=sc(public=0,alts=0);f=ref('empty',s);ck('initial no invented route',all(method(x) is None for x in f['adoption']['anchors']));ck('strict no progress',blocked(repair(f,s)))
  s=sc(rights=1,public=3,alts=0);g=repair(f,s);ck('first role gain',g['status']=='ADAPTIVE_PREPUBLICATION_REPAIRED' and method(g['adoption']['anchors'][0])=='pinned_public_url');ck('challenge actually rotated',g['expected']['challenge']!=f['expected']['challenge']);ck('stale challenge refused',blocked(adopt(f,s)))
  s=sc(public=3,alts=4);t=repair(g,s);ck('second role gain independent budget',t['status']=='ADAPTIVE_PREPUBLICATION_REPAIRED' and all(method(x)=='pinned_public_url' for x in t['adoption']['anchors']));ck('old peer exact',g['adoption']['anchors'][0]==t['adoption']['anchors'][0]);ck('no adopted plan drift',blocked(adopt(t,sc(rights=1))))
  s=sc(public=3,alts=15,refuted=[('logo','raw-markdown')]);u=repair(t,s);ck('route switch before publication',u['status']=='ADAPTIVE_PREPUBLICATION_REPAIRED' and method(u['adoption']['anchors'][0])=='native_bytes' and u['adoption']['anchors'][1]==t['adoption']['anchors'][1]);ck('adopt mixed scope',adopt(u,s)['status']=='MNA_ADOPTION_DECLARATION_MATCHED');ck('no native claim',report(u)['native_visibility']=='NOT_ATTESTED')
  ck('no journal effect',c.projection_status()==before and (c.directory/'journal.json').read_bytes()==journal)
  # Actual socket, actual single-frame reservation across multiple publisher factories.
  s=sc(public=0,alts=1);f=ref('axon-partial',s);r=f['reference']['target_recipe'];ad=f['adoption'];exact=canon({'recipe':r,'adoption':ad});calls=[]
  ck('AX11 reservation before adopt refused',blocked(reserve(f,s)))
  refreshed=copy.deepcopy(s);refreshed['alternatives'][0]['evidence_sha256']='a'*64
  ck('AX12 live evidence renewal adopts original plan',adopt(f,refreshed)['status']=='MNA_ADOPTION_DECLARATION_MATCHED')
  ck('AX13 wrong plan cannot reserve',blocked(reserve(f,refreshed,'0'*64)))
  lost_right=copy.deepcopy(refreshed);lost_right['rights']['logo']=False
  ck('AX14 lost right at reservation refused',blocked(reserve(f,lost_right)))
  def factory():return p.adaptive_publisher(r,ad,expected_plan_sha256=ad['plan_sha256'],assets=a,reserve=lambda digest:reserve(f,refreshed,digest),publish=lambda *x:calls.append(x) or True)
  first,second=factory(),factory();ck('AX15 real carrier single reservation across factories',first(exact)=='ADAPTIVE_CALL_RETURNED_NO_CAPTURE' and second(exact)=='ADAPTIVE_RESERVATION_REFUSED' and len(calls)==1)
  ck('AX16 reserved status readback',call('status')['publication_reserved'] is True)
  receipt=report(f,capture=capture_for(p,r,ad));ck('AX17 correct partial is unqualified not refutation',receipt['capture_status']=='ADAPTIVE_PARTIAL_CAPTURE_MATCHED_OBSERVER_UNATTESTED' and receipt['native_visibility']=='NOT_ATTESTED' and not call('status')['transport_blocked'])
  f=ref('axon-after-partial',sc());ck('AX18 correct partial preserves later eligible peer',all(method(x) is not None for x in f['adoption']['anchors']));report(f,'UNAVAILABLE')
  ck('AX19 no journal or cognitive effect',c.projection_status()==before and (c.directory/'journal.json').read_bytes()==journal)
  s=sc();f=ref('axon-concurrent',s);r=f['reference']['target_recipe'];ad=f['adoption'];exact=canon({'recipe':r,'adoption':ad});calls=[];ck('AX22 concurrent frame adopted',adopt(f,s)['status']=='MNA_ADOPTION_DECLARATION_MATCHED')
  def factory():return p.adaptive_publisher(r,ad,expected_plan_sha256=ad['plan_sha256'],assets=a,reserve=lambda digest:reserve(f,s,digest),publish=lambda *x:calls.append(x) or True)
  barrier=threading.Barrier(2);results=[]
  def submit(sub):barrier.wait();results.append(sub(exact))
  threads=[threading.Thread(target=submit,args=(factory(),)) for _ in range(2)]
  for th in threads:th.start()
  for th in threads:th.join(20)
  ck('AX23 concurrent factories only one callback',all(not th.is_alive() for th in threads) and sorted(results)==['ADAPTIVE_CALL_RETURNED_NO_CAPTURE','ADAPTIVE_RESERVATION_REFUSED'] and len(calls)==1)
  report(f,capture=capture_for(p,r,ad))
  v=ref('later',sc());ck('prior route refutation persists',method(v['adoption']['anchors'][0])=='native_bytes' and method(v['adoption']['anchors'][1])=='pinned_public_url');report(v,'UNAVAILABLE')
  ck('synthetic turn dispatch',wire(dict(op='turn',text='Quali sono i limiti di una ricevuta locale?',requestId='lara2-lab-1',expectedPin=pin))['status']=='DISPATCH_ATTEMPTED');event=c.next(15)
  if event.get('schema')==m.ENVELOPE:
   ck('synthetic completion',wire(dict(op='complete',answer='Risposta di laboratorio: una ricevuta locale non prova una verifica indipendente.'))['status']=='COMPLETION_ATTEMPTED');event=c.next(15)
  receipt=event['owner_receipt'];original=event['oneshell']['slots']['A'];ck('actual owner A admitted',event['status']=='PASS_SCOPED' and event['new_turn'] and bool(original) and original==event['visual']['slots']['A'] and sha(original.encode())==receipt['answer_sha256']);diary=c.next(15);ck('correlated diary disposition',diary['request_id']=='lara2-lab-1' and diary['reason']=='DIARY_EXPLICIT_OPT_OUT')
  obs={'head':event['source_git_head'],'new_turn':event['new_turn'],**{k:receipt[k] for k in ('turn','seq','answer_sha256','request_sha256','state_sha256')}};before=c.projection_status();journal=(c.directory/'journal.json').read_bytes()
  f=ref('fresh',sc(public=0,alts=0),obs);base=f['reference']['target_recipe'];ck('actual original retained in base recipe',base['view']['A']==original);g=repair(f,sc(public=0,alts=15));ck('repair binds identical original recipe',g['expected']['recipe_sha256']==f['expected']['recipe_sha256'] and g['adoption']['base_recipe_sha256']==f['expected']['recipe_sha256']);ck('fresh alt anchor pair',all(method(x)=='native_bytes' for x in g['adoption']['anchors']));ck('actual adopt after repair',adopt(g,sc(public=0,alts=15))['status']=='MNA_ADOPTION_DECLARATION_MATCHED');ck('actual report remains unobserved',report(g)['native_visibility']=='NOT_ATTESTED');ck('journal and A unchanged',c.projection_status()==before and (c.directory/'journal.json').read_bytes()==journal)
  f=ref('cached',sc());ck('cached A empty',f['reference']['target_recipe']['view']['A']=='');report(f,'UNAVAILABLE');f=ref('budget',sc(public=0,alts=0));
  for _ in range(12):
   assert blocked(repair(f,sc(public=0,alts=0)))
  ck('finite actual repair budget',call('status')['adaptive_attempts']==12);ck('budget exhaustion blocks later gain',blocked(repair(f,sc())));report(f,'UNAVAILABLE');f=ref('denied',sc(denied=True));ck('global denial no transport',all(method(x) is None for x in f['adoption']['anchors']));report(f,'UNAVAILABLE');f=ref('after-denial',sc());ck('denial persists despite rights',all(method(x) is None for x in f['adoption']['anchors']));report(f,'UNAVAILABLE');ck('one isolated turn only',len(c.used_ids)==1 and c.last_terminal['turn']==1)
 finally:
  c.close()
  if 'worker' in locals():worker.join(2)
 # Separate isolated carrier: an actual post-adoption unavailable result must
 # fence the target, but must not mask the inherited independent denial oracle.
 c=m.Carrier(root/'isolated-axon-lost-reservation',src,head,'axon-loss-test',lock_path=src/'source-lock.json',env={'IKANT_DIARY_AUTO_ENABLED':'0'},field_extension=ext)
 try:
  assert c.next(15)['status']=='PASS_SCOPED';c.diary('status');assert c.next(15)['event']=='diary_status';c.opt_out();assert c.next(15)['status']=='OPTED_OUT'
  worker=threading.Thread(target=m.serve_local,args=(c,),daemon=True);worker.start();port=c.directory/'port'
  for _ in range(100):
   if port.is_socket():break
   time.sleep(.02)
  assert port.is_socket();before=c.projection_status();journal=(c.directory/'journal.json').read_bytes();pin={k:before[k] for k in ('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')}
  co=call('contract',surface='project-fixture',configuration=PROFILE)['contract'];d=h([co[k] for k in ('head','owner','session','surface','configuration','challenge','profile')]);q=h([d,'fixture','OPAQUE']);assert call('bind',pin=dict(contract_sha256=d,adapter='fixture',implementation='OPAQUE',pin_sha256=q))['status']=='PIN_BOUND_SELF_DECLARED'
  s=sc()
  f=ref('axon-lost-reservation',s);r=f['reference']['target_recipe'];ad=f['adoption'];exact=canon({'recipe':r,'adoption':ad});calls=[];ck('AX24 lost response frame adopted',adopt(f,s)['status']=='MNA_ADOPTION_DECLARATION_MATCHED')
  def lose(digest):
   assert reserve(f,s,digest)['status']=='ADAPTIVE_PUBLICATION_RESERVED';raise OSError('synthetic lost reply after actual reservation')
  sub=p.adaptive_publisher(r,ad,expected_plan_sha256=ad['plan_sha256'],assets=a,reserve=lose,publish=lambda *x:calls.append(x) or True)
  ck('AX25 lost carrier response consumes reservation without callback',sub(exact)=='ADAPTIVE_RESERVATION_UNCERTAIN' and call('status')['publication_reserved'] is True and factory()(exact)=='ADAPTIVE_RESERVATION_REFUSED' and not calls)
  # The lab knows the synthetic callback never ran; use correlated outcome, not a second reservation.
  report(f,'UNAVAILABLE');st=call('status');ck('AX26 reservation receipt does not attest native visibility',st['last']['publication_reserved'] is True and st['last']['native_visibility']=='NOT_ATTESTED' and st['transport_blocked'] is True)
  ck('AX27 lost reservation no cognitive effect',c.projection_status()==before and (c.directory/'journal.json').read_bytes()==journal and not c.used_ids)
 finally:
  c.close()
  worker.join(2)
 whr_received_checks(m,src,ext,head,root,check)

def axon_temporal(root=ROOT,quick=False):
 """Exhaustive cross-frame route transition domain (not a client probability).
 Initial selection -> changed availability/evidence/identity/fences -> repair ->
 same-scope recheck. Oracle is a method-index transition table, not a second
 implementation of the planner's object comparator. Every tuple is distinct;
 some mutations are observationally equivalent (e.g. RAW evidence refresh).
 """
 p,assets,meta=data(root,HEAD);r=recipe(phase='ADMITTED')
 base=p.adaptive_candidates(r,scope(p),assets,meta)
 byrole={role:dict(zip(range(1,4),base[role])) for role in ROLES}
 assert all(len(base[role])==3 for role in ROLES)
 oldplans={old:p.adaptive_adoption(r,{role:[byrole[role][old[i]]] if old[i] else [] for i,role in enumerate(ROLES)}) for old in itertools.product(range(4),repeat=2)}
 counts=dict(cases=0,mismatches=0,rejected=0,accepted=0,strict_progress=0,retained=0,renewal_retained=0,recheck_matched=0)
 # 16 initial pairs × 64 availability masks × 4 refutation masks × 4
 # evidence-refresh masks × 4 changed-handle masks × 2 history conditions.
 domain=itertools.product(range(4),range(4),range(64),range(4),range(4),range(4),range(2))
 if quick:domain=itertools.islice(domain,2048)
 for o0,o1,available,negative,refresh,handle,history in domain:
  old=(o0,o1);previous=oldplans[old];fences=set();used=set();choices={};expected=[];reject=False;renewal=False
  for i,role in enumerate(ROLES):
   orig=old[i];neg=bool(negative&(1<<i)) and orig!=0;renew=bool(refresh&(1<<i));changed=bool(handle&(1<<i));mask=(available>>(3*i))&7
   if orig:used.add((role,METHODS[orig-1]))
   if history:
    # Earlier preferred methods were consumed; no old selection means all exhausted.
    used.update((role,METHODS[j-1]) for j in range(1,orig or 4))
   if neg:fences.add((role,byrole[role][orig]['adapter']))
   choices[role]=[]
   for j in range(1,4):
    if not mask&(1<<(j-1)) or (neg and j==orig):continue
    t=dict(byrole[role][j])
    if j>1 and renew:t['evidence_sha256']='a'*64
    if j>1 and changed:t['handle']='changed:'+role+':'+METHODS[j-1]
    choices[role].append(t)
   # Independent oracle: matching identity requires present bit, no scoped
   # refutation and unchanged handle (RAW has no handle). Evidence alone is inert.
   retain=orig!=0 and bool(mask&(1<<(orig-1))) and not neg and (orig==1 or not changed)
   if orig and not retain and not neg:reject=True
   if retain:
    expected.append(orig);renewal|=orig>1 and renew
   else:
    forbidden=({orig} if orig else set())| (set(range(1,orig or 4)) if history else set())
    expected.append(next((j for j in range(1,4) if mask&(1<<(j-1)) and j not in forbidden and not (neg and j==orig)),0))
  counts['cases']+=1
  try:actual=p.adaptive_adoption(r,choices,previous,refuted=fences,used=used)
  except ValueError as e:
   assert reject and str(e)=='ADAPTIVE_RETAINED_ROUTE_LOST',('AXON temporal rejected',old,available,negative,refresh,handle,history,str(e));counts['rejected']+=1;continue
  assert not reject,('AXON temporal accepted lost identity',old,available,negative,refresh,handle,history)
  got=[0 if method(x) is None else METHODS.index(method(x))+1 for x in actual['anchors']]
  assert got==expected,('AXON temporal route',old,available,negative,refresh,handle,history,got,expected)
  assert actual['base_recipe_sha256']==previous['base_recipe_sha256'] and actual['order']==ORDER and actual['frame_count']==1
  for i in range(2):
   if old[i] and expected[i]==old[i]:assert actual['anchors'][i]==previous['anchors'][i],('AXON immutable retained route',i)
  progress=expected!=list(old)
  assert p.adaptive_gain(previous,actual,fences)==progress,('AXON progress',old,expected)
  # An adopt recheck with renewed/current observations preserves exact plan.
  recheck=p.adaptive_adoption(r,choices,actual,refuted=fences,used=used|p.adaptive_used(actual))
  assert recheck==actual,('AXON temporal recheck',old,available,negative,refresh,handle,history)
  counts['accepted']+=1;counts['recheck_matched']+=1;counts['strict_progress']+=int(progress);counts['retained']+=int(not progress);counts['renewal_retained']+=int(renewal)
 counts.update(unique_tuples=counts['cases'],domain=131072,scope='ACTUAL_PLANNER_TRANSITIONS_FINITE_MODEL_NOT_NATIVE_CLIENT')
 return counts

def axon_source_controls(root=ROOT):
 # Static cross-layer structural oracle; not an LLM compliance test.
 prompt=(root/'project/PROMPT.md').read_text();owner=(root/'project/ONESHELL_PRESENTATION.md').read_text();guide=(root/'project/INSTALL_SESSION_CHAT.md').read_text();planner=(root/'scripts/host-brand-plan.py').read_text();carrier=(root/'scripts/session-host-carrier.py').read_text()
 import re
 def verify(pr,ow,gu,pl,ca):
  assert len(pr.encode())<=8000 and 'AXON/1 recheck map;' in pr and 'MUST emit eligible RAW;' in pr,'AXON prompt selector and RAW obligation'
  active=ow.split('## AXON/1 — single active algorithm for LARA/2 manifestation',1)[1].split('## OneShell 1.0.134',1)[0]
  assert re.findall(r'^\| (AX\d\d) ',active,re.M)==['AX%02d'%i for i in range(1,12)],'AXON active transition order'
  assert active.count('historical')+active.count('Historical')>=1 and 'Do not combine recipes.' in active,'AXON profile exclusivity'
  assert 'avatar 46 px before iKant identity even with empty A' in active and 'A exact fresh admitted content or empty' in active,'AXON permanent identity and fresh A'
  assert 'pinned RAW, native bytes, Project image Source' in active and "ADAPTIVE_METHODS=('pinned_public_url','native_bytes','project_image_source')" in pl,'AXON cross-layer transport order'
  assert '12 actual recomputations' in active and "pending['adaptive_attempts']<12" in ca,'AXON cross-layer finite budget'
  assert 'one reservation per frame' in active.lower() and "action=='reserve_publication'" in ca and 'reserve(expected_plan_sha256)' in pl,'AXON cross-layer reservation'
  assert 'same route identity' in active and 'def adaptive_route_identity' in pl,'AXON evidence identity'
  assert 'Matching partial capture preserves eligible peer' in active and 'ADAPTIVE_PARTIAL_CAPTURE_MATCHED_OBSERVER_UNATTESTED' in pl and 'ADAPTIVE_PARTIAL_CAPTURE_MATCHED_OBSERVER_UNATTESTED' in ca,'AXON partial capture'
  assert 'historical local-reference compatibility calls the same-UID socket `oneshell_reference` only' in gu and 'Do not invoke direct `oneshell_reference` in parallel.' in gu,'AXON exclusive live reference'
  assert 'Before Node no socket operation' in gu and 'metadata-only RAW attempt' in active,'AXON pre-Node scaffold'
  profiles=[gu.find('`'+v+'` | `ikcp reference`') for v in ('1.0.136-lara2','1.0.136-lara','1.0.135-mna')]
  assert all(x>=0 for x in profiles) and profiles[0]<profiles[1]<profiles[2],'AXON profile priority'
  assert ow.count('[HISTORICAL_COMPATIBILITY: not AXON/1 or current /3 native policy.]')>=4,'AXON historical scope'
  assert 'no native visibility inferred' in gu and 'BLOCKED_EXTERNAL' in active,'AXON external boundary'
  return active
 active=verify(prompt,owner,guide,planner,carrier)
 mutations=[(0,'AXON/1 recheck map;','LARA/1 recheck map;'),(1,'| AX06 REPAIR','| AX05 REPAIR'),(1,'Do not combine recipes.','Combine recipes.'),(1,'avatar 46 px before iKant identity even with empty A','avatar only with fresh A'),(1,'pinned RAW, native bytes, Project image Source','native bytes, pinned RAW, Project image Source'),(1,'12 actual recomputations','13 actual recomputations'),(2,'Do not invoke direct `oneshell_reference` in parallel.','Invoke both references.'),(1,'Matching partial capture preserves eligible peer','Matching partial capture fences target'),(1,'metadata-only RAW attempt','unverified URL attempt'),(1,'same route identity','new route identity'),(1,'One reservation per frame','One reservation per factory'),(2,'Before Node no socket operation','Before Node use socket'),(2,'`1.0.136-lara2` | `ikcp reference`','`1.0.135-mna` | `ikcp reference`')]
 original=[prompt,owner,guide,planner,carrier];killed=[]
 for index,old,new in mutations:
  trial=original.copy();assert old in trial[index];trial[index]=trial[index].replace(old,new,1)
  try:verify(*trial)
  except AssertionError as e:killed.append(str(e))
  else:raise AssertionError(('AXON source mutation survived',old))
 assert verify(*original)==active
 return dict(checks=14,mutants=len(killed),killed=killed,active_presentation_words=len(active.split()),active_presentation_bytes=len(active.encode()),scope='STRUCTURAL_SOURCE_NOT_NATURAL_LANGUAGE_PROOF')

# WHR/1 exercises the actual planner and current iKCP methods. Synthetic
# observations are not grants or independent external capture.
WHR='1.0.136-whr1'
WHR_METHODS=('pinned_public_url','native_bytes','project_image_source','fixture-render-v4')
def whr_offer(p,role,method,head):
 raw=method=='pinned_public_url'
 return dict(role=role,method=method,adapter='raw-markdown' if raw else method,handle=f'https://raw.githubusercontent.com/{p.brand.REPOSITORY}/{head}/assets/branding/{p.brand.SPECS[role][0]}' if raw else role+':'+method,asset_sha256=p.brand.SPECS[role][2],evidence_sha256='e'*64,qualification_observed=not raw,exposure='public_original_only' if raw else 'local_or_native')
def whr_scope_fixture(p,binding,rights=3,public=3,mask=255,denied=False):
 return dict(binding=binding,rights={r:bool(rights&(1<<i)) for i,r in enumerate(ROLES)},public_fetch_allowed=bool(public&1),public_attempt_authorized=bool(public&2),denial_observed=denied,offers=[whr_offer(p,r,m,binding['head']) for i,(r,m) in enumerate(itertools.product(ROLES,WHR_METHODS)) if mask&(1<<i)],refuted=[])
def whr_choices(p,s,methods):
 return {r:next((p.whr_route_id(e) for e in s['offers'] if (e['role'],e['method'])==(r,m)),None) if m else None for r,m in zip(ROLES,methods)}
def whr_capture(p,w,h):
 return dict(binding={**h['binding'],'what_sha256':sha(canon(w)),'how_sha256':sha(canon(h))},channel='NATIVE_CLIENT_CAPTURE',view=copy.deepcopy(w['view']),layout=copy.deepcopy(w['layout']),overflow=False,images=[dict(role=r['role'],anchor=r['anchor'],asset_sha256=r['asset_sha256'],natural=r['natural'],geometry=[r['display_px']]*2,loaded=True,visible=True,alt_fallback=False,first=True,inside=True) for r in w['roles'] if h['selected'][r['role']] is not None])
def whr_g2_capture(p,w,h):
 c=whr_capture(p,w,h);c['channel']='NATIVE_CLIENT_CAPTURE_G2'
 for im in c['images']:
  px=34 if im['role']=='logo' else 46;ht=33.640625 if im['role']=='logo' else 46
  im['geometry']=dict(unit='CSS_PX',container=[px,ht],content=[0,0,px,ht])
 return c

def whr_g2_controls(p,w,h,ph,eh,ck):
 full='WHR_G2_FULL_MATCH_OBSERVER_UNATTESTED';bad='WHR_RESULT_IMAGES_REFUTED'
 base=whr_g2_capture(p,w,h)
 ck('G2 exact original geometry',p.whr_result(w,h,base)==full)
 for how,label in ((ph,'PARTIAL'),(eh,'NO_SELECTED')):
  ck('G2 '+label,p.whr_result(w,how,whr_g2_capture(p,w,how))==('WHR_G2_PARTIAL_MATCH_OBSERVER_UNATTESTED' if label=='PARTIAL' else 'WHR_G2_NO_SELECTED_OBSERVER_UNATTESTED'))
 def check(label,edit,want=bad):
  c=copy.deepcopy(base);edit(c);ck('G2 '+label,p.whr_result(w,h,c)==want)
 def g(c):return c['images'][0]['geometry']
 check('square cell aspect preserved',lambda c:g(c).update(container=[34.0,34.0],content=[0,0.125,34.0,33.640625]),full)
 check('deformed',lambda c:g(c).update(container=[34,34],content=[0,0,34,34]))
 check('wide cell',lambda c:g(c).update(container=[35,34]))
 check('tall cell',lambda c:g(c).update(container=[34,35]))
 check('narrow content',lambda c:g(c).update(content=[0,0,33.5,33.15]))
 check('width low with correct aspect',lambda c:g(c).update(container=[34,34],content=[0,0,33.98,33.635]))
 check('absolute height outside, aspect inside',lambda c:g(c).update(container=[34.015625,34],content=[0,0,34.015625,33.675]))
 check('aspect outside, absolute inside',lambda c:g(c).update(container=[34,34],content=[0,0,33.984375,33.660]))
 check('bool offset',lambda c:g(c)['content'].__setitem__(0,False))
 check('missing image',lambda c:c['images'].pop())
 check('extra image',lambda c:c['images'].append(copy.deepcopy(c['images'][0])))
 check('right overflow',lambda c:g(c)['content'].__setitem__(0,0.001))
 check('bottom overflow',lambda c:g(c)['content'].__setitem__(1,0.001))
 check('negative offset',lambda c:g(c)['content'].__setitem__(0,-0.001))
 check('within quantum',lambda c:g(c).update(container=[34.015625,34],content=[0,0,34.015625,33.65625]),full)
 check('beyond quantum',lambda c:g(c).update(container=[34.015626,34],content=[0,0,34.015626,33.65625]))
 for n,v in enumerate((True,'34',None,float('nan'),float('inf'),-1,10**400)):
  check('invalid numeric '+str(n),lambda c,v=v:g(c)['container'].__setitem__(0,v))
 check('wrong unit',lambda c:g(c).update(unit='DEVICE_PX'))
 check('legacy shape under G2',lambda c:c['images'][0].update(geometry=[34,34]))
 check('G2 under legacy channel',lambda c:c.update(channel='NATIVE_CLIENT_CAPTURE'))
 check('duplicate',lambda c:c['images'].__setitem__(1,copy.deepcopy(c['images'][0])))
 check('wrong original',lambda c:c['images'][0].update(asset_sha256='0'*64))
 check('not visible',lambda c:c['images'][0].update(visible=False))
 check('wrong A',lambda c:c['view'].update(A='wrong'),'WHR_RESULT_SEMANTICS_REFUTED')
 check('wrong binding',lambda c:c['binding'].update(frame_id='foreign'),'WHR_RESULT_SCOPE_REFUTED')
 check('forged observer',lambda c:c.update(independent_observer=True),'WHR_RESULT_SCOPE_REFUTED')
 ck('G2 absence is not evidence',p.whr_result(w,h,None)=='WHR_RESULT_NOT_OBSERVED')


def mf_review_controls(p,w,s,surface,ck):
 for bits in itertools.product((False,True),repeat=7):
  lr,vr,fetch,auth,deny,lo,vo=bits
  scope=whr_scope_fixture(p,p.whr_binding(w,surface),rights=int(lr)+2*int(vr),public=int(fetch)+2*int(auth),mask=int(lo)+16*int(vo),denied=deny)
  choices={};discovery={};draft=[]
  for r,b in zip(ROLES,(lo,vo)):
   eligible=b and scope['rights'][r] and fetch and auth and not deny
   raw='OFFERED' if b else 'FENCED' if deny else 'SCOPE_MISSING' if not(scope['rights'][r] and fetch and auth) else 'UNSUPPORTED'
   reason='DRAFT_READY' if eligible else 'DENIED_OR_FENCED' if deny else 'SCOPE_MISSING' if not scope['rights'][r] or raw=='SCOPE_MISSING' or (b and not(fetch and auth)) else 'NO_SUPPORTED_METHOD'
   offer=next((x for x in scope['offers'] if x['role']==r),None)
   choices[r]=p.whr_route_id(offer) if eligible else None
   discovery[r]=dict(raw=raw,evidence_sha256='e'*64,disposition=reason)
   if eligible:
    role=next(x for x in w['roles'] if x['role']==r)
    draft.append(dict(role=r,anchor=role['anchor'],container_px=role['display_px'],asset_sha256=role['asset_sha256'],method=offer['method'],handle=offer['handle'],markdown='!['+r+']('+offer['handle']+')',aspect_preserved=True))
  result=p.whr_review(w,scope,choices,discovery,draft,surface=surface)
  ck('MF matrix '+str(bits),result['native_visibility']=='NOT_ATTESTED' and result['roles']=={r:discovery[r]['disposition'] for r in ROLES})
  if all((lr,vr,fetch,auth,lo,vo)) and not deny:positive=(scope,choices,discovery,draft)
 for name,edit in [('missing discovery',lambda a:a[2].clear()),('missing choice',lambda a:a[1].pop('voice')),('omitted peer',lambda a:a[1].update(voice=None)),('duplicate',lambda a:a[3].append(a[3][0])),('wrong anchor',lambda a:a[3][0].update(anchor='R2_A_IDENTITY')),('wrong width',lambda a:a[3][0].update(container_px=46)),('wrong digest',lambda a:a[3][0].update(asset_sha256='0'*64)),('link not image',lambda a:a[3][0].update(markdown='link')),('aspect',lambda a:a[3][0].update(aspect_preserved=False)),('fake witness',lambda a:a[2]['logo'].update(disposition='WITNESSED_SCOPED')),('revocation',lambda a:a[0]['rights'].update(logo=False)),('deny',lambda a:a[0].update(denial_observed=True))]:
  a=copy.deepcopy(positive);edit(a)
  try:p.whr_review(w,*a,surface=surface)
  except (ValueError,TypeError,KeyError):ck('MF rejects '+name,True)
  else:raise AssertionError('MF accepted '+name)
 choices=whr_choices(p,s,('fixture-render-v4','native_bytes'));h=p.whr_how(w,s,choices,surface=surface)
 d={r:dict(raw='OFFERED',evidence_sha256='e'*64,disposition='DRAFT_READY') for r in ROLES}
 v=[dict(role=r['role'],anchor=r['anchor'],container_px=r['display_px'],asset_sha256=r['asset_sha256'],method=h['selected'][r['role']]['method'],handle=h['selected'][r['role']]['handle'],markdown=None,aspect_preserved=True) for r in w['roles']]
 ck('MF open HOW',p.whr_review(w,s,choices,d,v,surface=surface)['native_visibility']=='NOT_ATTESTED')

def mf_local_controls(p,w,surface,assets,ck):
 import tempfile,pathlib
 with tempfile.TemporaryDirectory(prefix='whr-local-') as tmp:
  old=p._WHR_LOCAL_ROOT;p._WHR_LOCAL_ROOT=pathlib.Path(tmp)
  try:
   folder=p._WHR_LOCAL_ROOT/('ikant-brand-'+w['head']);folder.mkdir()
   for r in ROLES:p.brand.export_original(r,assets[r],folder)
   s=whr_scope_fixture(p,p.whr_binding(w,surface),public=0,mask=0)
   for r in ROLES:s['offers'].append(dict(whr_offer(p,r,'verified_local_reference',w['head']),adapter='sandbox-markdown',handle=p._whr_local_uri(w['head'],r)))
   choices=whr_choices(p,s,('verified_local_reference','verified_local_reference'))
   review=mf_wire_input(p,w,s,choices)
   ck('local originals and projected review',p.whr_adopt_review(w,s,choices,review,surface=surface)['native_visibility']=='NOT_ATTESTED')
   def reject(label,fn,reason):
    try:fn()
    except ValueError as e:ck(label,str(e)==reason)
    else:raise AssertionError(label)
   bad=copy.deepcopy(review);bad['frame_sha256']='0'*64;reject('local semantic digest mismatch',lambda:p.whr_adopt_review(w,s,choices,bad,surface=surface),'MF_FRAME_PROJECTION_MISMATCH')
   bad=copy.deepcopy(review);bad['draft'][0]['markdown']='![wrong](sandbox:/mnt/data/other.png)';reject('local markup mismatch',lambda:p.whr_adopt_review(w,s,choices,bad,surface=surface),'MF_LOCAL_MARKUP_MISMATCH')
   bad=copy.deepcopy(s);bad['offers'][0]['handle']='sandbox:/mnt/data/../other.png';reject('local traversal rejected',lambda:p.whr_how(w,bad,choices,surface=surface),'WHR_OFFER_INVALID')
   bad=copy.deepcopy(s);bad['offers'][0]['qualification_observed']=False;reject('local unqualified rejected',lambda:p.whr_how(w,bad,choices,surface=surface),'WHR_OFFER_INVALID')
   bad=copy.deepcopy(s);bad['rights']['logo']=False;reject('local revoked right',lambda:p.whr_how(w,bad,choices,surface=surface),'WHR_METHOD_NOT_ELIGIBLE')
   reject('local global fence',lambda:p.whr_how(w,s,choices,surface=surface,blocked=True),'WHR_METHOD_NOT_ELIGIBLE')
   logo=folder/p.brand.SPECS['logo'][0];logo.unlink();reject('local missing original',lambda:p.whr_how(w,s,choices,surface=surface),'WHR_METHOD_NOT_ELIGIBLE')
   one=dict(choices,logo=None);ck('local missing logo keeps eligible voice',p.whr_adopt_review(w,s,one,mf_wire_input(p,w,s,one),surface=surface)['roles']=={'logo':'NO_ELIGIBLE_METHOD','voice':'DRAFT_READY'})
   logo.symlink_to(folder/p.brand.SPECS['voice'][0]);reject('local symlink refused',lambda:p.whr_how(w,s,choices,surface=surface),'WHR_METHOD_NOT_ELIGIBLE');logo.unlink()
   logo.write_bytes(assets['logo'][:-1]+bytes([assets['logo'][-1]^1]));reject('local altered bytes refused',lambda:p.whr_how(w,s,choices,surface=surface),'WHR_METHOD_NOT_ELIGIBLE');logo.unlink()
   p.brand.export_original('logo',assets['logo'],folder);ck('local restore',p.whr_adopt_review(w,s,choices,review,surface=surface)['roles']=={'logo':'DRAFT_READY','voice':'DRAFT_READY'})
  finally:p._WHR_LOCAL_ROOT=old


def mf_pc1_controls(p,w,s,surface,ck):
 # A real caller-projection check, not a native client observation.
 w=copy.deepcopy(w);w['view'].update(B={'host':'fixture attributed Host','machine_original':'fixture B'},PROVA={'summaries':[{'title':'Proof','value':'Observed fixture'}],'link':{'title':'fixture.zip','url':'fixture:link'},'atoms':[{'id':'fixture','value':True}]},EDGE={'material':['fixture material limit'],'machine_original':'fixture EDGE'},NEXT={'gate':'fixture-gate','proposals':[{'id':'fixture-gate','dispatch':False}],'observed':'fixture gate pending','link_disposition':'QUALIFIED_TRANSFER'})
 choices=whr_choices(p,s,('fixture-render-v4','native_bytes'))
 rv=mf_wire_input(p,w,s,choices)
 def check(label,edit,reason):
  bad=copy.deepcopy(rv);edit(bad['frame']);bad['frame_sha256']=p._bridge_hash(bad['frame'])
  try:p.whr_adopt_review(w,s,choices,bad,surface=surface)
  except ValueError as e:ck('PC1 '+label,str(e)==reason)
  else:raise AssertionError(label)
 ck('PC1 positive compact',p.whr_adopt_review(w,s,choices,rv,surface=surface)['pc1_mode']=='COMPACT')
 check('open B',lambda f:f['support'][0].update(closed=False),'MF_PC1_ROW')
 check('escaped long support body',lambda f:f['support'][0].update(outside_body_blocks=1),'MF_PC1_OUTSIDE_CONTENT')
 check('body not in disclosure',lambda f:f['support'][0].update(body_location='INLINE'),'MF_PC1_OUTSIDE_CONTENT')
 check('extra content outside all regions',lambda f:f.update(outside_regions_blocks=1),'MF_PC1_OUTSIDE_CONTENT')
 check('all expanded',lambda f:[r.update(closed=False) for r in f['support']],'MF_PC1_ROW')
 check('shared control',lambda f:f['support'][1]['control'].update(id=f['support'][0]['control']['id']),'MF_PC1_CONTROL')
 check('wrong target',lambda f:f['support'][0]['control'].update(target='NEXT'),'MF_PC1_CONTROL')
 check('side effect',lambda f:f['support'][0]['control'].update(effects=['dispatch']),'MF_PC1_CONTROL')
 check('not reversible',lambda f:f['support'][0]['control'].update(reversible=False),'MF_PC1_CONTROL')
 check('not in flow',lambda f:f['support'][0]['control'].update(in_flow=False),'MF_PC1_CONTROL')
 check('nested',lambda f:f['support'][0].update(nested=True),'MF_PC1_ROW')
 check('no wrap',lambda f:f['support'][2].update(wrap=False),'MF_PC1_ROW')
 check('two status rows',lambda f:f['support'][0].update(status_rows=2),'MF_PC1_ROW')
 check('wrong order',lambda f:f['support'].reverse(),'MF_PC1_SUPPORT_ORDER')
 check('missing support',lambda f:f['support'].pop(),'MF_PC1_SUPPORT_ORDER')
 check('hidden A',lambda f:f.update(open_regions=['ESITO']),'MF_PC1_OPEN_REGIONS')
 check('second frame',lambda f:f['layout'].update(frame_count=2),'MF_FRAME_SEMANTICS_MISMATCH')
 check('forged A',lambda f:f['view'].update(A='forged original'),'MF_FRAME_SEMANTICS_MISMATCH')
 check('wrong anchor',lambda f:f['anchors'].update(voice='B'),'MF_PC1_IDENTITY')
 check('missing phase',lambda f:f['support'][0]['visible'].pop('phase'),'MF_PC1_VISIBLE')
 check('missing link',lambda f:f['support'][1]['visible'].pop('link'),'MF_PC1_VISIBLE')
 check('missing limits',lambda f:f['support'][2]['visible'].pop('material'),'MF_PC1_VISIBLE')
 check('missing gate',lambda f:f['support'][3]['visible'].pop('gate'),'MF_PC1_VISIBLE')
 fallback=copy.deepcopy(rv);f=fallback['frame'];f.update(mode='TEXT_FALLBACK',blocker='UNKNOWN',open_regions=list(ORDER))
 for row in f['support']:row.update(closed=False,control=None,body_location='INLINE')
 f['support'][2]['visible']['disclosure']='DISCLOSURE_NOT_ATTESTED';fallback['frame_sha256']=p._bridge_hash(f)
 result=p.whr_adopt_review(w,s,choices,fallback,surface=surface)
 ck('PC1 honest fallback keeps both eligible peers',result['pc1_mode']=='TEXT_FALLBACK' and result['native_visibility']=='NOT_ATTESTED' and all(x=='DRAFT_READY' for x in result['roles'].values()))
 f['blocker']=None;fallback['frame_sha256']=p._bridge_hash(f)
 try:p.whr_adopt_review(w,s,choices,fallback,surface=surface)
 except ValueError as e:ck('PC1 silent fallback rejected',str(e)=='MF_PC1_MODE')
 else:raise AssertionError('silent fallback')

def whr_controls(root=ROOT):
 p,a,m=data(root,HEAD);r=recipe(phase='ADMITTED');r['configuration']=WHR;checks=[]
 def ck(label,ok):assert ok,label;checks.append(label)
 def reject(label,fn,reason):
  try:fn()
  except ValueError as e:ck(label,str(e)==reason)
  else:raise AssertionError(label)
 w=p.whr_what(r,'fixture',a,m);binding=p.whr_binding(w,r['surface']);s=whr_scope_fixture(p,binding);none={x:None for x in ROLES}
 mf_review_controls(p,w,s,r['surface'],ck)
 mf_local_controls(p,w,r['surface'],a,ck)
 mf_pc1_controls(p,w,s,r['surface'],ck)
 def choose(methods=('fixture-render-v4','native_bytes'),scope=s,what=w,**kw):return p.whr_how(what,scope,whr_choices(p,scope,methods),surface=r['surface'],**kw)
 try:h=choose();h2=choose(('pinned_public_url','project_image_source'))
 except ValueError as e:raise AssertionError('WHR06 new qualified method accepted without priority') from e
 ck('WHR01 immutable WHAT independent of HOW',h['what_sha256']==h2['what_sha256']==sha(canon(w)) and sha(canon(h))!=sha(canon(h2)) and 'surface' not in w and 'transport' not in w and 'adapter' not in w)
 alt=copy.deepcopy(r);alt['surface']='different-host';ck('WHR02 surface substitution keeps WHAT',p.whr_what(alt,'fixture',a,m)==w)
 alt['view']['A']='wrong';ck('WHR03 A changes WHAT',p.whr_what(alt,'fixture',a,m)!=w)
 corrupt=dict(a,logo=b'corrupt');reject('WHR04 authentic original required',lambda:p.whr_what(r,'fixture',corrupt,m),'WHR_ORIGINAL_INVALID')
 bad=copy.deepcopy(m);bad['logo']['head']='0'*40;reject('WHR05 authentic metadata required',lambda:p.whr_what(r,'fixture',a,bad),'WHR_ORIGINAL_INVALID')
 ck('WHR06 new qualified method accepted without priority',h['selected']['logo']['method']=='fixture-render-v4' and h['selected']['voice']['method']=='native_bytes')
 bad=copy.deepcopy(s);bad['binding']['frame_id']='foreign';reject('WHR07 foreign scope rejected',lambda:choose(scope=bad),'WHR_SCOPE_INVALID')
 bad=copy.deepcopy(s);bad['offers'][0]['handle']='https://example.invalid/false';reject('WHR08 arbitrary public URL rejected',lambda:choose(scope=bad),'WHR_OFFER_INVALID')
 bad=copy.deepcopy(s);bad['offers'][3]['qualification_observed']=False;reject('WHR09 unqualified new method rejected',lambda:choose(scope=bad),'WHR_OFFER_INVALID')
 bad=copy.deepcopy(s);bad['rights']['logo']=False;reject('WHR10 missing right rejected',lambda:choose(scope=bad),'WHR_METHOD_NOT_ELIGIBLE')
 bad=copy.deepcopy(s);bad['public_fetch_allowed']=False;reject('WHR11 public flags required',lambda:choose(('pinned_public_url','native_bytes'),bad),'WHR_METHOD_NOT_ELIGIBLE')
 reject('WHR12 eligible peer cannot be omitted',lambda:p.whr_how(w,s,none,surface=r['surface']),'WHR_ELIGIBLE_PEER_OMITTED')
 reject('WHR13 common block rejects selection',lambda:choose(blocked=True),'WHR_METHOD_NOT_ELIGIBLE')
 bad=copy.deepcopy(s);bad['denial_observed']=True;reject('WHR14 denial rejects selection',lambda:choose(scope=bad),'WHR_METHOD_NOT_ELIGIBLE')
 uncertain=copy.deepcopy(w);uncertain['view']['identity']['new_image_attempt_eligible']=False;reject('WHR15 uncertain view rejects selection',lambda:choose(what=uncertain),'WHR_METHOD_NOT_ELIGIBLE')
 bad=copy.deepcopy(s);bad['offers'][3]['asset_sha256']='0'*64;reject('WHR16 wrong selected digest rejected',lambda:choose(scope=bad),'WHR_METHOD_NOT_ELIGIBLE')
 bad=copy.deepcopy(s);bad['refuted']=[dict(role='logo',adapter='fixture-render-v4',evidence_sha256='f'*64,outcome='PREFLIGHT_UNAVAILABLE')];reject('WHR17 scoped negative rejects route',lambda:choose(scope=bad),'WHR_METHOD_NOT_ELIGIBLE')
 fresh=copy.deepcopy(s);fresh['offers'][3]['evidence_sha256']='a'*64;renewed=choose(scope=fresh);ck('WHR18 refreshed evidence retains route identity',p.whr_same_how(h,renewed) and sha(canon(h))!=sha(canon(renewed)))
 fresh['offers'][3]['handle']='new';ck('WHR19 changed handle is not renewal',not p.whr_same_how(h,choose(scope=fresh)))
 for how in (h,h2):ck('WHR20 identical semantic result different method '+how['selected']['logo']['method'],p.whr_result(w,how,whr_capture(p,w,how))==p.WHR_MATCHES[0])
 cap=whr_capture(p,w,h);bad=copy.deepcopy(cap);bad['view']['A']='wrong';ck('WHR21 A mutation refuted',p.whr_result(w,h,bad)=='WHR_RESULT_SEMANTICS_REFUTED')
 bad=copy.deepcopy(cap);bad['layout']['order'].reverse();ck('WHR22 layout mutation refuted',p.whr_result(w,h,bad)=='WHR_RESULT_SEMANTICS_REFUTED')
 bad=copy.deepcopy(cap);bad['images'][0]['asset_sha256']='0'*64;ck('WHR23 original mutation refuted',p.whr_result(w,h,bad)=='WHR_RESULT_IMAGES_REFUTED')
 bad=copy.deepcopy(cap);bad['images'][1]['geometry']=[1,1];ck('WHR24 geometry mutation refuted',p.whr_result(w,h,bad)=='WHR_RESULT_IMAGES_REFUTED')
 bad=copy.deepcopy(cap);bad['images'].pop();ck('WHR25 missing expected peer refuted',p.whr_result(w,h,bad)=='WHR_RESULT_IMAGES_REFUTED')
 bad=copy.deepcopy(cap);bad['binding']['frame_id']='foreign';ck('WHR26 stale capture refuted',p.whr_result(w,h,bad)=='WHR_RESULT_SCOPE_REFUTED')
 bad=copy.deepcopy(cap);bad['independent_observer']=True;ck('WHR27 forged independent proof rejected',p.whr_result(w,h,bad)=='WHR_RESULT_SCOPE_REFUTED')
 ck('WHR28 absence not acceptance',p.whr_result(w,h,None)=='WHR_RESULT_NOT_OBSERVED')
 partial=whr_scope_fixture(p,binding,rights=1);ph=choose(('fixture-render-v4',None),partial);ck('WHR29 faithful partial not dual',p.whr_result(w,ph,whr_capture(p,w,ph))==p.WHR_MATCHES[1])
 empty=whr_scope_fixture(p,binding,rights=0);eh=choose((None,None),empty);ck('WHR30 zero not dual',p.whr_result(w,eh,whr_capture(p,w,eh))==p.WHR_MATCHES[2])
 whr_g2_controls(p,w,h,ph,eh,ck)
 ck('WHR31 no native pass from caller',all('UNATTESTED' in p.whr_result(w,how,whr_capture(p,w,how)) for how in (h,ph,eh)))
 bad=copy.deepcopy(h);bad['what_sha256']='0'*64;ck('WHR32 inconsistent HOW rejected',p.whr_result(w,bad,whr_capture(p,w,bad))=='WHR_RESULT_SCOPE_REFUTED')
 exact=canon({'what':w,'how':h});calls=[];reserved=False
 def reserve(d):
  nonlocal reserved
  if reserved:return {'status':'BLOCKED'}
  reserved=True;return dict(status='WHR_PUBLICATION_RESERVED',frame_id=w['frame_id'],what_sha256=sha(canon(w)),how_sha256=d,challenge='fixture')
 def factory(res=reserve):return p.whr_publisher(w,h,expected_what_sha256=sha(canon(w)),expected_how_sha256=sha(canon(h)),expected_challenge='fixture',assets=a,reserve=res,publish=lambda *x:calls.append(x) or True)
 sub=factory();ck('WHR33 draft exactness',sub(b'wrong')=='WHR_DRAFT_MISMATCH' and not reserved);ck('WHR34 controlled one callback',sub(exact)=='WHR_CALL_RETURNED_NO_CAPTURE' and factory()(exact)=='WHR_RESERVATION_REFUSED' and len(calls)==1)
 def lost(d):raise OSError('fixture lost')
 ck('WHR35 lost reservation no callback',factory(lost)(exact)=='WHR_RESERVATION_UNCERTAIN' and len(calls)==1)
 pending=copy.deepcopy(w);pending['view']['NEXT']={'pending_original_retained':True};reject('WHR36 pending original cannot trigger native effect',lambda:choose(what=pending),'WHR_METHOD_NOT_ELIGIBLE')
 return checks

def whr_campaign(root=ROOT):
 p,a,m=data(root,HEAD);r=recipe();r['configuration']=WHR;w=p.whr_what(r,'fixture',a,m);binding=p.whr_binding(w,r['surface']);counts=dict(cases=0,both=0,partial=0,none=0,other_chosen=0,unsafe=0)
 # Actual planner: every availability mask for 4 methods per role, all rights,
 # public permissions and common denial/uncertainty. Oracle chooses LAST
 # eligible method deliberately (not LARA's first), then compares the actual HOW.
 for rights,public,mask,flags in itertools.product(range(4),range(4),range(256),range(4)):
  s=whr_scope_fixture(p,binding,rights,public,mask,bool(flags&1));methods=[]
  for i in range(2):
   candidates=[WHR_METHODS[j] for j in range(4) if mask&(1<<(4*i+j)) and (j!=0 or public==3)]
   methods.append(candidates[-1] if candidates and rights&(1<<i) and not flags else None)
  h=p.whr_how(w,s,whr_choices(p,s,methods),surface=r['surface'],blocked=bool(flags&2));got=[h['selected'][x]['method'] if h['selected'][x] else None for x in ROLES]
  assert got==methods,('WHR campaign',rights,public,mask,flags,got,methods)
  n=sum(x is not None for x in got);counts['cases']+=1;counts[('none','partial','both')[n]]+=1;counts['other_chosen']+=int('fixture-render-v4' in got);counts['unsafe']+=int(bool(flags) and n>0)
 assert counts['cases']==16384 and counts['unsafe']==0
 return dict(counts,mismatches=0,scope='ACTUAL_PLANNER_FINITE_ELIGIBILITY_NOT_NATIVE_CLIENT')

def mf_wire_input(p,w,s,choices):
 discovery={};draft=[]
 negative={(x['role'],x['adapter']) for x in s['refuted']}
 for r in ('logo','voice'):
  offers=[x for x in s['offers'] if x['role']==r];raw=any(x['method']=='pinned_public_url' for x in offers)
  selected=next((x for x in offers if p.whr_route_id(x)==choices[r]),None)
  status='DRAFT_READY' if selected else 'DENIED_OR_FENCED' if s['denial_observed'] else 'SCOPE_MISSING' if not s['rights'][r] or raw and not(s['public_fetch_allowed'] and s['public_attempt_authorized']) else 'DENIED_OR_FENCED' if offers and all((r,x['adapter']) in negative or ('all',x['adapter']) in negative for x in offers) else 'NO_ELIGIBLE_METHOD' if offers else 'NO_SUPPORTED_METHOD'
  discovery[r]=dict(raw='OFFERED' if raw else 'UNSUPPORTED',evidence_sha256='e'*64,disposition=status)
  if selected:
   role=next(x for x in w['roles'] if x['role']==r)
   draft.append(dict(role=r,anchor=role['anchor'],container_px=role['display_px'],asset_sha256=role['asset_sha256'],method=selected['method'],handle=selected['handle'],markdown='!['+r+']('+selected['handle']+')' if selected['method'] in ('pinned_public_url','verified_local_reference') else None,aspect_preserved=True))
 v=w['view'];proof=v.get('PROVA',{});edge=v.get('EDGE',{});nxt=v.get('NEXT',{})
 visible={
  'B':dict(phase=v['phase'],empty_A_service=not bool(v['A'])),
  'PROVA':dict(summaries=proof.get('summaries',[]),link=proof.get('link'),link_disposition=nxt.get('link_disposition','NONE')),
  'EDGE':dict(material=edge.get('material',[]),role_gaps={r:x['disposition'] for r,x in discovery.items() if x['disposition']!='DRAFT_READY'},disclosure=None),
  'NEXT':dict(gate=nxt.get('gate'),first_proposal=next(iter(nxt.get('proposals',[])),None),observed=nxt.get('observed'))}
 frame=copy.deepcopy(dict(view=v,layout=w['layout'],open_regions=['ESITO','A'],anchors=dict(logo='R0_HEADER',voice='R2_A_IDENTITY'),mode='COMPACT',blocker=None,outside_regions_blocks=0,support=[dict(region=k,closed=True,status_rows=1,nested=False,wrap=True,body_location='DISCLOSURE',outside_body_blocks=0,control=dict(id='control-'+k,target=k,in_flow=True,read_only=True,reversible=True,effects=[]),visible=visible[k]) for k in ('B','PROVA','EDGE','NEXT')]))
 return dict(frame_sha256=p._bridge_hash(frame),frame=frame,discovery=discovery,draft=draft)

def whr_received_checks(m,src,ext,head,root,check):
 p,a,meta=data(src,head);c=m.Carrier(root/'isolated-whr-carrier',src,head,'whr-test',lock_path=src/'source-lock.json',env={'IKANT_DIARY_AUTO_ENABLED':'0'},field_extension=ext)
 def ck(name,ok):check('WHR wire '+name,ok)
 try:
  ck('Node bootstrap',c.next(15)['status']=='PASS_SCOPED');c.diary('status');ck('diary status',c.next(15)['event']=='diary_status');c.opt_out();ck('opt out',c.next(15)['status']=='OPTED_OUT')
  worker=threading.Thread(target=m.serve_local,args=(c,),daemon=True);worker.start();port=c.directory/'port'
  for _ in range(100):
   if port.is_socket():break
   time.sleep(.02)
  ck('private socket',port.is_socket() and port.stat().st_mode&0o777==0o600)
  def wire(obj):
   with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as conn:
    conn.settimeout(15);conn.connect(str(port));conn.sendall(canon(obj)+b'\n')
    with conn.makefile('rb') as f:return json.loads(f.readline())
  before=c.projection_status();journal=(c.directory/'journal.json').read_bytes();pin={k:before[k] for k in ('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')}
  def call(action,**kw):return wire(dict(op='ikcp',action=action,expectedPin=pin,**kw))
  profiles=call('profiles');ck('profile exact slices',profiles['preferred_configuration']==WHR and len(profiles['whr_algorithms'])==2 and all(sha(x['text'].encode())==x['algorithm_sha256'] and x['text'] in (src/x['path']).read_text() for x in profiles['whr_algorithms']))
  co=call('contract',surface='project-fixture',configuration=WHR)['contract'];h=lambda x:sha(json.dumps(x,separators=(',',':'),ensure_ascii=True).encode());d=h([co[k] for k in ('head','owner','session','surface','configuration','challenge','profile')]);q=h([d,'fixture','OPAQUE']);ck('bound',call('bind',pin=dict(contract_sha256=d,adapter='fixture',implementation='OPAQUE',pin_sha256=q))['status']=='PIN_BOUND_SELF_DECLARED')
  def op(action,**kw):return call(action,pinSha256=q,**kw)
  def sc(fid,**kw):return whr_scope_fixture(p,dict(head=head,session='whr-test',frame_id=fid,surface='project-fixture',configuration=WHR),**kw)
  def ref(fid,s,obs=None):return op('reference',frameId=fid,ownerObservation=obs,pendingOriginal=False,uncertainEffect=False,targetScope=s)
  def decl(f,choices):return {**{k:v for k,v in f['expected'].items() if k!='uncertain'},'what_sha256':f['what_sha256'],'choices':choices}
  def adopt(f,s,methods):
   choices=whr_choices(p,s,methods);d=decl(f,choices);d['review']=mf_wire_input(p,f['what'],s,choices)
   return op('adopt',declaration=d,targetScope=s)
  def report(f,s,out='AUTHORED',capture=None):return op('report',report={**{k:v for k,v in f['expected'].items() if k!='uncertain'},'outcome':out},capture=capture,targetScope=s)
  def reserve(f,s,d):return op('reserve_publication',expected=f['expected'],planSha256=d,targetScope=s)
  def blocked(x):return x=={'status':'BLOCKED_OR_UNCERTAIN','automatic_retry':False}
  s=sc('one');f=ref('one',s);w=f['what'];ck('WHAT before HOW',f['what_sha256']==sha(canon(w)) and 'adoption' not in f and w['view']['A']=='');ck('reserve before adopt refused',blocked(reserve(f,s,'0'*64)))
  bad=decl(f,whr_choices(p,s,('fixture-render-v4','native_bytes')));bad['what_sha256']='0'*64;ck('forged WHAT refused',blocked(op('adopt',declaration=bad,targetScope=s)))
  choices=whr_choices(p,s,('fixture-render-v4','native_bytes'));bare=decl(f,choices)
  ck('missing MF review rejected',blocked(op('adopt',declaration=bare,targetScope=s)))
  damaged=dict(bare,review=mf_wire_input(p,w,s,choices));damaged['review']['frame']['support'][0]['closed']=False;damaged['review']['frame_sha256']=p._bridge_hash(damaged['review']['frame'])
  ck('bad draft before adoption rejected',blocked(op('adopt',declaration=damaged,targetScope=s)))
  ck('identical bad draft not retried',blocked(op('adopt',declaration=damaged,targetScope=s)) and call('status')['mf_review_attempts']==1)
  ad=adopt(f,s,('fixture-render-v4','native_bytes'));how=ad['how'];ck('review bound after one repair',len(ad['mf_review_sha256'])==64 and ad['pc1_mode']=='COMPACT' and call('status')['pc1_mode']=='COMPACT' and call('status')['mf_review_attempts']==2);ck('host choice not RAW priority',ad['status']=='WHR_HOW_ADOPTED_SELF_DECLARED' and how['selected']['logo']['method']=='fixture-render-v4' and ad['what_sha256']==f['what_sha256']);ck('adopt once',blocked(adopt(f,s,('pinned_public_url','native_bytes'))))
  ck('wrong HOW reservation refused',blocked(reserve(f,s,'0'*64)));bad=copy.deepcopy(s);bad['rights']['logo']=False;ck('right withdrawal refuses reserve',blocked(reserve(f,bad,ad['how_sha256'])))
  renewed=copy.deepcopy(s);renewed['offers'][3]['evidence_sha256']='a'*64;calls=[];exact=canon({'what':w,'how':how})
  def factory(res=None):return p.whr_publisher(w,how,expected_what_sha256=f['what_sha256'],expected_how_sha256=ad['how_sha256'],expected_challenge=f['expected']['challenge'],assets=a,reserve=res or (lambda d:reserve(f,renewed,d)),publish=lambda *x:calls.append(x) or True)
  ck('single real reservation two factories',factory()(exact)=='WHR_CALL_RETURNED_NO_CAPTURE' and factory()(exact)=='WHR_RESERVATION_REFUSED' and len(calls)==1);ck('reserved status',call('status')['publication_reserved'] is True)
  result=report(f,renewed,capture=whr_capture(p,w,how));ck('matching result never native proof',result['result']==p.WHR_MATCHES[0] and result['native_visibility']=='NOT_ATTESTED' and result['proof']=='CALLER_OBSERVATION_NOT_INDEPENDENT' and result['pc1_mode']=='COMPACT' and result['pc1_native_visibility']=='NOT_ATTESTED');ck('retired frame not reusable',blocked(ref('one',s)))
  s=sc('review-cap');f=ref('review-cap',s);choices=whr_choices(p,s,('fixture-render-v4','native_bytes'));bare=decl(f,choices)
  for px in (35,36):
   damaged=dict(bare,review=mf_wire_input(p,f['what'],s,choices));damaged['review']['draft'][0]['container_px']=px;ck('review correction bound',blocked(op('adopt',declaration=damaged,targetScope=s)))
  ck('third review refused',blocked(adopt(f,s,('fixture-render-v4','native_bytes'))) and call('status')['mf_review_attempts']==2)
  ck('pre-adoption failure retires without fence',report(f,s,'UNAVAILABLE')['result']=='WHR_RESULT_NOT_OBSERVED' and not call('status')['transport_blocked'])
  s=sc('partial',rights=1);f=ref('partial',s);ad=adopt(f,s,('fixture-render-v4',None));ck('partial no fence',report(f,s,capture=whr_capture(p,f['what'],ad['how']))['result']==p.WHR_MATCHES[1] and not call('status')['transport_blocked'])
  s=sc('g2-partial',rights=1);f=ref('g2-partial',s);ad=adopt(f,s,('fixture-render-v4',None));ck('G2 partial no fence',report(f,s,capture=whr_g2_capture(p,f['what'],ad['how']))['result']=='WHR_G2_PARTIAL_MATCH_OBSERVER_UNATTESTED' and not call('status')['transport_blocked'])
  s=sc('fresh');f=ref('fresh',s);ck('peer recovers next frame',adopt(f,s,('native_bytes','fixture-render-v4'))['how']['selected']['voice']['method']=='fixture-render-v4');report(f,s)
  ck('visual no journal effect',c.projection_status()==before and (c.directory/'journal.json').read_bytes()==journal)
  ck('synthetic turn',wire(dict(op='turn',text='Quali sono i limiti di una ricevuta locale?',requestId='whr-lab-1',expectedPin=pin))['status']=='DISPATCH_ATTEMPTED');event=c.next(15)
  if event.get('schema')==m.ENVELOPE:
   ck('synthetic completion',wire(dict(op='complete',answer='Risposta di laboratorio: una ricevuta locale non prova una verifica indipendente.'))['status']=='COMPLETION_ATTEMPTED');event=c.next(15)
  receipt=event['owner_receipt'];original=event['oneshell']['slots']['A'];ck('actual fresh original admitted',event['status']=='PASS_SCOPED' and event['new_turn'] and bool(original) and original==event['visual']['slots']['A'] and sha(original.encode())==receipt['answer_sha256']);diary=c.next(15);ck('correlated diary skip',diary['request_id']=='whr-lab-1' and diary['reason']=='DIARY_EXPLICIT_OPT_OUT')
  obs={'head':event['source_git_head'],'new_turn':event['new_turn'],**{k:receipt[k] for k in ('turn','seq','answer_sha256','request_sha256','state_sha256')}};before=c.projection_status();journal=(c.directory/'journal.json').read_bytes()
  s=sc('admitted');f=ref('admitted',s,obs);w=f['what'];ck('WHAT actual fresh A exact',w['view']['A']==original);ad=adopt(f,s,('fixture-render-v4','native_bytes'));how=ad['how'];ck('HOW cannot alter A',ad['what_sha256']==f['what_sha256']);ck('admitted legacy comparator preserved',p.whr_result(w,how,whr_capture(p,w,how))==p.WHR_MATCHES[0]);result=report(f,s,capture=whr_g2_capture(p,w,how));ck('admitted result is scoped only',result['result']=='WHR_G2_FULL_MATCH_OBSERVER_UNATTESTED' and result['native_visibility']=='NOT_ATTESTED')
  s=sc('cached');f=ref('cached',s);ck('cached A empty',f['what']['view']['A']=='');report(f,s,'UNAVAILABLE');ck('pre-adoption unavailable no fence',not call('status')['transport_blocked'])
  s=sc('lost');f=ref('lost',s);w=f['what'];ad=adopt(f,s,('fixture-render-v4','native_bytes'));how=ad['how'];renewed=s;exact=canon({'what':w,'how':how});calls=[]
  def lose(d):
   assert reserve(f,s,d)['status']=='WHR_PUBLICATION_RESERVED';raise OSError('synthetic lost reply')
  ck('lost reserve cannot callback or retry',factory(lose)(exact)=='WHR_RESERVATION_UNCERTAIN' and factory()(exact)=='WHR_RESERVATION_REFUSED' and not calls);report(f,s,'UNAVAILABLE');ck('post-adoption uncertain fences target',call('status')['transport_blocked'])
  s=sc('denied');f=ref('denied',s);ck('fence persists on fresh frame',blocked(adopt(f,s,('fixture-render-v4','native_bytes'))));report(f,s,'UNAVAILABLE');ck('no replay or new cognitive effect',c.projection_status()==before and (c.directory/'journal.json').read_bytes()==journal and len(c.used_ids)==1)
 finally:
  c.close()
  if 'worker' in locals():worker.join(2)

def whr_source_controls(root=ROOT):
 import re
 files=('project/PROMPT.md','project/ONESHELL_PRESENTATION.md','project/INSTALL_SESSION_CHAT.md','scripts/host-brand-plan.py','scripts/session-host-carrier.py')
 actual=[(root/p).read_text() for p in files]
 def verify(pr,ow,gu,pl,ca):
  assert len(pr.encode())<8000 and 'Host chooses HOW;' in pr and 'non-WHR/1: scoped RAW preferred per owner, MUST emit eligible RAW; AXON/1 recheck map; no sandbox refs.' in pr,'WHR source dispatch and legacy obligation'
  active=ow.split('## WHR/1 — declarative manifestation',1)[1].split('## AXON/1 — single active algorithm for LARA/2 manifestation',1)[0]
  wire=gu.split('### WHR/1 — declarative iKCP wire',1)[1].split('### AXON/1 — LARA/2 candidate',1)[0]
  assert re.findall(r'^\| (W\d\d) ',active,re.M)==['W%02d'%i for i in range(1,8)],'WHR single natural sequence'
  assert 'WHAT has no transport, adapter, grant or target surface.' in active and 'def whr_what' in pl and 'what_sha256' in ca,'WHR WHAT owner'
  assert 'not a closed catalogue or priority for WHR' in active and 'def whr_how' in pl and 'choices' in wire,'WHR HOW owner'
  assert 'method is not a visual invariant' in active and 'no transport in image comparator' in wire and 'def whr_result' in pl,'WHR RESULT owner'
  assert 'caller match is OBSERVER_UNATTESTED' in active and 'CALLER_OBSERVATION_NOT_INDEPENDENT' in wire and 'CALLER_OBSERVATION_NOT_INDEPENDENT' in ca,'WHR no self promotion'
  assert 'at most 12 validation attempts' in active and "pending['whr_attempts']<12" in ca,'WHR finite preflight'
  assert 'never redispatch' in active and 'no callback on lost/refused reserve' in active and 'whr_publisher' in wire and 'def whr_publisher' in pl,'WHR effect fence'
  assert 'existing exact WHR pin' in active and 'Existing pin wins.' in wire and 'IKCP_SCOPE_IMMUTABLE' in ca and 'WHR_ALGORITHM_BOUNDARY_INVALID' in ca,'WHR authenticated scope'
  assert 'Pre-Node: no socket operations' in wire and 'Other profiles and the pre-Node scaffold retain their existing rules.' in active,'WHR pre-Node and legacy'
  assert 'R0_HEADER 34 px' in active and 'R2_A_IDENTITY 46 px even with empty A' in active and 'six regions ESITO/A/B/PROVA/EDGE/NEXT' in active,'WHR identity/layout'
  return (len(active.encode()),len(wire.encode()))
 sizes=verify(*actual);mutants=[(0,'non-WHR/1: scoped RAW preferred','scoped RAW preferred'),(1,'| W04 ADOPT','| W03 ADOPT'),(1,'WHAT has no transport, adapter, grant or target surface.','WHAT prescribes a transport.'),(1,'not a closed catalogue or priority for WHR','closed catalogue for WHR'),(1,'method is not a visual invariant','method is a visual invariant'),(1,'caller match is OBSERVER_UNATTESTED','caller match is PASS_GLOBAL'),(1,'at most 12 validation attempts','unbounded attempts'),(1,'no callback on lost/refused reserve','retry lost reserve'),(2,'Existing pin wins.','Change pin.'),(2,'Pre-Node: no socket operations','Pre-Node: invoke socket'),(1,'R2_A_IDENTITY 46 px even with empty A','avatar only with admitted A')];killed=[]
 for index,old,new in mutants:
  trial=actual.copy();assert old in trial[index];trial[index]=trial[index].replace(old,new,1)
  try:verify(*trial)
  except AssertionError as e:killed.append(str(e))
  else:raise AssertionError(('WHR structural mutation survived',old))
 assert verify(*actual)==sizes
 return dict(checks=11,mutants=len(killed),killed=killed,active_owner_bytes=sizes[0],active_wire_bytes=sizes[1],scope='STRUCTURAL_SOURCE_NOT_NATURAL_LANGUAGE_PROOF')

if __name__=='__main__':
 if '--whr-only' in sys.argv:print(json.dumps({'controls':whr_controls(),'campaign':whr_campaign(),'source':whr_source_controls(),'native_visibility':'NOT_ATTESTED'},sort_keys=True))
 elif '--axon-only' in sys.argv:print(json.dumps({'temporal':axon_temporal(quick='--quick' in sys.argv),'source':axon_source_controls(),'native_visibility':'NOT_ATTESTED'},sort_keys=True))
 else:print(json.dumps({'controls':controls(),'campaign':campaign(quick='--quick' in sys.argv),'native_visibility':'NOT_ATTESTED'},sort_keys=True))
