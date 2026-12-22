#!/usr/bin/env python3
"""OS/3 post-handoff regression. Real isolated carrier, synthetic user input.
No network, no live user session, no independent native ChatGPT acceptance.
The CI caller supplies an independent received digest and exact checkout HEAD.
"""
import argparse, base64, hashlib, importlib.util, json, pathlib, tempfile
from html.parser import HTMLParser

ROOT=pathlib.Path(__file__).resolve().parents[1]

def load(root,name):
    p=root/'scripts'/(name+'.py')
    spec=importlib.util.spec_from_file_location(name,p)
    m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m


class ReferenceProbe(HTMLParser):
    """Standard-library received-archive DOM-source oracle, not pixels."""
    def __init__(self):
        super().__init__(convert_charrefs=True);self.frames=[];self.frame=None;self.section=None;self.header=False;self.a_depth=0
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs);void=tag in ('img','meta','link','br','hr','input','source','wbr','area','base','col','embed','param','track')
        if tag=='article':
            self.frame={'phase':attrs['data-phase'],'slots':[],'images':[],'A':''};self.frames.append(self.frame)
        if self.frame is None:return
        if tag=='header':self.header=True
        if tag=='section':self.section=attrs['data-slot'];self.frame['slots'].append(self.section)
        if tag=='img':self.frame['images'].append(('R0' if self.header else self.section,attrs.get('src'),attrs.get('alt')))
        if self.a_depth and not void:self.a_depth+=1
        elif 'data-original-a' in attrs:self.a_depth=1
    def handle_endtag(self,tag):
        if self.frame is None:return
        if self.a_depth:self.a_depth-=1
        if tag=='section':self.section=None
        if tag=='header':self.header=False
        if tag=='article':self.frame=None
    def handle_data(self,data):
        if self.frame is not None and self.a_depth:self.frame['A']+=data


