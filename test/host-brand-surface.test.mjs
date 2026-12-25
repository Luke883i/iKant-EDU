import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { runInNewContext } from 'node:vm';

// Runs against the actual candidate source and original canonical PNGs, not a model.
test('R4.4 surface-qualified brand planning and negative controls', () => {
  const code = String.raw`
import importlib.util, pathlib, sys
root=pathlib.Path.cwd()
spec=importlib.util.spec_from_file_location('plan',root/'scripts/host-brand-plan.py')
p=importlib.util.module_from_spec(spec); spec.loader.exec_module(p)
h='a'*40
checks=0
def check(label,value):
 global checks
 if not value: raise AssertionError(label)
 checks+=1; print('PASS',label)
def rejects(label,fn):
 try: fn()
 except ValueError: check(label,True)
 else: check(label,False)
for role,(name,blob,digest,size,dim) in p.brand.SPECS.items():
 data=(root/'assets/branding'/name).read_bytes()
 meta=dict(repository='Luke883i/iKant-EDU',path='assets/branding/'+name,blob=blob,size=size,head=h)
 adapters=dict(native_bytes='native',local_file='sandbox-md',derived_png_34='sandbox-md',pinned_public_url='public-md',html_data_uri='preview')
 args=dict(head=h,trusted_head=h,admitted_a=True,local_bytes=data,metadata=meta,public_fetch_allowed=True,surface='chat',configuration='web-v1',adapters=adapters,capabilities=p.ORDER)
 def obs(**changes): return dict(dict(role=role,head=h,sha256=digest,surface='chat',configuration='web-v1',adapter='sandbox-md',frame='f1',outcome='MISSING'),**changes)
 def plan(**changes): return p.plan(role,**dict(args,**changes))
 check(role+' canonical bytes',p.brand.checked(role,data))
 check(role+' legacy plan only',p.plan(role,head=h,trusted_head=h,admitted_a=True,local_bytes=data,capabilities=['local_file'])['plan_scope']=='UNSCOPED_PLAN_ONLY')
 check(role+' native candidate',plan()['method']=='NATIVE_BYTES' and plan()['attempted'] is False)
 check(role+' no concrete adapter no inline',plan(adapters={})['method']=='OMIT')
 subset=['local_file','derived_png_34','pinned_public_url','html_data_uri']
 check(role+' local first eligible',plan(capabilities=subset)['method']=='LOCAL_FILE')
 check(role+' observed failure skips aliases',plan(capabilities=subset,observations=[obs()])['method']=='PINNED_PUBLIC_URL')
 check(role+' denied cap skips aliases',plan(capabilities=subset,denied=['local_file'])['method']=='PINNED_PUBLIC_URL')
 check(role+' denied observation skips aliases',plan(capabilities=subset,observations=[obs(outcome='DENIED')])['method']=='PINNED_PUBLIC_URL')
 check(role+' stale different config not applied',plan(capabilities=subset,observations=[obs(configuration='web-v0')])['method']=='LOCAL_FILE')
 check(role+' different surface not applied',plan(capabilities=subset,observations=[obs(surface='other')])['method']=='LOCAL_FILE')
 check(role+' different head not applied',plan(capabilities=subset,observations=[obs(head='b'*40)])['method']=='LOCAL_FILE')
 check(role+' different role not applied',plan(capabilities=subset,observations=[obs(role='voice' if role=='logo' else 'logo')])['method']=='LOCAL_FILE')
 check(role+' different digest not applied',plan(capabilities=subset,observations=[obs(sha256='0'*64)])['method']=='LOCAL_FILE')
 check(role+' unknown not falsification',plan(capabilities=subset,observations=[obs(outcome='UNKNOWN')])['method']=='LOCAL_FILE')
 check(role+' visible not planner witness',plan(capabilities=subset,observations=[obs(outcome='VISIBLE')])['native_visibility']=='NOT_ATTESTED')
 check(role+' preview opt-in only',plan(capabilities=['html_data_uri'])['method']=='OMIT')
 q=plan(capabilities=subset,observations=[obs(),obs(adapter='public-md')],allow_preview=True)
 check(role+' separate preview not inline',q['method']=='HTML_DATA_URI' and q['presentation']=='SEPARATE_PREVIEW' and q['native_visibility']=='NOT_ATTESTED')
 check(role+' global denial',plan(observations=[obs(outcome='DENIED_ALL')],allow_preview=True)['reason']=='PLATFORM_DENIED')
 check(role+' explicit global denial',plan(denied=['all'],allow_preview=True)['reason']=='PLATFORM_DENIED')
 check(role+' corrupt source blocks all',plan(local_bytes=data+b'!',allow_preview=True)['reason']=='ASSET_BYTES_INVALID')
 check(role+' bad public metadata',plan(capabilities=['pinned_public_url'],metadata=dict(meta,blob='0'*40))['method']=='OMIT')
 check(role+' no public rights',plan(capabilities=['pinned_public_url'],public_fetch_allowed=False)['method']=='OMIT')
 rejects(role+' malformed observation',lambda:plan(observations=[dict(obs(),outcome='PASS')]))
 rejects(role+' malformed context',lambda:plan(configuration=None))
 rejects(role+' mismatched pin',lambda:plan(trusted_head='b'*40))
 if role=='voice': check('no avatar without admitted A',plan(admitted_a=False,allow_preview=True)['reason']=='NO_ADMITTED_A')
for role in ('A','state','diary','receipt'):
 rejects('reject private role '+role,lambda:p.plan(role,head=h,trusted_head=h))
print('TOTAL',checks)
`;
  const root = fileURLToPath(new URL('../', import.meta.url));
  const out = spawnSync('python3', ['-I', '-B', '-c', code], { cwd: root, encoding: 'utf8' });
  assert.equal(out.status, 0, `${out.error ?? ''}\n${out.stdout}\n${out.stderr}`);
  console.log(out.stdout);
});


