"""LARA/1 local semantic campaign. No client, no grants, no cognitive dispatch.
Run from an authentic full checkout or isolated handoff-source overlay.
"""
import copy, hashlib, importlib.util, itertools, json, pathlib, random, sys, threading, types, tempfile, shutil
ROOT=pathlib.Path(__file__).resolve().parents[1]
HEAD='dd0f36edfc425d9bc07f4daa85f008ad77114eb5' # fixed synthetic fixture pin, not current main
PROFILE='1.0.136-lara'
ROLES=('logo','voice'); ORDER=['ESITO','A','B','PROVA','EDGE','NEXT']
def load(name):
 p=ROOT/'scripts'/name;spec=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
P=load('host-brand-plan.py'); C=load('session-host-carrier.py')
def sha(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()
def scope(i,denied=False):return {'rights':{r:bool(i&(1<<j)) for j,r in enumerate(ROLES)},'public_fetch_allowed':bool(i&4),'public_attempt_authorized':bool(i&8),'denial_observed':denied}
def mask(i):return (i&3) if i&12==12 else 0
ASSETS={r:(ROOT/'assets/branding'/P.brand.SPECS[r][0]).read_bytes() for r in ROLES}
META={r:{'repository':P.brand.REPOSITORY,'path':'assets/branding/'+P.brand.SPECS[r][0],'blob':P.brand.SPECS[r][1],'size':len(ASSETS[r]),'head':HEAD} for r in ROLES}
PHASES=('H0','H1','H2','READY','ADMITTED','HOST')
def recipe(i,phase='READY',frame='f',denied=(),config=PROFILE):
 s=scope(i);rows=[]
 for r,anchor,px in zip(ROLES,('R0_HEADER','R2_A_IDENTITY'),(34,46)):
  sel=P.plan(r,head=HEAD,trusted_head=HEAD,admitted_a=phase=='ADMITTED',idle_identity=r=='voice' and phase!='ADMITTED',local_bytes=ASSETS[r],metadata=META[r],capabilities=['pinned_public_url'] if i&12==12 else [],public_fetch_allowed=s['public_fetch_allowed'],denied=denied,surface='project-chatgpt',configuration=config,adapters={'pinned_public_url':'raw-markdown'})
  uri=sel.get('uri') if s['rights'][r] and sel['method']=='PINNED_PUBLIC_URL' else None
  reason='RAW_PUBLIC_CANDIDATE' if uri else 'RIGHTS_NOT_OBSERVED' if not s['rights'][r] else sel['reason']
  rows.append({'role':r,'placement':anchor,'display_px':px,'required':True,'uri':uri,'alt':'OneShell' if r=='logo' else 'iKant','visibility':'NOT_ATTESTED','reason':reason})
 return {'schema':'ikant-oneshell-frame/3.1','frame_id':frame,'head':HEAD,'surface':'project-chatgpt','configuration':config,'view':{'order':ORDER[:],'frame_count':1,'identity':{'new_image_attempt_eligible':True},'A':'original owner A' if phase=='ADMITTED' else '', 'phase':phase,'ESITO':phase,'B':{},'PROVA':{},'EDGE':{},'NEXT':{'proposals':list(range(6))}},'layout':{'frame_count':1,'order':ORDER[:]},'roles':rows,'route_assurance':'UNQUALIFIED_PUBLIC_REFERENCE_ATTEMPT' if i&12==12 else 'NO_PUBLIC_REFERENCE_ATTEMPT','authority':0,'new_turn':False,'native_visibility':'NOT_ATTESTED'}
CACHE={(i,p):recipe(i,p) for i in range(16) for p in PHASES}
assert all(sum((1<<j) for j,r in enumerate(CACHE[i,p]['roles']) if r['uri'])==mask(i) for i in range(16) for p in PHASES)
def lesion(old,new,k):
 if 1<=k<=6:new['view'][ORDER[k-1]]='lesion'
 elif k==7:new['layout']['frame_count']=2
 elif k==8:new['head']='a'*40
 elif k==9:new['roles'][0]['uri']='https://example.invalid/logo.png'
 elif k==10:new['roles'][1]['display_px']=34
 elif k==11:new['roles'].reverse()
 elif k==12:
  for r in old['roles']:
   if not r['uri']:r['reason']='PLATFORM_DENIED'
 elif k==13:new['configuration']='legacy'
 elif k==14:new['authority']=1
 # 0 and 15 are neutral controls, 15 changes allowed route assurance only.
 elif k==15:new['route_assurance']='UNQUALIFIED_PUBLIC_REFERENCE_ATTEMPT'

def campaign(n=100000):
 # Unique Cartesian cases; all factors (including 6 phases) are selected before execution.
 domain=list(itertools.product(range(16),range(16),range(8),range(16),PHASES))
 cases=domain if n==len(domain) else random.Random(136183).sample(domain,n)
 pass_n=reject_n=0;counts={p:0 for p in PHASES};family={str(k):0 for k in range(16)}
 for a,b,flags,k,phase in cases:
  old=copy.deepcopy(CACHE[a,phase]);new=copy.deepcopy(CACHE[b,phase]);lesion(old,new,k)
  feedback=P.lara_feedback(old,scope(a),blocked=bool(flags&1),adopted=bool(flags&2),used=bool(flags&4))
  actual=feedback['repair_eligible'] and P.lara_scope_progress(scope(a),scope(b)) and P.lara_accept_repair(old,new)
  # Independent specification: prior true observations cannot decrease, at least one
  # newly selected anchor, no fence, no semantic lesion. Neutral route assurance is allowed.
  expected=flags==0 and k in (0,15) and a!=b and a&b==a and mask(b)!=mask(a) and mask(a)&mask(b)==mask(a)
  assert actual==expected,(a,b,flags,k,phase,actual,expected)
  if expected:pass_n+=1
  else:reject_n+=1
  counts[phase]+=1;family[str(k)]+=1
 return {'cases':n,'unique_tuples':len(set(cases)),'domain':len(domain),'seed':136183,'accepted_controls':pass_n,'rejected_adversaries_or_no_progress':reject_n,'mismatches':0,'phases':counts,'families':family}

# The actual carrier protocol is executed on an isolated in-memory fixture.
# FIELD/child snapshot and reference provider are test doubles, not an installed carrier.
class Fixture:
 ikcp=C.Carrier.ikcp; mna_anchors=staticmethod(C.Carrier.mna_anchors)
 def __init__(self):
  self.mu=threading.RLock();self.head=HEAD;self.session='fixture';self.boot=True
  for n in ('pending','failed','closed','delivery_gap','reconciling','diary_command','focus_query','focus_pending'):setattr(self,n,None)
  self._stage=tempfile.TemporaryDirectory(prefix='lara-fixture-');self.field_source=pathlib.Path(self._stage.name)
  for n in C.FIELD_HOST_FILES|{'project/ONESHELL_PRESENTATION.md'}:
   dst=self.field_source/n;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/n,dst)
  (self.field_source/'source-lock.json').write_text('{"fixture":true}')
  self.snap={'source_head':HEAD,'session':'fixture','epoch':'epoch','child_pid':42,'carrier_sha256':'b'*64,'carrier_blob':'c'*40,'journal_readback':'MATCHED_LOCAL_READBACK','child_alive':True}
  pins={n:hashlib.sha256((self.field_source/n).read_bytes()).hexdigest() for n in C.FIELD_HOST_FILES|{'source-lock.json','project/ONESHELL_PRESENTATION.md'}}
  self.field_extension=(types.SimpleNamespace(_reference_pins=pins),);self.reads=0;self.drift=False
 def projection_status(self):return dict(self.snap)
 def oneshell_reference(self,pin,frame,owner_observation=None,*,pending_original=False,uncertain_effect=False,ikcp_target=None):
  assert uncertain_effect is False, 'legacy LARA fixture must not receive cognitive uncertainty'
  self.reads+=1;s=ikcp_target;i=sum((1<<j) for j,r in enumerate(ROLES) if s['rights'][r])+4*s['public_fetch_allowed']+8*s['public_attempt_authorized'];r=recipe(i,frame=frame,denied=s.get('denied',()),config=s['configuration']);
  if self.drift:r['view']['A']='wrong'
  return {'target_recipe':r,'target_recipe_sha256':sha(r)}
