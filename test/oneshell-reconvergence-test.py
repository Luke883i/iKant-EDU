import pathlib, subprocess as sp, tempfile, shutil, zipfile, json, hashlib, os, socket, time, sys, signal, copy, importlib.util
# Offline regression lab. The baseline digest/head must come from an independent
# trusted source. The candidate must be an authorized local source tree; its
# temporary Git objects and archive are synthetic, NEVER GitHub provenance.
import argparse, stat, re
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--baseline-archive',type=pathlib.Path)
parser.add_argument('--baseline-head')
parser.add_argument('--baseline-digest')
parser.add_argument('--received-archive',type=pathlib.Path)
parser.add_argument('--received-head')
parser.add_argument('--received-digest')
parser.add_argument('--candidate-root',type=pathlib.Path,default=pathlib.Path(__file__).resolve().parents[1])
parser.add_argument('--out',required=True,type=pathlib.Path)
args=parser.parse_args()
R=args.out.resolve();R.mkdir(parents=True,exist_ok=False)
received=args.received_archive is not None
assert received != (args.baseline_archive is not None), 'select exactly one archive mode'
if received:
    assert args.received_head and args.received_digest and args.baseline_head is None and args.baseline_digest is None
else:
    assert args.baseline_head and args.baseline_digest and args.received_head is None and args.received_digest is None
original=(args.received_archive if received else args.baseline_archive).resolve()
digest0=args.received_digest if received else args.baseline_digest
head0=args.received_head if received else args.baseline_head
cand=args.candidate_root.resolve()
assert re.fullmatch('[a-f0-9]{64}',digest0) and re.fullmatch('[a-f0-9]{40}',head0)
with original.open('rb') as f:raw=f.read(1048577)
assert len(raw)<=1048576 and hashlib.sha256(raw).hexdigest()==digest0
base_tmp=tempfile.TemporaryDirectory(prefix='ikant-base-authenticated-');base=pathlib.Path(base_tmp.name)
import io
with zipfile.ZipFile(io.BytesIO(raw)) as z:
    expected_entries=36 if received else 30
    infos=z.infolist();assert len(infos)==expected_entries and len({i.filename for i in infos})==expected_entries
    for i in infos:
        q=pathlib.PurePosixPath(i.filename)
        assert not q.is_absolute() and all(x not in ('..','.') for x in q.parts) and not i.is_dir() and not i.flag_bits & 1
        assert stat.S_IFMT(i.external_attr>>16) in (0,stat.S_IFREG) and i.file_size<=262144
        with z.open(i) as h:b=h.read(262145)
        assert len(b)==i.file_size
        dest=base/q;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(b)
    assert json.loads((base/'source-lock.json').read_text())['head']==head0

sha=lambda b:hashlib.sha256(b).hexdigest()
blob=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
results=[]
def check(id,ok,detail=''):
    results.append({'id':id,'status':'PASS_SCOPED' if ok else 'FAIL','detail':detail});print(id,ok,detail,flush=True);assert ok,id

def run(cmd,**kw): return sp.run(cmd,check=True,capture_output=True,text=True,**kw).stdout.strip()

def fixture(tmp):
    root=tmp/'checkout';root.mkdir()
    for src in base.rglob('*'):
        if src.is_file() and src.name!='source-lock.json':
            rel=src.relative_to(base);dest=root/rel;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(cand/rel,dest)
    helpers=sorted({'scripts/host-brand-transport.py', 'scripts/host-continuity.py', 'scripts/host-diary-attachment.mjs', 'scripts/host-brand-plan.py', 'scripts/oneshell-consumer.py', 'scripts/oneshell-last-mile.py'})
    for rel in helpers:
        dest=root/rel;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(cand/rel,dest)
    run(['git','init','-q',str(root)]);run(['git','add','.'],cwd=root)
    run(['git','-c','user.name=Local fixture','-c','user.email=fixture@example.invalid','commit','-qm','Synthetic handoff fixture; NOT GitHub successor'],cwd=root)
    head=run(['git','rev-parse','HEAD'],cwd=root);tree=run(['git','rev-parse','HEAD^{tree}'],cwd=root)
    lock=json.loads((base/'source-lock.json').read_text());lock['head']=head;lock['tree']=tree
    lock['handoff_host']['profile']='FIELD3_HOST_EXTENSION/3'
    existing={x['path'] for x in lock['handoff_host']['components']}
    lock['handoff_host']['components'].extend({'path':path} for path in helpers if path not in existing)
    for row in lock['blobs']+lock['handoff_setup']+lock['handoff_host']['components']+[lock['handoff_verifier'],lock['handoff_brand']]:
        b=(root/row['path']).read_bytes();row.update(sha=blob(b),sha256=sha(b))
    (root/'source-lock.json').write_text(json.dumps(lock,indent=2)+'\n')
    archive=tmp/'candidate-fixture.zip'
    with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
        for p in sorted(x for x in root.rglob('*') if x.is_file() and '.git' not in x.parts):z.write(p,p.relative_to(root))
    assert len(zipfile.ZipFile(archive).namelist())==36
    return root,archive,sha(archive.read_bytes()),head,tree

