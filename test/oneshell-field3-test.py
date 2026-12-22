"""Package-only FIELD/3 adoption and counterexamples, all inputs synthetic.
The fixture producer supplies an independent expected archive digest for the
local test; no GitHub signature, real user consent or native UI is attested.
"""
import argparse
import copy
import hashlib
import importlib.util
import json
import os
import pathlib
import signal
import socket
import stat
import subprocess as sp
import sys
import tempfile
import time
import types
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
KEYS = ['ESITO','A','B','PROVA','EDGE','NEXT']
CARRIER = 'scripts/session-host-carrier.py'
COMPILER = 'scripts/oneshell-field-projection.py'
AVATAR = 'assets/branding/ikant-voice-avatar.png'
HOST_HELPERS = {'scripts/host-brand-transport.py', 'scripts/host-continuity.py', 'scripts/host-diary-attachment.mjs', 'scripts/host-brand-plan.py', 'scripts/oneshell-consumer.py', 'scripts/oneshell-last-mile.py'}
HOST_FILES = {CARRIER,COMPILER,AVATAR} | HOST_HELPERS
HOST_COUNT = 27 + len(HOST_FILES)
PIN_KEYS = ('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')
OWNER = 'project/ONESHELL_PRESENTATION.md'
Q = 'Pianifica una verifica con checkpoint e rischi.'
A = 'Definisci il perimetro, esegui il controllo e registra il risultato.'


def run(root, *args):
    return sp.run(args,cwd=root,capture_output=True,text=True,timeout=30)