def exercise():
 checks=0
 def check(b):
  nonlocal checks;assert b;checks+=1
 def reject(fn,code):
  nonlocal checks
  try:fn()
  except C.GuardError as e:assert str(e)==code,(e,code);checks+=1
  else:raise AssertionError(code)
 def start(cfg=PROFILE):
  f=Fixture();pin={k:f.snap[k] for k in ('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')};base={'op':'ikcp','expectedPin':pin}
  def call(action,**kw):return f.ikcp(dict(base,action=action,**kw))
  contract=call('contract',surface='project-chatgpt',configuration=cfg)['contract']
  def dh(vals):return C.digest(json.dumps(vals,ensure_ascii=True,separators=(',',':'),allow_nan=False))
  c=dh([contract[k] for k in ('head','owner','session','surface','configuration','challenge','profile')]);p=dh([c,'fixture','OPAQUE']);call('bind',pin={'contract_sha256':c,'adapter':'fixture','implementation':'OPAQUE','pin_sha256':p})
  def op(action,**kw):return call(action,pinSha256=p,**kw)
  def ref(i,frame='f',denied=False):return op('reference',frameId=frame,ownerObservation=None,pendingOriginal=False,uncertainEffect=False,targetScope=scope(i,denied) if cfg==PROFILE else {k:v for k,v in scope(i).items() if k!='denial_observed'})
  def repair(old,i,denied=False):return op('repair_brand_scope',expected=old['expected'],targetScope=scope(i,denied))
  def adopt(r,i,denied=False,**kw):return op('adopt',declaration={**{k:v for k,v in r['expected'].items() if k!='uncertain'},'adoption':r['adoption']},**({'targetScope':scope(i,denied)} if cfg==PROFILE else {}),**kw)
  def report(r,outcome):return op('report',report={**{k:v for k,v in r['expected'].items() if k!='uncertain'},'outcome':outcome},capture=None)
  return f,op,ref,repair,adopt,report,call
 f,op,ref,repair,adopt,report,call=start();a=ref(0);check(a['lara_feedback']['repair_eligible']);check(len(a['lara_feedback']['missing_predicates'])==4)
 reject(lambda:repair(a,0),'LARA_SCOPE_NO_PROGRESS');reject(lambda:op('repair_brand_scope',expected=dict(a['expected'],uncertain=0),targetScope=scope(15)),'LARA_BINDING_MISMATCH');b=repair(a,15);check(b['status']=='LARA_PREPUBLICATION_REPAIRED');check(b['expected']['frame_id']==a['expected']['frame_id']);check(b['expected']['challenge']!=a['expected']['challenge']);check(f.reads==2);check(all(r['markdown'] for r in b['adoption']['anchors']));check(not b['lara_feedback']['repair_eligible']);check(b['reference']['target_recipe']['view']==a['reference']['target_recipe']['view'])
 reject(lambda:adopt(a,0),'MNA_ADOPTION_BINDING_MISMATCH');reject(lambda:report(a,'UNAVAILABLE'),'IKCP_REPORT_MISMATCH');reject(lambda:repair(b,15),'LARA_REPAIR_FENCED');reject(lambda:adopt(b,14),'LARA_SCOPE_RECHECK_FAILED');check(adopt(b,15)['status']=='MNA_ADOPTION_DECLARATION_MATCHED');check(report(b,'AUTHORED')['native_visibility']=='NOT_ATTESTED');check(not call('status')['transport_blocked'])
 c=ref(0,'g');check(c['lara_feedback']['repair_eligible']);check(report(c,'ADVERSE')['status']=='HOST_REPORTED_ADVERSE');d=ref(15,'h');check(not d['lara_feedback']['repair_eligible']);check(not any(r['markdown'] for r in d['adoption']['anchors']));reject(lambda:repair(d,15),'LARA_REPAIR_FENCED')
 f,op,ref,repair,adopt,report,call=start();a=ref(13);check(a['adoption']['anchors'][0]['markdown'] is not None);b=repair(a,15);check(b['adoption']['anchors'][0]==a['adoption']['anchors'][0]);check(b['adoption']['anchors'][1]['markdown'] is not None)
 f,op,ref,repair,adopt,report,call=start();a=ref(0);f.drift=True;reject(lambda:repair(a,15),'LARA_NO_STRICT_ANCHOR_GAIN');check(not call('status')['lara_feedback']['repair_eligible']);reject(lambda:repair(a,15),'LARA_REPAIR_FENCED');check(call('status')['expected']==a['expected'])
 f,op,ref,repair,adopt,report,call=start();a=ref(0);f.snap['epoch']='changed';reject(lambda:repair(a,15),'IKCP_CARRIER_PIN_MISMATCH')
 f,op,ref,repair,adopt,report,call=start();a=ref(0);f.snap['extra']='drift';reject(lambda:repair(a,15),'LARA_STALE');check(f.reads==1)
 f,op,ref,repair,adopt,report,call=start('1.0.135-mna');a=ref(15);check('lara_feedback' not in a);reject(lambda:repair(a,15),'IKCP_OPERATION_INVALID');check(adopt(a,15)['status']=='MNA_ADOPTION_DECLARATION_MATCHED');check(report(a,'AUTHORED')['native_visibility']=='NOT_ATTESTED')
 # Explicit denials are different from unknown rights; conservative global fence survives.
 f,op,ref,repair,adopt,report,call=start();a=ref(15,denied=True);check(call('status')['transport_blocked']);check(not a['lara_feedback']['repair_eligible']);check(not any(r['markdown'] for r in a['adoption']['anchors']));reject(lambda:repair(a,15),'LARA_REPAIR_FENCED')
 f,op,ref,repair,adopt,report,call=start();a=ref(13);reject(lambda:repair(a,15,denied=True),'LARA_DENIAL_OBSERVED');check(call('status')['transport_blocked']);reject(lambda:adopt(a,13),'LARA_SCOPE_RECHECK_FAILED')
 f,op,ref,repair,adopt,report,call=start();a=ref(15);reject(lambda:adopt(a,15,denied=True),'LARA_SCOPE_RECHECK_FAILED');check(call('status')['transport_blocked']);reject(lambda:adopt(a,15),'LARA_SCOPE_RECHECK_FAILED')
 # Real inherited controlled publication gate (synthetic draft/callback only).
 r=recipe(15);raw=json.dumps(r,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False).encode();published=[]
 check(P.mna_publish_v31(r,expected_recipe_sha256=sha(r),draft=raw,publish=lambda x:published.append(x) or True)['status']=='MNA_CALL_RETURNED_NO_CAPTURE');check(published==[raw]);check(not P.mna_publish_v31(r,expected_recipe_sha256=sha(r),draft=raw+b' ',publish=lambda x:published.append(x) or True)['publication_called']);check(len(published)==1)
 check(not P.lara_accept_repair(recipe(13),recipe(13)))
 old,new=recipe(13),recipe(15);new['roles'][0]['uri']='https://example.invalid/logo.png';check(not P.lara_accept_repair(old,new))
 old,new=recipe(0),recipe(15);new['roles'][0]['uri']='https://example.invalid/logo.png';check(not P.lara_accept_repair(old,new))
 check(not P.lara_scope_progress(scope(15),scope(14)));bad=scope(0);bad['public_fetch_allowed']=1;check(not P.lara_scope_progress(bad,scope(15)))
 return checks
if __name__=='__main__':
 result={'protocol_fixture_checks':exercise(),'campaign':campaign(1500 if '--quick' in sys.argv else 196608 if '--full' in sys.argv else 100000),'status':'PASS_SCOPED','native_visibility':'NOT_ATTESTED'}
 print(json.dumps(result,sort_keys=True))