test('canonical diagnostic is deterministic, atomic before emission, and never inline', () => {
 const code = String.raw`
import importlib.util,pathlib,hashlib,itertools
root=pathlib.Path.cwd();s=importlib.util.spec_from_file_location('plan',root/'scripts/host-brand-plan.py');p=importlib.util.module_from_spec(s);s.loader.exec_module(p)
h='a'*40; assets={r:(root/'assets/branding'/v[0]).read_bytes() for r,v in p.brand.SPECS.items()}; n=0
def check(x):
 global n
 assert x;n+=1
def call(**kw): return p.prepare_diagnostic(**dict(dict(head=h,trusted_head=h,assets=assets,explicit=True,adapter_available=True),**kw))
def reject(**kw):
 try: call(**kw)
 except ValueError: check(True)
 else: raise AssertionError('unsafe diagnostic accepted')
a=call();check(a['head']==h and a['authority']==0);check(a['adapter']=='USER_VISIBLE_PYTHON_IMAGE_OUTPUT');check(a['presentation']=='SEPARATE_DIAGNOSTIC');check(a['attempted'] is False and a['native_visibility']=='NOT_ATTESTED');check(tuple(i[0] for i in a['items'])==('logo','voice'))
for i in a['items']:
 role,mime,digest,raw=i;check(mime=='image/png');check(raw==assets[role]);check(hashlib.sha256(raw).hexdigest()==digest==p.brand.SPECS[role][2])
for _ in range(100): check(call(assets=dict(reversed(list(assets.items()))))==a)
for explicit,available,denied in itertools.product((True,False,None,1),repeat=3):
 if explicit is True and available is True and denied is False: check(call(explicit=explicit,adapter_available=available,denied=denied)==a)
 else: reject(explicit=explicit,adapter_available=available,denied=denied)
reject(trusted_head='b'*40);reject(head='x');reject(assets={'logo':assets['logo']});reject(assets=dict(assets,diary=b'x'));reject(assets={'logo':assets['voice'],'voice':assets['logo']});reject(assets=dict(assets,logo=bytearray(assets['logo'])))
for role in assets:
 for bad in (b'',assets[role]+b'x',bytes([assets[role][0]^1])+assets[role][1:]): reject(assets=dict(assets,**{role:bad}))
check('USER_VISIBLE_PYTHON_IMAGE_OUTPUT' not in p.METHODS.values());check(p.plan('voice',head=h,trusted_head=h,local_bytes=assets['voice'],capabilities=p.ORDER)['reason']=='NO_ADMITTED_A')
print('TOTAL',n)
`;
 const result=spawnSync('python3',['-I','-B','-c',code],{cwd:fileURLToPath(new URL('../',import.meta.url)),encoding:'utf8'});
 assert.equal(result.status,0,result.stdout+'\n'+result.stderr);console.log(result.stdout);
});

// A synchronous callback returning is not a browser receipt; stop on ambiguity.
test('diagnostic callback boundary: no effects before validation, no retry after uncertainty', () => {
 const code = String.raw`
import importlib.util,pathlib,itertools
root=pathlib.Path.cwd();s=importlib.util.spec_from_file_location('plan',root/'scripts/host-brand-plan.py');p=importlib.util.module_from_spec(s);s.loader.exec_module(p)
h='a'*40; assets={r:(root/'assets/branding'/v[0]).read_bytes() for r,v in p.brand.SPECS.items()}; n=0
calls=[]
def check(x):
 global n
 assert x;n+=1
def good(*args): calls.append(args);return True
def run(emit=good,**kw): return p.emit_diagnostic(**dict(dict(head=h,trusted_head=h,assets=assets,explicit=True,adapter_available=True,denied=False,emit=emit),**kw))
def reject(**kw):
 calls.clear()
 try:run(**kw)
 except ValueError:check(not calls)
 else:raise AssertionError('unsafe dispatch')
r=run();check([i[0] for i in calls]==['logo','voice']);check(tuple(calls)==p.prepare_diagnostic(head=h,trusted_head=h,assets=assets,explicit=True,adapter_available=True)['items']);check(r['disposition']=='CALLS_RETURNED');check(r['authority']==0 and r['presentation']=='SEPARATE_DIAGNOSTIC');check(r['native_visibility']==r['user_visibility']=='NOT_ATTESTED');check([x[3] for x in r['results']]==['CALL_RETURNED','CALL_RETURNED']);check(all(len(x)==4 and isinstance(x[2],str) for x in r['results']))
for first,second in itertools.product((True,False,None,1,'exception'),repeat=2):
 calls.clear()
 def emit(*args):
  calls.append(args); v=(first,second)[len(calls)-1]
  if v=='exception':raise RuntimeError('private detail not exported')
  return v
 r=run(emit);expected=['CALL_RETURNED','CALL_RETURNED' if second is True else 'CALL_UNCERTAIN'] if first is True else ['CALL_UNCERTAIN','NOT_ATTEMPTED']
 check([x[3] for x in r['results']]==expected);check(len(calls)==(2 if first is True else 1));check(r['disposition']==('CALLS_RETURNED' if first is True and second is True else 'RECONCILE'));check(r['native_visibility']==r['user_visibility']=='NOT_ATTESTED');check('private detail' not in repr(r))
reject(explicit=False);reject(adapter_available=False);reject(denied=True);reject(trusted_head='b'*40);reject(assets=dict(assets,voice=b'bad'));reject(assets={'logo':assets['logo']});reject(emit=None)
print('TOTAL',n)
`;
 const result=spawnSync('python3',['-I','-B','-c',code],{cwd:fileURLToPath(new URL('../',import.meta.url)),encoding:'utf8'});
 assert.equal(result.status,0,result.stdout+'\n'+result.stderr);console.log(result.stdout);
});