def git(root,*args):
    return sp.check_output(['git',*args],cwd=root,text=True).strip()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def blob(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()


def packed(path,rows):
    with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as z:
        for k,v in sorted(rows.items()):z.writestr(k,v)
    return sha(path.read_bytes())


def load_code(path,name,raw=None):
    m=types.ModuleType(name);m.__file__=str(path)
    exec(compile(path.read_bytes() if raw is None else raw,str(path),'exec'),m.__dict__)
    return m


def reject(fn):
    try:fn()
    except (ValueError,RuntimeError):return
    raise AssertionError('unsafe control accepted')


def package(root,tmp,check):
    head=git(root,'rev-parse','HEAD');sizes={};rows=None;receipt=None
    for flag,count in [('--stage',27),('--stage-field',HOST_COUNT)]:
        name=flag[2:];dest=tmp/name;r=run(root,'node','scripts/build-session-handoff.mjs',flag,str(dest))
        check(name+' stage',r.returncode==0 and json.loads(r.stdout)['files']==count)
        payload={x.relative_to(dest).as_posix():x.read_bytes() for x in dest.rglob('*') if x.is_file()}
        p=tmp/(name+'.zip');digest=packed(p,payload);sizes[name]={'files':len(payload),'archive_bytes':p.stat().st_size,'transfers':1}
        out=tmp/(name+'-verified');r=run(root,sys.executable,'-I','scripts/verify-session-handoff.py',str(p),head,digest,str(out))
        check(name+' Stage0',r.returncode==0 and json.loads(r.stdout)['files']==count)
        check(name+' exact bytes',all((out/k).read_bytes()==v for k,v in payload.items()))
        check(name+' private modes',all(stat.S_IMODE((out/k).stat().st_mode)==0o600 for k in payload))
        if count==HOST_COUNT:rows=payload;receipt=json.loads(r.stdout);verified=out;archive=p;archive_digest=digest
        else:check('legacy profile retained','handoff_host' not in json.loads(payload['source-lock.json']))
    check('extension receipt exact set',{x['path'] for x in receipt['handoff_host']['components']}==HOST_FILES and receipt['handoff_host']['profile']=='FIELD3_HOST_EXTENSION/3')
    check('owner binding',receipt['presentation_binding']['sha']==git(root,'rev-parse','HEAD:'+OWNER))
    for name,change in [
        ('missing helper',lambda d:d.pop(CARRIER)),('altered compiler',lambda d:d.__setitem__(COMPILER,b'invalid')),
        ('altered avatar',lambda d:d.__setitem__(AVATAR,b'invalid')),
        ('undeclared extension',lambda d:d.__setitem__('source-lock.json',json.dumps({k:v for k,v in json.loads(d['source-lock.json']).items() if k!='handoff_host'}).encode())),
        ('unexpected file',lambda d:d.__setitem__('scripts/other.py',b'invalid')),
        ('missing new helper',lambda d:d.pop('scripts/host-continuity.py')),
        ('corrupt new helper',lambda d:d.__setitem__('scripts/host-diary-attachment.mjs',b'invalid')),
        ('profile downgrade',lambda d:d.__setitem__('source-lock.json',json.dumps(dict(json.loads(d['source-lock.json']),handoff_host=dict(json.loads(d['source-lock.json'])['handoff_host'],profile='FIELD3_HOST_EXTENSION/1'))).encode()))]:
        d=rows.copy();change(d);p=tmp/(name+'.zip');digest=packed(p,d);out=tmp/(name+'-out')
        r=run(root,sys.executable,'-I','scripts/verify-session-handoff.py',str(p),head,digest,str(out));check(name,r.returncode!=0 and not out.exists())
    out=tmp/'wrong-digest';r=run(root,sys.executable,'-I','scripts/verify-session-handoff.py',str(archive),head,'0'*64,str(out));check('digest mismatch pre-extraction',r.returncode!=0 and not out.exists())
    return head,verified,archive,archive_digest,receipt,rows,sizes


def brand_and_extension(tmp,head,verified,receipt,check):
    check('successor extension exact',receipt['handoff_host']['profile']=='FIELD3_HOST_EXTENSION/3' and {r['path'] for r in receipt['handoff_host']['components']}==HOST_FILES)
    def load(path,name):
        spec=importlib.util.spec_from_file_location(name,path);mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);return mod
    carrier=load(verified/CARRIER,'r43_carrier');helper=verified/'scripts/host-continuity.py';saved=helper.read_bytes()
    try:
        helper.write_bytes(saved+b'\n# mutation')
        try:carrier.load_field_compiler(verified,receipt,head);raise AssertionError('helper corruption accepted')
        except carrier.GuardError as e:check('post-extraction helper corruption',str(e)=='FIELD_COMPONENT_MISMATCH')
    finally:helper.write_bytes(saved)
    check('post-extraction helper restored',carrier.load_field_compiler(verified,receipt,head)[0] is not None)
    brand=load(verified/'scripts/host-brand-plan.py','r43_brand')
    out=tmp/'public-assets';out.mkdir()
    for role,(name,blob,digest,size,dim) in brand.brand.SPECS.items():
        data=(verified/'assets/branding'/name).read_bytes()
        meta=dict(repository='Luke883i/iKant-EDU',path='assets/branding/'+name,blob=blob,size=size,head=head)
        args=dict(head=head,trusted_head=head,admitted_a=True,local_bytes=data,metadata=meta,public_fetch_allowed=True)
        check(role+' native plan only',brand.plan(role,**args,capabilities=brand.ORDER)['method']=='NATIVE_BYTES')
        check(role+' verified file export',brand.plan(role,**args,capabilities=['local_file'])['method']=='LOCAL_FILE' and brand.brand.export_original(role,data,out).read_bytes()==data)
        uri=brand.plan(role,**args,capabilities=['html_data_uri'])
        import base64
        check(role+' embedded local HTML bytes',uri['method']=='HTML_DATA_URI' and base64.b64decode(uri['uri'].split(',',1)[1])==data and uri['native_visibility']=='NOT_ATTESTED')
        p=brand.plan(role,**args,capabilities=['pinned_public_url'])
        check(role+' metadata-only pinned reference',p['method']=='PINNED_PUBLIC_URL' and p['assurance']=='METADATA_ONLY_RENDERED_BYTES_UNVERIFIED' and p['native_visibility']=='NOT_ATTESTED')
        check(role+' wrong public metadata denied',brand.plan(role,**dict(args,metadata=dict(meta,blob='0'*40)),capabilities=['pinned_public_url'])['method']=='OMIT')
        check(role+' global denial',brand.plan(role,**args,capabilities=brand.ORDER,denied=['all'])['method']=='OMIT')
        check(role+' corrupt supplied bytes denied',brand.plan(role,**dict(args,local_bytes=data+b'!'),capabilities=brand.ORDER)['reason']=='ASSET_BYTES_INVALID')
        reject(lambda:brand.plan(role,**dict(args,trusted_head='0'*40),capabilities=brand.ORDER))
        if importlib.util.find_spec('PIL') is not None:
            derived,witness=brand.brand.derived_34(role,data)
            check(role+' actual derived PNG',derived[:8]==b'\x89PNG\r\n\x1a\n' and witness['dimensions']==[34,34] and witness['native_visibility']=='NOT_ATTESTED')
    check('avatar requires original admitted A',brand.plan('voice',head=head,trusted_head=head,capabilities=brand.ORDER)['reason']=='NO_ADMITTED_A')
    for role in ('A','diary','state','receipt'):reject(lambda:brand.plan(role,head=head,trusted_head=head,capabilities=brand.ORDER))
    check('graphic fallback closed to private roles',True)

