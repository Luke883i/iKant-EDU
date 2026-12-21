import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
// Synthetic authoring/source captures only. No live session, fetch, or UI claim.
test('R4.12 RAW last-mile source: exact reference adoption and fail-closed controls',()=>{
const script=String.raw`
import copy, importlib.util, pathlib, hashlib, json
root=pathlib.Path.cwd()
def load(name):
 spec=importlib.util.spec_from_file_location(name,root/'scripts'/f'{name}.py')
 m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
p=load('host-brand-plan'); f=load('oneshell-field-projection')
h='d6e2ce587d3599123dbb6697b17112e9c10aa4fd'
A='Prima frase verificata.\n\nSeconda frase: identit\u00e0.'
sha=lambda s:hashlib.sha256(s.encode()).hexdigest()
assets={r:(root/'assets/branding'/v[0]).read_bytes() for r,v in p.brand.SPECS.items()}
metadata={r:dict(repository=p.brand.REPOSITORY,path='assets/branding/'+v[0],blob=v[1],size=v[3],head=h) for r,v in p.brand.SPECS.items()}
slots0=dict(ESITO='PASS_SCOPED | LOCAL_NODE_EXECUTED',A='',B='Host fixture.',PROVA='Proof fixture.',EDGE='Native visibility NOT_ATTESTED.',NEXT='No action.')
count=0
def check(x):
 global count
 assert x
 count+=1
def reject(fn,reason):
 try: fn()
 except ValueError as e: check(str(e)==reason)
 else: raise AssertionError('accepted '+reason)
def fixture(phase):
 if phase in p._BRIDGE_NO_FIELD:return None
 a=A if phase in ('ADMITTED','UNRESOLVED') else ''
 atoms=[dict(id='HOST.source_head',value=h)]
 if a:
  atoms += [dict(id='CORE.receipt.'+k,value=v) for k,v in dict(answer_sha256=sha(a),turn=1,seq=1,request_sha256='1'*64,state_sha256='2'*64).items()]
 plan=dict(profile='FIELD/3',authority=0,order=list(p._RAW_SLOTS),frame_count=1,native_ui_attested=False,native_delivery='NOT_ATTESTED',atoms=atoms,phase=phase,A=a,assets={'logo':{'placement_required':True},'voice':{'placement_required':phase=='ADMITTED'}})
 field=dict(plan=plan,plan_sha256=f.canonical_hash(plan),status='LOCAL_PLAN_COMPILED',source_head=h,new_turn=False)
 field['brand_obligation']=f.brand_obligation(field);return field
def prepare(phase='ADMITTED',**kw):
 field=fixture(phase); fresh=phase=='ADMITTED'
 args=dict(head=h,trusted_head=h,phase=phase,frame_id='fixture-frame-'+phase,assets=assets,capabilities=['pinned_public_url'],surface='fixture-only',configuration='fixture-config',adapters={'pinned_public_url':'raw-markdown'},rights={'logo':True,'voice':True},public_fetch_allowed=True,metadata=metadata,field=field,expected_plan_sha256=field['plan_sha256'] if field else None,fresh_admission=fresh,owner_observation=field['brand_obligation']['owner_binding'] if fresh else None)
 return p.prepare_frame_brand(**dict(args,**kw))
def capture(recipe,source=None,**changes):
 c={k:recipe[k] for k in ('packet_sha256','frame_id','head','surface','configuration','source')}
 if source is not None:c['source']=source
 return dict(c,**changes)
check(all(p.brand.checked(r,b) for r,b in assets.items()))
for phase in ('H0_INITIAL','H0_REFRESH','H1_BLOCKED','H2_CONSENT','READY','HOST_ONLY','NO_NEW_A','ADMITTED'):
 prepared=prepare(phase); slots=dict(slots0,A=A if phase=='ADMITTED' else '')
 if phase.startswith('H0'):slots['PROVA']='[ZIP](https://github.com/example/actions/runs/1/artifacts/2)'
 recipe=p.raw_frame_source(prepared,slots); src=recipe['source']; refs=[r['selection']['uri'] for r in prepared['packet']['roles'] if r['selection']]
 check(len(refs)==(2 if phase=='ADMITTED' else 1)); check(all(src.count(uri)==1 for uri in refs)); check(src.index(refs[0])<src.index('**ESITO**')); check(all(src.index('**'+x+'**')<src.index('**'+y+'**') for x,y in zip(('ESITO','B','PROVA','EDGE'),('B','PROVA','EDGE','NEXT'))))
 if phase=='ADMITTED':check(src.index('**ESITO**')<src.index(refs[1])<src.index(A)<src.index('**B**'));check(A in src)
 if phase.startswith('H0'):check(src.count(slots['PROVA'])==1)
 check(p.audit_raw_capture(prepared,slots)['status']=='AUTHOR_SOURCE_NOT_OBSERVED')
 good=p.audit_raw_capture(prepared,slots,capture(recipe));check(good['matched'] and good['status']=='MATCHED_CAPTURE_SOURCE_ONLY' and good['native_visibility']=='NOT_ATTESTED' and good['authority']==0 and not good['new_turn'])
 for uri in refs:
  role='voice' if uri.endswith('voice-avatar.png') else 'logo'; ref='!['+('OneShell' if role=='logo' else 'iKant')+']('+uri+')'
  for bad in (src.replace(ref,''),src.replace(ref,'[link]('+uri+')'),src.replace(ref,chr(96)+ref+chr(96)),src.replace(ref,ref+' '+ref),src.replace(uri,uri.replace(h,'0'*40)),src.replace(ref,'')+'\n'+ref):
   fail=p.audit_raw_capture(prepared,slots,capture(recipe,bad));check(not fail['matched'] and fail['status']=='AUTHOR_SOURCE_MISMATCH')
  fail=p.audit_raw_capture(prepared,slots,capture(recipe,src.replace(ref,'')));check(next(r for r in fail['roles'] if r['role']==role)['authoring']=='REFERENCE_ABSENT')
 for k in ('frame_id','head','surface','configuration','packet_sha256'):reject(lambda:p.audit_raw_capture(prepared,slots,capture(recipe,**{k:'wrong'})),'RAW_CAPTURE_SCOPE_INVALID')
 check(not p.audit_raw_capture(prepared,slots,capture(recipe,src+'\n'))['matched'])
 check(not p.audit_raw_capture(prepared,slots,capture(recipe,src.replace(slots['ESITO'],'WRONG')))['matched'])
 if phase=='ADMITTED':check(not p.audit_raw_capture(prepared,slots,capture(recipe,src.replace(A,A+'!')))['matched']);reject(lambda:p.raw_frame_source(prepared,dict(slots,A=A+'!')),'RAW_A_MISMATCH')
# No grant, denial, refutation, wrong metadata, corrupt bytes and partial selection.
for kw in (dict(rights={}),dict(public_fetch_allowed=False),dict(denied=['all']),dict(metadata={}),dict(assets={r:b'bad' for r in assets}),dict(capabilities=[]),dict(observations=[dict(role='logo',head=h,sha256=p.brand.SPECS['logo'][2],surface='fixture-only',configuration='fixture-config',adapter='raw-markdown',frame='past',outcome='DENIED_ALL')])):
 prepared=prepare('HOST_ONLY',**kw); recipe=p.raw_frame_source(prepared,slots0);check(recipe['selected_roles']==[]);check(p.audit_raw_capture(prepared,slots0,capture(recipe))['status']=='NO_RAW_SELECTED')
prepared=prepare(rights={'logo':True});slots=dict(slots0,A=A);recipe=p.raw_frame_source(prepared,slots);check(recipe['selected_roles']==['logo']);check(p.audit_raw_capture(prepared,slots,capture(recipe))['status']=='PARTIAL_RAW_CAPTURE_SOURCE_ONLY')
reject(lambda:p.raw_frame_source(prepare('UNRESOLVED'),dict(slots0,A=A)),'RAW_RECONCILE_FIRST')
reject(lambda:p.raw_frame_source(prepare('HOST_ONLY',uncertain=True),slots0),'RAW_RECONCILE_FIRST')
reject(lambda:p.raw_frame_source(prepare(fresh_admission=False,owner_observation=None),slots),'RAW_FRESH_A_REQUIRED')
reject(lambda:p.raw_frame_source(prepare('HOST_ONLY',capabilities=['local_file'],adapters={'local_file':'local'}),slots0),'RAW_OTHER_ADAPTER_SELECTED')
reject(lambda:p.raw_frame_source(prepare('HOST_ONLY'),dict(slots0,ESITO='PASS\n'+chr(96)*3)),'RAW_STATUS_NOT_LITERAL')
reject(lambda:p.raw_frame_source(prepare('HOST_ONLY'),dict(slots0,B='https://raw.githubusercontent.com/Luke883i/iKant-EDU/'+h+'/assets/branding/ikant-voice-avatar.png')),'RAW_REFERENCE_IN_SLOT')
reject(lambda:p.raw_frame_source(prepare('HOST_ONLY'),dict(slots0,A=A)),'RAW_A_MISMATCH')
prepared=prepare('HOST_ONLY'); forged=copy.deepcopy(prepared);forged['packet']['roles'][0]['selection']['uri']='https://example.com/image.png';forged['packet_sha256']=p._bridge_hash(forged['packet']);reject(lambda:p.raw_frame_source(forged,slots0),'BRIDGE_PUBLIC_REFERENCE_INVALID')
print(json.dumps(dict(assertions=count,scope='SYNTHETIC_SOURCE_CAPTURE_ONLY',native_visibility='NOT_ATTESTED')))
`;
const r=spawnSync('python3',['-I','-c',script],{cwd:root,encoding:'utf8'});
assert.equal(r.status,0,r.stderr||r.stdout);console.log(r.stdout.trim());
});