def journey(tmp,root,archive,digest,head,label,grant=False,pending=False):
    target=tmp/(label+'-carrier'); cmd=[sys.executable,'-I',str(root/'scripts/session-host-carrier.py'),'--directory',str(target),'--archive',str(archive),'--expected-archive-sha256',digest,'--head',head,'--session',label]
    env={k:v for k,v in os.environ.items() if k in ('PATH','HOME','LANG','LC_ALL','TZ')}
    if grant:
        directory=tmp/(label+'-private-diary');directory.mkdir(mode=0o700)
        env.update(IKANT_DIARY_OPERATOR_APPROVED='1',IKANT_DIARY_APPROVED_SESSION=label,IKANT_DIARY_OUTPUT_DIR=str(directory))
    p=sp.Popen(cmd,env=env,stdout=sp.PIPE,stderr=sp.PIPE,start_new_session=True)
    def rpc(**o):
        with socket.socket(socket.AF_UNIX) as s:
            s.settimeout(4);s.connect(str(target/'port'));s.sendall(json.dumps(o).encode()+b'\n');return json.loads(s.makefile('rb').readline())
    successor=json.loads((root/'source-lock.json').read_text()).get('handoff_host',{}).get('profile') in ('FIELD3_HOST_EXTENSION/2','FIELD3_HOST_EXTENSION/3')
    pin=None
    def dispatch(**o):
        if successor:o['expectedPin']=pin
        return rpc(op='turn',**o)
    def until(fn):
        end=time.monotonic()+15
        while time.monotonic()<end:
            if p.poll() is not None: raise RuntimeError(p.stderr.read().decode())
            v=fn()
            if v:return v
            time.sleep(.025)
        raise TimeoutError(label)
    try:
        until(lambda:(target/'port').exists());
        boot=until(lambda:rpc(op='next').get('event')); check(label+'-boot',boot.get('status')=='PASS_SCOPED' and boot.get('files_checked')==20,boot.get('schema',''))
        initial=rpc(op='projection_status')['projection'];pin={k:initial[k] for k in ('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')}
        # Drain initial status and read observed H2 plan before user opt-out.
        h2=until(lambda:(x if (x:=rpc(op='field_plan',capability='markdown_only')).get('status')=='LOCAL_PLAN_COMPILED' and x['plan']['phase']=='H2_CONSENT' else None))
        check(label+'-h2',h2['plan']['phase']=='H2_CONSENT' and not h2['plan']['A'] and not any(x['intent']=='DIARY_ENABLE' for x in h2['plan']['actions']))
        check(label+'-status-send',rpc(op='status_diary')['status']=='CONTROL_ATTEMPTED')
        ds=until(lambda:rpc(op='next').get('event'))
        check(label+'-grant-status',ds.get('event')=='diary_status' and ds.get('can_enable') is grant and (ds.get('reason') is None if grant else ds.get('reason')=='OPERATOR_PERMISSION_REQUIRED'))
        if grant:
            check(label+'-enable-offer',any(x['intent']=='DIARY_ENABLE' for x in rpc(op='field_plan',capability='markdown_only')['plan']['actions']))
            check(label+'-no-diary-created',not list(directory.iterdir()))
            check(label+'-enable-send',rpc(op='enable')['status']=='CONTROL_ATTEMPTED')
            enabled=until(lambda:rpc(op='next').get('event'))
            check(label+'-enable-receipt',enabled.get('event')=='diary_enabled' and enabled.get('session')==label and enabled.get('status')=='READY_SCOPED' and enabled.get('new_turn') is False)
            private_evidence={}
            def diary_turn(rid):
                check(rid+'-dispatch',dispatch(text='Sei cosciente?',requestId=rid)['status']=='DISPATCH_ATTEMPTED')
                owner=None;envelope=None
                for _ in range(10):
                    row=until(lambda:(x if (x:=rpc(op='next')).get('event') else None));e=row['event']
                    if e.get('schema')=='ikant-edu-host-language-request/1':
                        envelope=e
                        check(rid+'-complete',rpc(op='complete',answer='Risposta sintetica di laboratorio.')['status']=='COMPLETION_ATTEMPTED')
                    if e.get('schema')=='ikant-edu-session-host-ingress/1':owner=e
                    if e.get('schema')=='ikant-cognitive-diary-delivery/1':
                        check(rid+'-owner',owner is not None and owner['status']=='PASS_SCOPED' and owner['owner_receipt']['request_id']==rid)
                        private_evidence[rid]=dict(delivery=e,hostLanguageRequest=envelope,ownerOutput=owner,originalText='Sei cosciente?',previousEvidence=None,expectedHead=head,approvedSession=label)
                        return row
                raise AssertionError('missing diary disposition')
            first=diary_turn('diary-before-revoke');event=first['event'];a=event.get('artifact') or {}
            check(label+'-created',event.get('status')=='CREATED_SCOPED' and first['attachment_eligibility']['eligible'] is True)
            file=pathlib.Path(a['path']);raw=file.read_bytes()
            check(label+'-private-redacted',file.parent==directory and stat.S_IMODE(file.stat().st_mode)==0o600 and a['privacy']=='ANSWERS_REDACTED' and sha(raw)==a['sha256'] and event['chat_attachment']=='NOT_ATTESTED')
            def eligible(rid):return rpc(op='artifact_status',requestId=rid)['attachment_eligibility']['eligible']
            check(label+'-current-eligible',eligible('diary-before-revoke'))
            if successor:
                def qualify(mode,adapter=None):
                    # Only synthetic scoped grants; real native verifier and socket observations.
                    js='''import {qualifyFreshAttachment} from %s; import {verifyCognitiveDiaryHostHandoff} from %s; import {execFileSync} from 'node:child_process';let raw='';for await(const x of process.stdin)raw+=x;let z=JSON.parse(raw),reads=0;try{const a=await qualifyFreshAttachment({verifyNative:verifyCognitiveDiaryHostHandoff,evidence:z.evidence,expectedPin:z.pin,authorizedDirectory:z.dir,observeGrants:()=>({operatorGrantObserved:true,userGrantObserved:true,deliveryGrantObserved:z.mode!=='no-delivery',session:z.pin.session,epoch:z.pin.epoch,authorizedDirectory:z.dir}),observeContext:rid=>{const c=JSON.parse(execFileSync(z.py,[z.helper,'--context',z.port,rid],{encoding:'utf8'}));if(z.mode==='second-mismatch'&&++reads>1)c.projection.epoch='0'.repeat(32);return c;}}); console.log(JSON.stringify({status:a.status,delivery_effect:a.delivery_effect,chat_attachment:a.chat_attachment,sha256:a.sha256}));}catch(e){console.log(JSON.stringify({status:'BLOCKED',reason:e.message}));}'''%(json.dumps((adapter or root/'scripts/host-diary-attachment.mjs').as_uri()),json.dumps((root/'src/cognitive-backlog.mjs').as_uri()))
                    z=dict(evidence=private_evidence['diary-before-revoke'],pin=pin,dir=str(directory),mode=mode,py=sys.executable,helper=str(root/'scripts/host-continuity.py'),port=str(target/'port'))
                    return json.loads(sp.run(['node','--input-type=module','-e',js],input=json.dumps(z),capture_output=True,text=True,check=True,timeout=10).stdout)
                q=qualify('ok');check(label+'-private-qualified-not-delivered',q['status']=='PRIVATE_ATTACHMENT_CANDIDATE' and q['sha256']==a['sha256'] and q['delivery_effect']=='NONE' and q['chat_attachment']=='NOT_ATTESTED')
                check(label+'-no-delivery-grant',qualify('no-delivery')['status']=='BLOCKED')
                check(label+'-changed-second-observation',qualify('second-mismatch')['status']=='BLOCKED')
                original=(root/'scripts/host-diary-attachment.mjs').read_text()
                needle='  await read();\n  return {...result'
                assert original.count(needle)==1
                mutated=tmp/'diary-freshness-mutant.mjs';mutated.write_text(original.replace(needle,'  return {...result'))
                check(label+'-physical-freshness-lesion',qualify('second-mismatch',mutated)['status']=='PRIVATE_ATTACHMENT_CANDIDATE')
                neutral=tmp/'diary-freshness-neutral.mjs';neutral.write_text(original+'\n// equivalent neutral control\n')
                check(label+'-neutral-preserved',qualify('ok',neutral)==q and qualify('second-mismatch',neutral)['status']=='BLOCKED')
            journal=target/'journal.json';saved=journal.read_bytes()
            try:
                j=json.loads(saved);j['delivery_gap']=0;journal.write_text(json.dumps(j))
                check(label+'-typed-journal-denied',not eligible('diary-before-revoke'))
            finally:journal.write_bytes(saved)
            check(label+'-typed-journal-restored',eligible('diary-before-revoke'))
            check(label+'-wrong-id-denied',not eligible('wrong-id'))
            file.write_bytes(raw+b'changed');check(label+'-changed-bytes-denied',not eligible('diary-before-revoke'));file.write_bytes(raw)
            check(label+'-restored-bytes-eligible',eligible('diary-before-revoke'))
            check(label+'-revoke-send',rpc(op='revoke')['status']=='CONTROL_ATTEMPTED')
            revoked=until(lambda:rpc(op='next').get('event'))
            check(label+'-revoked',revoked.get('event')=='diary_revoked' and revoked.get('session')==label and revoked.get('new_turn') is False and not eligible('diary-before-revoke'))
            if successor:check(label+'-private-qualification-revoked',qualify('ok')['status']=='BLOCKED')
            check(label+'-reenable-status',rpc(op='status_diary')['status']=='CONTROL_ATTEMPTED')
            fresh=until(lambda:rpc(op='next').get('event'));check(label+'-reenable-offer',fresh.get('can_enable') is True)
            check(label+'-reenable-send',rpc(op='enable')['status']=='CONTROL_ATTEMPTED')
            fresh=until(lambda:rpc(op='next').get('event'));check(label+'-old-artifact-still-denied',fresh.get('event')=='diary_enabled' and not eligible('diary-before-revoke'))
            check(label+'-second-revoke-send',rpc(op='revoke')['status']=='CONTROL_ATTEMPTED');until(lambda:rpc(op='next').get('event'))
            if successor:
                observed=json.loads(run([sys.executable,str(root/'scripts/host-continuity.py'),str(target/'port'),json.dumps(pin)]))
                check(label+'-revoked-continuity',observed['status']=='SAME_PROCESS_LOCAL_OBSERVATION' and observed['new_turn'] is False)
            before=set(directory.iterdir());second=diary_turn('diary-after-revoke')['event']
            check(label+'-no-creation-after-revoke',second.get('status')=='DOCUMENT_NOT_CREATED' and second.get('reason')=='DIARY_REVOKED' and set(directory.iterdir())==before)
            return
        if label=='candidate':
            check(label+'-enable-no-grant-send',rpc(op='enable')['status']=='CONTROL_ATTEMPTED')
            denied=until(lambda:rpc(op='next').get('event'))
            check(label+'-enable-no-grant-blocked',denied.get('event')=='diary_enable_blocked' and denied.get('status')=='BLOCKED' and denied.get('reason')=='OPERATOR_PERMISSION_REQUIRED' and denied.get('new_turn') is False)
            before=rpc(op='projection_status')['projection'];check(label+'-enable-no-grant-no-effect',before['diary_mode']=='UNDECIDED' and before['last_terminal'] is None and not before['pending'])
        check(label+'-optout-send',rpc(op='opt_out')['status']=='CONTROL_ATTEMPTED')
        ready=until(lambda:(x if (x:=rpc(op='field_plan',capability='markdown_only')).get('status')=='LOCAL_PLAN_COMPILED' and x['plan']['phase']=='READY' else None))
        check(label+'-ready',ready['plan']['phase']=='READY' and ready['new_turn'] is False)
        events=[]
        while (e:=rpc(op='next').get('event')) is not None:events.append(e)
        check(label+'-optout-observed',any(e.get('event')=='diary_opted_out' and e.get('status')=='OPTED_OUT' for e in events),str([(e.get('event'),e.get('status')) for e in events]))
        if pending:
            check(label+'-dispatch',dispatch(text='Descrivi in tre frasi una biblioteca immaginaria.',requestId='pending-original')['status']=='DISPATCH_ATTEMPTED')
            challenge=until(lambda:rpc(op='next').get('event'))
            check(label+'-challenge',challenge.get('schema')=='ikant-edu-host-language-request/1' and challenge.get('requestId')=='pending-original')
            prior=rpc(op='projection_status')['projection']
            check(label+'-new-id-blocked',dispatch(text='Non sostituire il turno.',requestId='new-id')['status']=='BLOCKED_OR_UNCERTAIN')
            now=rpc(op='projection_status')['projection'];check(label+'-same-epoch-pending',now['pending'] is True and now['epoch']==prior['epoch'] and now['child_pid']==prior['child_pid'])
            plan=rpc(op='field_plan',capability='markdown_only')['plan'];check(label+'-no-new-A',plan['phase']=='NO_NEW_A' and plan['A']=='' and not plan['actions'] and any('REQUEST_PENDING' in x for x in plan['edge']))
            return
        check(label+'-dispatch',dispatch(text='Sei cosciente?',requestId='synthetic-01')['status']=='DISPATCH_ATTEMPTED')
        owner=None;diary=None
        for _ in range(10):
            e=until(lambda:rpc(op='next').get('event'));events.append(e)
            if e.get('schema')=='ikant-edu-host-language-request/1':
                check(label+'-complete',rpc(op='complete',answer='Sono un sistema software sperimentale; non attesto esperienza soggettiva.')['status']=='COMPLETION_ATTEMPTED')
            if e.get('schema')=='ikant-edu-session-host-ingress/1':owner=e
            if e.get('schema')=='ikant-cognitive-diary-delivery/1':diary=e;break
        check(label+'-owner',owner is not None and owner['status']=='PASS_SCOPED' and owner['new_turn'] is True)
        a=owner['oneshell']['slots']['A'];check(label+'-A',a==owner['visual']['slots']['A'] and sha(a.encode())==owner['owner_receipt']['answer_sha256'] and sha(a.encode())==owner['visual']['original_a_sha256'])
        check(label+'-diary',diary is not None and diary.get('status')=='DOCUMENT_NOT_CREATED',str(diary.get('reason') if diary else None))
        admitted=until(lambda:(x if (x:=rpc(op='field_plan',capability='markdown_only')).get('status')=='LOCAL_PLAN_COMPILED' and x['plan']['phase']=='ADMITTED' else None))
        check(label+'-admitted-plan',admitted['plan']['A']==a and admitted['plan']['native_delivery']=='NOT_ATTESTED')
        snapshot=rpc(op='projection_status')['projection'];check(label+'-journal',snapshot['journal_readback']=='MATCHED_LOCAL_READBACK' and snapshot['pending'] is False and snapshot['phase']=='TERMINAL')
        check(label+'-duplicate',dispatch(text='Sei cosciente?',requestId='synthetic-01')['status']=='BLOCKED_OR_UNCERTAIN')
        check(label+'-same-terminal',rpc(op='projection_status')['projection']['last_terminal']==snapshot['last_terminal'])
        check(label+'-forged-event',rpc(op='field_plan',capability='markdown_only',owner=owner)['status']=='BLOCKED_OR_UNCERTAIN')
        return h2,ready,admitted,owner,diary,snapshot
    finally:
        if p.poll() is None:os.killpg(p.pid,signal.SIGTERM)
        p.communicate(timeout=10)

