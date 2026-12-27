#!/usr/bin/env python3
"""Received OneShell /3 reference journey; no native UI, real grants or network."""
import argparse,base64,copy,hashlib,importlib.util,json,os,pathlib,socket,subprocess,sys,tempfile,threading,time
from html.parser import HTMLParser
ROOT=pathlib.Path(__file__).resolve().parents[1]

def load(p):
 s=importlib.util.spec_from_file_location('os133_'+p.stem,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m

def anchored_reference(page,images):
 """Actual HTML ancestry/order, independent of declared placement values. No pixel claim."""
 class Tree(HTMLParser):
  def __init__(self):
   super().__init__(convert_charrefs=True);self.root=['root',{},[]];self.stack=[self.root]
  def handle_starttag(self,tag,attrs):
   node=[tag,dict(attrs),[]];self.stack[-1][2].append(node)
   if tag not in ('area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'):self.stack.append(node)
  def handle_endtag(self,tag):
   assert self.stack[-1][0]==tag,tag;self.stack.pop()
 def walk(n):
  yield n
  for x in n[2]:yield from walk(x)
 f=Tree();f.feed(page);f.close();assert f.stack==[f.root]
 nodes=list(walk(f.root));articles=[n for n in nodes if n[0]=='article'];assert len(articles)==1
 article=articles[0];header=article[2][0];assert header[0]=='header' and header[1].get('data-anchor')=='R0_HEADER'
 assert article[2][1][1].get('data-region')=='ESITO'
 a=[n for n in article[2] if n[1].get('data-region')=='A'];assert len(a)==1
 voice=a[0][2][0];assert voice[0]=='h2' and voice[1].get('id')=='h-A' and voice[1].get('data-anchor')=='R2_A_IDENTITY'
 assert [n[1]['data-anchor'] for n in nodes if 'data-anchor' in n[1]]==['R0_HEADER','R2_A_IDENTITY']
 for role,parent,label,px in (('logo',header,'h1','34'),('voice',voice,'span','46')):
  first,second=parent[2][:2];assert second[0]==label
  if role in images:assert first[0]=='img' and first[1].get('data-role')==role and first[1].get('width')==px and first[1].get('height')==px
  else:assert first[0]=='span' and first[1].get('data-missing-role')==role
 return True

def compact_reference(page,view,images):
 """Independent structural oracle for local HTML, not native ChatGPT visibility."""
 class Frame(HTMLParser):
  def __init__(self):
   super().__init__(convert_charrefs=True);self.articles=0;self.regions=[];self.details=0;self.depth=0;self.maxdepth=0;self.detail_regions=[];self.summary_ids=[];self.proposals=[];self.images=[];self.missing=[];self.links=[];self.capture=None;self.originals={};self.decorated=0;self.interactive=[]
  def handle_starttag(self,tag,attrs):
   a=dict(attrs);classes=a.get('class','').split()
   if tag=='article':self.articles+=1
   if tag=='section':self.regions.append(a.get('data-region'))
   if tag=='details':self.details+=1;self.depth+=1;self.maxdepth=max(self.maxdepth,self.depth);assert 'open' not in a;self.detail_regions.append(self.regions[-1])
   if tag=='summary':self.summary_ids.append(a.get('id'))
   if 'card' in classes or 'tile' in classes:self.decorated+=1
   if tag in ('script','form','button','input','select','textarea','iframe'):self.interactive.append(tag)
   if tag=='img':self.images.append((a.get('data-role'),a.get('width'),a.get('height')))
   if 'data-missing-role' in a:self.missing.append(a['data-missing-role']);assert a.get('data-gap-reason')
   if tag=='a':self.links.append(a.get('href'))
   if 'data-intent' in a:self.proposals.append((a['data-intent'],a.get('data-dispatch'),a.get('data-revalidate'),'gate' in classes))
   if a.get('id') in ('a-original','b-machine','prova-machine','edge-machine','next-machine','proof-atoms','local-identity-gaps'):
    assert a['id'] not in self.originals;self.capture=(tag,a['id']);self.originals[a['id']]=''
  def handle_endtag(self,tag):
   if tag=='details':self.depth-=1;assert self.depth>=0
   if self.capture and self.capture[0]==tag:self.capture=None
  def handle_data(self,data):
   if self.capture:self.originals[self.capture[1]]+=data
 f=Frame();f.feed(page);f.close();assert anchored_reference(page,images)
 assert f.articles==1 and f.regions==['ESITO','A','B','PROVA','EDGE','NEXT']
 assert f.details==4 and f.maxdepth==1 and f.depth==0 and f.decorated==0 and not f.interactive
 assert f.detail_regions==['B','PROVA','EDGE','NEXT'] and f.summary_ids==['h-B','h-PROVA','h-EDGE','h-NEXT']
 assert f.proposals==[(p['id'],'false','true',p['id']==view['NEXT']['gate']) for p in view['NEXT']['proposals']]
 assert len(f.proposals)==6
 assert f.originals['a-original']==view['A']
 for region,ident in (('B','b-machine'),('PROVA','prova-machine'),('EDGE','edge-machine')):
  assert f.originals[ident]==(view[region]['machine_original'] or '')
 assert f.originals['next-machine']==(view['NEXT']['original'] or '')
 assert json.loads(f.originals['proof-atoms'])==view['PROVA']['atoms']
 link=view['PROVA']['link'];expected=[link['url']] if link and view['NEXT']['link_disposition']=='QUALIFIED_TRANSFER' and view['NEXT']['operational_links_max']==1 else []
 assert f.links==expected
 assert f.images==[(role,px,px) for role,px in (('logo','34'),('voice','46')) if role in images]
 assert f.missing==[role for role in ('logo','voice') if role not in images]
 if f.missing:assert all(label in f.originals['local-identity-gaps'] for role,label in (('logo','Logo'),('voice','Avatar iKant')) if role in f.missing)
 return True

def ikcp_socket_checks(child,port,pin,brand,ck):
 """Exercise the new route on the same real Node child and actual socket."""
 before=child.projection_status();journal=(child.directory/'journal.json').read_bytes()
 def send(action,**kw):
  with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as conn:
   conn.settimeout(15);conn.connect(str(port));conn.sendall((json.dumps(dict(op='ikcp',action=action,expectedPin=pin,**kw))+'\n').encode())
   with conn.makefile('rb') as f:return json.loads(f.readline())
 def blocked(label,r):ck('ikcp_reject_'+label,r['status']=='BLOCKED_OR_UNCERTAIN')
 contract=send('contract',surface='native-test-fixture',configuration='desktop')['contract']
 ck('ikcp_contract_main_scope',contract['head']==pin['source_head'] and contract['session']==pin['session'] and contract['profile']=='iKCP/0')
 ck('ikcp_contract_readback',send('contract',surface='native-test-fixture',configuration='desktop')['contract']==contract)
 blocked('scope_switch',send('contract',surface='foreign',configuration='desktop'))
 js="import {bind} from './scripts/ikcp.mjs';import {readFileSync} from 'node:fs';console.log(JSON.stringify(bind(JSON.parse(readFileSync(0,'utf8')),'node-fixture','OPAQUE')));"
 n=subprocess.run(['node','--input-type=module','-e',js],cwd=ROOT,input=json.dumps(contract),capture_output=True,text=True,check=True,timeout=10);host=json.loads(n.stdout)
 h=lambda x:hashlib.sha256(json.dumps(x,separators=(',',':'),ensure_ascii=True).encode()).hexdigest()
 ck('ikcp_cross_language_contract',host['contract_sha256']==h([contract[k] for k in ('head','owner','session','surface','configuration','challenge','profile')]))
 ck('ikcp_cross_language_pin',host['pin_sha256']==h([host[k] for k in ('contract_sha256','adapter','implementation')]))
 blocked('forged_pin',send('bind',pin=dict(host,pin_sha256='0'*64)))
 ck('ikcp_bound',send('bind',pin=host)['status']=='PIN_BOUND_SELF_DECLARED')
 changed=dict(host,adapter='other');changed['pin_sha256']=h([changed[k] for k in ('contract_sha256','adapter','implementation')]);blocked('adapter_switch',send('bind',pin=changed))
 def ref(fid,obs=None,allowed=True,**changes):
  args=dict(pinSha256=host['pin_sha256'],frameId=fid,ownerObservation=obs,pendingOriginal=False,uncertainEffect=False,targetScope=dict(rights={'logo':allowed,'voice':allowed},public_fetch_allowed=allowed,public_attempt_authorized=allowed));args.update(changes);return send('reference',**args)
 def report(frame,outcome='AUTHORED',capture=None,**changes):
  body={k:v for k,v in frame['expected'].items() if k!='uncertain'};body.update(outcome=outcome,**changes);return send('report',pinSha256=host['pin_sha256'],report=body,capture=capture)
 blocked('uncertain',ref('ikcp-uncertain',uncertainEffect=True))
 blocked('wrong_frame_pin',ref('ikcp-wrong',pinSha256='0'*64))
 frame=ref('ikcp-ready');recipe=frame['reference']['target_recipe'];e=frame['expected']
 ck('ikcp_live_reference',frame['status']=='FRAME_CHALLENGE_ISSUED' and recipe['view']['A']=='' and e['recipe_sha256']==brand._bridge_hash(recipe))
 ck('ikcp_exact_native_roles',[(r['placement'],r['display_px']) for r in recipe['roles']]==[('R0_HEADER',34),('R2_A_IDENTITY',46)] and all(r['uri'].startswith('https://raw.githubusercontent.com/Luke883i/iKant-EDU/'+pin['source_head']+'/') for r in recipe['roles']))
 ck('ikcp_pending_readback',send('status')['expected']==e)
 blocked('pending_frame',ref('ikcp-other'))
 blocked('wrong_challenge',report(frame,challenge='0'*64))
 blocked('self_pass',report(frame,outcome='PASS'))
 images=[]
 for r in recipe['roles']:
  role=r['role'];name,blob,digest,size,dim=brand.brand.SPECS[role];px=r['display_px'];images.append(dict(role=role,anchor=r['placement'],uri=r['uri'],sha256=digest,natural=list(dim),geometry=[px,px],loaded=True,visible=True,alt_fallback=False,first=True,inside=True))
 binding={k:recipe[k] for k in ('head','frame_id','surface','configuration')};binding['recipe_sha256']=e['recipe_sha256']
 capture=dict(binding=binding,channel='NATIVE_CLIENT_CAPTURE',frame_count=1,order=recipe['view']['order'],images=images,overflow=False)
 r=report(frame,capture=capture);ck('ikcp_match_not_witness',r['status']=='HOST_REPORT_MATCHED_OBSERVER_UNATTESTED' and r['capture_status']=='NATIVE_CAPTURE_CONTENT_MATCHED_OBSERVER_UNATTESTED' and r['native_visibility']=='NOT_ATTESTED' and r['authority']==0 and r['effect']=='NONE')
 ck('ikcp_receipt_readback',send('status')['last']==r and send('status')['expected'] is None)
 blocked('duplicate_report',report(frame))
 blocked('reused_frame',ref('ikcp-ready'))
 frame=ref('ikcp-denied',allowed=False);ck('ikcp_no_rights_no_uri',all(r['uri'] is None for r in frame['reference']['target_recipe']['roles']))
 ck('ikcp_author_without_transport_not_success',report(frame)['status']=='HOST_REPORTED_TRANSPORT_UNQUALIFIED')
 frame=ref('ikcp-alt');recipe=frame['reference']['target_recipe'];capture['binding']={k:recipe[k] for k in ('head','frame_id','surface','configuration')};capture['binding']['recipe_sha256']=frame['expected']['recipe_sha256'];capture['images'][0]['alt_fallback']=True
 r=report(frame,capture=capture);ck('ikcp_alt_text_rejected',r['status']=='HOST_REPORT_MATCHED_CAPTURE_REFUTED' and r['capture_status']=='NATIVE_IMAGE_NOT_VISIBLE' and send('status')['transport_blocked'] is True)
 frame=ref('ikcp-after-adverse');ck('ikcp_refuted_transport_fenced',all(r['uri'] is None for r in frame['reference']['target_recipe']['roles']));ck('ikcp_fenced_report',report(frame,outcome='UNAVAILABLE')['status']=='HOST_REPORTED_UNAVAILABLE')
 ck('ikcp_no_journal_or_cognitive_effect',child.projection_status()==before and (child.directory/'journal.json').read_bytes()==journal)
 return ref,report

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
   ck('compact_ready_reference',compact_reference(offline['consumer']['html'],offline['consumer']['recipe']['view'],['logo','voice']))
   manifest=offline['manifestation'];body=manifest['manifest']
   ck('olmk_exact_manifest',m.manifestation(offline)==manifest and body['version']=='1.0.134' and body['binding']==offline['binding'] and body['native_visibility']=='NOT_ATTESTED' and body['effect']=='NONE')
   ck('olmk_exact_anchors',[(x['role'],x['anchor'],x['px']) for x in body['roles']]==[('logo','R0_HEADER',34),('voice','R2_A_IDENTITY',46)])
   for tag,mutate in (
    ('manifest_removed',lambda p:p.pop('manifestation')),
    ('manifest_anchor',lambda p:p['manifestation']['manifest']['roles'][0].update(anchor='R2_A_IDENTITY')),
    ('manifest_authority',lambda p:p['manifestation']['manifest'].update(authority=1)),
    ('manifest_digest',lambda p:p['manifestation'].update(sha256='0'*64)),
    ('html_changed',lambda p:p['consumer'].update(html=p['consumer']['html']+'<!-- unbound -->'))):
    bad=copy.deepcopy(offline);mutate(bad)
    try:m.validate_packet(bad)
    except ValueError:ck('olmk_reject_'+tag,True)
    else:raise AssertionError('OLMK carrier lesion survived '+tag)
    m.validate_packet(offline);ck('olmk_restore_'+tag,True)
   ck('olmk_control_read_only',child.projection_status()==before)
   page=offline['consumer']['html'];expected=offline['consumer']['recipe']['view']
   for tag,old,new in (
    ('logo_anchor','data-anchor="R0_HEADER"','data-anchor="R2_A_IDENTITY"'),
    ('voice_anchor','data-anchor="R2_A_IDENTITY"','data-anchor="R0_HEADER"'),
    ('region','data-region="A"','data-region="B"'),
    ('original','id="a-original">','id="a-original">forged '),
    ('nested','</details>','<details><summary>nested</summary></details></details>'),
    ('card','</article>','<div class="card">extra</div></article>'),
    ('dispatch','data-dispatch="false"','data-dispatch="true"'),
    ('asset_size','width="34"','width="35"'),
    ('proof','id="proof-atoms"','id="lost-atoms"'),
    ('script','</article>','<script>0</script></article>')):
    assert old in page,tag
    try:compact_reference(page.replace(old,new,1),expected,['logo','voice'])
    except (AssertionError,KeyError):ck('compact_negative_'+tag,True)
    else:raise AssertionError('compact lesion survived '+tag)
   ck('compact_neutral',compact_reference(page.replace('</article>','<!-- neutral --></article>',1),expected,['logo','voice']))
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
   ck('compact_denied_reference',compact_reference(denied['consumer']['html'],denied['consumer']['recipe']['view'],[]))
   ck('offline_wrong_pin',reference('offline-wrong-pin',expected={**pin,'epoch':'wrong'})['status']=='BLOCKED_OR_UNCERTAIN')
   helper=root/'scripts/oneshell-consumer.py';original_bytes=helper.read_bytes();helper.write_bytes(original_bytes+b'\n# changed after launch\n')
   try:ck('offline_reject_postlaunch_drift',reference('offline-drift')['status']=='BLOCKED_OR_UNCERTAIN')
   finally:helper.write_bytes(original_bytes)
   ikref,ikreport=ikcp_socket_checks(child,port,pin,brand,ck)
   stale=ikref('ikcp-stale')
   for i,question in enumerate(('Sei cosciente?','Quali sono i limiti di una ricevuta locale?'),1):
    request_id='os133-turn-'+str(i);child.turn(question,request_id,pin);event=child.next(15)
    if event.get('schema')==c.ENVELOPE:
     child.complete('Risposta di laboratorio: una ricevuta locale non prova una verifica indipendente.');event=child.next(15)
    receipt=event['owner_receipt'];ck('fresh_owner_'+str(i),event['status']=='PASS_SCOPED' and event['new_turn'] is True and event['source_git_head']==head and receipt['request_id']==request_id and receipt['turn']==i)
    diary=child.next(15);ck('matched_diary_'+str(i),diary['request_id']==request_id and diary['reason']=='DIARY_EXPLICIT_OPT_OUT')
    fresh=child.field_plan();ck('admitted_field_'+str(i),fresh['plan']['phase']=='ADMITTED')
    observed={'head':event['source_git_head'],'new_turn':event['new_turn'],**{k:receipt[k] for k in ('turn','seq','answer_sha256','request_sha256','state_sha256')}}
    if i==1:
     ck('ikcp_stale_rejected',ikreport(stale)['status']=='REPORT_STALE_NOT_ATTESTED')
     bound=ikref('ikcp-fresh',observed);ck('ikcp_exact_a',bound['reference']['target_recipe']['view']['A']==event['oneshell']['slots']['A'] and bound['reference']['manifestation']['manifest']['a_sha256']==receipt['answer_sha256']);ck('ikcp_fresh_report',ikreport(bound,outcome='UNAVAILABLE')['status']=='HOST_REPORTED_UNAVAILABLE')
     cached=ikref('ikcp-cached');ck('ikcp_cached_a_empty',cached['reference']['target_recipe']['view']['A']=='');ikreport(cached,outcome='UNAVAILABLE')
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
    ck('compact_fresh_reference_'+str(i),compact_reference(actual['consumer']['html'],actual['consumer']['recipe']['view'],['logo','voice']))
    ck('olmk_fresh_owner_'+str(i),actual['manifestation']['manifest']['a_sha256']==receipt['answer_sha256'] and m.manifestation(actual)==actual['manifestation'])
    ck('socket_cached_empty_'+str(i),reference(request_id)['consumer']['recipe']['view']['A']=='')
    ck('socket_wrong_owner_'+str(i),reference(request_id,{**observed,'turn':i+1})['status']=='BLOCKED_OR_UNCERTAIN')
    ck('socket_uncertain_no_new_A_or_assets_'+str(i),reference(request_id,observed,uncertain=True)['consumer']['recipe']['view']['A']=='' and all(r['local']['selection']!='LOCAL_IMAGE_SELECTED' for r in reference(request_id,observed,uncertain=True)['roles']))
    ck('socket_read_only_'+str(i),child.projection_status()==before)

  finally:child.close()
  lara_received_checks(c,root,ext,head,w,lambda label,ok:ck("lara_"+label,ok))
  load(ROOT/'test/oneshell-lara-adaptive-test.py').received_checks(c,root,ext,head,w,ck)
  env={k:val for k,val in os.environ.items() if k in ('PATH','HOME','LANG','TZ')};diagdir=w/'diagnostic';res=subprocess.run([sys.executable,'-I',str(root/'scripts/session-host-carrier.py'),'--directory',str(diagdir),'--archive',str(archive),'--expected-archive-sha256',digest,'--head',head,'--session','os133-diag','--operator-readiness-only','CANARY'],capture_output=True,text=True,env=env,timeout=30)
  ck('canary_unprovisioned_exit',res.returncode==2);report=json.loads(res.stdout);ck('no_cognitive_runtime',report['cognitive_runtime_started'] is False and not diagdir.exists() and report['authority']==0);ck('no_grant',report['focus']['reason']=='FOCUS_MODE_NOT_PROVISIONED')
 return {'schema':'oneshell-133-received-test/1','head':head,'archive_sha256':digest,'checks':checks,'scope':'RECEIVED_LOCAL_REFERENCE_ONLY','authority':0,'native_visibility':'NOT_ATTESTED','operator_grant':'NOT_OBSERVED'}

def lara_received_checks(m,src,ext,head,root,check):
 """Real isolated Node/received-source carrier; synthetic rights and no target publication.
 One fresh test carrier; never mutate a live contract or a user session.
 """
 def sha(x):return hashlib.sha256(x).hexdigest()
 def canon(x):return json.dumps(x,ensure_ascii=True,separators=(',',':'),allow_nan=False).encode()
 def scope(i,denied=False):return {'rights':{'logo':bool(i&1),'voice':bool(i&2)},'public_fetch_allowed':bool(i&4),'public_attempt_authorized':bool(i&8),'denial_observed':denied}
 c=m.Carrier(root/'isolated-carrier',src,head,'lara-n3-test',lock_path=src/'source-lock.json',env={'IKANT_DIARY_AUTO_ENABLED':'0'},field_extension=ext)
 try:
  boot=c.next(10);check('actual Node bootstrap',boot and boot['status']=='PASS_SCOPED');check('initial state has no turn',not c.pending and c.last_terminal is None)
  c.diary('status');status=c.next(10);check('actual diary status',status and status.get('event')=='diary_status');check('actual H2 consent phase',c.field_plan()['plan']['phase']=='H2_CONSENT');c.opt_out();opt=c.next(10);check('actual diary opt-out',opt and opt.get('event')=='diary_opted_out');check('actual READY phase',c.field_plan()['plan']['phase']=='READY')
  server=threading.Thread(target=m.serve_local,args=(c,),daemon=True);server.start()
  port=c.directory/'port'
  for _ in range(100):
   if port.is_socket():break
   time.sleep(.02)
  check('same UID private socket',port.is_socket() and port.stat().st_mode & 0o777==0o600)
  def wire(obj):
   with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as conn:
    conn.settimeout(15);conn.connect(str(port));conn.sendall(canon(obj)+b'\n')
    with conn.makefile('rb') as f:return json.loads(f.readline())
  snap=c.projection_status();check('journal matched',snap['journal_readback']=='MATCHED_LOCAL_READBACK');pin={k:snap[k] for k in ('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')}
  def call(action,**kw):return c.ikcp({'op':'ikcp','action':action,'expectedPin':pin,**kw})
  con=call('contract',surface='project-chatgpt',configuration='1.0.136-lara')['contract'];dg=sha(canon([con[k] for k in ('head','owner','session','surface','configuration','challenge','profile')]));pg=sha(canon([dg,'lab','OPAQUE']));call('bind',pin={'contract_sha256':dg,'adapter':'lab','implementation':'OPAQUE','pin_sha256':pg})
  def op(action,**kw):return call(action,pinSha256=pg,**kw)
  def ref(i,f,denied=False,obs=None):return op('reference',frameId=f,ownerObservation=obs,pendingOriginal=False,uncertainEffect=False,targetScope=scope(i,denied))
  def repair(r,i,denied=False):return op('repair_brand_scope',expected=r['expected'],targetScope=scope(i,denied))
  def adopt(r,i,denied=False):return op('adopt',declaration={**{k:v for k,v in r['expected'].items() if k!='uncertain'},'adoption':r['adoption']},targetScope=scope(i,denied))
  def report(r,outcome):return op('report',report={**{k:v for k,v in r['expected'].items() if k!='uncertain'},'outcome':outcome},capture=None)
  def reject(name,fn,code):
   try:fn()
   except m.GuardError as e:check(name,str(e)==code)
   else:raise AssertionError(name)
  a=ref(0,'first');reject('no progress rejected without effect',lambda:repair(a,0),'LARA_SCOPE_NO_PROGRESS');check('zero rights initially no anchors',not any(x['markdown'] for x in a['adoption']['anchors']));check('real feedback permits repair',a['lara_feedback']['repair_eligible']);b=repair(a,15);check('actual same-frame repair',b['status']=='LARA_PREPUBLICATION_REPAIRED');check('two canonical anchors',all(x['markdown'] for x in b['adoption']['anchors']));check('exact original view preserved',a['reference']['target_recipe']['view']==b['reference']['target_recipe']['view']);check('challenge rotates',a['expected']['challenge']!=b['expected']['challenge']);reject('old adoption blocked',lambda:adopt(a,0),'MNA_ADOPTION_BINDING_MISMATCH');reject('second repair blocked',lambda:repair(b,15),'LARA_REPAIR_FENCED');reject('withdrawn scope blocks adoption',lambda:adopt(b,14),'LARA_SCOPE_RECHECK_FAILED');check('actual adoption',adopt(b,15)['status']=='MNA_ADOPTION_DECLARATION_MATCHED');check('report not pixel proof',report(b,'AUTHORED')['native_visibility']=='NOT_ATTESTED')
  a=ref(13,'second');check('partial eligibility',bool(a['adoption']['anchors'][0]['markdown']) and not a['adoption']['anchors'][1]['markdown']);b=repair(a,15);check('eligible peer unchanged',a['adoption']['anchors'][0]==b['adoption']['anchors'][0]);adopt(b,15);report(b,'AUTHORED')
  a=ref(0,'partial-budget');b=repair(a,13);check('first strict gain can be partial',bool(b['adoption']['anchors'][0]['markdown']) and not b['adoption']['anchors'][1]['markdown']);reject('partial strict gain consumes budget',lambda:repair(b,15),'LARA_REPAIR_FENCED');adopt(b,13);check('partial report is not full transport',report(b,'AUTHORED')['status']=='HOST_REPORTED_TRANSPORT_UNQUALIFIED');
  a=ref(0,'source-drift');locked=src/'scripts/host-brand-plan.py';old=locked.read_bytes();
  try:
   locked.write_bytes(old+b'\n# lab drift\n');reject('locked helper drift blocks repair',lambda:repair(a,15),'IKCP_COMPONENT_MISMATCH')
  finally:locked.write_bytes(old)
  b=repair(a,15);adopt(b,15);report(b,'AUTHORED');check('byte-exact restored helper',locked.read_bytes()==old)
  check('visual operations leave initial journal unchanged',c.projection_status()==snap)
  # An isolated, deliberately synthetic question, never a user turn.
  check('wire turn accepted',wire({'op':'turn','text':'Quali sono i limiti di una ricevuta locale?','requestId':'lara-lab-1','expectedPin':pin})['status']=='DISPATCH_ATTEMPTED')
  event=c.next(15)
  if event.get('schema')==m.ENVELOPE:
   check('wire completion accepted',wire({'op':'complete','answer':'Risposta di laboratorio: una ricevuta locale non prova una verifica indipendente.'})['status']=='COMPLETION_ATTEMPTED');event=c.next(15)
  receipt=event['owner_receipt'];original=event['oneshell']['slots']['A'];check('real isolated owner admitted',event['status']=='PASS_SCOPED' and event['new_turn'] and receipt['turn']==1 and bool(original));check('owner and visual A exact',original==event['visual']['slots']['A'] and sha(original.encode())==receipt['answer_sha256']);diary=c.next(15);check('real correlated diary disposition',diary['request_id']=='lara-lab-1' and diary['reason']=='DIARY_EXPLICIT_OPT_OUT')
  obs={'head':event['source_git_head'],'new_turn':event['new_turn'],**{k:receipt[k] for k in ('turn','seq','answer_sha256','request_sha256','state_sha256')}}
  snap=c.projection_status();a=ref(0,'admitted',obs=obs);check('real fresh A before repair',a['reference']['target_recipe']['view']['A']==original)
  b=wire({'op':'ikcp','action':'repair_brand_scope','expectedPin':pin,'pinSha256':pg,'expected':a['expected'],'targetScope':scope(15)});check('wire repair on admitted A',b['status']=='LARA_PREPUBLICATION_REPAIRED' and b['reference']['target_recipe']['view']['A']==original);check('wire rejects stale adoption',wire({'op':'ikcp','action':'adopt','expectedPin':pin,'pinSha256':pg,'declaration':{**{k:v for k,v in a['expected'].items() if k!='uncertain'},'adoption':a['adoption']},'targetScope':scope(0)})=={'status':'BLOCKED_OR_UNCERTAIN','automatic_retry':False});adopt(b,15);report(b,'AUTHORED');check('journal and original A preserved after wire repair',c.projection_status()==snap)
  cached=ref(15,'cached');check('cached A remains empty',cached['reference']['target_recipe']['view']['A']=='');report(cached,'UNAVAILABLE')
  a=ref(0,'third');check('fresh scope not sticky',a['lara_feedback']['repair_eligible']);reject('explicit denial on repair',lambda:repair(a,15,True),'LARA_DENIAL_OBSERVED');check('denial fenced',call('status')['transport_blocked']);report(a,'UNAVAILABLE');b=ref(15,'fourth');check('denial survives new frame',not any(x['markdown'] for x in b['adoption']['anchors']));report(b,'UNAVAILABLE');check('exactly one isolated cognitive event and no replay',c.last_terminal['turn']==1 and not c.pending and len(c.used_ids)==1);check('journal unchanged by visual operations',c.projection_status()==snap)
 finally:
  c.close()
  if 'server' in locals():server.join(2)


if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--archive',type=pathlib.Path,required=True);p.add_argument('--head',required=True);p.add_argument('--digest',required=True);p.add_argument('--out',type=pathlib.Path,required=True);p.add_argument('--verifier',type=pathlib.Path,default=ROOT/'scripts/verify-session-handoff.py');a=p.parse_args();r=run(a.archive.resolve(),a.head,a.digest,a.verifier.resolve());a.out.write_text(json.dumps(r,indent=2)+'\n');print('OneShell 1.0.133 received reference checks:',len(r['checks']))
