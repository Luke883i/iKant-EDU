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
 exact=canon({'recipe':r,'adoption':mixed});sub=p.adaptive_publisher(r,mixed,expected_plan_sha256=mixed['plan_sha256'],assets=a,publish=lambda draft,orig:out.append((draft,orig)) or True)
 ck('legacy publisher cannot bypass adaptive gate',p.mna_publish_v31(r,expected_recipe_sha256=sha(canon(r)),draft=canon(r),publish=lambda *x:out.append(x) or True)['status']=='ADAPTIVE_CONTROLLED_BOUNDARY_REQUIRED' and not out)
 ck('draft omission caught before any call',sub(exact+b' ')=='ADAPTIVE_DRAFT_MISMATCH' and not out)
 ck('corrected actual draft one call',sub(exact)=='ADAPTIVE_CALL_RETURNED_NO_CAPTURE' and len(out)==1 and out[0][0]==exact and dict(out[0][1])==a)
 ck('second publication denied',sub(exact)=='ADAPTIVE_RETIRED' and len(out)==1)
 sub=p.adaptive_publisher(r,mixed,expected_plan_sha256=mixed['plan_sha256'],assets=a,publish=lambda *x:False);ck('uncertain callback never retried',sub(exact)=='ADAPTIVE_CALL_UNCERTAIN' and sub(exact)=='ADAPTIVE_RETIRED')
 sub=p.adaptive_publisher(r,mixed,expected_plan_sha256=mixed['plan_sha256'],assets=a,publish=lambda *x:True);ck('bounded draft correction',sub(b'wrong')=='ADAPTIVE_DRAFT_MISMATCH' and sub(b'wrong')=='ADAPTIVE_DRAFT_MISMATCH' and sub(exact)=='ADAPTIVE_RETIRED')
 reject('forged plan binding',lambda:p.adaptive_publisher(r,mixed,expected_plan_sha256='0'*64,assets=a,publish=lambda *x:True),'ADAPTIVE_BINDING_INVALID')
 bad=copy.deepcopy(r);bad['view']['A']='altered';reject('original A immutable',lambda:p.adaptive_publisher(bad,mixed,expected_plan_sha256=mixed['plan_sha256'],assets=a,publish=lambda *x:True),'ADAPTIVE_BINDING_INVALID')
 bad=dict(a,logo=b'bad');reject('exact original bytes mandatory',lambda:p.adaptive_publisher(r,mixed,expected_plan_sha256=mixed['plan_sha256'],assets=bad,publish=lambda *x:True),'ADAPTIVE_ASSET_INVALID')
 capture=dict(binding={**{k:r[k] for k in ('head','frame_id','surface','configuration')},'recipe_sha256':sha(canon(r)),'plan_sha256':mixed['plan_sha256']},channel='NATIVE_CLIENT_CAPTURE',frame_count=1,order=ORDER,overflow=False,images=[dict(role=x['role'],anchor=x['anchor'],transport=x['transport'],natural=list(p.brand.SPECS[x['role']][4]),geometry=[x['display_px']]*2,loaded=True,visible=True,alt_fallback=False,first=True,inside=True) for x in mixed['anchors']])
 ck('normalized capture not independent pixels',p.adaptive_capture(r,mixed,capture)=='NATIVE_CAPTURE_CONTENT_MATCHED_OBSERVER_UNATTESTED');bad=copy.deepcopy(capture);bad['images'][0]['visible']=False;ck('actual role content mismatch',p.adaptive_capture(r,mixed,bad)=='ADAPTIVE_CAPTURE_CONTENT_REFUTED');bad=copy.deepcopy(capture);bad['binding']['plan_sha256']='0'*64;ck('capture must bind adaptive plan',p.adaptive_capture(r,mixed,bad)=='ADAPTIVE_CAPTURE_SCOPE_MISMATCH')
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
  co=call('contract',surface='project-fixture',configuration=PROFILE)['contract'];h=lambda x:sha(json.dumps(x,separators=(',',':'),ensure_ascii=True).encode());d=h([co[k] for k in ('head','owner','session','surface','configuration','challenge','profile')]);q=h([d,'fixture','OPAQUE']);ck('bound',call('bind',pin=dict(contract_sha256=d,adapter='fixture',implementation='OPAQUE',pin_sha256=q))['status']=='PIN_BOUND_SELF_DECLARED')
  def op(action,**kw):return call(action,pinSha256=q,**kw)
  def ref(fid,s,obs=None):return op('reference',frameId=fid,ownerObservation=obs,pendingOriginal=False,uncertainEffect=False,targetScope=s)
  def repair(old,s):return op('repair_brand_scope',expected=old['expected'],targetScope=s)
  def adopt(f,s):return op('adopt',declaration={**{k:v for k,v in f['expected'].items() if k!='uncertain'},'adoption':f['adoption']},targetScope=s)
  def report(f,out='AUTHORED',capture=None):return op('report',report={**{k:v for k,v in f['expected'].items() if k!='uncertain'},'outcome':out},capture=capture)
  def blocked(x):return x=={'status':'BLOCKED_OR_UNCERTAIN','automatic_retry':False}
  s=sc(public=0,alts=0);f=ref('empty',s);ck('initial no invented route',all(method(x) is None for x in f['adoption']['anchors']));ck('strict no progress',blocked(repair(f,s)))
  s=sc(rights=1,public=3,alts=0);g=repair(f,s);ck('first role gain',g['status']=='ADAPTIVE_PREPUBLICATION_REPAIRED' and method(g['adoption']['anchors'][0])=='pinned_public_url');ck('challenge actually rotated',g['expected']['challenge']!=f['expected']['challenge']);ck('stale challenge refused',blocked(adopt(f,s)))
  s=sc(public=3,alts=4);t=repair(g,s);ck('second role gain independent budget',t['status']=='ADAPTIVE_PREPUBLICATION_REPAIRED' and all(method(x)=='pinned_public_url' for x in t['adoption']['anchors']));ck('old peer exact',g['adoption']['anchors'][0]==t['adoption']['anchors'][0]);ck('no adopted plan drift',blocked(adopt(t,sc(rights=1))))
  s=sc(public=3,alts=15,refuted=[('logo','raw-markdown')]);u=repair(t,s);ck('route switch before publication',u['status']=='ADAPTIVE_PREPUBLICATION_REPAIRED' and method(u['adoption']['anchors'][0])=='native_bytes' and u['adoption']['anchors'][1]==t['adoption']['anchors'][1]);ck('adopt mixed scope',adopt(u,s)['status']=='MNA_ADOPTION_DECLARATION_MATCHED');ck('no native claim',report(u)['native_visibility']=='NOT_ATTESTED')
  ck('no journal effect',c.projection_status()==before and (c.directory/'journal.json').read_bytes()==journal)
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
if __name__=='__main__':
 print(json.dumps({'controls':controls(),'campaign':campaign(quick='--quick' in sys.argv),'native_visibility':'NOT_ATTESTED'},sort_keys=True))