def run(root, head, *, verified=None, work=None, reference_out=None):
    p=load(root,'host-brand-plan'); f=load(root,'oneshell-field-projection')
    assets={r:(root/'assets/branding'/v[0]).read_bytes() for r,v in p.brand.SPECS.items()}
    metadata={r:dict(repository=p.brand.REPOSITORY,path='assets/branding/'+v[0],blob=v[1],size=v[3],head=head) for r,v in p.brand.SPECS.items()}
    count=0; observed=[]; specimens={}
    def check(v):
        nonlocal count
        assert v
        count+=1
    def reject(fn,reason):
        try:fn()
        except ValueError as e:check(str(e)==reason)
        else:raise AssertionError('accepted '+reason)
    check(all(p.brand.checked(r,b) for r,b in assets.items()))
    if verified is not None:
        read=p.v3_handoff_assets(root,head=head,trusted_head=head)
        check(read=={'assets':assets,'metadata':metadata});check(verified['files']==36)
        reject(lambda:p.v3_handoff_assets(root,head=head,trusted_head='0'*40),'V3_PIN_INVALID')
        # Physical lesions in the freshly extracted synthetic test tree only.
        voice=root/'assets/branding/ikant-voice-avatar.png'; original=voice.read_bytes()
        try:
            voice.write_bytes(original+b'X')
            reject(lambda:p.v3_handoff_assets(root,head=head,trusted_head=head),'V3_ASSET_BYTES_INVALID')
        finally:voice.write_bytes(original)
        lock_path=root/'source-lock.json'; original_lock=lock_path.read_bytes()
        try:
            lock=json.loads(original_lock);lock['handoff_host']['components']=[r for r in lock['handoff_host']['components'] if r['path']!='assets/branding/ikant-voice-avatar.png']
            lock_path.write_text(json.dumps(lock))
            reject(lambda:p.v3_handoff_assets(root,head=head,trusted_head=head),'V3_ASSET_LOCK_INVALID')
        finally:lock_path.write_bytes(original_lock)
        check(p.v3_handoff_assets(root,head=head,trusted_head=head)==read)
    def prepare(phase,field=None,fresh=False,**kw):
        args=dict(head=head,trusted_head=head,phase=phase,frame_id='v3-'+phase,assets=assets,metadata=metadata,
            rights={'logo':True,'voice':True},surface='isolated-regression',configuration='fixture-v3',
            public_attempt_authorized=True,adapter_observed=False,public_fetch_allowed=True,field=field,
            expected_plan_sha256=field['plan_sha256'] if field else None,fresh_admission=fresh,
            owner_observation=field['brand_obligation']['owner_binding'] if fresh else None)
        return p.prepare_v3_frame(**dict(args,**kw))
    def fixture(phase):
        if phase in p._BRIDGE_NO_FIELD:return None
        a='Prima frase del campione.\n\nSeconda frase del campione.' if phase in ('ADMITTED','UNRESOLVED') else ''
        atoms=[dict(id='HOST.source_head',value=head)]
        if a:
            atoms += [dict(id='CORE.receipt.'+k,value=v) for k,v in dict(answer_sha256=hashlib.sha256(a.encode()).hexdigest(),turn=1,seq=1,request_sha256='1'*64,state_sha256='2'*64).items()]
        plan=dict(profile='FIELD/3',authority=0,order=list(p._RAW_SLOTS),frame_count=1,native_ui_attested=False,native_delivery='NOT_ATTESTED',atoms=atoms,phase=phase,A=a,assets={'logo':{'placement_required':True},'voice':{'placement_required':phase=='ADMITTED'}})
        field=dict(plan=plan,plan_sha256=f.canonical_hash(plan),status='LOCAL_PLAN_COMPILED',source_head=head,new_turn=False)
        field['brand_obligation']=f.brand_obligation(field);return field
    def slots(field=None):
        return dict(ESITO='PASS_SCOPED' if field and field['plan']['phase']=='ADMITTED' else 'NOT_RUN | HOST_ONLY | METHOD_ONLY',
          A=field['plan']['A'] if field else '',B='Campione di prova, non dialogo reale.',PROVA='Origine: laboratorio isolato.',EDGE='Visibilita ChatGPT NOT_ATTESTED.',NEXT='Nessun effetto.')
    def capture(recipe,src):return {**{k:recipe[k] for k in ('packet_sha256','frame_id','head','surface','configuration')},'source':src}
    def exercise(phase,field=None,fresh=False,actual=False,actual_slots=None):
        v=prepare(phase,field,fresh);prepared=v['prepared'];s=dict(actual_slots) if actual_slots is not None else slots(field)
        check(v['route_assurance']=='UNQUALIFIED_PUBLIC_REFERENCE_ATTEMPT');check(v['native_visibility']=='NOT_ATTESTED')
        if phase.startswith('H0'):s['PROVA']='[ZIP](https://github.com/example/actions/runs/1/artifacts/2)'
        recipe=p.raw_frame_source(prepared,s);src=recipe['source'];roles=['logo','voice'] if fresh else ['logo']
        check(recipe['selected_roles']==roles)
        emitted=[];report=p.v3_author_frame(v,s,lambda source:(emitted.append(source) or True))
        check(emitted==[src]);check(report['status']=='AUTHOR_CALL_RETURNED_NO_CAPTURE');check(report['capture']=='AUTHOR_SOURCE_NOT_OBSERVED');check(report['native_visibility']=='NOT_ATTESTED');check(report['missing_roles']==[]);check(report['authority']==0 and report['new_turn'] is False)
        check(p.audit_raw_capture(prepared,s)['status']=='AUTHOR_SOURCE_NOT_OBSERVED')
        check(p.audit_raw_capture(prepared,s,capture(recipe,emitted[0]))['status']=='MATCHED_CAPTURE_SOURCE_ONLY')
        for role in roles:
            row=next(r for r in prepared['packet']['roles'] if r['role']==role)
            uri=row['selection']['uri'];ref='!['+('OneShell' if role=='logo' else 'iKant')+']('+uri+')'
            check(src.count(ref)==1);check(src.index(ref)<src.index('**ESITO**') if role=='logo' else src.index('**ESITO**')<src.index(ref)<src.index(s['A'])<src.index('**B**'))
            for broken in (src.replace(ref,''),src.replace(ref,'[link]('+uri+')'),src.replace(ref,ref+ref),src.replace(ref,'')+'\n'+ref,src.replace(uri,uri.replace(head,'0'*40))):
                check(not p.audit_raw_capture(prepared,s,capture(recipe,broken))['matched'])
        if not fresh:check('ikant-voice-avatar.png' not in src)
        if fresh:check(s['A'] in src);check(not p.audit_raw_capture(prepared,s,capture(recipe,src.replace(s['A'],s['A']+'!')))['matched'])
        if phase.startswith('H0'):check(src.count(s['PROVA'])==1)
        once=[];report=p.v3_author_frame(v,s,lambda source:(once.append(source) or False));check(len(once)==1 and report['disposition']=='RECONCILE_NO_RETRY')
        if actual:observed.append(phase)
        specimens[phase]={'slots':s,'source':src,'roles':roles,'head':head}
    for phase in ('H0_INITIAL','H0_REFRESH','H1_BLOCKED','H2_CONSENT','READY','HOST_ONLY','NO_NEW_A','ADMITTED'):
        exercise(phase,fixture(phase),phase=='ADMITTED')
    # pre-ZIP metadata-only is permitted only with exact source and explicit scope.
    v=prepare('H0_INITIAL',assets={});check(p.raw_frame_source(v['prepared'],slots())['selected_roles']==['logo'])
    base=prepare('HOST_ONLY');check(base['route_assurance']=='UNQUALIFIED_PUBLIC_REFERENCE_ATTEMPT')
    check(prepare('HOST_ONLY',adapter_observed=True)['route_assurance']=='OBSERVED_ADAPTER_CANDIDATE')
    for kw in (dict(rights={}),dict(public_fetch_allowed=False),dict(public_attempt_authorized=False),dict(denied=['all']),dict(denied=['pinned_public_url']),dict(metadata={}),dict(assets={'logo':b'corrupt'}),dict(observations=[dict(role='logo',head=head,sha256=p.brand.SPECS['logo'][2],surface='isolated-regression',configuration='fixture-v3',adapter='raw-markdown',frame='older',outcome='MISSING')])):
        v=prepare('HOST_ONLY',**kw);report=p.v3_author_frame(v,slots(),lambda _:True);check(report['missing_roles']==['logo']);check(report['native_visibility']=='NOT_ATTESTED')
    reject(lambda:prepare('HOST_ONLY',capabilities=['local_file']),'V3_POLICY_OVERRIDE')
    reject(lambda:prepare('HOST_ONLY',adapter_observed=1),'V3_BOOLEAN_INVALID')
    v=prepare('HOST_ONLY',uncertain=True);never=[];reject(lambda:p.v3_author_frame(v,slots(),lambda src:never.append(src)),'RAW_RECONCILE_FIRST');check(not never)
    v=prepare('ADMITTED',fixture('ADMITTED'),False);reject(lambda:p.raw_frame_source(v['prepared'],slots(fixture('ADMITTED'))),'RAW_FRESH_A_REQUIRED')
    # Actual fresh synthetic user turn, after ZIP verification, on one isolated carrier.
    if verified is not None:
        c=load(root,'session-host-carrier'); extension=c.load_field_compiler(root,verified,head)
        carrier=c.Carrier(work/'carrier',root,head,'v3-regression',lock_path=root/'source-lock.json',env={},field_extension=extension)
        try:
            boot=carrier.next(15);check(boot is not None and carrier.boot)
            carrier.diary('status');check(carrier.next(15) is not None)
            h2=carrier.field_plan();check(h2['plan']['phase']=='H2_CONSENT');exercise('H2_CONSENT',h2,actual=True)
            snap=carrier.projection_status();kw=dict(expected_head=head,expected_blob=snap['carrier_blob'],expected_sha=snap['carrier_sha256'],root=root)
            reference_frames=[f.field3_frame(f.empty_frame('H2_CONSENT','Scelta esplicita sul diario necessaria.',snapshot=snap,metadata={'operator_approved':carrier.diary_enable_eligible,'diary_status':carrier.diary_status_observed},**kw),snap)]
            carrier.opt_out();check(carrier.next(15) is not None);check(carrier.diary_mode=='OPTED_OUT')
            ready=carrier.field_plan();check(ready['plan']['phase']=='READY');exercise('READY',ready,actual=True)
            o=carrier.projection_status();reference_frames.append(f.field3_frame(f.empty_frame('READY','Bootstrap e disposizione diario osservati.',snapshot=o,metadata=carrier.field_boot,**kw),o));pin={k:o[k] for k in ('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')}
            carrier.turn('Chi sei?','v3-turn-1',pin)
            event=carrier.next(15);check(event is not None)
            if event.get('schema')=='ikant-edu-host-language-request/1' or event.get('event')=='host_language_request' or carrier.phase=='AWAITING_HOST':
                carrier.complete('Sono un sistema software di prova.\n\nLa mia risposta e un campione controllato.');event=carrier.next(15);check(event is not None)
            check(event.get('new_turn') is True);check(event['owner_receipt']['turn']==1)
            diary=carrier.next(15);check(diary is not None and diary.get('status')=='DOCUMENT_NOT_CREATED' and diary.get('reason')=='DIARY_EXPLICIT_OPT_OUT')
            admitted=carrier.field_plan();check(admitted['plan']['phase']=='ADMITTED');check(admitted['plan']['A']==event['oneshell']['slots']['A'])
            exercise('ADMITTED',admitted,True,actual=True,actual_slots=event['oneshell']['slots'])
            o2=carrier.projection_status();check(o2['child_pid']==o['child_pid'] and o2['epoch']==o['epoch'] and not o2['pending']);check(o2['last_terminal']['owner_observed']['turn']==1)
            reference_frames.append(f.field3_frame(f.admitted_frame(event,diary,o2,**kw),o2))
            reference=f.reference_html(reference_frames,root=root)
            parsed=ReferenceProbe();parsed.feed(reference);parsed.close()
            check(len(parsed.frames)==len(reference_frames)==3)
            for actual,expected in zip(parsed.frames,reference_frames):
                check(actual['phase']==expected['phase']);check(actual['slots']==list(p._RAW_SLOTS));check(actual['A']==expected['A'])
                roles=['logo','voice'] if expected['phase']=='ADMITTED' else ['logo']
                check([x[0] for x in actual['images']]==(['R0','A'] if len(roles)==2 else ['R0']))
                for role,(_,uri,alt) in zip(roles,actual['images']):
                    prefix='data:image/png;base64,';check(bool(alt) and uri.startswith(prefix));check(p.brand.checked(role,base64.b64decode(uri[len(prefix):],validate=True)))
            if reference_out:pathlib.Path(reference_out).write_text(reference,encoding='utf-8')
        finally:carrier.close()
    return dict(assertions=count,received_archive=verified is not None,actual_carrier_phases=observed,native_chatgpt='NOT_ATTESTED'), specimens


def main():
    a=argparse.ArgumentParser();a.add_argument('--received-archive');a.add_argument('--received-head');a.add_argument('--received-digest');a.add_argument('--specimen-out');a.add_argument('--reference-out');args=a.parse_args()
    if args.received_archive:
        if not args.received_head or not args.received_digest:raise ValueError('INDEPENDENT_PIN_REQUIRED')
        with tempfile.TemporaryDirectory(prefix='os3-') as tmp:
            work=pathlib.Path(tmp);dest=work/'source';v=load(ROOT,'verify-session-handoff')
            verified=v.verify_and_extract(args.received_archive,args.received_head,args.received_digest,dest)
            result,specimens=run(dest,args.received_head,verified=verified,work=work,reference_out=args.reference_out)
    else:
        result,specimens=run(ROOT,'1'*40)
    if args.specimen_out:pathlib.Path(args.specimen_out).write_text(json.dumps(specimens,ensure_ascii=False,indent=2))
    print(json.dumps(result))

if __name__=='__main__':main()