test('R4.4 geometry candidate is source-bound, opt-in and never a visibility witness', () => {
 const code = String.raw`
import importlib.util,pathlib,hashlib,itertools
root=pathlib.Path.cwd();s=importlib.util.spec_from_file_location('plan',root/'scripts/host-brand-plan.py');p=importlib.util.module_from_spec(s);s.loader.exec_module(p)
h='a'*40; assets={r:(root/'assets/branding'/v[0]).read_bytes() for r,v in p.brand.SPECS.items()}; n=0
expected={'logo': '1698a95188d1eb3a0ff17bae447f4326ea6a76a0ab95fa2f3c663ed8da04e267', 'voice': '74d76a6492bfabdc7001a28009883fd8af655ac38843b18b68f0f5e776c7a780'}

def check(x):
 global n
 assert x;n+=1
for role,data in assets.items():
 args=dict(head=h,trusted_head=h,admitted_a=True,local_bytes=data,capabilities=['inline_geometry_34'],surface='chat',configuration='web1',adapters={'inline_geometry_34':'geometry'},allow_geometry=True)
 def plan(**kw): return p.plan(role,**dict(args,**kw))
 a=plan(); check(a['method']=='INLINE_GEOMETRY_34' and a['presentation']=='INLINE_CANDIDATE' and a['authority']==0)
 check(a['geometry_sha256']==expected[role] and a['sha256']==p.brand.SPECS[role][2]);check(a['geometry_encoding']=='GRAY16_WHITE_34/1')
 check(a['native_visibility']=='NOT_ATTESTED' and a['attempted'] is False);check(len(a['geometry_rows'])==34 and all(len(r)==34 for r in a['geometry_rows']))
 direct=p.prepare_geometry(role,head=h,trusted_head=h,admitted_a=True,local_bytes=data)
 check(direct['native_visibility']=='NOT_ATTESTED' and direct['attempted'] is False and direct['authority']==0);check(direct['geometry_rows']==a['geometry_rows'])
 for invalid in (None,data+b'!',bytearray(data),assets['voice' if role=='logo' else 'logo']):
  try:p.prepare_geometry(role,head=h,trusted_head=h,admitted_a=True,local_bytes=invalid)
  except ValueError:check(True)
  else:raise AssertionError('unsafe direct geometry source')
 if role=='voice':
  try:p.prepare_geometry(role,head=h,trusted_head=h,admitted_a=False,local_bytes=data)
  except ValueError:check(True)
  else:raise AssertionError('direct avatar without A')
 check(hashlib.sha256(('GRAY16_WHITE_34/1\n'+role+'\n'+a['sha256']+'\n'+'\n'.join(a['geometry_rows'])).encode('ascii')).hexdigest()==expected[role])
 for _ in range(50):check(plan()==a)
 for opt in (False,None,1):check(plan(allow_geometry=opt)['method']=='OMIT')
 check(plan(adapters={})['method']=='OMIT');check(plan(denied=['all'])['method']=='OMIT');check(plan(denied=['inline_geometry_34'])['method']=='OMIT')
 check(plan(local_bytes=data+b'!')['reason']=='ASSET_BYTES_INVALID');check(plan(local_bytes=None)['method']=='OMIT')
 check(p.plan(role,head=h,trusted_head=h,admitted_a=True,local_bytes=data,capabilities=['inline_geometry_34'],allow_geometry=True)['method']=='OMIT')
 obs=dict(role=role,head=h,sha256=a['sha256'],surface='chat',configuration='web1',adapter='geometry',frame='f1',outcome='MISSING')
 check(plan(observations=[obs])['method']=='OMIT');check(plan(observations=[dict(obs,outcome='DENIED_ALL')])['reason']=='PLATFORM_DENIED')
 check(plan(observations=[dict(obs,outcome='VISIBLE')])['native_visibility']=='NOT_ATTESTED')
 check(plan(adapters={'inline_geometry_34':'same','local_file':'same'},denied=['local_file'])['method']=='OMIT')
 check(plan(adapters={'inline_geometry_34':'geometry','native_bytes':'native'},capabilities=['native_bytes','inline_geometry_34'])['method']=='NATIVE_BYTES')
 if role=='voice':check(plan(admitted_a=False)['reason']=='NO_ADMITTED_A')
 try:p.prepare_geometry(role,head=h,trusted_head='b'*40,admitted_a=True,local_bytes=data)
 except ValueError:check(True)
 else:raise AssertionError('stale pin accepted')
 old=p._GEOMETRY_ROWS[role]
 try:
  p._GEOMETRY_ROWS[role]=(('0' if old[0][0]!='0' else 'f')+old[0][1:],)+old[1:]
  try:plan()
  except ValueError:check(True)
  else:raise AssertionError('corrupted geometry accepted')
 finally:p._GEOMETRY_ROWS[role]=old
 check(plan()==a)
print('TOTAL',n)
`;
 const result=spawnSync('python3',['-I','-B','-c',code],{cwd:fileURLToPath(new URL('../',import.meta.url)),encoding:'utf8'});
 assert.equal(result.status,0,result.stdout+'\n'+result.stderr);console.log(result.stdout);
});


test('Refinement III: exact accepted compact geometry and bounded decoder; never a display witness', () => {
 const code = String.raw`
import importlib.util,pathlib,json,itertools,hashlib
root=pathlib.Path.cwd();s=importlib.util.spec_from_file_location('plan',root/'scripts/host-brand-plan.py');p=importlib.util.module_from_spec(s);s.loader.exec_module(p)
h='a'*40; assets={r:(root/'assets/branding'/v[0]).read_bytes() for r,v in p.brand.SPECS.items()}; n=0;plans={}
expected={'logo':'11736076785ef7fac91179488d9eef6b45746f4110a187fffab66f539ece6ba3','voice':'e8d0fad8f7747f66546265b2b4e9bd1d3df24f2892d963363855f1175dc53eb8'}
def check(x):
 global n
 assert x;n+=1
def reject(fn):
 try:fn()
 except ValueError:check(True)
 else:raise AssertionError('unsafe contour accepted')
for role,data in assets.items():
 args=dict(head=h,trusted_head=h,admitted_a=True,local_bytes=data,capabilities=['inline_contour_512'],surface='chat',configuration='web1',adapters={'inline_contour_512':'shape'},allow_geometry=True)
 def plan(**kw):return p.plan(role,**dict(args,**kw))
 def direct(**kw):return p.prepare_contour(role,**dict(dict(head=h,trusted_head=h,admitted_a=True,local_bytes=data),**kw))
 a=plan();plans[role]=a;d=direct()
 check(a['method']=='INLINE_CONTOUR_512' and a['presentation']=='INLINE_CANDIDATE' and a['display_px']==48)
 check(a['authority']==d['authority']==0 and a['attempted'] is d['attempted'] is False and a['native_visibility']==d['native_visibility']=='NOT_ATTESTED')
 check(a['geometry_sha256']==expected[role] and a['sha256']==p.brand.SPECS[role][2] and a['geometry_item']==d['geometry_item'])
 check(a['geometry_encoding']=='CONTOUR512_CUBIC_ALPHA_LZ/1' and a['assurance']=='VERIFIED_SOURCE_LOSSY_CUBIC_CONTOUR')
 check(a['decoder_js']==d['decoder_js'] and a['decoder_sha256']==d['decoder_sha256'])
 for _ in range(40):check(plan()==a)
 for opt in (False,None,1):check(plan(allow_geometry=opt)['method']=='OMIT')
 check(p.plan(role,head=h,trusted_head=h,admitted_a=True,local_bytes=data,capabilities=['inline_contour_512'],allow_geometry=True)['method']=='OMIT')
 check(plan(adapters={})['method']=='OMIT');check(plan(denied=['all'])['method']=='OMIT');check(plan(denied=['inline_contour_512'])['method']=='OMIT')
 check(plan(local_bytes=None)['method']=='OMIT');check(plan(local_bytes=data+b'!')['reason']=='ASSET_BYTES_INVALID')
 for bad in (None,data+b'!',bytearray(data),assets['voice' if role=='logo' else 'logo']):reject(lambda:direct(local_bytes=bad))
 reject(lambda:direct(trusted_head='b'*40))
 obs=dict(role=role,head=h,sha256=a['sha256'],surface='chat',configuration='web1',adapter='shape',frame='f1',outcome='MISSING')
 check(plan(observations=[obs])['method']=='OMIT');check(plan(observations=[dict(obs,outcome='DENIED_ALL')])['reason']=='PLATFORM_DENIED')
 check(plan(observations=[dict(obs,outcome='VISIBLE')])['native_visibility']=='NOT_ATTESTED')
 both=dict(inline_contour_512='shape',inline_geometry_34='shape')
 check(plan(adapters=both,capabilities=list(both))['method']=='INLINE_CONTOUR_512')
 check(plan(adapters=both,capabilities=list(both),observations=[obs])['method']=='OMIT')
 check(plan(adapters=both,capabilities=list(both),denied=['inline_geometry_34'])['method']=='OMIT')
 check(plan(adapters={'inline_contour_512':'shape','native_bytes':'native'},capabilities=['native_bytes','inline_contour_512'])['method']=='NATIVE_BYTES')
 if role=='voice':
  check(plan(admitted_a=False)['reason']=='NO_ADMITTED_A');reject(lambda:direct(admitted_a=False));reject(lambda:direct(admitted_a=1))
 original=p._CONTOUR_DATA_JSON
 try:
  for field,val in [('role','other'),('source_sha256','0'*64),('encoding','other'),('grid',256),('curve_profile','other'),('geometry_sha256','0'*64),('layers',[]),('layers',[[True,'AAA']])]:
   x=json.loads(original);x[role][field]=val;p._CONTOUR_DATA_JSON=json.dumps(x);reject(direct)
  x=json.loads(original);x[role]['layers'][0][0]+=1;p._CONTOUR_DATA_JSON=json.dumps(x);reject(direct)
 finally:p._CONTOUR_DATA_JSON=original
 original_pin=p._CONTOUR_PINS[role]
 try:
  for layers in ([],[[True,'AAA']]*len(a['geometry_item']['layers']),[[1,'A'*13001]]*len(a['geometry_item']['layers'])):
   x=json.loads(original);item=x[role];item['layers']=layers;pin=hashlib.sha256(json.dumps([p.CONTOUR_ENCODING,role,item['source_sha256'],512,item['curve_profile'],layers],separators=(',',':'),ensure_ascii=True).encode()).hexdigest();item['geometry_sha256']=pin;p._CONTOUR_PINS[role]=pin;p._CONTOUR_DATA_JSON=json.dumps(x);reject(direct)
 finally:p._CONTOUR_PINS[role]=original_pin;p._CONTOUR_DATA_JSON=original
 original=p._CONTOUR_DECODER_JS
 try:p._CONTOUR_DECODER_JS=original+' ';reject(direct)
 finally:p._CONTOUR_DECODER_JS=original
 d['geometry_item']['layers'][0][0]=0;check(plan()==a)
print(json.dumps(dict(checks=n,plans=plans)))
`;
 const result=spawnSync('python3',['-I','-B','-c',code],{cwd:fileURLToPath(new URL('../',import.meta.url)),encoding:'utf8'});
 assert.equal(result.status,0,result.stdout+'\n'+result.stderr);
 const {checks,plans}=JSON.parse(result.stdout);
 const digest=s=>createHash('sha256').update(s).digest('hex');
 const decoderPin='a8df60cdeb2fb62a7cfabcf8fe144bc06479c933095a8694944185a9d0db7106';
 const pathPins={"logo":"7d5105e2778f6a300c4274f510161ada745a07501c31ba7ec20ee0874cef8948","voice":"9e079a3af1fc57a4f32a3b48fe9f20653be64c007f1280373d3c66590877cd46"};
 const module={exports:{}};
 for(const a of Object.values(plans))assert.equal(digest(a.decoder_js),decoderPin);
 runInNewContext(plans.logo.decoder_js,{module},{timeout:2000});
 const decoder=module.exports;
 for(const [role,a] of Object.entries(plans)){
  const paths=decoder.paths(a.geometry_item);
  assert.equal(digest(JSON.stringify(paths)),pathPins[role]);
  assert.equal(digest(JSON.stringify(decoder.paths(a.geometry_item))),pathPins[role]);
  assert.equal(paths.length,role==='logo'?1:6);
  for(const [alpha,d] of paths){assert.ok(Number.isInteger(alpha)&&alpha>0&&alpha<=100000);assert.match(d,/^[MCZ0-9 .-]+$/);assert.ok(!/NaN|Infinity/.test(d));}
 }
 for(const bad of ['', '~AAA','~AAB','AAA.','A','AAA-','___','AAA~','AAA~AAB','AAA_A','!'])assert.throws(()=>decoder.decode(bad));
 console.log('CONTOUR_TOTAL_PYTHON',checks,'EXACT_PATH_PINS',Object.keys(pathPins).length,'JS_NEGATIVE',11);
});

