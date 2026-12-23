#!/usr/bin/env python3
"""N2: actual existing FIELD compiler and local isolated carrier. No production writes."""
import argparse, copy, datetime, hashlib, importlib.util, json, pathlib, tempfile, types

def load(root,name):
 p=root/'scripts'/(name+'.py'); spec=importlib.util.spec_from_file_location(name,p); m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m

def _reject_envelope(m,x,kw):
 try:
  m.field31_view(x,expected_plan_sha256=x['plan_sha256'],**kw)
 except (ValueError,TypeError):return True
 return False


def evaluate(m,cases):
 count=0
 def check(ok,label):
  nonlocal count
  assert ok,label
  count+=1
 for name,x,kw,gate,active,uncertain in cases:
  saved=copy.deepcopy(x); p=x['plan']; v=m.field31_view(x,expected_plan_sha256=x['plan_sha256'],**kw)
  check(x==saved,name+' source unchanged');check(v['order']==['ESITO','A','B','PROVA','EDGE','NEXT'] and v['frame_count']==1,name+' six slots')
  check(v['A_region'] is True and v['identity']['voice']=={'role':'R2_A_IDENTITY','required':True,'display_px':46},name+' permanent identity')
  check(v['identity']['logo']=={'role':'R0_HEADER','required':True,'display_px':34} and v['identity']['host']['display_px']==28,name+' hierarchy')
  check(v['A']==(p['A'] if active else ''),name+' exact/new A');check(v['voice_mode']==('NEW_ADMITTED' if active else 'IDLE_IDENTITY'),name+' voice mode')
  check(v['A_sha256']==(hashlib.sha256(p['A'].encode()).hexdigest() if active else None),name+' A digest')
  check(v['historical_A_disposition']==('RETAIN_AT_OWNER_NOT_NEW_A' if p['A'] and not active else 'NONE'),name+' history')
  check(v['ESITO']==p['status']['literal'] and v['B']=={'host':p['host'],'machine_original':p['originals'].get('B')},name+' status B')
  check(v['PROVA']=={'atoms':p['atoms'],'summaries':p['summaries'],'machine_original':p['originals'].get('PROVA'),'link':p['link']},name+' evidence')
  extra=[]; facts={a['id']:a['value'] for a in p['atoms']}
  if kw.get('uncertain_effect'):extra.append('HOST_CONTEXT_UNCERTAIN_EFFECT — esito incerto; verificare la richiesta originale senza reinvio.')
  if (kw.get('runner_lost') or facts.get('HOST.child_alive') is False) and not any(s.startswith('PROCESS_NOT_LIVE') for s in p['edge']):
   extra.append('HOST_CONTEXT_RUNNER_LOST — continuità non disponibile; verificare il runner originale.')
  if kw.get('pending_original'):extra.append('HOST_CONTEXT_PENDING_ORIGINAL — richiesta originale da conservare; nessun invio implicito.')
  if gate=='await_diary_control':extra.append('HOST_CONTEXT_DIARY_WAIT — attendere la ricevuta del controllo già inviato; nessun nuovo controllo o turno.')
  if gate=='recover_diary_control':extra.append('HOST_CONTEXT_DIARY_UNCERTAIN — verificare il controllo originale; nessun ID cognitivo da riconciliare, nessun reinvio.')
  check(v['EDGE']['material']==p['edge']+extra and v['EDGE']['machine_original']==p['originals'].get('EDGE'),name+' limits and caller context')
  # Every wrapped phase, including cached A and READY, must reject contradictory envelope fields.
  if x.get('schema')=='ikant-host-field-adoption/1':
   for field,bad in [('status','INVENTED'),('source_head','0'*40),('composition_sha256','0'*64),('new_turn',True),('publication','NEW_TURN'),('schema','FAKE'),('native_ui_attested',True)]:
    badplan=copy.deepcopy(x);badplan[field]=bad;check(_reject_envelope(m,badplan,kw),name+' envelope '+field)
  n=v['NEXT'];check(n['original']==p['originals'].get('NEXT') and n['observed']==p['next'],name+' original next')
  check(n['gate']==gate,name+' gate');check(n['pending_original_retained']==kw.get('pending_original',False),name+' retained original')
  props=n['proposals']; ids=[a['id'] for a in props]
  check(len(ids)==len(set(ids))==6 and all(a['dispatch'] is False and a['revalidate'] is True for a in props),name+' safe six')
  if gate: check(ids==[gate,'inspect_evidence','explain_boundary','compare_versions','read_recovery','stop'] and props[0]['kind']=='NECESSARY_PROPOSAL' and all(a['kind']=='READ_ONLY' for a in props[1:]),name+' necessary first')
  elif active or p['phase']=='READY':check(ids==['challenge','sources','alternatives','apply','perspective','revise'],name+' dialogue')
  else:check(ids==['inspect_evidence','explain_boundary','compare_versions','read_recovery','review_sources','stop'],name+' host')
  check(n['diary_intents']==(p['actions'] if gate=='decide_diary' else []),name+' diary gate')
  check(n['operational_links_max']==(1 if p['phase'].startswith('H0') and not uncertain else 0),name+' link isolation')
  check(n['link_disposition']==('EVIDENCE_ONLY_RECONCILE_FIRST' if p['link'] and uncertain else 'QUALIFIED_TRANSFER' if p['link'] else 'NONE'),name+' link disposition')
  check(v['identity']['new_image_attempt_eligible'] is not uncertain,name+' no new image when uncertain')
  check(v['new_turn'] is False and v['authority']==0 and v['native_visibility']=='NOT_ATTESTED' and v['reading_effect']=='NONE',name+' no authority')
  check(v['disclosure']=={'mode':p['mode'],'reading_effect':'NONE','material_limits_always_visible':True},name+' detail')
  check(m.compare_field31_view(x,v,expected_plan_sha256=x['plan_sha256'],**kw)['matched'] is True,name+' exact capture')
  for field,bad in [('A','modified'),('ESITO','invented'),('PROVA',{}),('B',{}),('EDGE',{}),('NEXT',{}),('authority',False),('native_visibility','PASS'),('A_region',False)]:
   d=copy.deepcopy(v);d[field]=bad;check(m.compare_field31_view(x,d,expected_plan_sha256=x['plan_sha256'],**kw)['matched'] is False,name+' capture lesion '+field)
  try:m.field31_view(x,expected_plan_sha256='0'*64,**kw)
  except ValueError:check(True,name+' hash negative')
  else:raise AssertionError(name+' wrong hash accepted')
  if active:
   wrong=copy.deepcopy(kw);wrong['owner_observation']['seq']+=1
   try:m.field31_view(x,expected_plan_sha256=x['plan_sha256'],**wrong)
   except ValueError:check(True,name+' freshness negative')
   else:raise AssertionError('wrong fresh accepted')
   for field,bad in [('status','INVENTED'),('source_head','0'*40),('composition_sha256','0'*64),('new_turn',True),('publication','NEW_TURN')]:
    badplan=copy.deepcopy(x);badplan[field]=bad
    try:m.field31_view(badplan,expected_plan_sha256=x['plan_sha256'],**kw)
    except ValueError:check(True,name+' carrier envelope '+field)
    else:raise AssertionError('bad carrier envelope '+field)
 return count

