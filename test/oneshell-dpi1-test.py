"""DPI/1: execute the real carrier/WHR/Field consumers on an isolated fixture.
No Node child, socket, network, real journal, grant or native display.
The fixture supplies a synthetic, already authenticated carrier observation.
"""
import argparse
import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import threading


def load(root, name):
    p = root / 'scripts' / (name + '.py')
    s = importlib.util.spec_from_file_location(name, p)
    m = importlib.util.module_from_spec(s)
    s.loader.exec_module(m)
    return m


def sha(data):
    return hashlib.sha256(data).hexdigest()


def blob(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest()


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

class Lab:
    def __init__(self, root):
        self.root = root
        self.carrier = load(root, 'session-host-carrier')
        self.field = load(root, 'oneshell-field-projection')
        self.plan = load(root, 'host-brand-plan')
        self.head = 'a' * 40  # synthetic source identity, not a release claim
        # When using a real package root, preserve its lock-bound asset HEAD.
        lock = json.loads((root / 'source-lock.json').read_text()) if (root / 'source-lock.json').exists() else None
        if lock is not None:
            self.head = lock['head']
        self.session = 'dpi1-fixture'
        self.surface = 'fixture-chat'
        self.config = '1.0.136-whr1'
        self.raw = 'raw-markdown'
        self.count = 0

    def fixture(self, *, phase='UNRESOLVED', configuration=None):
        # The full source checkout has no session source-lock; build a minimal
        # isolated lock fixture, never an installable or authenticated artifact.
        m = self.carrier
        f = self.field
        c = m.Carrier.__new__(m.Carrier)
        c.mu = threading.RLock()
        c.field_source = self.root
        c.head = self.head
        c.session = self.session
        c.boot = True
        c.diary_ready = True
        c.diary_mode = 'OPTED_OUT'
        c.field_boot = {'status':'PASS_SCOPED','expected_head':self.head}
        c.field_owner = c.field_diary = None
        c.pending = None
        c.failed = c.closed = c.delivery_gap = c.reconciling = False
        c.diary_command = c.focus_query = c.focus_pending = None
        f._reference_pins = {name:sha((self.root/name).read_bytes()) for name in m.FIELD_HOST_FILES | {'source-lock.json','project/ONESHELL_PRESENTATION.md'}}
        compiler = {'path':'scripts/oneshell-field-projection.py','sha':blob((self.root/'scripts/oneshell-field-projection.py').read_bytes()),'sha256':sha((self.root/'scripts/oneshell-field-projection.py').read_bytes())}
        c.field_extension = (f, compiler, f.load_matrix(self.root))
        snap = dict(schema='ikant-host-field-status/1',source_head=self.head,session=self.session,epoch='fixture-epoch',child_pid=1,carrier_sha256=m._CARRIER_SHA256,carrier_blob=m._CARRIER_BLOB,phase='IDLE',pending=False,failed=False,child_alive=True,delivery_gap=False,diary_mode='OPTED_OUT',journal_readback='MATCHED_LOCAL_READBACK',reconciling=False,diary_control_pending=False,authority=0,native_ui_attested=False,evidence='LOCAL_CARRIER_SELF_OBSERVATION_NOT_INDEPENDENT')
        c.projection_status = lambda: copy.deepcopy(snap)
        pin = {k:snap[k] for k in ('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')}
        config = configuration or self.config
        common = dict(op='ikcp',expectedPin=pin)
        contract = c.ikcp(dict(common,action='contract',surface=self.surface,configuration=config))['contract']
        hash_list = lambda values: sha(json.dumps(values,ensure_ascii=True,separators=(',',':'),allow_nan=False).encode())
        contract_sha = hash_list([contract[k] for k in ('head','owner','session','surface','configuration','challenge','profile')])
        bound = dict(contract_sha256=contract_sha,adapter='fixture-manual',implementation='OPAQUE')
        bound['pin_sha256'] = hash_list([bound[k] for k in ('contract_sha256','adapter','implementation')])
        c.ikcp(dict(common,action='bind',pin=bound))
        def call(action,**kw):
            args = dict(common,action=action,**kw)
            if action not in ('status','profiles'):args['pinSha256']=bound['pin_sha256']
            return c.ikcp(args)
        if phase != 'IDLE':
            c.pending={'request_id':'synthetic-original'}
            snap.update(phase=phase,pending=True)
        return c,snap,call

    def scope(self, frame, **kw):
        b = self.plan.brand
        out = dict(binding=dict(head=self.head,session=self.session,frame_id=frame,surface=self.surface,configuration=self.config),rights={'logo':True,'voice':True},public_fetch_allowed=True,public_attempt_authorized=True,denial_observed=False,offers=[],refuted=[])
        for role,(name,_,digest,_,_) in b.SPECS.items():
            out['offers'].append(dict(role=role,method='pinned_public_url',adapter=self.raw,handle=f'https://raw.githubusercontent.com/{b.REPOSITORY}/{self.head}/assets/branding/{name}',asset_sha256=digest,evidence_sha256='e'*64,qualification_observed=False,exposure='public_original_only'))
        out.update(kw)
        return out

    def ref(self, call, scope, *, uncertain=True, owner=None, pending=True):
        return call('reference',frameId=scope['binding']['frame_id'],ownerObservation=owner,pendingOriginal=pending,uncertainEffect=uncertain,targetScope=scope)

    def choices(self,scope,roles=('logo','voice')):
        return {r:next((self.plan.whr_route_id(e) for e in scope['offers'] if e['role']==r and r in roles),None) for r in ('logo','voice')}

    def adopt(self,call,frame,scope,choices=None):
        dec={k:frame['expected'][k] for k in ('pin_sha256','challenge','frame_id','recipe_sha256')}
        dec.update(what_sha256=frame['what_sha256'],choices=choices if choices is not None else self.choices(scope))
        if not getattr(self,'baseline',False):dec['review']=mf_wire_input(self.plan,frame['what'],scope,dec['choices'])
        return call('adopt',declaration=dec,targetScope=scope)

    def report(self,call,frame,scope,*,outcome='AUTHORED',capture=None):
        report={k:frame['expected'][k] for k in ('pin_sha256','challenge','frame_id','recipe_sha256')}
        report['outcome']=outcome
        return call('report',report=report,capture=capture,targetScope=scope)

    def review(self,frame,scope,choices=None,*,dispositions=None,fences=(),mutate=None):
        p=self.plan;w=frame['what'];choices=self.choices(scope) if choices is None else choices
        discovery={};draft=[]
        for r in ('logo','voice'):
            e=next((x for x in scope['offers'] if x['role']==r and x['method']=='pinned_public_url'),None)
            rr=next(x for x in w['roles'] if x['role']==r)
            discovery[r]=dict(raw='OFFERED' if e else 'UNSUPPORTED',evidence_sha256='e'*64,disposition=(dispositions or {}).get(r,'DRAFT_READY' if choices[r] else 'SCOPE_MISSING'))
            if choices[r]:
                draft.append(dict(role=r,anchor=rr['anchor'],container_px=rr['display_px'],asset_sha256=rr['asset_sha256'],method=e['method'],handle=e['handle'],markdown='![canonical]('+e['handle']+')',aspect_preserved=True))
        if mutate:mutate(draft)
        return p.whr_review(w,scope,choices,discovery,draft,surface=self.surface,fences=fences)

    def check(self, label, ok):
        if not ok: raise AssertionError(label)
        self.count+=1

    def reject(self, label, fn, reason):
        try:fn()
        except (ValueError,self.carrier.GuardError) as e:
            self.check(label,str(e)==reason)
        else:raise AssertionError(label+' accepted')


def run(root, baseline=False):
    lab=Lab(root);lab.baseline=baseline;ck=lab.check;reject=lab.reject;p=lab.plan
    c,s,call=lab.fixture(phase='IDLE')
    profiles=call('profiles')
    ck('authenticated profile slices available',profiles['preferred_configuration']==lab.config and len(profiles['whr_algorithms'])==2)
    if not baseline:
        ck('pending exception included in both negotiated slices',all('uncertainEffect=true' in a['text'] and 'ownerObservation=null' in a['text'] for a in profiles['whr_algorithms']))
    scope=lab.scope('healthy');f=lab.ref(call,scope,uncertain=False,pending=False)
    ck('healthy A empty and gate clear',f['what']['view']['A']=='' and f['what']['view']['NEXT']['gate'] is None)
    ck('healthy existing MF review',set(lab.review(f,scope)['roles'].values())=={'DRAFT_READY'})
    ad=lab.adopt(call,f,scope);ck('healthy both RAW',all(ad['how']['selected'].values()))
    res=call('reserve_publication',expected=f['expected'],planSha256=ad['how_sha256'],targetScope=scope);ck('healthy reservation unchanged',res['status']=='WHR_PUBLICATION_RESERVED')
    ck('healthy retirement',lab.report(call,f,scope)['result']=='WHR_RESULT_NOT_OBSERVED')
    c,s,call=lab.fixture(phase='IDLE');native=lab.scope('healthy-alt');native['offers'][0].update(method='native_bytes',adapter='fixture-native',handle='native',qualification_observed=True,exposure='local_or_native');ff=lab.ref(call,native,uncertain=False,pending=False);aa=lab.adopt(call,ff,native);ck('healthy WHR open HOW unchanged',aa['how']['selected']['logo']['method']=='native_bytes');lab.report(call,ff,native)
    c,s,call=lab.fixture();scope=lab.scope('pending')
    if baseline:
        reject('zero delta continuity block',lambda:lab.ref(call,scope),'IKCP_CONTINUITY_BLOCKED')
        # Lab-only read of the inner projection to isolate the second guard.
        pin={k:s[k] for k in ('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')}
        packet=c.oneshell_reference(pin,'pending',None,pending_original=True,uncertain_effect=True,ikcp_target=dict(surface=lab.surface,configuration=lab.config,rights={'logo':False,'voice':False},public_fetch_allowed=False,public_attempt_authorized=False))
        data=p.v3_handoff_assets(root,head=lab.head,trusted_head=lab.head)
        w=p.whr_what(packet['target_recipe'],lab.session,data['assets'],data['metadata'])
        reject('zero delta planner blocks even with authentic original roles',lambda:p.whr_how(w,scope,lab.choices(scope),surface=lab.surface),'WHR_METHOD_NOT_ELIGIBLE')
        print(json.dumps(dict(mode='BASELINE',checks=lab.count,zero_delta='REFUTED_SCOPED')));return
    f=lab.ref(call,scope);w=f['what'];view=w['view']
    ck('real FIELD retains uncertainty',view['phase']=='NO_NEW_A' and view['identity']['new_image_attempt_eligible'] is False and view['A']=='' and view['A_sha256'] is None and view['NEXT']['gate']=='reconcile_same_id' and view['NEXT']['pending_original_retained'] is True)
    ck('same six regions',view['order']==['ESITO','A','B','PROVA','EDGE','NEXT'] and len(view['NEXT']['proposals'])==6)
    ck('identity selection actual FIELD',p.whr_public_identity_only(w))
    # The current Host's editorial service note is outside A, never the owner's voice.
    html=f['reference']['consumer']['html']
    a_html=html.split('<section data-region="A"',1)[1].split('</section>',1)[0]
    b_html=html.split('<section data-region="B"',1)[1].split('</section>',1)[0]
    ck('empty A stays byte empty', '<div class="exact" id="a-original"></div>' in a_html)
    ck('one italic service note only in B', html.count('id="host-voice-service"')==1 and 'host-voice-service' not in a_html and '<em>Host — voce iKant non attiva in questo frame: richiesta in riconciliazione; nessuna nuova risposta ammessa.</em>' in b_html)
    ck('permanent avatar anchor in A', 'data-anchor="R2_A_IDENTITY"' in a_html)
    consumer=load(root,'oneshell-consumer')
    fresh=copy.deepcopy(view);fresh['A']='Risposta originale.'
    ck('no service note with admitted A',consumer.empty_voice_service(fresh)=='')
    idle=copy.deepcopy(view);idle['NEXT']['gate']=None
    ck('idle note does not falsely claim stopped core','nessuna nuova risposta ammessa' in consumer.empty_voice_service(idle) and 'Core non disponibile' not in consumer.empty_voice_service(idle))
    for atom in idle['PROVA']['atoms']:
        if atom['id']=='HOST.child_alive':atom['value']=False
    ck('lost core note is explicit','Core non disponibile' in consumer.empty_voice_service(idle))
    # Independently permitted local healthy HTML uses original avatar with empty A.
    h,hs,hcall=lab.fixture(phase='IDLE')
    hp={k:hs[k] for k in ('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')}
    packet=h.oneshell_reference(hp,'idle-local',local_preview_authorized=True)
    hhtml=packet['consumer']['html'];ha=hhtml.split('<section data-region="A"',1)[1].split('</section>',1)[0]
    ck('healthy local empty A original avatar','<img data-role="voice"' in ha and 'width="46"' in ha and '<div class="exact" id="a-original"></div>' in ha)
    ck('healthy local italic service note exactly once',hhtml.count('id="host-voice-service"')==1 and '<em>Host — voce iKant non attiva in questo frame: nessuna nuova risposta ammessa.</em>' in hhtml)

    ck('MF review both',lab.review(f,scope)['roles']=={'logo':'DRAFT_READY','voice':'DRAFT_READY'})
    reject('duplicate frame while pending',lambda:lab.ref(call,lab.scope('new-frame')),'IKCP_CONTINUITY_BLOCKED')
    reject('wrong draft width',lambda:lab.review(f,scope,mutate=lambda d:d[0].update(container_px=35)),'MF_DRAFT_MISMATCH')
    reject('wrong draft URI',lambda:lab.review(f,scope,mutate=lambda d:d[1].update(markdown='![bad](https://example.invalid/x)')),'MF_RAW_MARKUP_MISMATCH')
    reject('omitted peer draft',lambda:lab.review(f,scope,mutate=lambda d:d.pop()),'MF_DRAFT_CARDINALITY_OR_ORDER')
    ad=lab.adopt(call,f,scope)
    ck('pending both RAW same WHR receipt',ad['status']=='WHR_HOW_ADOPTED_SELF_DECLARED' and all(ad['how']['selected'].values()) and ad['native_visibility']=='NOT_ATTESTED')
    reject('controlled reservation remains blocked',lambda:call('reserve_publication',expected=f['expected'],planSha256=ad['how_sha256'],targetScope=scope),'IKCP_CONTINUITY_BLOCKED')
    callbacks=[]
    reject('pending publisher helper refuses even caller callback',lambda:p.whr_publisher(w,ad['how'],expected_what_sha256=f['what_sha256'],expected_how_sha256=ad['how_sha256'],expected_challenge=f['expected']['challenge'],assets=p.v3_handoff_assets(root,head=lab.head,trusted_head=lab.head)['assets'],reserve=lambda d:callbacks.append(d),publish=lambda *a:callbacks.append(a)),'WHR_PUBLICATION_FENCED')
    ck('no callback in pending publisher helper',callbacks==[])

    ck('manual retirement, no reservation',lab.report(call,f,scope)['result']=='WHR_RESULT_NOT_OBSERVED' and call('status')['last']['publication_reserved'] is False)
    ck('no cognitive change',c.pending=={'request_id':'synthetic-original'} and s['phase']=='UNRESOLVED' and s['pending'] is True)
    reject('same frame not replayed',lambda:lab.ref(call,scope),'IKCP_FRAME_PENDING_OR_REUSED')
    scope2=lab.scope('fresh-2');f2=lab.ref(call,scope2);ad2=lab.adopt(call,f2,scope2)
    ck('recurring fresh pending frame',ad2['status']=='WHR_HOW_ADOPTED_SELF_DECLARED')
    # G2 is unchanged: synthetic capture is not independent proof.
    images=[]
    for r in f2['what']['roles']:
        px=r['display_px'];nw,nh=r['natural'];hh=px*nh/nw
        images.append(dict(role=r['role'],anchor=r['anchor'],asset_sha256=r['asset_sha256'],natural=r['natural'],geometry=dict(unit='CSS_PX',container=[px,px],content=[0,0,px,hh]),loaded=True,visible=True,alt_fallback=False,first=True,inside=True))
    cap=dict(binding=dict(ad2['how']['binding'],what_sha256=f2['what_sha256'],how_sha256=ad2['how_sha256']),channel='NATIVE_CLIENT_CAPTURE_G2',view=f2['what']['view'],layout=f2['what']['layout'],images=images,overflow=False)
    ck('G2 comparator unchanged',p.whr_result(f2['what'],ad2['how'],cap)=='WHR_G2_FULL_MATCH_OBSERVER_UNATTESTED')
    bad=copy.deepcopy(cap);bad['images'][0]['geometry']['content'][3]=34
    ck('G2 stretched logo rejected',p.whr_result(f2['what'],ad2['how'],bad)=='WHR_RESULT_IMAGES_REFUTED')
    bad=copy.deepcopy(cap);bad['view']['A']='forged'
    ck('G2 forged A rejected',p.whr_result(f2['what'],ad2['how'],bad)=='WHR_RESULT_SEMANTICS_REFUTED')
    ck('G2 report still not independent',lab.report(call,f2,scope2,capture=cap)['native_visibility']=='NOT_ATTESTED')
    # Direct policy adversaries: no new grant, alternate method or weakened fence.
    sel=lambda sc=scope,ww=w,**kw:p.whr_how(ww,sc,lab.choices(sc),surface=lab.surface,**kw)
    for k in ('public_fetch_allowed','public_attempt_authorized'):
        bad=copy.deepcopy(scope);bad[k]=False;reject('missing '+k,lambda:sel(bad),'WHR_METHOD_NOT_ELIGIBLE')
    bad=copy.deepcopy(scope);bad['rights']['logo']=False;reject('revoked logo right',lambda:sel(bad),'WHR_METHOD_NOT_ELIGIBLE')
    partial=lab.choices(bad,('voice',));ck('eligible peer survives revocation',lab.review(f,bad,partial)['roles']=={'logo':'SCOPE_MISSING','voice':'DRAFT_READY'})
    reject('eligible peer cannot be omitted',lambda:p.whr_how(w,scope,dict(logo=None,voice=None),surface=lab.surface),'WHR_ELIGIBLE_PEER_OMITTED')
    bad=copy.deepcopy(scope);bad['denial_observed']=True;reject('explicit denial',lambda:sel(bad),'WHR_METHOD_NOT_ELIGIBLE')
    reject('graphic global fence',lambda:sel(blocked=True),'WHR_METHOD_NOT_ELIGIBLE')
    reject('specific historic fence',lambda:sel(fences=[('logo',lab.raw)]),'WHR_METHOD_NOT_ELIGIBLE')
    bad=copy.deepcopy(scope);bad['offers'][0]['handle']='https://example.invalid/private';reject('arbitrary URL',lambda:sel(bad),'WHR_OFFER_INVALID')
    bad=copy.deepcopy(scope);bad['offers'][0]['asset_sha256']='0'*64;reject('wrong digest',lambda:sel(bad),'WHR_METHOD_NOT_ELIGIBLE')
    bad=copy.deepcopy(scope);bad['binding']['frame_id']='foreign';reject('scope frame mismatch',lambda:sel(bad),'WHR_SCOPE_INVALID')
    bad=copy.deepcopy(scope);bad['offers'][0].update(method='native_bytes',adapter='fixture-native',handle='native',qualification_observed=True,exposure='local_or_native');reject('native method denied only in pending context',lambda:sel(bad),'WHR_METHOD_NOT_ELIGIBLE')
    bad=copy.deepcopy(w);bad['view']['NEXT']['pending_original_retained']=False;reject('false retained original projection',lambda:sel(ww=bad),'WHR_METHOD_NOT_ELIGIBLE')
    for key,value in [('A','forged'),('A_sha256','0'*64),('voice_mode','NEW_ADMITTED'),('phase','READY')]:
        bad=copy.deepcopy(w);bad['view'][key]=value;reject('forged '+key,lambda:sel(ww=bad),'WHR_METHOD_NOT_ELIGIBLE')
    for key,value in [('HOST.pending',False),('HOST.child_alive',False),('HOST.journal_readback','UNKNOWN'),('HOST.phase','AWAITING_HOST'),('HOST.failed',True),('HOST.reconciling',True),('HOST.diary_control_pending',True),('HOST.delivery_gap',True),('HOST.source_head','0'*40)]:
        bad=copy.deepcopy(w);next(a for a in bad['view']['PROVA']['atoms'] if a['id']==key)['value']=value;reject('wrong observed '+key,lambda:sel(ww=bad),'WHR_METHOD_NOT_ELIGIBLE')
    # Carrier-level gate must remain exact, including old profiles and all other controls.
    for phase in ('AWAITING_HOST','SENT'):
        x,ss,cc=lab.fixture(phase=phase);reject('other cognitive phase '+phase,lambda:lab.ref(cc,lab.scope('wrong-phase')),'IKCP_CONTINUITY_BLOCKED')
    for field in ('failed','closed','delivery_gap','reconciling','diary_command','focus_query','focus_pending'):
        x,ss,cc=lab.fixture();setattr(x,field,True);reject('other continuity block '+field,lambda:lab.ref(cc,lab.scope('blocked')),'IKCP_CONTINUITY_BLOCKED')
    for cfg in ('1.0.136-lara2','1.0.136-lara','1.0.135-mna','1.0.134'):
        x,ss,cc=lab.fixture(configuration=cfg);reject('historical profile unchanged '+cfg,lambda:lab.ref(cc,lab.scope('legacy')),'IKCP_CONTINUITY_BLOCKED')
    x,ss,cc=lab.fixture();x._ikcp_state['transport_blocked']=True;reject('carrier transport fence retained',lambda:lab.ref(cc,lab.scope('fenced')),'IKCP_CONTINUITY_BLOCKED')
    x,ss,cc=lab.fixture();x._ikcp_state['last']={'result':'WHR_STALE_NOT_ATTESTED','how_sha256':'a'*64};reject('prior stale adopted frame not bypassed',lambda:lab.ref(cc,lab.scope('stale')),'IKCP_CONTINUITY_BLOCKED')
    x,ss,cc=lab.fixture();reject('must not erase uncertainty',lambda:lab.ref(cc,lab.scope('false-uncertain'),uncertain=False),'IKCP_RECONCILE_FIRST')
    reject('must retain pending original',lambda:lab.ref(cc,lab.scope('false-pending'),pending=False),'IKCP_RECONCILE_FIRST')
    ck('no graphics frame after false pending',cc('status')['expected'] is None and x.pending['request_id']=='synthetic-original')
    reject('must not forge owner',lambda:lab.ref(cc,lab.scope('forged-owner'),owner={'new_turn':True}),'IKCP_RECONCILE_FIRST')
    reject('other iKCP operation blocked',lambda:cc('profiles'),'IKCP_CONTINUITY_BLOCKED')
    # Preserve accumulated negative routes even after another fresh frame.
    x,ss,cc=lab.fixture();sc=lab.scope('negative');sc['refuted']=[dict(role='logo',adapter=lab.raw,evidence_sha256='e'*64,outcome='PREFLIGHT_UNAVAILABLE')];ff=lab.ref(cc,sc);aa=lab.adopt(cc,ff,sc,lab.choices(sc,('voice',)));ck('scoped negative keeps peer',aa['how']['selected']['logo'] is None and aa['how']['selected']['voice'] is not None);lab.report(cc,ff,sc)
    sc=lab.scope('next-negative');ff=lab.ref(cc,sc);reject('retained fence cannot be cleared',lambda:lab.adopt(cc,ff,sc),'WHR_METHOD_NOT_ELIGIBLE')
    x,ss,cc=lab.fixture();sc=lab.scope('revoked-after-adopt');ff=lab.ref(cc,sc);lab.adopt(cc,ff,sc);revoked=copy.deepcopy(sc);revoked['rights']['voice']=False
    rr=lab.report(cc,ff,revoked);ck('post-adoption revoked scope fences',rr['result']=='WHR_SCOPE_WITHDRAWN' and cc('status')['transport_blocked'] is True)
    x,ss,cc=lab.fixture();ss['journal_readback']='UNKNOWN';reject('unverified journal no exception',lambda:lab.ref(cc,lab.scope('bad-journal')),'IKCP_CONTINUITY_BLOCKED')
    x,ss,cc=lab.fixture();ss['child_alive']=False;reject('lost runner no exception',lambda:lab.ref(cc,lab.scope('lost')),'IKCP_CONTINUITY_BLOCKED')
    # Actual source readback guard is preserved.
    x,ss,cc=lab.fixture();original=x.field_extension[0]._reference_pins['scripts/host-brand-plan.py'];x.field_extension[0]._reference_pins['scripts/host-brand-plan.py']='0'*64
    reject('component mismatch',lambda:lab.ref(cc,lab.scope('source-drift')),'IKCP_COMPONENT_MISMATCH');x.field_extension[0]._reference_pins['scripts/host-brand-plan.py']=original
    # Stale/uncertain graphics effect after adoption fences the lane, regardless of Core.
    x,ss,cc=lab.fixture();sc=lab.scope('stale-report');ff=lab.ref(cc,sc);aa=lab.adopt(cc,ff,sc);ss['phase']='TERMINAL';ss['pending']=False;x.pending=None
    reject('reservation denied after cognitive transition',lambda:cc('reserve_publication',expected=ff['expected'],planSha256=aa['how_sha256'],targetScope=sc),'WHR_PUBLICATION_FENCED')
    rr=lab.report(cc,ff,sc);ck('stale adoption fences',rr['result']=='WHR_STALE_NOT_ATTESTED' and cc('status')['transport_blocked'] is True)
    x,ss,cc=lab.fixture();sc=lab.scope('uncertain-report');ff=lab.ref(cc,sc);lab.adopt(cc,ff,sc);lab.report(cc,ff,sc,outcome='UNAVAILABLE');ck('uncertain graphic effect fences',cc('status')['transport_blocked'] is True)

    # A text-only HOW is not a selected graphic effect. Compare with BASE:
    # the empty/UNAVAILABLE case previously fenced every later graphic frame.
    for pending in (False, True):
        for mode in ('pre','empty','authored','adverse','capture','denial','selected-logo','selected-voice','selected-pair'):
            x,ss,cc=lab.fixture(phase='UNRESOLVED' if pending else 'IDLE')
            roles={'selected-logo':('logo',),'selected-voice':('voice',),'selected-pair':('logo','voice')}.get(mode,())
            sc=lab.scope('empty-how-first',public_fetch_allowed=bool(roles),rights={r:r in roles if roles else True for r in ('logo','voice')})
            ff=lab.ref(cc,sc,uncertain=pending,pending=pending)
            if mode!='pre':
                aa=lab.adopt(cc,ff,sc,lab.choices(sc,roles))
                ck('actual selected roles',set(r for r,v in aa['how']['selected'].items() if v is not None)==set(roles))
            if mode=='denial':sc['denial_observed']=True
            outcome='AUTHORED' if mode=='authored' else 'ADVERSE' if mode=='adverse' else 'UNAVAILABLE'
            rr=lab.report(cc,ff,sc,outcome=outcome,capture={} if mode=='capture' else None)
            st=cc('status');safe=mode in ('pre','empty','authored')
            ck('empty HOW exact fence disposition',st['transport_blocked'] is not safe)
            ck('empty HOW exact result',rr['result']==('WHR_RESULT_NOT_OBSERVED' if safe else 'WHR_HOST_REPORTED_'+outcome))
            ck('retired without cognitive effect',st['expected'] is None and rr['effect']=='NONE' and rr['new_turn'] is False and rr['native_visibility']=='NOT_ATTESTED')
            ck('pending original preserved',bool(x.pending)==pending)
            if safe:
                reject('old graphic frame cannot replay',lambda:lab.ref(cc,sc,uncertain=pending,pending=pending),'IKCP_FRAME_PENDING_OR_REUSED')
                sc2=lab.scope('empty-how-fresh')
                ff2=lab.ref(cc,sc2,uncertain=pending,pending=pending)
                aa2=lab.adopt(cc,ff2,sc2)
                ck('later independently eligible pair survives',all(aa2['how']['selected'].values()))
                lab.report(cc,ff2,sc2)
            elif pending:
                reject('existing graphic fence remains',lambda:lab.ref(cc,lab.scope('empty-how-fresh')),'IKCP_CONTINUITY_BLOCKED')
    x,ss,cc=lab.fixture(phase='IDLE');sc=lab.scope('reserved-uncertainty');ff=lab.ref(cc,sc,uncertain=False,pending=False);aa=lab.adopt(cc,ff,sc)
    ck('real reservation',cc('reserve_publication',expected=ff['expected'],planSha256=aa['how_sha256'],targetScope=sc)['status']=='WHR_PUBLICATION_RESERVED')
    rr=lab.report(cc,ff,sc,outcome='UNAVAILABLE');ck('reserved effect remains fenced',rr['publication_reserved'] and cc('status')['transport_blocked'])
    x,ss,cc=lab.fixture(phase='IDLE');sc=lab.scope('empty-omission');ff=lab.ref(cc,sc,uncertain=False,pending=False)
    reject('eligible originals cannot be omitted',lambda:lab.adopt(cc,ff,sc,lab.choices(sc,())),'WHR_ELIGIBLE_PEER_OMITTED')
    x,ss,cc=lab.fixture(phase='IDLE');sc=lab.scope('empty-reserve',public_fetch_allowed=False);ff=lab.ref(cc,sc,uncertain=False,pending=False);aa=lab.adopt(cc,ff,sc,lab.choices(sc,()))
    reject('zero selection cannot reserve',lambda:cc('reserve_publication',expected=ff['expected'],planSha256=aa['how_sha256'],targetScope=sc),'WHR_PUBLICATION_FENCED')
    x,ss,cc=lab.fixture();sc=lab.scope('empty-stale',public_fetch_allowed=False);ff=lab.ref(cc,sc);lab.adopt(cc,ff,sc,lab.choices(sc,()));ss.update(phase='TERMINAL',pending=False);x.pending=None
    rr=lab.report(cc,ff,sc,outcome='UNAVAILABLE');ck('stale pending adoption remains fenced',rr['result']=='WHR_STALE_NOT_ATTESTED' and cc('status')['transport_blocked'])

    print(json.dumps(dict(mode='CANDIDATE',checks=lab.count,native_visibility='NOT_ATTESTED',node_children=0)))


def main():
    ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1]);ap.add_argument('--baseline',action='store_true');args=ap.parse_args()
    root=args.root.resolve()
    # Always isolate. Source-lock is a distribution artifact, not tracked.
    # Use an explicitly synthetic lock to exercise real pin checks without
    # pretending a candidate archive was produced by GitHub.
    import tempfile,shutil
    with tempfile.TemporaryDirectory(prefix='dpi1-fixture-') as tmp:
        dst=Path(tmp);m=load(root,'session-host-carrier');b=load(root,'host-brand-plan').brand
        setup=('project/ONESHELL_PRESENTATION.md','project/INSTALL_SESSION_CHAT.md')
        for name in m.FIELD_HOST_FILES|set(setup)|{'assets/branding/ikant-oneshell.png'}:
            path=dst/name;path.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(root/name,path)
        rows=[dict(path='assets/branding/'+name,sha=bs,sha256=hs) for name,bs,hs,_,_ in b.SPECS.values()]
        setup_rows=[dict(path=name,sha=blob((dst/name).read_bytes()),sha256=sha((dst/name).read_bytes())) for name in setup]
        (dst/'source-lock.json').write_text(json.dumps(dict(repository=b.REPOSITORY,head='a'*40,handoff_profile='OS2_SINGLE_OWNER',handoff_brand=rows[0],handoff_host=dict(profile='FIELD3_HOST_EXTENSION/3',components=[rows[1]]),handoff_setup=setup_rows)))
        run(dst,args.baseline)

if __name__=='__main__':main()