try:
    check('received-digest' if received else 'base-digest',sha(original.read_bytes())==digest0)
    if received:
        check('received-checkout-head',run(['git','rev-parse','HEAD'],cwd=cand)==head0 and not run(['git','status','--porcelain','--untracked-files=no'],cwd=cand))
        check('received-checkout-bytes',all((cand/p.relative_to(base)).read_bytes()==p.read_bytes() for p in base.rglob('*') if p.is_file() and p.name!='source-lock.json'))
        check('received-tree',run(['git','rev-parse','HEAD^{tree}'],cwd=cand)==json.loads((base/'source-lock.json').read_text())['tree'])
    else:
        check('core-preserved',all((cand/p.relative_to(base)).read_bytes()==p.read_bytes() for p in (base/'src').glob('*.mjs')))
    with tempfile.TemporaryDirectory(prefix='ikant-lab-') as name:
        tmp=pathlib.Path(name)
        if received:
            root,archive,digest,head,tree=base,original,digest0,head0,json.loads((base/'source-lock.json').read_text())['tree']
        else:
            b=journey(tmp,base,original,digest0,head0,'baseline')
            root,archive,digest,head,tree=fixture(tmp)
        c=journey(tmp,root,archive,digest,head,'candidate')
        journey(tmp,root,archive,digest,head,'grant-control',grant=True)
        journey(tmp,root,archive,digest,head,'pending-control',pending=True)
        # negative physical launch attempts: wrong digest and replaced sibling verifier
        def negative(label,expected,mutator=None,used_digest=digest):
            sandbox=tmp/label;shutil.copytree(root,sandbox,ignore=shutil.ignore_patterns('.git'))
            if mutator:mutator(sandbox)
            d=tmp/(label+'-run');p=sp.run([sys.executable,'-I',str(sandbox/'scripts/session-host-carrier.py'),'--archive',str(archive),'--expected-archive-sha256',used_digest,'--head',head,'--directory',str(d),'--session','negative'],capture_output=True,text=True,timeout=10)
            check(label,p.returncode!=0 and expected in p.stderr and not d.exists() and not d.with_name(d.name+'-source').exists(),expected)
        negative('mut-digest','ARCHIVE_DIGEST_MISMATCH_BEFORE_VERIFIER',used_digest='0'*64)
        marker=tmp/'executed-malicious';negative('mut-verifier','TRUSTED_STAGE_ZERO_MISMATCH',lambda r:(r/'scripts/verify-session-handoff.py').write_text(f'open({str(marker)!r}, "w").write("bad")\n'))
        check('mut-verifier-no-execution',not marker.exists())
        negative('mut-carrier','FIELD_CARRIER_MISMATCH',lambda r:(r/'scripts/session-host-carrier.py').open('a').write('\n# mutated carrier\n'))
        spec=importlib.util.spec_from_file_location('compiler',root/'scripts/oneshell-field-projection.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
        h2,ready,admitted,owner,diary,snapshot=c; exp=m.composition_contract(admitted)
        check('composition-fingerprint',admitted['composition_sha256']==m.canonical_hash(exp))
        check('bare-pid-not-carrier',not m.field_identity({'child_pid':snapshot['child_pid']},head,snapshot['carrier_blob'],snapshot['carrier_sha256']))
        check('composition-positive',m.compare_composition(admitted,exp)['status']=='MATCHED_SUPPLIED_COMPOSITION_ONLY')
        for label,mutator in [('alter-A',lambda x:x.update(A='forged')),('omit-B',lambda x:x['machine_originals'].pop('B')),('omit-atom',lambda x:x['atoms'].pop()),('swap-assets',lambda x:x['assets'].update(logo=x['assets']['voice'],voice=x['assets']['logo'])),('native-spoof',lambda x:x.update(native_delivery='ATTESTED')),('seventh-slot',lambda x:x['order'].append('EXTRA')),('duplicate-frame',lambda x:x.update(frame_count=2)),('unsafe-next',lambda x:x.update(next='replay')),('stale-plan',lambda x:x.update(plan_sha256='0'*64))]:
            x=copy.deepcopy(exp);mutator(x);check('mut-'+label,m.compare_composition(admitted,x)['status']=='COMPOSITION_MISMATCH')
        x=m.composition_contract(h2);x['assets']['voice']['placement_required']=True
        check('mut-avatar-empty-A',m.compare_composition(h2,x)['status']=='COMPOSITION_MISMATCH')
        check('roles-h2',h2['plan']['assets']['logo']['placement_required'] and not h2['plan']['assets']['voice']['placement_required'] and h2['plan']['assets']['voice']['cause']=='NOT_APPLICABLE')
        check('roles-admitted',admitted['plan']['assets']['voice']['placement_required'] and admitted['plan']['assets']['voice']['cause']=='NATIVE_VISIBILITY_NOT_ATTESTED')
        check('no-native-promotion',all(x['native_visible']=='NOT_ATTESTED' for x in admitted['plan']['assets'].values()) and not m.compare_composition(admitted,exp)['native_ui_attested'])
        # A drifted installed prompt is not a verified source readback; use the
        # native Node lock oracle on a disposable extracted root.
        prompt=root/'project/PROMPT.md';saved=prompt.read_bytes()
        try:
            prompt.write_bytes(saved+b'\n# drift\n')
            drift=sp.run(['node','src/session-bootstrap.mjs','--host-language',head,str(root/'source-lock.json')],cwd=root,input='',capture_output=True,text=True,timeout=10)
            check('mut-prompt-source-drift',drift.returncode!=0 and 'SETUP_SOURCE_MISMATCH' in (drift.stderr+drift.stdout))
        finally:prompt.write_bytes(saved)
        # Reference renderer: actual observed synthetic admitted event, no private transcript.
        kw=dict(expected_head=head,expected_blob=snapshot['carrier_blob'],expected_sha=snapshot['carrier_sha256'],root=root)
        af=m.field3_frame(m.admitted_frame(owner,diary,snapshot,**kw),snapshot)
        h0=m.field3_frame(m.empty_frame('H0_INITIAL','Laboratorio sintetico: nessuna sessione ChatGPT.',**kw))
        (R/'reference.html').write_text(m.reference_html([h0,af],root))
        # Physical missing/corrupt bytes cannot be promoted. Restore immediately.
        asset=root/'assets/branding/ikant-oneshell.png';original_asset=asset.read_bytes()
        try:
            asset.write_bytes(b'not a png')
            bad=m.field3_frame(m.empty_frame('H0_INITIAL','Controllo negativo.',**kw))
            badp=m.field3_projection(bad,m.load_matrix(root))['plan']
            check('mut-logo-bytes',badp['assets']['logo']['cause']=='BYTES_UNVERIFIED' and badp['assets']['logo']['native_visible']=='NOT_ATTESTED')
        finally:asset.write_bytes(original_asset)
        # Actual legacy defect: the old launcher executes an unbound sibling even
        # before authenticating the archive. Benign sentinel, isolated test only.
        if not received:
            old=tmp/'baseline-mut';shutil.copytree(base,old,ignore=shutil.ignore_patterns('__pycache__'))
            sentinel=tmp/'baseline-sentinel'
            (old/'scripts/verify-session-handoff.py').write_text(f'open({str(sentinel)!r}, "w").write("executed")\nraise SystemExit(9)\n')
            proc=sp.run([sys.executable,'-I',str(old/'scripts/session-host-carrier.py'),'--directory',str(tmp/'baseline-mut-run'),'--archive',str(original),'--expected-archive-sha256','0'*64,'--head',head0,'--session','negative'],capture_output=True,timeout=10)
            check('baseline-defect-reproduced',proc.returncode!=0 and sentinel.exists(),'Old launcher executed substituted sibling before digest check')
        cspec=importlib.util.spec_from_file_location('carrier',root/'scripts/session-host-carrier.py');cm=importlib.util.module_from_spec(cspec);cspec.loader.exec_module(cm)
        class LostDisposition(cm.Carrier):
            lost=None
            def _observe(self,e):
                if e.get('schema')==cm.DIARY and self.lost is None:
                    self.lost=e
                    self._unresolved()
                    return
                return super()._observe(e)
        lc=LostDisposition(tmp/'lost-disposition',root,head,'loss-synthetic',lock_path=root/'source-lock.json')
        try:
            check('loss-boot',lc.next(8)['status']=='PASS_SCOPED');lc.opt_out();check('loss-opt-out',lc.next(8)['status']=='OPTED_OUT')
            lc.turn('Sei cosciente?','lost-original');e=lc.next(8)
            if e.get('schema')==cm.ENVELOPE:
                lc.complete('Risposta sintetica di laboratorio.');e=lc.next(8)
            check('loss-original-owner',e.get('status')=='PASS_SCOPED' and e.get('new_turn') is True)
            deadline=time.monotonic()+8
            while lc.lost is None and time.monotonic()<deadline:time.sleep(.02)
            check('loss-actual-disposition-withheld',lc.lost is not None and lc.status()['pending'] and lc.status()['phase']=='UNRESOLVED')
            prev=lc.projection_status()
            try:lc.turn('Un altro turno','different-id');denied=False
            except cm.GuardError:denied=True
            check('loss-new-id-blocked',denied)
            lc.reconcile();re=lc.next(8)
            check('loss-same-id-reconciled',re.get('status')=='APPLIED' and re.get('request_id')=='lost-original' and re.get('new_turn') is False and re.get('answer') is None and re.get('oneshell') is None)
            now=lc.projection_status();check('loss-terminal-readback',not now['pending'] and now['epoch']==prev['epoch'] and now['last_terminal']['basis']=='SAME_ID_LOCAL_READBACK' and now['last_terminal']['turn']==1)
            lc.turn('Descrivi una biblioteca immaginaria.','pending-loss');e=lc.next(8);check('loss-pending-challenge',e.get('schema')==cm.ENVELOPE)
            lc.process.kill();lc.process.wait(timeout=5);lc.reader.join(timeout=5)
            check('loss-child-dead-unresolved',not lc.status()['child_alive'] and lc.status()['pending'] and lc.status()['phase']=='UNRESOLVED')
            try:lc.reconcile();denied=False
            except cm.GuardError:denied=True
            check('loss-no-restart-or-replay',denied and lc.projection_status()['epoch']==prev['epoch'])
        finally:
            try:lc.close()
            except BrokenPipeError:pass
        degraded=cm.Carrier(tmp/'degraded-test',root,head,'degraded-synthetic',lock_path=root/'source-lock.json')
        try:
            check('omitted-carrier-extension',degraded.field_plan()['status']=='FIELD_NOT_ADOPTED')
        finally:degraded.close()
        # Historical handoff shape (synthetic): same runtime lock minus the exact optional extension.
        legacy_lock=json.loads((root/'source-lock.json').read_text());extension=legacy_lock.pop('handoff_host');excluded={x['path'] for x in extension['components']}
        legacy=tmp/'legacy-27.zip'
        with zipfile.ZipFile(archive) as src,zipfile.ZipFile(legacy,'w',zipfile.ZIP_DEFLATED) as dst:
            for name in src.namelist():
                if name not in excluded:dst.writestr(name,json.dumps(legacy_lock).encode() if name=='source-lock.json' else src.read(name))
        check('legacy-27-shape',len(zipfile.ZipFile(legacy).namelist())==27)
        ld=tmp/'legacy-verified';ldigest=sha(legacy.read_bytes())
        rr=json.loads(run([sys.executable,'-I',str(root/'scripts/verify-session-handoff.py'),str(legacy),head,ldigest,str(ld)]))
        check('legacy-27-stage0',rr['files']==27 and rr['head']==head and 'handoff_host' not in rr)
        legacy_c=cm.Carrier(tmp/'legacy-carrier',ld,head,'legacy-synthetic',lock_path=ld/'source-lock.json')
        try:
            check('legacy-27-boot',legacy_c.next(8)['status']=='PASS_SCOPED');legacy_c.opt_out();check('legacy-27-opt-out',legacy_c.next(8)['status']=='OPTED_OUT')
            legacy_c.turn('Sei cosciente?','legacy-turn');e=legacy_c.next(8)
            if e.get('schema')==cm.ENVELOPE:legacy_c.complete('Risposta sintetica.');e=legacy_c.next(8)
            check('legacy-27-owner',e.get('status')=='PASS_SCOPED' and e.get('new_turn') is True and e['oneshell']['slots']['A']==e['visual']['slots']['A'])
            check('legacy-27-diary',legacy_c.next(8)['reason']=='DIARY_EXPLICIT_OPT_OUT')
            check('legacy-27-no-field',legacy_c.field_plan()['status']=='FIELD_NOT_ADOPTED')
        finally:legacy_c.close()
        (R/'capture-expected.json').write_text(json.dumps({'scope':'LOCAL_REFERENCE_ONLY','head':head,'session':snapshot['session'],'epoch':snapshot['epoch'],'request_id':owner['owner_receipt']['request_id'],'turn':owner['owner_receipt']['turn'],'A_sha256':owner['owner_receipt']['answer_sha256'],'plan_sha256':admitted['plan_sha256']},indent=2))
        (R/'fixture-metadata.json').write_text(json.dumps({'scope':'RECEIVED_ARCHIVE_CHECKOUT_BOUND_CALLER_PROVENANCE' if received else 'SYNTHETIC_LOCAL_FIXTURE_NOT_GITHUB','head':head,'tree':tree,'digest':digest,'baseline_head':head0},indent=2))
finally:
    (R/'test-results.json').write_text(json.dumps(results,indent=2))
    base_tmp.cleanup()