// R4.5: actual compiler and carrier method, synthetic owner/adapter only.
// This never accesses a real user's process or claims native ChatGPT delivery.
test('R4.5 phase bridge: exact owner binding, per-role disposition and one author call', () => {
 const code = String.raw`
import importlib.util,pathlib,copy,json,threading,types
root=pathlib.Path.cwd()
def load(name):
 s=importlib.util.spec_from_file_location(name,root/'scripts'/name);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
p=load('host-brand-plan.py');m=load('oneshell-field-projection.py');c=load('session-host-carrier.py');matrix=m.load_matrix(root)
h='a'*40; A='Synthetic A: exact text, not live cognition.\nSecond line.'; n=0
assets={r:(root/'assets/branding'/v[0]).read_bytes() for r,v in p.brand.SPECS.items()}
def check(x):
 global n
 assert x;n+=1
def reject(fn):
 try:fn()
 except (ValueError,TypeError,KeyError):check(True)
 else:raise AssertionError('unsafe bridge accepted')
snap=dict(schema='ikant-host-field-status/1',source_head=h,carrier_blob=c._CARRIER_BLOB,carrier_sha256=c._CARRIER_SHA256,child_pid=1,session='synthetic',epoch='test',authority=0,native_ui_attested=False,evidence='LOCAL_CARRIER_SELF_OBSERVATION_NOT_INDEPENDENT',child_alive=True,pending=False,journal_readback='MATCHED_LOCAL_READBACK',phase='TERMINAL',diary_mode='OPTED_OUT',failed=False,reconciling=False,diary_control_pending=False,delivery_gap=False)
r=dict(schema='ikant-owner-receipt/1',evidence_class='LOCAL_SOFTWARE_SELF_RECEIPT',scope='session-chat-local:synthetic',request_id='fixture-1',turn=1,seq=1,answer_sha256=m.sha(A),state_sha256='1'*64,request_sha256='2'*64,provider_invoked=True,native_chat_delivery='NOT_ATTESTED',source_git_head=h,identity_projection_sha256='3'*64)
slots=dict(ESITO='PASS_SCOPED | LOCAL_NODE_EXECUTED | NOT_NATIVE_CHATGPT',A=A,B='Synthetic B',PROVA='Synthetic proof',EDGE='UI ChatGPT non attestata.',NEXT='Synthetic next')
owner=dict(schema=m.OWNER,status='PASS_SCOPED',new_turn=True,origin='SESSION_CHAT_LOCAL_NODE',source_git_head=h,native_chat_delivery='NOT_ATTESTED',mcp_invoked=False,owner_receipt=r,oneshell=dict(slots=slots,text='\n'.join(k+' | '+slots[k].replace('\n','\n  ') for k in m.KEYS)),visual=dict(slots=slots,machine_order=m.KEYS,original_a_sha256=m.sha(A),slot_sha256={k:m.sha(v) for k,v in slots.items()},host_render_plan=dict(order=m.KEYS,enclosure='SINGLE_CONTIGUOUS_SIX_SLOT_FRAME',columns=1,separate_slot_cards=False,stack_axis='VERTICAL',side_by_side=False,native_ui_attested=False,host_delivery_attested=False),native_ui_attested=False,host_delivery_attested=False),identity_projection=dict(projection_sha256='3'*64,delivery='NOT_ATTESTED',phenomenology='NOT_ATTESTED',authority=0))
diary=dict(schema=m.DIARY,source_head=h,request_id='fixture-1',turn=1,status='DOCUMENT_NOT_CREATED',reason='DIARY_EXPLICIT_OPT_OUT',chat_attachment='NOT_ATTESTED')
snap['last_terminal']=dict(request_id='fixture-1',turn=1,owner_observed={k:r[k] for k in ('request_id','turn','seq','answer_sha256','state_sha256')},diary_status=diary['status'],diary_reason=diary['reason'],basis='OWNER_AND_DIARY_OBSERVED')
kw=dict(expected_head=h,expected_blob=c._CARRIER_BLOB,expected_sha=c._CARRIER_SHA256,root=root)
# Invoke actual unchanged Carrier.field_plan with an isolated synthetic object.
fake=types.SimpleNamespace(mu=threading.RLock(),field_extension=(m,{'blob':'f'*40},matrix),projection_status=lambda:snap,head=h,field_source=root,field_owner=owner,field_diary=diary,focus_pending=None,diary_command=None)
field=c.Carrier.field_plan(fake,'markdown_only');check(field['status']=='LOCAL_PLAN_COMPILED');check(field['brand_obligation']['roles']==['logo','voice']);check(field['plan']['A']==A)
# A pending diary control must suppress new A and the voice role, even with cached owner data.
try:
 fake.diary_command='revoke';snap['diary_control_pending']=True
 blocked=c.Carrier.field_plan(fake,'markdown_only');check(blocked['status']=='LOCAL_PLAN_COMPILED');check(blocked['plan']['phase']=='NO_NEW_A' and blocked['plan']['A']=='' and blocked['brand_obligation']['roles']==['logo']);check(not blocked['plan']['actions'] and any('DIARY_CONTROL_PENDING' in edge for edge in blocked['plan']['edge']))
finally:
 fake.diary_command=None;snap['diary_control_pending']=False
check(c.Carrier.field_plan(fake,'markdown_only')==field)
# The fixture models the settled state of the new managed carrier.
check(field['brand_obligation']['A_sha256']==m.sha(A));check(field['brand_obligation']['fresh_admission']=='HOST_OBSERVATION_REQUIRED');check(m.composition_contract(field)['A']==A);check(field['native_ui_attested'] is False)
args=dict(head=h,trusted_head=h,phase='ADMITTED',frame_id='fixture-frame-1',assets=assets,capabilities=['inline_contour_512'],surface='synthetic-chat',configuration='test-v1',adapters={'inline_contour_512':'shape'},rights={'logo':True,'voice':True},allow_geometry=True,field=field,expected_plan_sha256=field['plan_sha256'],fresh_admission=True,owner_observation=dict(head=h,turn=r['turn'],seq=r['seq'],answer_sha256=r['answer_sha256'],request_sha256=r['request_sha256'],state_sha256=r['state_sha256'],new_turn=owner['new_turn']))
def prepare(**changes):
 if changes.get('fresh_admission') is False and 'owner_observation' not in changes:changes['owner_observation']=None
 return p.prepare_frame_brand(**dict(args,**changes))
def rows(v):return v['packet']['roles']
def reasons(v):return [r['reason'] for r in rows(v)]
a=prepare();check([r['selection']['method'] for r in rows(a)]==['INLINE_CONTOUR_512']*2);check(a['packet']['A_sha256']==m.sha(A));check(A not in json.dumps(a));check(a['packet']['authority']==0 and a['packet']['new_turn'] is False and a['packet']['reading_effect']=='NONE');check(all(r['visibility']=='NOT_ATTESTED' and r['attempt']=='NOT_ATTEMPTED' for r in rows(a)))
for i in range(20):check(prepare()==a)
check(reasons(prepare(fresh_admission=False))==['INLINE_CANDIDATE_PREPARED','NO_FRESH_ADMITTED_A'])
check(reasons(prepare(uncertain=True))==['UNCERTAIN_EFFECT_RECONCILE']*2)
check(reasons(prepare(rights={}))==['RIGHTS_NOT_OBSERVED']*2);check(reasons(prepare(assets={}))==['ASSET_BYTES_UNAVAILABLE']*2)
check(reasons(prepare(assets={'logo':assets['logo']+b'x','voice':assets['voice']}))==['ASSET_BYTES_INVALID','INLINE_CANDIDATE_PREPARED'])
check(reasons(prepare(surface=None))==['SURFACE_CONTEXT_UNOBSERVED']*2);check(reasons(prepare(capabilities=[]))==['NO_OBSERVED_INLINE_CAPABILITY']*2)
check(reasons(prepare(denied=['all']))==['PLATFORM_DENIED']*2);check(reasons(prepare(allow_geometry=False))==['GEOMETRY_SCOPE_NOT_AUTHORIZED']*2);check(reasons(prepare(adapters={}))==['INLINE_ADAPTER_UNBOUND']*2)
obs=dict(role='logo',head=h,sha256=p.brand.SPECS['logo'][2],surface='synthetic-chat',configuration='test-v1',adapter='shape',frame='older',outcome='MISSING')
check(reasons(prepare(observations=[obs]))==['INLINE_ADAPTER_REFUTED_OR_DENIED','INLINE_CANDIDATE_PREPARED'])
check(reasons(prepare(observations=[dict(obs,outcome='DENIED_ALL')]))==['PLATFORM_DENIED']*2)
check(reasons(prepare(capabilities=['inline_contour_512','inline_geometry_34'],adapters={'inline_contour_512':'shape','inline_geometry_34':'shape'},observations=[obs]))[0]=='INLINE_ADAPTER_REFUTED_OR_DENIED')
for changes in (dict(head='b'*40),dict(phase='READY'),dict(expected_plan_sha256='0'*64),dict(field=None),dict(fresh_admission=1),dict(rights={'logo':1}),dict(adapters={'inline_contour_512':''}),dict(capabilities=['invented']),dict(assets={'private':b'x'}),dict(frame_id=''),dict(owner_observation=None),dict(owner_observation=dict(args['owner_observation'],turn=2)),dict(owner_observation=dict(args['owner_observation'],new_turn=False))):reject(lambda:prepare(**changes))
for change in ('binding','plan','head','A'):
 b=copy.deepcopy(field)
 if change=='binding':b['brand_obligation']['roles']=['logo']
 if change=='plan':b['plan_sha256']='0'*64
 if change=='head':b['plan']['atoms'][0]['value']='b'*40
 if change=='A':b['plan']['A']='altered'
 reject(lambda:prepare(field=b))
# Recomputed digest alone cannot legalize altered A or a misplaced role.
for lesion in ('A','placement'):
 b=copy.deepcopy(field)
 if lesion=='A':b['plan']['A']='altered'
 else:b['plan']['assets']['voice']['placement_required']=False
 b['plan_sha256']=m.canonical_hash(b['plan']);reject(lambda:m.brand_obligation(b))
# H0 pre-ZIP uses no FIELD plan and no avatar. Other nonturn phases use real compiler.
for phase in ('H0_INITIAL','H0_REFRESH','H1_BLOCKED','HOST_ONLY','NO_NEW_A'):
 b=prepare(phase=phase,field=None,expected_plan_sha256=None,fresh_admission=False)
 check(reasons(b)==['INLINE_CANDIDATE_PREPARED','NO_FRESH_ADMITTED_A']);check(b['packet']['A_sha256'] is None)
 frame=m.field3_frame(m.empty_frame(phase,'synthetic',**kw));v=m.field3_projection(frame,matrix)
 check(v['brand_obligation']['roles']==['logo']);check(v['plan']['A']=='')
for phase in ('H2_CONSENT','READY'):
 s=copy.deepcopy(snap);s['diary_mode']='UNDECIDED' if phase=='H2_CONSENT' else 'OPTED_OUT'
 meta={'operator_approved':False,'diary_status':{'status':'BLOCKED','can_enable':False,'reason':'OPERATOR_PERMISSION_REQUIRED'}} if phase=='H2_CONSENT' else {'status':'PASS_SCOPED','expected_head':h}
 frame=m.field3_frame(m.empty_frame(phase,'synthetic',snapshot=s,metadata=meta,**kw),s);v=m.field3_projection(frame,matrix)
 b=prepare(phase=phase,field=v,expected_plan_sha256=v['plan_sha256'],fresh_admission=False);check(reasons(b)==['INLINE_CANDIDATE_PREPARED','NO_FRESH_ADMITTED_A']);check(v['plan']['A']=='')
 if phase=='H2_CONSENT':check([x['intent'] for x in v['plan']['actions']]==['DIARY_OPT_OUT'])
# Preserved A in UNRESOLVED never becomes a fresh avatar or replay.
s=copy.deepcopy(snap);s.update(pending=True,reconciling=True)
v=m.field3_projection(m.field3_frame(m.admitted_frame(owner,diary,s,**kw),s),matrix)
check(v['plan']['A']==A and v['brand_obligation']['roles']==['logo']);b=prepare(phase='UNRESOLVED',field=v,expected_plan_sha256=v['plan_sha256'],fresh_admission=False,uncertain=True);check(reasons(b)==['UNCERTAIN_EFFECT_RECONCILE','NO_FRESH_ADMITTED_A'])
# Existing original native preference and metadata-only public fallback retained.
check(rows(prepare(capabilities=['native_bytes','inline_contour_512'],adapters={'native_bytes':'native','inline_contour_512':'shape'}))[0]['selection']['method']=='NATIVE_BYTES')
meta={role:dict(repository=p.brand.REPOSITORY,path='assets/branding/'+v[0],blob=v[1],size=v[3],head=h) for role,v in p.brand.SPECS.items()}
b=prepare(assets={},capabilities=['pinned_public_url'],adapters={'pinned_public_url':'public'},public_fetch_allowed=True,metadata=meta);check(all(r['selection']['method']=='PINNED_PUBLIC_URL' for r in rows(b)))
for route,extra,fieldname in [('pinned_public_url',dict(assets={},public_fetch_allowed=True,metadata=meta),'uri'),('native_bytes',{},'sha256'),('inline_geometry_34',{},'geometry_sha256')]:
 bad=prepare(capabilities=[route],adapters={route:'shape'},**extra);bad['packet']['roles'][0]['selection'][fieldname]='forged';bad['packet_sha256']=p._bridge_hash(bad['packet']);reject(lambda:p.author_frame_brand(bad,None,first_attempt=True))
# Synthetic independently provided report shape; path content separately verified by Node below.
def report(v,outcome='AUTHORED'):
 k=v['packet'];out={f:k[f] for f in ('frame_id','head','surface','configuration','A_sha256','order','frame_count')};out['packet_sha256']=v['packet_sha256'];out['roles']=[]
 for r in k['roles']:
  sel=r['selection'];o=outcome if sel else 'NOT_ATTEMPTED';out['roles'].append(dict(role=r['role'],placement=r['placement'],source_sha256=r['source_sha256'],method=sel['method'] if sel else None,geometry_sha256=sel.get('geometry_sha256') if sel else None,path_sha256=r['expected_path_sha256'] if o=='AUTHORED' else None,outcome=o))
 return out
calls=[]
def callback(v):calls.append(v['packet_sha256']);return report(v)
check(p.author_frame_brand(a,callback)['status']=='NOT_ATTEMPTED' and calls==[])
result=p.author_frame_brand(a,callback,first_attempt=True);check(result['status']=='CALL_RETURNED' and len(calls)==1 and result['native_visibility']=='NOT_ATTESTED');check(result['comparison']['status']=='MATCHED_SUPPLIED_BRAND_REPORT_ONLY')
check(p.author_frame_brand(a,lambda v:report(v,'UNCERTAIN'),first_attempt=True)['status']=='CALL_UNCERTAIN')
check(p.author_frame_brand(a,lambda v:False,first_attempt=True)['status']=='CALL_UNCERTAIN')
check(p.author_frame_brand(a,None,first_attempt=True)['status']=='NOT_ATTEMPTED')
check(p.author_frame_brand(prepare(uncertain=True),callback,first_attempt=True)['status']=='NOT_ATTEMPTED' and len(calls)==1)
for key,value in [('frame_id','wrong'),('head','b'*40),('A_sha256','0'*64),('packet_sha256','0'*64),('frame_count',2),('order',['A','ESITO'])]:
 z=report(a);z[key]=value;reject(lambda:p.compare_brand_report(a,z))
for key,value in [('role','voice'),('placement','R2_ADMITTED_A'),('geometry_sha256','0'*64),('path_sha256','0'*64),('outcome','VISIBLE')]:
 z=report(a);z['roles'][0][key]=value;reject(lambda:p.compare_brand_report(a,z))
z=report(a);z['roles'][0].update(outcome='VISIBLE',path_sha256=None);reject(lambda:p.compare_brand_report(a,z))
z=report(a);z['roles'].reverse();reject(lambda:p.compare_brand_report(a,z))
z=copy.deepcopy(a);z['packet']['roles'][0]['selection']['geometry_item']['layers'][0][0]=0;z['packet_sha256']=p._bridge_hash(z['packet']);reject(lambda:p.author_frame_brand(z,callback,first_attempt=True))
check(field['plan']['A']==A and m.canonical_hash(field['plan'])==field['plan_sha256']);check(len(calls)==1)
# Actual local authoring and independent XML readback of decoded shape paths.
# The XML is a synthetic reference frame, NOT a ChatGPT message or a renderer hook.
import subprocess,xml.etree.ElementTree as ET,hashlib
local_frames=[]
def local_author(v,lesion=None):
 k=v['packet'];f=ET.Element('frame',{'packet_sha256':v['packet_sha256'],'frame_id':k['frame_id'],'head':k['head'],'surface':k['surface'],'configuration':k['configuration']})
 header=ET.SubElement(f,'header');ET.SubElement(header,'title').text='OneShell v.1.0 - Ambiente: iKant-EDU'
 sections={name:ET.SubElement(f,'section',{'name':name}) for name in k['order']}
 for name,element in sections.items():ET.SubElement(element,'text').text=slots[name]
 for row in k['roles']:
  sel=row['selection']
  if not sel:continue
  q=subprocess.run(['node','-e',"const vm=require('node:vm');let s='';process.stdin.on('data',x=>s+=x);process.stdin.on('end',()=>{const a=JSON.parse(s),module={exports:{}};vm.runInNewContext(a.decoder_js,{module},{timeout:2000});console.log(JSON.stringify(module.exports.paths(a.geometry_item)))})"],input=json.dumps(sel),capture_output=True,text=True,timeout=10,check=True)
  paths=json.loads(q.stdout);parent=header if row['role']=='logo' else sections['A']
  svg=ET.SubElement(parent,'svg',{'role':row['role'],'source_sha256':row['source_sha256'],'geometry_sha256':sel['geometry_sha256'],'method':sel['method'],'viewBox':'0 0 512 512','width':'48','height':'48'})
  ET.SubElement(svg,'rect',{'width':'512','height':'512','fill':'white'})
  for alpha,d in paths:ET.SubElement(svg,'path',{'fill':'black','fill-rule':'evenodd','alpha':str(alpha),'d':d})
 if lesion=='A':sections['A'].find('text').text='wrong A'
 if lesion=='placement':
  icon=header.find('svg');header.remove(icon);sections['B'].append(icon)
 if lesion=='shape':sections['A'].find('svg').find('path').set('d','M0 0Z')
 actual=ET.fromstring(ET.tostring(f,encoding='utf-8'));local_frames.append(actual)
 observed={key:actual.attrib[key] for key in ('packet_sha256','frame_id','head','surface','configuration')}
 observed['frame_count']=1;observed['order']=[el.attrib['name'] for el in actual.findall('section')]
 observed['A_sha256']=m.sha(actual.find("section[@name='A']/text").text);observed['roles']=[]
 for row in k['roles']:
  svg=actual.find("header/svg[@role='logo']" if row['role']=='logo' else "section[@name='A']/svg[@role='voice']")
  if svg is None:raise ValueError('LOCAL_PLACEMENT_MISSING')
  paths=[[int(e.attrib['alpha']),e.attrib['d']] for e in svg.findall('path')]
  observed['roles'].append(dict(role=svg.attrib['role'],placement='R0_HEADER' if row['role']=='logo' else 'R2_ADMITTED_A',source_sha256=svg.attrib['source_sha256'],method=svg.attrib['method'],geometry_sha256=svg.attrib['geometry_sha256'],path_sha256=hashlib.sha256(json.dumps(paths,separators=(',',':')).encode()).hexdigest(),outcome='AUTHORED'))
 return observed
check(p.author_frame_brand(a,local_author,first_attempt=True)['status']=='CALL_RETURNED')
for lesion in ('A','placement','shape'):check(p.author_frame_brand(a,lambda v:local_author(v,lesion),first_attempt=True)['status']=='CALL_UNCERTAIN')
check(local_frames[0].find("section[@name='A']/text").text==A);check(len(local_frames[0].findall('section'))==6);check(local_frames[0][0].tag=='header')
# R4.5b direct authoring recipe; exact prepared bindings, no native witness.
recipe=p.contour_authoring_recipe(a)
check([x['role'] for x in recipe['tiles']]==['logo','voice'])
check(recipe['native_visibility']=='NOT_ATTESTED' and recipe['attempted'] is False)
check(recipe['packet_sha256']==a['packet_sha256'] and recipe['authority']==0)
for tile,row in zip(recipe['tiles'],rows(a)):
 check(tile['geometry_item']==row['selection']['geometry_item'] and tile['decoder_sha256']==row['selection']['decoder_sha256'])
 check(tile['placement']==row['placement'] and tile['path_sha256']==row['expected_path_sha256'])
 check(tile['viewBox']==[0,0,512,512] and tile['display_px']==48 and tile['text_independent'] is True and tile['opacity_divisor']==100000 and tile['fill_rule']=='evenodd')
check(p.contour_authoring_recipe(prepare(fresh_admission=False))['tiles'][0]['role']=='logo')
check(len(p.contour_authoring_recipe(prepare(fresh_admission=False))['tiles'])==1)
check(p.contour_authoring_recipe(prepare(allow_geometry=False))['tiles']==[])
check(p.contour_authoring_recipe(prepare(uncertain=True))['tiles']==[])
s=copy.deepcopy(snap);s.update(pending=True,reconciling=True)
v=m.field3_projection(m.field3_frame(m.admitted_frame(owner,diary,s,**kw),s),matrix)
check(p.contour_authoring_recipe(prepare(phase='UNRESOLVED',field=v,expected_plan_sha256=v['plan_sha256'],fresh_admission=False,uncertain=False))['tiles']==[])
z=copy.deepcopy(a);z['packet']['roles'][0]['expected_path_sha256']='0'*64;z['packet_sha256']=p._bridge_hash(z['packet']);reject(lambda:p.contour_authoring_recipe(z))
# R4.11: use exact original public PNGs, not an approximation; synthetic owner only.
meta={role:dict(repository='Luke883i/iKant-EDU',path='assets/branding/'+spec[0],blob=spec[1],size=spec[3],head=h) for role,spec in p.brand.SPECS.items()}
raw_args=dict(capabilities=['pinned_public_url'],adapters={'pinned_public_url':'raw-markdown','local_file':'sandbox-markdown'},allow_geometry=False,public_fetch_allowed=True,metadata=meta)
def raw(**changes):return prepare(**dict(raw_args,**changes))
def raw_roles(packet):
 selected=[row for row in rows(packet) if row['selection']]
 for row in selected:
  check(row['selection']['method']=='PINNED_PUBLIC_URL')
  check(row['selection']['uri']=='https://raw.githubusercontent.com/Luke883i/iKant-EDU/'+h+'/'+meta[row['role']]['path'])
  check(row['visibility']=='NOT_ATTESTED' and row['attempt']=='NOT_ATTEMPTED')
 return [row['role'] for row in selected]
check(raw_roles(raw())==['logo','voice'])
check(raw()['packet']['A_sha256']==m.sha(A))
check(raw_roles(raw(fresh_admission=False))==['logo'])
for phase in ('H0_INITIAL','H0_REFRESH','H1_BLOCKED','HOST_ONLY','NO_NEW_A'):
 check(raw_roles(raw(phase=phase,field=None,expected_plan_sha256=None,fresh_admission=False,assets={}))==['logo'])
check(raw_roles(raw(public_fetch_allowed=False))==[])
check(raw_roles(raw(rights={}))==[])
check(raw_roles(raw(uncertain=True))==[])
check(raw_roles(raw(denied=['all']))==[])
for key,value in [('head','0'*40),('blob','0'*40),('size',1)]:
 check(raw_roles(raw(metadata={role:dict(md,**{key:value}) for role,md in meta.items()}))==[])
check(raw_roles(raw(assets={role:data+b'x' for role,data in assets.items()}))==[])
local_obs=dict(obs,adapter='sandbox-markdown')
check(raw_roles(raw(observations=[local_obs]))==['logo','voice'])
check(raw_roles(raw(observations=[dict(local_obs,adapter='raw-markdown')]))==['voice'])
check(raw_roles(raw(observations=[dict(local_obs,outcome='DENIED_ALL')]))==[])
# Documentary source mutation controls, independent of the renderer.
prompt=(root/'project/PROMPT.md').read_text(encoding='utf-8')
story=(root/'project/ONESHELL_PRESENTATION.md').read_text(encoding='utf-8')
clauses=[(0,'scoped RAW preferred per owner'),(1,'No default derivative, matrix, SVG tracing, decoder or HTML preview'),(1,'never a hard-coded successor self-reference or mutable branch'),(1,'never a cached field_plan, Host or duplicate'),(1,'allow_geometry=False'),(1,'A positively established omission before emission is an authoring defect'),(1,'Explicit denial or authored-but-missing evidence still excludes the relevant adapter')]
def source_guard(values):
 return len(values[0].encode('utf-8'))<=8000 and all(clause in values[i] for i,clause in clauses)
check(source_guard([prompt,story]))
for i,clause in clauses:
 altered=[prompt,story];altered[i]=altered[i].replace(clause,'[removed]')
 check(not source_guard(altered))
print(json.dumps(dict(checks=n,packet=a)))
`;
 const result=spawnSync('python3',['-I','-B','-c',code],{cwd:fileURLToPath(new URL('../',import.meta.url)),encoding:'utf8'});
 assert.equal(result.status,0,result.stdout+'\n'+result.stderr);
 const {checks,packet}=JSON.parse(result.stdout);
 // Recompute actual decoded paths rather than echoing a planned digest.
 for(const row of packet.packet.roles){const a=row.selection,module={exports:{}};runInNewContext(a.decoder_js,{module},{timeout:2000});const paths=module.exports.paths(a.geometry_item);assert.equal(createHash('sha256').update(JSON.stringify(paths)).digest('hex'),row.expected_path_sha256);}
 console.log('BRIDGE_TOTAL_PYTHON',checks,'EXACT_AUTHORED_PATH_INPUTS',2);
});

