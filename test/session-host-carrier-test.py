"""Synthetic physical controls against the verified native Node bridge, not a live chat."""
import argparse, copy, hashlib, importlib.util, json, os, pathlib, shutil, socket, stat
import subprocess, sys, tempfile, threading, time, unittest, zipfile
from unittest.mock import patch

ROOT=pathlib.Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser()
p.add_argument('--carrier-module',default=str(ROOT/'scripts/session-host-carrier.py'))
p.add_argument('--archive');p.add_argument('--sha256');p.add_argument('--checkout');p.add_argument('--head',required=True);p.add_argument('--case',action='append')
args=p.parse_args()
spec=importlib.util.spec_from_file_location('carrier',args.carrier_module);M=importlib.util.module_from_spec(spec);spec.loader.exec_module(M)
NODE=shutil.which('node')
Q='Pianifica un percorso in 12 mesi con checkpoint di verifica. Fase '
A='Piano di verifica: perimetro, pilota e revisione. Nessuna azione automatica.'


def verified_extract(archive, expected, target):
    assert hashlib.sha256(pathlib.Path(archive).read_bytes()).hexdigest()==expected
    target.mkdir(mode=0o700)
    with zipfile.ZipFile(archive) as z:
        rows=z.infolist();assert len(rows)==len(set(x.filename for x in rows))==27
        for x in rows:
            name=pathlib.PurePosixPath(x.filename)
            assert not x.is_dir() and not stat.S_ISLNK(x.external_attr>>16) and not name.is_absolute() and '..' not in name.parts
            path=target/name;path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(z.read(x));path.chmod(0o600)
    lock=json.loads((target/'source-lock.json').read_text())
    assert lock['head']==args.head and lock['handoff_profile']=='OS2_SINGLE_OWNER'
    bindings=lock['blobs']+lock['handoff_setup']+[lock['handoff_verifier'],lock['handoff_brand']]
    assert len(bindings)==len(set(x['path'] for x in bindings))==26
    for row in bindings:
        data=(target/row['path']).read_bytes()
        assert hashlib.sha256(data).hexdigest()==row['sha256']
        assert hashlib.sha1(f'blob {len(data)}\0'.encode()+data).hexdigest()==row['sha']
    return target/'source-lock.json'