def run(root, head, verified, work):
 m=load(root,'oneshell-field-projection'); c=load(root,'session-host-carrier');matrix=m.load_matrix(root); cases=[]; phases=[]
 def add(name,x,gate,active=False,uncertain=False,**kw):cases.append((name,x,kw,gate,active,uncertain))
 kw=dict(expected_head=head,expected_blob='1'*40,expected_sha='2'*64,root=root)
 now=datetime.datetime.now(datetime.timezone.utc)
 meta=dict(qualified=True,run_head_branch='main',artifact_head_branch='main',head=head,run_id=1,artifact_id=2,sha256='3'*64,expired=False,expires_at=(now+datetime.timedelta(days=1)).isoformat(),repository='Luke883i/iKant-EDU',workflow='Conversation Handoff Package',workflow_path='.github/workflows/session-handoff.yml',conclusion='success',status='completed',name='ikant-session-'+head)
 for phase in ('H0_INITIAL','H0_REFRESH','H1_BLOCKED','HOST_ONLY','NO_NEW_A'):
  f=m.field3_frame(m.empty_frame(phase,'Isolated test observation',metadata=meta,now=now,**kw));x=m.field3_projection(f,matrix)
  add(phase,x,'handoff_transfer' if phase.startswith('H0') else 'verify_handoff' if phase=='H1_BLOCKED' else None,pending_original=True)
  if phase.startswith('H0'):
   add(phase+' uncertain',x,'reconcile_same_id',uncertain=True,uncertain_effect=True)
   f=m.field3_frame(m.empty_frame(phase,'Missing metadata',**kw));add(phase+' missing',m.field3_projection(f,matrix),'recover_handoff_metadata')
 extension=c.load_field_compiler(root,verified,head)
 carrier=c.Carrier(work/'carrier',root,head,'n2-regression',lock_path=root/'source-lock.json',env={},field_extension=extension)
 try:
  assert carrier.next(15) is not None and carrier.boot
  carrier.diary('status');assert carrier.next(15) is not None
  h2=carrier.field_plan();assert h2['plan']['phase']=='H2_CONSENT';phases.append('H2_CONSENT');add('H2',h2,'decide_diary',pending_original=True)
  carrier.opt_out();assert carrier.next(15) is not None and carrier.diary_mode=='OPTED_OUT'
  ready=carrier.field_plan();assert ready['plan']['phase']=='READY';phases.append('READY');add('ready',ready,None);add('ready externally lost',ready,'recover_runner',runner_lost=True);add('ready externally uncertain',ready,'reconcile_same_id',uncertain=True,uncertain_effect=True);add('pending original',ready,'resume_original_if_authorized',pending_original=True)
  o=carrier.projection_status();pin={k:o[k] for k in ('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')}
  carrier.turn('Chi sei?','n2-turn-1',pin);event=carrier.next(15);assert event is not None
  if event.get('schema')=='ikant-edu-host-language-request/1' or event.get('event')=='host_language_request' or carrier.phase=='AWAITING_HOST':
   carrier.complete('Sono un sistema software di prova.\n\nLa mia risposta e un campione controllato.');event=carrier.next(15)
  assert event['new_turn'] is True and event['owner_receipt']['turn']==1
  diary=carrier.next(15);assert diary['status']=='DOCUMENT_NOT_CREATED' and diary['reason']=='DIARY_EXPLICIT_OPT_OUT'
  admitted=carrier.field_plan();assert admitted['plan']['phase']=='ADMITTED' and admitted['plan']['A']==event['oneshell']['slots']['A'];phases.append('ADMITTED')
  rec=event['owner_receipt'];obs={'head':head,'new_turn':event['new_turn'],**{k:rec[k] for k in ('turn','seq','answer_sha256','request_sha256','state_sha256')}}
  add('fresh admitted',admitted,None,True,owner_observation=obs);add('cached admitted',admitted,None);add('fresh uncertain',admitted,'reconcile_same_id',uncertain=True,owner_observation=obs,uncertain_effect=True)
  o2=carrier.projection_status();assert o2['child_pid']==o['child_pid'] and o2['epoch']==o['epoch'] and not o2['pending']
  snap=copy.deepcopy(o2);snap.update(pending=True,reconciling=True)
  kw=dict(expected_head=head,expected_blob=o2['carrier_blob'],expected_sha=o2['carrier_sha256'],root=root)
  f=m.field3_frame(m.admitted_frame(event,diary,snap,**kw),snap);assert f['phase']=='UNRESOLVED';add('unresolved',m.field3_projection(f,matrix),'reconcile_same_id',uncertain=True,pending_original=True)
  for label,flags,gate,u in [('lost runner',{'child_alive':False},'recover_runner',False),('delivery gap',{'delivery_gap':True},'reconcile_same_id',True),('diary pending',{'diary_control_pending':True},'await_diary_control',True),('journal unknown',{'journal_readback':'UNKNOWN'},'reconcile_same_id',True)]:
   s=copy.deepcopy(o2);s.update(flags);f=m.field3_frame(m.empty_frame('NO_NEW_A',label,snapshot=s,**kw),s);add(label,m.field3_projection(f,matrix),gate,uncertain=u)
  # The legacy projector and branding remain unchanged; semantic view is additive.
  assert m.brand_obligation(admitted)==admitted['brand_obligation']; assert m.composition_contract(admitted)['A']==event['oneshell']['slots']['A'];assert m.brand_obligation(ready)['roles']==['logo']
 finally:carrier.close()
 count=evaluate(m,cases)
 # Test physical source replacements in isolated scratch files, then import each.
 source=(root/'scripts/oneshell-field-projection.py').read_text(); marker='# OS/3.1 candidate:'; prefix,tail=source.split(marker,1)
 changes={
 'omit_A':("'A_region':True","'A_region':False"), 'omit_avatar':("'voice':{'role':'R2_A_IDENTITY','required':True","'voice':{'role':'R2_A_IDENTITY','required':False"),
 'shrink_avatar':("'display_px':46","'display_px':34"), 'stale_A':("and owner_observation is not None and not uncertain","and not uncertain"),
 'rewrite_A':("A=source_A if fresh else ''","A=source_A+' altered' if fresh else ''"), 'drop_history':("'RETAIN_AT_OWNER_NOT_NEW_A' if source_A and not fresh else 'NONE'","'NONE'"),
 'drop_status':("'ESITO':composition['status']","'ESITO':'PASS'"),'drop_B':("'host':composition['host']","'host':'invented'"),
 'drop_proof':("'atoms':atoms","'atoms':[]"),'hide_edge':("'material':material","'material':[]"),'drop_next':("'observed':composition['next']","'observed':'new'"),
 'bypass_digest':("expected_plan_sha256==binding['plan_sha256'] and ",""),'bypass_freshness':("canonical_hash(owner_observation)==canonical_hash(binding['owner_binding'])","True"),
 'gate_reconcile':("if uncertain: gate='reconcile_same_id'","if uncertain: gate='handoff_transfer'"),'drop_pending':("and pending_original: gate=","and False: gate="),
 'implicit_dispatch':("'dispatch':False","'dispatch':True"),'duplicate_next':("'perspective','revise'","'perspective','perspective'"),
 'extra_links':("'operational_links_max':1","'operational_links_max':6"),'false_visibility':("'native_visibility':'NOT_ATTESTED'","'native_visibility':'PASS'"),
 'hide_material':("'material_limits_always_visible':True","'material_limits_always_visible':False"),'new_image_uncertain':("'new_image_attempt_eligible':not uncertain","'new_image_attempt_eligible':True"),
 'drop_revalidate':("'revalidate':True","'revalidate':False"), 'false_match':("canonical_hash(authored)==canonical_hash(target)","True"),
 'external_uncertain_ignored':("uncertain=(uncertain_effect or phase","uncertain=(phase"),
 'external_loss_ignored':("runner_lost=runner_lost or facts","runner_lost=facts"),
 'bypass_carrier_composition':("expected.get('composition_sha256')==canonical_hash(composition)","True"),
 'link_while_uncertain':("phase.startswith('H0') and not uncertain else 0","phase.startswith('H0') else 0")}
 results={}; mutate=work/'mutant';(mutate/'scripts').mkdir(parents=True)
 target=mutate/'scripts/oneshell-field-projection.py'
 for name,(before,after) in changes.items():
  assert before in tail,name; candidate=prefix+marker+tail.replace(before,after,1);target.write_text(candidate);compile(candidate,str(target),'exec')
  try:evaluate(load(mutate,'oneshell-field-projection'),cases)
  except AssertionError as e:results[name]={'result':'KILLED','counterexample':str(e)}
  else:raise AssertionError('SURVIVOR '+name)
 target.write_text(source+'\n# neutral\n');assert evaluate(load(mutate,'oneshell-field-projection'),cases)==count
 target.write_text(source);assert evaluate(load(mutate,'oneshell-field-projection'),cases)==count
 return dict(scope='actual FIELD compiler and isolated received local fixture; no native UI',cases=len(cases),phases=sorted({x[1]['plan']['phase'] for x in cases}),actual_carrier_phases=phases,assertions=count,mutations=results,neutral='SURVIVED',restored='PASS')

if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--archive',required=True);a.add_argument('--head',required=True);a.add_argument('--digest',required=True);a.add_argument('--verifier-root',required=True);a.add_argument('--out',required=True);args=a.parse_args()
 assert hashlib.sha256(pathlib.Path(args.archive).read_bytes()).hexdigest()==args.digest
 with tempfile.TemporaryDirectory(prefix='n2-isolated-') as td:
  w=pathlib.Path(td);dest=w/'source';v=load(pathlib.Path(args.verifier_root),'verify-session-handoff');verified=v.verify_and_extract(args.archive,args.head,args.digest,dest)
  result=run(dest,args.head,verified,w)
 pathlib.Path(args.out).write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(json.dumps({k:len(v) if k=='mutations' else v for k,v in result.items()},ensure_ascii=False))
