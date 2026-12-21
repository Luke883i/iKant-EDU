#!/usr/bin/env python3
"""Received ZIP -> existing FIELD -> RAW recipe -> a local recording adapter.
Never a native ChatGPT witness; no real user data, no network.
"""
import argparse,copy,hashlib,importlib.util,json,pathlib,tempfile,shutil
ROOT=pathlib.Path(__file__).resolve().parents[1]
def load(path):
 spec=importlib.util.spec_from_file_location(path.stem,path);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m

def suite(p,cases,head,assets,metadata):
 count=0
 def check(ok,msg):
  nonlocal count
  assert ok,msg;count+=1
 def reject(call,msg):
  try:call()
  except (ValueError,TypeError):check(True,msg)
  else:raise AssertionError(msg)
 for name,x,kw,gate,active,uncertain in cases:
  scope=dict(expected_plan_sha256=x['plan_sha256'],head=head,trusted_head=head,frame_id='fixture-'+str(count),
       assets=assets,metadata=metadata,rights={'logo':True,'voice':True},surface='isolated-reference',configuration='v31',
       public_fetch_allowed=True,public_attempt_authorized=True,**kw)
  a=p.prepare_v31_frame(x,**scope);v=a['view'];selected=[r for r in a['roles'] if r['uri']]
  check(a['schema']=='ikant-oneshell-frame/3.1' and a['layout']=={'frame_count':1,'order':['ESITO','A','B','PROVA','EDGE','NEXT'],'header':'COMPACT_ROW','A':'PERMANENT_IDENTITY_ROW','host_px':28,'next_columns':3,'next_rows':2,'disclosure':'READ_ONLY'},name+' layout')
  check([r['role'] for r in a['roles']]==['logo','voice'] and [r['display_px'] for r in a['roles']]==[34,46] and all(r['required'] is True for r in a['roles']),name+' permanent identity')
  check([r['placement'] for r in a['roles']]==['R0_HEADER','R2_A_IDENTITY'],name+' placement')
  check(v['A']==(x['plan']['A'] if active else '') and v['A_region'] is True and v['NEXT']['gate']==gate,name+' fresh and gate')
  check(v['version']=='OneShell v3.1 — Ambiente: iKant-EDU' and len(v['NEXT']['proposals'])==6,name+' current header and six')
  check(len(selected)==(0 if uncertain else 2),name+' selected roles')
  check(all(r['uri']=='https://raw.githubusercontent.com/Luke883i/iKant-EDU/'+head+'/'+metadata[r['role']]['path'] for r in selected),name+' pinned image')
  check(a['native_visibility']=='NOT_ATTESTED' and a['authority']==0 and a['new_turn'] is False,name+' no forged witness')
  captured=[];report=p.author_v31_frame(x,emit=lambda data:captured.append(data) is None,**scope)
  check(len(captured)==1 and captured[0]==a and report['status']=='AUTHOR_CALL_RETURNED_NO_CAPTURE',name+' one whole frame')
  check(report['native_visibility']=='NOT_ATTESTED' and report['selected_roles']==[r['role'] for r in selected] and report['capture']=='AUTHOR_SOURCE_NOT_OBSERVED',name+' author is not witness')
  check(p.audit_v31_capture(x,**scope)['status']=='AUTHOR_SOURCE_NOT_OBSERVED',name+' absent capture')
  audit=p.audit_v31_capture(x,capture=captured[0],**scope)
  check(audit['matched'] and audit['status']==('NO_RAW_SELECTED' if uncertain else 'MATCHED_CAPTURE_SOURCE_ONLY'),name+' exact recipe')
  for field,bad in [('roles',[]),('view',{}),('layout',{}),('frame_id','other'),('authority',1),('native_visibility','PASS')]:
   changed=copy.deepcopy(a);changed[field]=bad;check(not p.audit_v31_capture(x,capture=changed,**scope)['matched'],name+' capture lesion '+field)
  for role_index in range(2):
   changed=copy.deepcopy(a);changed['roles'][role_index]['required']=False
   check(not p.audit_v31_capture(x,capture=changed,**scope)['matched'],name+' omitted role')
  if active:
   bad=copy.deepcopy(kw['owner_observation']);bad['turn']=True
   reject(lambda:p.prepare_v31_frame(x,**dict(scope,owner_observation=bad)),name+' bool is not turn number')
  # Bad callbacks cannot authorize an automatic retry.
  calls=[]
  def no_ack(data):calls.append(data);return False
  report=p.author_v31_frame(x,emit=no_ack,**scope);check(len(calls)==1 and report['disposition']=='RECONCILE_NO_RETRY',name+' no retry')
  if not uncertain:
   for changes in (dict(rights={}),dict(public_fetch_allowed=False),dict(public_attempt_authorized=False),dict(denied=['all']),dict(denied=['pinned_public_url']),dict(metadata={})):
    bad=p.prepare_v31_frame(x,**dict(scope,**changes));check(not any(r['uri'] for r in bad['roles']),name+' gate '+str(changes))
   bad=p.prepare_v31_frame(x,**dict(scope,assets=dict(assets,voice=b'corrupt')));check(bad['roles'][0]['uri'] and not bad['roles'][1]['uri'],name+' corrupt voice');check(p.audit_v31_capture(x,capture=bad,**dict(scope,assets=dict(assets,voice=b'corrupt')))['status']=='PARTIAL_RAW_CAPTURE_SOURCE_ONLY',name+' partial not success')
   obs=dict(role='voice',head=head,sha256=p.brand.SPECS['voice'][2],surface=scope['surface'],configuration=scope['configuration'],adapter='raw-markdown',frame='older',outcome='MISSING')
   bad=p.prepare_v31_frame(x,**dict(scope,observations=[obs]));check(bad['roles'][0]['uri'] and not bad['roles'][1]['uri'],name+' scoped refutation')
   bad=p.prepare_v31_frame(x,**dict(scope,observations=[dict(obs,outcome='DENIED_ALL')]));check(not any(r['uri'] for r in bad['roles']),name+' observed global denial')
  reject(lambda:p.prepare_v31_frame(x,**dict(scope,expected_plan_sha256='0'*64)),name+' digest')
  reject(lambda:p.prepare_v31_frame(x,**dict(scope,head='0'*40,trusted_head='0'*40)),name+' foreign field')
 # Legacy path still fails closed, new idle mode restricted to RAW and never sets admitted_a.
 for cap in ('native_bytes','local_file','html_data_uri','derived_png_34'):
  s=p.brand.select('voice',head=head,trusted_head=head,local_bytes=assets['voice'],idle_identity=True,capabilities=[cap]);check(s['method']=='OMIT','idle only RAW '+cap)
 s=p.brand.select('voice',head=head,trusted_head=head,local_bytes=assets['voice'],capabilities=['pinned_public_url'],public_fetch_allowed=True,metadata=metadata['voice']);check(s['reason']=='NO_ADMITTED_A','legacy unchanged')
 return count