test('R4.5b diary launch disposition: distinct actual grants and choice before process', async () => {
 const {prepareDiaryLaunch:p}=await import('../scripts/host-diary-attachment.mjs');
 const {mkdtempSync,mkdirSync,chmodSync,symlinkSync,rmSync,readdirSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');const {join}=await import('node:path');
 const dir=mkdtempSync(join(tmpdir(),'r45b-diary-test-'));let n=0;
 const h='a'.repeat(40),session='synthetic-r45b';
 const args={head:h,trustedHead:h,session,stage0Verified:true,liveProcess:false,operatorPermission:'GRANTED',deliveryPermission:'GRANTED',decision:'APPROVE',decisionSession:session,decisionObserved:true,privateTempWrite:true,authorizedDirectory:dir};
 const run=extra=>p({...args,...extra});
 const ck=(cond,msg)=>{assert.ok(cond,msg);n++};
 const blocked=(extra,reason)=>{const a=run(extra);ck(a.status==='BLOCKED'&&a.reason===reason&&a.launch===false&&a.env===null,reason)};
 try {
  const a=run({});ck(a.status==='LAUNCH_CANDIDATE'&&a.launch===true,'positive');ck(a.env.IKANT_DIARY_OPERATOR_APPROVED==='1'&&a.env.IKANT_DIARY_USER_APPROVED==='1'&&a.env.IKANT_DIARY_APPROVED_SESSION===session&&a.env.IKANT_DIARY_OUTPUT_DIR===dir&&a.env.IKANT_DIARY_AUTO_ENABLED==='1'&&Object.keys(a.env).length===5,'exact environment');
  ck(a.native_delivery==='NOT_ATTESTED'&&a.new_turn===false&&a.authority===0,'no effects');
  for(const op of ['GRANTED','DENIED','UNKNOWN'])for(const del of ['GRANTED','DENIED','UNKNOWN'])for(const decision of ['UNDECIDED','APPROVE','OPT_OUT'])for(const observed of [false,true]){
   const b=run({operatorPermission:op,deliveryPermission:del,decision,decisionObserved:observed});
   const expected=observed&&(decision==='OPT_OUT'||decision==='APPROVE'&&op==='GRANTED'&&del==='GRANTED');
   ck(b.launch===expected,JSON.stringify([op,del,decision,observed]));
   ck(b.native_delivery==='NOT_ATTESTED'&&b.new_turn===false&&b.authority===0,'no authority');
   if(!expected)ck(b.env===null,'no config before approval');
   if(expected&&decision==='OPT_OUT'){ck(b.env.IKANT_DIARY_AUTO_ENABLED==='0'&&b.afterLaunch==='STATUS_THEN_OPT_OUT_ACK'&&b.env.IKANT_DIARY_USER_APPROVED!=='1','no implicit approval');if(op!=='GRANTED'||del!=='GRANTED')ck(!('IKANT_DIARY_OPERATOR_APPROVED' in b.env),'no invented grant')}
  }
  blocked({stage0Verified:false},'STAGE0_NOT_VERIFIED');blocked({head:'b'.repeat(40)},'INVALID_OBSERVATION');blocked({liveProcess:undefined},'INVALID_OBSERVATION');blocked({decisionObserved:1},'INVALID_OBSERVATION');blocked({decisionSession:'other'},'SESSION_CHOICE_NOT_OBSERVED');blocked({privateTempWrite:false},'PRIVATE_WRITE_PROBE_REQUIRED');blocked({operatorPermission:'UNKNOWN'},'OPERATOR_PERMISSION_REQUIRED');blocked({deliveryPermission:'UNKNOWN'},'PRIVATE_DELIVERY_PERMISSION_REQUIRED');
  const live=run({liveProcess:true});ck(live.status==='KEEP_LIVE'&&!live.launch&&live.env===null,'do not restart');
  const undecided=run({decision:'UNDECIDED'});ck(undecided.status==='WAIT_USER'&&undecided.env===null,'no default opt out');
  chmodSync(dir,0o755);blocked({},'PRIVATE_DIRECTORY_NOT_QUALIFIED');chmodSync(dir,0o700);
  mkdirSync(join(dir,'real'),{mode:0o700});symlinkSync(join(dir,'real'),join(dir,'alias'));blocked({authorizedDirectory:join(dir,'alias')},'PRIVATE_DIRECTORY_NOT_QUALIFIED');blocked({authorizedDirectory:'relative'},'PRIVATE_DIRECTORY_NOT_QUALIFIED');blocked({authorizedDirectory:join(dir,'missing')},'PRIVATE_DIRECTORY_NOT_QUALIFIED');
  ck(readdirSync(dir).sort().join(',')==='alias,real','no diary file');
  const dormant=run({decision:'OPT_OUT'});ck(dormant.env.IKANT_DIARY_OPERATOR_APPROVED==='1'&&dormant.env.IKANT_DIARY_USER_APPROVED==='0','preserve prebound later enable');
  ck(run({decision:'OPT_OUT',privateTempWrite:false}).env.IKANT_DIARY_OPERATOR_APPROVED===undefined,'no prebind without probe');
  console.log('DIARY_LAUNCH_ASSERTIONS',n);
 } finally {rmSync(dir,{recursive:true,force:true})}
});
