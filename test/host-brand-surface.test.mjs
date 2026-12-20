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