def run(root,head,verified,work):
 # Reuse the N2 suite's real carrier journey, do not duplicate/replay its turn.
 n2=load(ROOT/'test/oneshell-v31-n2-test.py');saved=[];original=n2.evaluate
 def collect(m,cases):
  if not saved:saved.extend(copy.deepcopy(cases))
  return original(m,cases)
 n2.evaluate=collect;n2result=n2.run(root,head,verified,work)
 p=load(root/'scripts/host-brand-plan.py');acquired=p.v3_handoff_assets(root,head=head,trusted_head=head);assets=acquired['assets'];metadata=acquired['metadata']
 total=suite(p,saved,head,assets,metadata)
 path=root/'scripts/host-brand-plan.py';source=path.read_text(); marker='# OS/3.1:';prefix,tail=source.split(marker,1)
 mutations={
 'omit_voice':("row['uri']=selection['uri'];reason=","row['uri']=selection['uri'] if role=='logo' else None;reason="),
 'shrink_voice':("('voice','R2_A_IDENTITY',46)","('voice','R2_A_IDENTITY',34)"),
 'misplace_voice':("'R2_A_IDENTITY',46","'R0_HEADER',46"),
 'omit_region':("'A':'PERMANENT_IDENTITY_ROW'","'A':'HIDDEN'"),
 'omit_next':("'next_rows':2","'next_rows':1"),
 'bypass_uncertainty':("if not view['identity']['new_image_attempt_eligible']:","if False:"),
 'bypass_rights':("elif rights.get(role) is not True:","elif False:"),
 'bypass_permission':("eligible=public_fetch_allowed and (public_attempt_authorized or adapter_observed)","eligible=True;public_fetch_allowed=True"),
 'bypass_denial':("else [],denied=denied,","else [],denied=(),"),
 'drop_observation':("observations=observations)","observations=())"),
 'pin_mismatch':("if view['source_head']!=head:","if False:"),
 'false_capture':("_bridge_hash(capture)==digest","True"),
 'false_visibility':("'native_visibility':'NOT_ATTESTED'","'native_visibility':'PASS'"),
 'double_emit':("try: accepted=emit(deepcopy(recipe)) is True","try: accepted=emit(deepcopy(recipe)) is True;emit(deepcopy(recipe))"),
 'partial_pass':("'PARTIAL_RAW_CAPTURE_SOURCE_ONLY' if selected<2 else ",""),
 'false_ack':("if accepted else 'RECONCILE_NO_RETRY'","if True else 'RECONCILE_NO_RETRY'")}
 scratch=work/'s4-mutant';scratch.mkdir()
 for n in ('host-brand-transport.py','oneshell-field-projection.py'):shutil.copy2(root/'scripts'/n,scratch/n)
 target=scratch/path.name;results={}
 for name,(a,b) in mutations.items():
  assert a in tail,name; candidate=prefix+marker+tail.replace(a,b,1);compile(candidate,str(target),'exec');target.write_text(candidate)
  try:suite(load(target),saved,head,assets,metadata)
  except AssertionError as e:results[name]={'result':'KILLED','counterexample':str(e)}
  except ValueError as e:results[name]={'result':'KILLED','counterexample':str(e),'type':'unexpected refusal of positive case'}
  else:raise AssertionError('SURVIVOR '+name)
 target.write_text(source+'\n# neutral\n');assert suite(load(target),saved,head,assets,metadata)==total
 target.write_text(source);assert suite(load(target),saved,head,assets,metadata)==total
 return {'scope':'received local fixture, real isolated Node journey, typed recipe callback; not native UI', 'N2':n2result,'S4_assertions':total,'S4_mutations':results,'neutral':'SURVIVED','restored':'PASS'}

if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--archive',required=True);a.add_argument('--head',required=True);a.add_argument('--digest',required=True);a.add_argument('--verifier-root',default=str(ROOT));a.add_argument('--out',required=True);args=a.parse_args()
 assert hashlib.sha256(pathlib.Path(args.archive).read_bytes()).hexdigest()==args.digest
 with tempfile.TemporaryDirectory(prefix='os31-adoption-') as td:
  w=pathlib.Path(td);root=w/'source';v=load(pathlib.Path(args.verifier_root)/'scripts/verify-session-handoff.py');verified=v.verify_and_extract(args.archive,args.head,args.digest,root)
  result=run(root,args.head,verified,w)
 pathlib.Path(args.out).write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'N2_assertions':result['N2']['assertions'],'N2_mutations':len(result['N2']['mutations']),'S4_assertions':result['S4_assertions'],'S4_mutations':len(result['S4_mutations'])}))