def journey(root,tmp,head,verified,archive,archive_digest,receipt,check):
    directory=tmp/'runner';port=directory/'port';
    env={k:os.environ[k] for k in ('PATH','HOME','LANG','LC_ALL','TZ') if k in os.environ}
    env['IKANT_DIARY_AUTO_ENABLED']='0'
    # Launch the actual packaged helper only after external Stage0; no checkout
    # inside the child cwd. No grants to diary, persistence, network or provider.
    proc=sp.Popen([sys.executable,'-I',str(verified/CARRIER),'--directory',str(directory),'--archive',str(archive),'--expected-archive-sha256',archive_digest,'--head',head,'--session','field3-synthetic'],cwd=verified,env=env,stdout=sp.DEVNULL,stderr=sp.PIPE,start_new_session=True)
    def rpc(**x):
        with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as s:
            s.settimeout(4);s.connect(str(port));s.sendall((json.dumps(x)+'\n').encode())
            with s.makefile('rb') as f:return json.loads(f.readline())
    def receive():
        limit=time.monotonic()+12
        while time.monotonic()<limit:
            r=rpc(op='next');e=r.get('event')
            if e is not None:return e
            time.sleep(.02)
        raise AssertionError('no observed child event')
    def plan(mode='markdown_only'):
        return rpc(op='field_plan',capability=mode)
    frames=[];facts=[]
    try:
        end=time.monotonic()+10
        while not port.exists() and proc.poll() is None and time.monotonic()<end:time.sleep(.02)
        check('packaged carrier running',port.exists() and proc.poll() is None)
        boot=receive();check('observed bootstrap',boot.get('expected_head')==head and boot.get('status')=='PASS_SCOPED')
        h2=plan();check('H2 compiled without A or enable grant',h2.get('status')=='LOCAL_PLAN_COMPILED' and h2['plan']['phase']=='H2_CONSENT' and h2['plan']['A']=='' and [x['intent'] for x in h2['plan']['actions']]==['DIARY_OPT_OUT'] and h2['plan']['required_count']==h2['plan']['required_matched']==14)
        check('explicit status observation',rpc(op='status_diary')['status']=='CONTROL_ATTEMPTED' and receive()['reason']=='OPERATOR_PERMISSION_REQUIRED')
        blocked=plan()['plan'];check('H2 blocked reason retained',any('OPERATOR_PERMISSION_REQUIRED' in x for x in blocked['edge']) and [x['intent'] for x in blocked['actions']]==['DIARY_OPT_OUT'])
        check('H2 status/reason atoms', {x['id']:x['value'] for x in blocked['atoms']}['DIARY.reason']=='OPERATOR_PERMISSION_REQUIRED')
        check('explicit opt-out',rpc(op='opt_out')['status']=='CONTROL_ATTEMPTED' and receive()['event']=='diary_opted_out')
        ready=plan();check('READY compiled no new A',ready.get('status')=='LOCAL_PLAN_COMPILED' and ready['plan']['phase']=='READY' and ready['plan']['A']=='' and ready['plan']['required_count']==ready['plan']['required_matched']==12)
        initial=rpc(op='projection_status')['projection'];pin={k:initial[k] for k in PIN_KEYS}
        journal=directory/'journal.json';saved=journal.read_bytes()
        denied=dict(op='turn',text='Sei cosciente?',requestId='field3-1')
        check('missing pin denied',rpc(**denied)['status']=='BLOCKED_OR_UNCERTAIN' and journal.read_bytes()==saved)
        check('wrong epoch denied',rpc(**denied,expectedPin=dict(pin,epoch='0'*32))['status']=='BLOCKED_OR_UNCERTAIN' and journal.read_bytes()==saved)
        check('malformed pin denied',rpc(**denied,expectedPin=dict(pin,extra=True))['status']=='BLOCKED_OR_UNCERTAIN' and journal.read_bytes()==saved)
        damaged=json.loads(saved);damaged['epoch']='0'*32;journal.write_text(json.dumps(damaged));bad=journal.read_bytes()
        try:
            check('journal drift observed',rpc(op='projection_status')['projection']['journal_readback']=='MISMATCH_OR_FAILED')
            check('journal drift denies dispatch without rewrite',rpc(**denied,expectedPin=pin)['status']=='BLOCKED_OR_UNCERTAIN' and journal.read_bytes()==bad)
        finally:journal.write_bytes(saved)
        for i,q in enumerate(('Sei cosciente?',Q,'Verifica il fatto.'),1):
            rid='field3-'+str(i);check('dispatch '+str(i),rpc(op='turn',text=q,requestId=rid,expectedPin=pin)['status']=='DISPATCH_ATTEMPTED')
            event=receive()
            if event.get('event')=='host_language_request':
                before=rpc(op='projection_status')['projection']; waiting=plan(); wp=waiting['plan']; check('non-turn pending material',waiting['status']=='LOCAL_PLAN_COMPILED' and wp['phase']=='NO_NEW_A' and wp['A']=='' and not wp['actions'] and any('REQUEST_PENDING' in x for x in wp['edge']) and wp['next']=='Non inviare un nuovo turno; verificare la disposizione originale.' and rpc(op='projection_status')['projection']==before)
                check('relay completion '+str(i),rpc(op='complete',answer=A)['status']=='COMPLETION_ATTEMPTED');event=receive()
            diary=receive();snap=rpc(op='projection_status')['projection'];native=plan('native_readonly');inline=plan()
            check('actual owner and opt-out '+str(i),event['status']=='PASS_SCOPED' and event['owner_receipt']['turn']==i and diary['status']=='DOCUMENT_NOT_CREATED')
            check('compiled adoption '+str(i),native.get('status')=='LOCAL_PLAN_COMPILED' and inline.get('status')=='LOCAL_PLAN_COMPILED' and native['compiler']['sha']==git(root,'rev-parse','HEAD:'+COMPILER) and native['carrier_blob']==git(root,'rev-parse','HEAD:'+CARRIER))
            p=native['plan'];ip=inline['plan'];slots=event['oneshell']['slots'];
            check('original A/status/B '+str(i),p['A']==slots['A']==event['visual']['slots']['A'] and p['status']['literal']==slots['ESITO'] and p['originals']=={k:v for k,v in slots.items() if k!='A'})
            check('complete and equivalent '+str(i),p['required_count']==p['required_matched'] and p['atoms']==ip['atoms'] and p['edge']==ip['edge'] and p['next']==ip['next'] and p['mode']=='IN_FLOW' and ip['mode']=='INLINE' and p['order']==KEYS and p['frame_count']==1)
            check('native gap honest '+str(i),not p['native_ui_attested'] and p['native_delivery']=='NOT_ATTESTED' and all(x['native_visible']=='NOT_ATTESTED' and x['bytes_status']=='VERIFIED_LOCAL_BYTES' for x in p['assets'].values()) and any('R0_RENDER_BLOCKED_EXTERNAL' in x for x in p['edge']) and any('R2_AVATAR_BLOCKED' in x for x in p['edge']))
            check('terminal '+str(i),snap['phase']=='TERMINAL' and snap['pending'] is False and snap['journal_readback']=='MATCHED_LOCAL_READBACK')
            journal=(directory/'journal.json');j=json.loads(journal.read_text());check('private minimized journal '+str(i),stat.S_IMODE(directory.stat().st_mode)==0o700 and stat.S_IMODE(journal.stat().st_mode)==0o600 and j['pending'] is None and 'challenge' not in journal.read_text() and q not in journal.read_text() and A not in journal.read_text())
            check('read-only '+str(i),native['new_turn'] is False and native['reading_effect']=='NONE' and inline['publication']=='READ_ONLY_EXISTING_EVENT' and rpc(op='projection_status')['projection']==snap)
            check('forged caller event rejected '+str(i),rpc(op='field_plan',capability='markdown_only',owner=event)['status']=='BLOCKED_OR_UNCERTAIN')
            check('bad capability preserves original '+str(i),plan('invented')['status']=='FIELD_PROJECTION_BLOCKED' and plan()['plan']['A']==slots['A'])
            check('duplicate blocked '+str(i),rpc(op='turn',text=q,requestId=rid,expectedPin=pin)['status']=='BLOCKED_OR_UNCERTAIN')
            facts.append({'turn':i,'same_child':snap['child_pid'],'epoch':snap['epoch'],'phase':p['phase'],'required':p['required_count'],'matched':p['required_matched'],'plan_sha256':native['plan_sha256'],'atom_inventory_sha256':p['atom_inventory_sha256']})
            frames.append((event,diary,snap))
        check('three distinct consecutive turns one epoch',len({x['same_child'] for x in facts})==len({x['epoch'] for x in facts})==1 and [x['turn'] for x in facts]==[1,2,3])
        # Export no session/PID/epoch identifiers or event bodies.
        for x in facts:del x['same_child'];del x['epoch']
        return frames,facts
    finally:
        if proc.poll() is None:os.killpg(proc.pid,signal.SIGTERM)
        proc.wait(timeout=10)
        proc.stderr.close()