class TestCarrier(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.root_tmp=tempfile.TemporaryDirectory(prefix='mdec-physical-');cls.root=pathlib.Path(cls.root_tmp.name)
        if args.archive:
            assert args.sha256 and not args.checkout
            cls.source=cls.root/'runtime';cls.lock=verified_extract(args.archive,args.sha256,cls.source)
        else:
            checkout=pathlib.Path(args.checkout).resolve();cls.source=cls.root/'runtime'
            assert subprocess.check_output(['git','rev-parse','HEAD'],cwd=checkout,text=True).strip()==args.head
            staged=json.loads(subprocess.check_output([NODE,'scripts/build-session-handoff.mjs','--stage',str(cls.source)],cwd=checkout,text=True,timeout=60))
            assert staged['status']=='PASS_SCOPED' and staged['head']==args.head and staged['files']==27
            cls.lock=cls.source/'source-lock.json'
    @classmethod
    def tearDownClass(cls):cls.root_tmp.cleanup()
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(dir=self.root,prefix='case-');self.directory=pathlib.Path(self.tmp.name);self.carriers=[]
    def tearDown(self):
        for c in reversed(self.carriers):c.close()
        self.tmp.cleanup()
    def event(self,c,timeout=12):
        e=c.next(timeout);self.assertIsNotNone(e,f'No event: {c.status()}');return e
    def wait_for(self,pred,timeout=5):
        until=time.monotonic()+timeout
        while time.monotonic()<until:
            if pred():return
            time.sleep(.01)
        self.assertTrue(pred(),'expected observation did not occur')
    def journal(self,c):return json.loads((c.directory/'journal.json').read_text())
    def start(self,kind='optout',transform=None,short=False):
        class Tested(M.Carrier):
            def _observe(self,e):
                if transform is not None:e=transform(e)
                if e is not None:return super()._observe(e)
        diary=self.directory/'diary';diary.mkdir(mode=0o700,exist_ok=True)
        env={'IKANT_DIARY_AUTO_ENABLED':'0'}
        if kind in ('active','enable','ungranted'):
            env={'IKANT_DIARY_AUTO_ENABLED':'1','IKANT_DIARY_OPERATOR_APPROVED':'0' if kind=='ungranted' else '1','IKANT_DIARY_USER_APPROVED':'1' if kind=='active' else '0','IKANT_DIARY_APPROVED_SESSION':'synthetic-mdec','IKANT_DIARY_OUTPUT_DIR':str(diary)}
        node=NODE
        if short:
            # Native test seam: actual verified source and bridge, shorter timer only.
            script=self.directory/'short.mjs';src=self.source.as_uri();cfg=json.dumps({'directory':str(self.source),'expectedHead':args.head})
            lock='null' if self.lock is None else f'JSON.parse(readFileSync({json.dumps(str(self.lock))},"utf8"))'
            script.write_text(f'''import {{readFileSync}} from 'node:fs';
import {{verifyLocalSource,configureQualifiedCognition}} from '{src}/src/session-bootstrap.mjs';
import {{initializeIdentityProjection}} from '{src}/src/core.mjs';
import {{runHostLanguageLines}} from '{src}/src/session-chat.mjs';
const receipt=verifyLocalSource({{...{cfg},sourceLock:{lock}}});
configureQualifiedCognition();initializeIdentityProjection();
process.stdout.write(JSON.stringify(receipt)+'\\n');
await runHostLanguageLines(process.stdin,process.stdout,{{sourceReceipt:receipt,replyTimeoutMs:1600,requireDiary:true,diary:null}});
''')
            wrapper=self.directory/'node-test';wrapper.write_text(f'#!/bin/sh\nexec "{NODE}" "{script}"\n');wrapper.chmod(0o700);node=str(wrapper)
        c=Tested(self.directory/('host-'+str(len(self.carriers))),self.source,args.head,'synthetic-mdec',lock_path=self.lock,env=env,node=node);self.carriers.append(c)
        self.assertEqual(self.event(c)['status'],'PASS_SCOPED')
        if kind=='optout':c.opt_out();self.assertEqual(self.event(c)['status'],'OPTED_OUT')
        if kind=='active':self.assertEqual(c.diary_mode,'ACTIVE')
        return c
    def issue(self,c,n=1,direct=False):
        c.turn('iKant documentation: capabilities' if direct else Q+str(n),f'synthetic-{n}');e=self.event(c)
        if e['schema']==M.ENVELOPE:
            self.assertFalse(direct);c.complete(A);e=self.event(c)
        self.assertEqual(e['schema'],M.OWNER);self.assertEqual(e['status'],'PASS_SCOPED');self.assertEqual(e['owner_receipt']['request_id'],f'synthetic-{n}')
        d=self.event(c);self.assertEqual(d['schema'],M.DIARY);return e,d
    def begin(self,c):c.turn(Q+'1','synthetic-1');self.assertEqual(self.event(c)['schema'],M.ENVELOPE)
    def test_positive_closure_and_second_turn(self):
        c=self.start()
        for n in (1,2):
            o,d=self.issue(c,n);j=self.journal(c)
            self.assertEqual(j['phase'],'TERMINAL');self.assertIsNone(j['pending']);self.assertEqual(j['last_terminal']['turn'],n)
            self.assertEqual(j['last_terminal']['owner_observed']['answer_sha256'],o['owner_receipt']['answer_sha256']);self.assertEqual(d['status'],'DOCUMENT_NOT_CREATED')
            raw=(c.directory/'journal.json').read_text()
            self.assertNotIn(Q,raw);self.assertNotIn(A,raw);self.assertNotIn('challenge',raw)
            self.assertEqual(stat.S_IMODE((c.directory/'journal.json').stat().st_mode),0o600);self.assertEqual(stat.S_IMODE(c.directory.stat().st_mode),0o700)
        with self.assertRaises(M.GuardError):c.turn(Q+'2','synthetic-2')
    def test_direct_owner(self):
        c=self.start();o,_=self.issue(c,direct=True);self.assertIs(o['owner_receipt']['provider_invoked'],False);self.assertIsNone(self.journal(c)['pending'])
    def test_no_second_dispatch_and_bad_candidate(self):
        c=self.start();self.begin(c)
        with self.assertRaises(M.GuardError):c.turn(Q+'2','synthetic-2')
        with self.assertRaises(M.GuardError):c.complete(' ')
        with self.assertRaises(M.GuardError):c.complete('x'*4097)
        self.assertEqual(self.journal(c)['pending']['requestId'],'synthetic-1');c.complete(A)
        self.assertEqual(self.event(c)['status'],'PASS_SCOPED');self.assertEqual(self.event(c)['schema'],M.DIARY);self.assertIsNone(self.journal(c)['pending'])
    def test_prewrite_is_durable_before_send(self):
        c=self.start();original=c._send;observed=[]
        def guard(e,**kw):
            if e['event']=='turn':
                j=self.journal(c);self.assertEqual(j['phase'],'DISPATCH_ATTEMPTED');self.assertEqual(j['pending'],e);observed.append(True)
            return original(e,**kw)
        c._send=guard;self.issue(c);self.assertEqual(observed,[True])
    def test_failed_journal_write_no_dispatch(self):
        c=self.start();original=M.atomic_json
        def fail(directory,name,value):
            if value['phase']=='DISPATCH_ATTEMPTED':raise OSError('injected disk failure')
            return original(directory,name,value)
        M.atomic_json=fail
        try:
            with self.assertRaises(OSError):c.turn(Q+'1','synthetic-1')
        finally:M.atomic_json=original
        self.assertTrue(c.failed);self.assertIsNone(c.next(.25))
        with self.assertRaises(M.GuardError):c.turn(Q+'2','synthetic-2')
    def test_child_loss_keeps_pending_and_no_restart(self):
        c=self.start();self.begin(c);c.process.kill();c.process.wait(5)
        self.wait_for(lambda:self.journal(c)['phase']=='UNRESOLVED');self.assertEqual(self.journal(c)['pending']['requestId'],'synthetic-1')
        with self.assertRaises(M.GuardError):c.turn(Q+'2','synthetic-2')
        with self.assertRaises(FileExistsError):M.Carrier(c.directory,self.source,args.head,'synthetic-mdec',lock_path=self.lock)
    def readback_case(self, both=False, mismatch=False):
        dropped=threading.Event()
        def transform(e):
            if not dropped.is_set() and e.get('schema') in ((M.OWNER,M.DIARY) if both else (M.DIARY,)):
                if e['schema']==M.DIARY:dropped.set()
                return None
            if mismatch and e.get('schema')==M.RECON and e.get('status')=='APPLIED':
                e=copy.deepcopy(e)
                if mismatch=='sequence':e['state_seq']+=1
                elif mismatch=='reason':e['host_terminal']['diary_reason']=None
                else:e['host_terminal']['request_id']='foreign-id'
            return e
        c=self.start(transform=transform);self.begin(c);c.complete(A)
        if not both:self.assertEqual(self.event(c)['status'],'PASS_SCOPED')
        self.assertTrue(dropped.wait(5));self.assertIsNotNone(self.journal(c)['pending'])
        with self.assertRaises(M.GuardError):c.turn(Q+'2','synthetic-2')
        c.reconcile();r=self.event(c);self.assertEqual(r['status'],'APPLIED');self.assertIsNone(r['answer']);self.assertIsNone(r['oneshell']);self.assertFalse(r['new_turn'])
        j=self.journal(c)
        if mismatch:self.assertEqual(j['phase'],'UNRESOLVED');self.assertIsNotNone(j['pending'])
        else:
            self.assertIsNone(j['pending']);self.assertEqual(j['last_terminal']['basis'],'SAME_ID_LOCAL_READBACK')
            if both:self.assertIsNone(j['last_terminal']['owner_observed'])
            o,_=self.issue(c,2);self.assertEqual(o['owner_receipt']['turn'],2)
    def test_missing_diary_same_id_reconciliation(self):self.readback_case()
    def test_both_observations_lost_readback_no_A(self):self.readback_case(both=True)
    def test_mismatched_readback_retains_pending(self):self.readback_case(mismatch=True)
    def test_mismatched_readback_sequence(self):self.readback_case(mismatch='sequence')
    def test_mismatched_readback_reason(self):self.readback_case(mismatch='reason')
    def tamper(self,kind):
        def transform(e):
            e=copy.deepcopy(e)
            if kind=='envelope' and e.get('schema')==M.ENVELOPE:e['source_head']='0'*40
            if kind=='owner' and e.get('schema')==M.OWNER and e.get('status')=='PASS_SCOPED':e['visual']['slots']['A']='altered'
            if kind=='ui' and e.get('schema')==M.OWNER and e.get('status')=='PASS_SCOPED':e['visual']['host_render_plan']['native_ui_attested']=True
            if kind=='cards' and e.get('schema')==M.OWNER and e.get('status')=='PASS_SCOPED':e['visual']['host_render_plan']['separate_slot_cards']=True
            if kind=='turn' and e.get('schema')==M.OWNER and e.get('status')=='PASS_SCOPED':
                e['owner_receipt']['turn']+=1;e['owner_receipt']['seq']+=1
            if kind=='diary' and e.get('schema')==M.DIARY:e['request_id']='foreign-id'
            return e
        c=self.start(transform=transform);c.turn(Q+'1','synthetic-1')
        if kind!='envelope':self.event(c);c.complete(A)
        if kind=='diary':self.assertEqual(self.event(c)['status'],'PASS_SCOPED')
        self.wait_for(lambda:c.failed);self.assertIsNone(c.next(.1));self.assertIsNotNone(self.journal(c)['pending'])
    def test_diary_readback_race_no_second_terminal(self):
        observed=threading.Event();saved=[]
        def transform(e):
            if e.get('schema')==M.DIARY and not observed.is_set():
                saved.append(e);observed.set();return None
            if e.get('schema')==M.RECON and saved:
                M.Carrier._observe(c,saved.pop())
            return e
        c=self.start(transform=transform);self.begin(c);c.complete(A)
        self.assertEqual(self.event(c)['status'],'PASS_SCOPED');self.assertTrue(observed.wait(5))
        c.reconcile();self.assertEqual(self.event(c)['schema'],M.DIARY)
        r=self.event(c);self.assertEqual(r['schema'],M.RECON);self.assertFalse(r['new_turn'])
        self.assertFalse(c.failed);self.assertIsNone(self.journal(c)['pending'])
        self.assertEqual(self.journal(c)['last_terminal']['basis'],'OWNER_AND_DIARY_OBSERVED')
        o,_=self.issue(c,2);self.assertEqual(o['owner_receipt']['turn'],2)
    def test_terminal_save_failure_blocks_next(self):
        c=self.start();self.begin(c);original=M.atomic_json
        def fail(directory,name,value):
            original(directory,name,value)
            if value['phase']=='TERMINAL':raise OSError('injected post-replace failure')
        M.atomic_json=fail
        try:
            c.complete(A);self.assertEqual(self.event(c)['status'],'PASS_SCOPED')
            self.wait_for(lambda:c.failed)
            with self.assertRaises(M.GuardError):c.turn(Q+'2','synthetic-2')
        finally:M.atomic_json=original
    def test_tampered_owner_never_delivered(self):self.tamper('owner')
    def test_forged_native_UI_attestation_rejected(self):self.tamper('ui')
    def test_multiple_slot_cards_rejected(self):self.tamper('cards')
    def test_foreign_turn_sequence_rejected(self):self.tamper('turn')
    def test_tampered_diary_keeps_pending(self):self.tamper('diary')
    def test_foreign_envelope_rejected(self):self.tamper('envelope')
    def test_local_deadline_blocks_send(self):
        c=self.start();self.begin(c);c.deadline=time.monotonic()-1
        with self.assertRaises(M.GuardError):c.complete(A)
        self.assertIsNone(c.next(.25));self.assertIsNotNone(self.journal(c)['pending']);self.assertFalse(c.completion_attempted)
    def test_native_timeout_and_unknown_readback(self):
        c=self.start(short=True);self.issue(c);c.turn(Q+'2','synthetic-2');self.assertEqual(self.event(c)['schema'],M.ENVELOPE)
        r=self.event(c,7);self.assertEqual(r['owner_status'],'HOST_BRIDGE_TIMEOUT');self.assertEqual(r['oneshell']['slots']['A'],'')
        with self.assertRaises(M.GuardError):c.complete(A)
        c.reconcile();r=self.event(c);self.assertEqual(r['status'],'INDETERMINATE');self.assertEqual(r['evidence'],'NO_COMMIT_WITNESS');self.assertIsNone(r['answer']);self.assertIsNotNone(self.journal(c)['pending'])
        with self.assertRaises(M.GuardError):c.turn(Q+'3','synthetic-3')
    def test_diary_revoke_and_artifact_eligibility(self):
        c=self.start('active');_,d=self.issue(c);self.assertEqual(d['status'],'CREATED_SCOPED');self.assertTrue(c.artifact_eligibility(d)['eligible'])
        path=pathlib.Path(d['artifact']['path']);saved=path.read_bytes();path.write_bytes(saved+b'X');self.assertFalse(c.artifact_eligibility(d)['eligible']);path.write_bytes(saved)
        self.assertTrue(c.artifact_eligibility(d)['eligible']);c.diary('revoke');self.assertEqual(self.event(c)['event'],'diary_revoked');self.assertFalse(c.artifact_eligibility(d)['eligible'])
        # Isolate the independent consent guard from the new R2 invalidation.
        self.assertIsNone(c.last_diary)
        with c.mu, patch.object(c, 'last_diary', json.dumps(d, sort_keys=True, ensure_ascii=True)):
            self.assertEqual(c.artifact_eligibility(d), {'eligible':False, 'reason':'DIARY_NOT_ACTIVE'})
        self.assertIsNone(c.last_diary)
        _,d2=self.issue(c,2);self.assertEqual(d2['status'],'DOCUMENT_NOT_CREATED');self.assertEqual(d2['reason'],'DIARY_REVOKED');self.assertTrue(path.is_file())
    def test_r3_typed_journal_and_terminal_eligibility(self):
        c=self.start('active');_,d=self.issue(c);rid=d['request_id'];p=c.directory/'journal.json';raw=p.read_bytes()
        self.assertTrue(c.current_artifact_status(rid)['eligible'])
        try:
            for field,value in [('delivery_gap',0),('child_pid',float(c.process.pid))]:
                row=json.loads(raw);row[field]=value;p.write_text(json.dumps(row))
                self.assertEqual(c.projection_status()['journal_readback'],'MISMATCH_OR_FAILED')
                self.assertFalse(c.current_artifact_status(rid)['eligible'])
                p.write_bytes(raw);self.assertTrue(c.current_artifact_status(rid)['eligible'])
            row=json.loads(raw);row['last_terminal']['turn']=float(row['last_terminal']['turn']);p.write_text(json.dumps(row))
            self.assertEqual(c.projection_status()['journal_readback'],'MISMATCH_OR_FAILED');self.assertFalse(c.current_artifact_status(rid)['eligible'])
            p.write_text(json.dumps(json.loads(raw),sort_keys=True));self.assertTrue(c.current_artifact_status(rid)['eligible'])
        finally:p.write_bytes(raw)
        self.assertTrue(c.current_artifact_status(rid)['eligible'])
    def test_artifact_observation_and_pending_revocation(self):
        c=self.start('active');_,d=self.issue(c)
        forged=copy.deepcopy(d);forged['request_id']='foreign-id'
        self.assertFalse(c.artifact_eligibility(forged)['eligible'])
        with c.mu:
            c.diary('revoke')
            self.assertFalse(c.artifact_eligibility(d)['eligible'])
        self.assertEqual(self.event(c)['event'],'diary_revoked')
    def test_diary_ungranted_and_explicit_choice(self):
        c=self.start('ungranted')
        with self.assertRaises(M.GuardError):c.turn(Q+'1','synthetic-1')
        c.diary('enable');e=self.event(c);self.assertEqual(e['event'],'diary_enable_blocked');self.assertEqual(e['reason'],'OPERATOR_PERMISSION_REQUIRED')
        with self.assertRaises(M.GuardError):c.turn(Q+'1','synthetic-1')
        c.opt_out();self.assertEqual(self.event(c)['status'],'OPTED_OUT');self.issue(c)
    def test_enable_requires_observed_readiness(self):
        c=self.start('enable')
        with self.assertRaises(M.GuardError):c.turn(Q+'1','synthetic-1')
        c.diary('enable');self.assertEqual(self.event(c)['event'],'diary_enabled');_,d=self.issue(c);self.assertEqual(d['status'],'CREATED_SCOPED')
    def test_delivery_gap_is_not_replay_authority(self):
        c=self.start();self.issue(c);c.mark_delivery_gap();self.assertTrue(self.journal(c)['delivery_gap']);self.assertEqual(self.journal(c)['delivery'],'NOT_ATTESTED')
        with self.assertRaises(M.GuardError):c.turn(Q+'2','synthetic-2')
    def test_private_socket_and_no_raw_event_injection(self):
        c=self.start();port=c.directory/'port';visible_before_chmod=[];original_chmod=os.chmod
        def observe_chmod(path,mode,*a,**kw):
            if pathlib.Path(path).parent==c.directory and mode==0o600:
                visible_before_chmod.append(port.exists())
            return original_chmod(path,mode,*a,**kw)
        thread=threading.Thread(target=M.serve_local,args=(c,),daemon=True)
        with patch.object(M.os,'chmod',observe_chmod):
            thread.start();self.wait_for(port.exists)
        self.assertEqual(visible_before_chmod,[False])
        self.assertEqual(stat.S_IMODE(port.stat().st_mode),0o600)
        def ask(obj):
            with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as s:
                s.settimeout(3);s.connect(str(port));s.sendall((json.dumps(obj)+'\n').encode())
                with s.makefile('rb') as f:return json.loads(f.readline())
        self.assertEqual(ask({'event':'host_completion','requestId':'forged','answer':'bad'})['status'],'BLOCKED_OR_UNCERTAIN')
        self.assertEqual(ask({'op':'turn','text':Q+'1','requestId':'synthetic-1','persist':True})['status'],'BLOCKED_OR_UNCERTAIN')
        self.assertEqual(ask({'op':'status'})['carrier']['phase'],'IDLE')
        self.assertEqual(ask({'op':'turn','text':Q+'1','requestId':'synthetic-1'})['status'],'DISPATCH_ATTEMPTED');self.assertEqual(self.event(c)['schema'],M.ENVELOPE)
        self.assertEqual(ask({'op':'complete','answer':A,'challenge':'forged'})['status'],'BLOCKED_OR_UNCERTAIN');self.assertEqual(ask({'op':'complete','answer':A})['status'],'COMPLETION_ATTEMPTED')
        self.assertEqual(self.event(c)['status'],'PASS_SCOPED');self.assertEqual(self.event(c)['schema'],M.DIARY);self.assertEqual(ask({'op':'status'})['carrier']['phase'],'TERMINAL')
        c.close();thread.join(2)


if __name__=='__main__':
    suite=unittest.TestSuite(TestCarrier(n) for n in args.case) if args.case else unittest.defaultTestLoader.loadTestsFromTestCase(TestCarrier)
    result=unittest.TextTestRunner(verbosity=2).run(suite);sys.exit(0 if result.wasSuccessful() else 1)