def projection(root,verified,frames,receipt,check):
    m=load_code(verified/COMPILER,'compiler'); matrix=m.load_matrix(verified);o,d,s=frames[1]
    kwargs={'expected_head':s['source_head'],'expected_blob':s['carrier_blob'],'expected_sha':s['carrier_sha256'],'root':verified}
    f=m.field3_frame(m.admitted_frame(o,d,s,**kwargs),s)
    base=m.field3_projection(f,matrix);check('strict projection positive',base['plan']['A']==A)
    strict=m.field3_plan(f,matrix)
    check('strict plan independently preserved',strict=={k:v for k,v in base.items() if k!='brand_obligation'})
    check('integrated brand binding exact',base['brand_obligation']==m.brand_obligation(strict))
    for key in ('turn','seq','request_sha256','state_sha256'):
        bad=copy.deepcopy(strict);bad['plan']['atoms']=[a for a in bad['plan']['atoms'] if a['id']!='CORE.receipt.'+key];bad['plan_sha256']=m.canonical_hash(bad['plan'])
        reject(lambda:m.brand_obligation(bad));check('typed binding missing '+key,True)
    check('supplied authored match not native',m.compare_authored(base,base['plan'])=={'status':'MATCHED_SUPPLIED_PAYLOAD_ONLY','native_ui_attested':False,'reading_effect':'NONE'})
    def changed(path,value=None,remove=False):
        t=copy.deepcopy(f);cur=t
        for k in path[:-1]:cur=cur[k]
        if remove:cur.pop(path[-1])
        else:cur[path[-1]]=value
        return t
    cases={
      'missing_required':changed(['domains','CORE','receipt','request_sha256'],remove=True),
      'false_summary':changed(['summaries',1],['Carrier','Falso successo']),
      'false_closure':changed(['domains','HOST','pending'],True),
      'wrong_profile':changed(['domains','DISPLAY','matrix'],'FIELD/1'),
      'wrong_optional_source':changed(['domains','CORE','receipt','source_git_head'],'f'*40),
      'missing_r0':changed(['edge'],[x for x in f['edge'] if 'R0_RENDER_BLOCKED_EXTERNAL' not in x]),
      'missing_r2':changed(['edge'],[x for x in f['edge'] if 'R2_AVATAR_BLOCKED' not in x]),
      'unsafe_next':changed(['next'],'Invia un altro turno.')}
    for key,v in cases.items():
        reject(lambda:m.field3_plan(v,matrix));reject(lambda:m.field3_projection(v,matrix));check(key,True)
    # A deliberately adverse, synthetic projection of an actual owner event:
    # all material limits survive, even when there are more than three.
    adverse=copy.deepcopy(s);adverse.update(pending=True,child_alive=False,failed=True,reconciling=True,diary_control_pending=True,delivery_gap=True)
    af=m.field3_frame(m.admitted_frame(o,d,adverse,**kwargs),adverse);ap=m.field3_projection(af,matrix)['plan']
    check('adverse facts all retained',ap['A']==A and ap['phase']=='UNRESOLVED' and all(any(k in x for x in ap['edge']) for k in ('CARRIER_CLOSURE_UNKNOWN','PROCESS_NOT_LIVE','CARRIER_FAILED','RECONCILIATION_PENDING','DIARY_CONTROL_PENDING','DELIVERY_GAP','R0_RENDER_BLOCKED_EXTERNAL','R2_AVATAR_BLOCKED')))
    altered=copy.deepcopy(base['plan']);altered['atoms'].pop();check('authored omission rejected',m.compare_authored(base,altered)['status']=='AUTHORED_PAYLOAD_MISMATCH')
    # Physical source lesions, on copies only. Each targeted oracle must pass
    # before lesion and after restoration; syntax errors are not kills.
    raw=(verified/COMPILER).read_text();mutations=[]
    edits=[
      ('M15_REQUIRED','missing_required',"and required<=set(fields)",''),
      ('M17_SUMMARY','false_summary',"need(frame['summaries']==expected,'FIELD3_SUMMARY_CONTRADICTION')","pass"),
      ('M10_CLOSURE','false_closure',"host['pending'] is False","True"),
      ('M23_R0','missing_r0',"need(any('R0_RENDER_BLOCKED_EXTERNAL' in x for x in plan['edge']),'FIELD3_R0_GAP_MISSING')","pass"),
      ('M24_R2','missing_r2',"markers=['R2_AVATAR_BLOCKED']","markers=[]"),
      ('M18_NEXT','unsafe_next',"need(plan['next']==expected_next,'FIELD3_UNSAFE_NEXT')","pass"),
      ('M16_SOURCE','wrong_optional_source',"receipt.get('source_git_head',host['source_head'])==host['source_head']","True"),
      ('PROFILE_DRIFT','wrong_profile',"fields['DISPLAY.matrix']=='FIELD/3'","True")]
    for tag,case,old,new in edits:
        # Isolate the original semantic oracle from the independent later binding.
        # Both layers reject the original negative; the lesion must expose the
        # defect in its own stage, not be masked by a downstream guard.
        prefix,body=raw.split('def field3_plan(',1);assert old in body,(tag,old)
        mutant=load_code(verified/COMPILER,tag,(prefix+'def field3_plan('+body.replace(old,new,1)).encode())
        assert mutant.field3_plan(f,matrix)==strict,'broken positive mutant '+tag
        try:reject(lambda:mutant.field3_plan(cases[case],matrix))
        except AssertionError:mutations.append({'id':tag,'oracle':case,'status':'KILLED'})
        else:raise AssertionError('SURVIVING_MUTANT '+tag)
        reject(lambda:m.field3_plan(cases[case],matrix));reject(lambda:m.field3_projection(cases[case],matrix))
    eq=load_code(verified/COMPILER,'equivalent',(raw.replace("required=set(spec['required'][frame['phase']])","required=set(list(spec['required'][frame['phase']]))",1)).encode())
    check('equivalent preserved',eq.field3_projection(f,matrix)==base)
    # Re-open baseline bytes; all negative controls and positive rechecked.
    restored=load_code(verified/COMPILER,'restored');assert restored.field3_projection(f,matrix)==base
    for v in cases.values():
        reject(lambda:restored.field3_plan(v,matrix));reject(lambda:restored.field3_projection(v,matrix))
    check('restored positives and negatives',True)
    return mutations


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--checkout',default=str(ROOT));parser.add_argument('--report');parser.add_argument('--received-archive');parser.add_argument('--received-digest');args=parser.parse_args();root=pathlib.Path(args.checkout).resolve();checks=[]
    def check(name,condition):assert condition,name;checks.append(name)
    with tempfile.TemporaryDirectory(prefix='field3-test-') as name:
        tmp=pathlib.Path(name)
        if args.received_archive:
            head=git(root,'rev-parse','HEAD');archive=pathlib.Path(args.received_archive).resolve();digest=args.received_digest;verified=tmp/'received-verified'
            r=run(root,sys.executable,'-I','scripts/verify-session-handoff.py',str(archive),head,digest,str(verified))
            check('received Stage0',r.returncode==0 and json.loads(r.stdout)['files']==HOST_COUNT);receipt=json.loads(r.stdout)
            # The voting caller also compares all received files to exact Git bytes.
            sizes={'received':{'files':HOST_COUNT,'archive_bytes':archive.stat().st_size,'transfers':1}}
        else:head,verified,archive,digest,receipt,rows,sizes=package(root,tmp,check)
        brand_and_extension(tmp,head,verified,receipt,check)
        frames,facts=journey(root,tmp,head,verified,archive,digest,receipt,check)
        mutations=projection(root,verified,frames,receipt,check)
        result={'schema':'ikant-field3-local-receipt/1','head':head,'tree':git(root,'rev-parse','HEAD^{tree}'),'checks':checks,'sizes':sizes,'turns':facts,'physical_mutants':mutations,'equivalent_preserved':True,'native_chatgpt':'BLOCKED_EXTERNAL','scope':'ACTUAL_PACKAGE_ONLY_SYNTHETIC_NODE_CARRIER_COMPILER; NO REAL USER SESSION OR NATIVE WITNESS'}
        if args.report:pathlib.Path(args.report).write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
        print(json.dumps(result,ensure_ascii=False))

if __name__=='__main__':main()
