#!/usr/bin/env python3
"""N8 operational protocol and negative actual Unix transport; never a grant.
The in-memory owner observations are protocol fixtures, not a cognitive runtime.
The original Carrier.turn method is executed; dispatches are counted, not admitted.
"""
import argparse, copy, hashlib, importlib.util, json, os, pathlib, socket, stat, tempfile, threading, time, types
ROOT=pathlib.Path(__file__).resolve().parents[1]

def load(name,path):
    spec=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m

H='a'*40;SESSION='lab';ID='question-1';TEXT='  Explain\tclaim  '
PIN={'source_head':H,'session':SESSION,'epoch':'b'*32,'child_pid':1,'carrier_sha256':'c'*64,'carrier_blob':'d'*40}
PRIOR={'seq':2,'turn':0,'state_sha256':'e'*64}

def binding(M,q,prior=PRIOR,mode='CANARY',status='BINDING_CANDIDATE_NOT_AUTHORIZED'):
    d={'schema':'ikant-focus-binding/1','source_head':H,'request_id':q['requestId'],'mode':mode,'principal':'session-chat-local','session':SESSION,'claimId':'beta','requestSha256':M.digest(M.canonical(q['text'])),'stateSha256':prior['state_sha256'],'stateSeq':prior['seq'],'rawRequestSha256':M.digest(q['text']),'turn':prior['turn'],'status':status,'authority':0,'new_turn':False,'answer':None,'oneshell':None,'external':'NOT_ATTESTED'}
    address=hashlib.sha256(json.dumps({k:d[k] for k in ('principal','session','claimId','requestSha256','stateSha256','stateSeq')},sort_keys=True,separators=(',',':')).encode()).hexdigest()
    d['address']=address
    if status=='NO_BINDING':d.update(address=None,claimId=None)
    return d

def suite(M,F,B):
    n=0
    def ck(ok,label):
        nonlocal n
        assert ok,label;n+=1
    def blocked(fn,label):
        try:fn()
        except (ValueError,M.GuardError,OSError):ck(True,label)
        else:ck(False,label)
    class Probe:
        def __init__(self,dir,mode='CANARY',reply='DENIED',no_binding=False):
            self.directory=dir;self.mu=threading.RLock();self.changed=threading.Condition(self.mu)
            self.head=H;self.session=SESSION;self.epoch=PIN['epoch'];self.process=types.SimpleNamespace(pid=1)
            self.boot=self.diary_ready=True;self.diary_mode='OPTED_OUT';self.out=[];self.pending=self.focus_query=self.focus_reply=self.focus_pending=None
            self.failed=self.closed=self.delivery_gap=self.reconciling=False;self.diary_command=None;self.used_ids=set();self.phase='TERMINAL';self.last_terminal=self.owner=None
            self.field_extension=(None,);self.prepared_state=copy.deepcopy(PRIOR);self.allow_prepare=True;self.preparation_owner=F
            self.focus_launch_mode=mode;self.focus_channel={'source_head':H,'session':SESSION,'broker_socket':'operator','broker_uid':os.geteuid(),'socket_identity':(1,2)} if mode=='CANARY' else None
            self.sent=[];self.reads=0;self.replies=[];self.reply=reply;self.no_binding=no_binding;self.drift=False;self.journal_ok=True;self.alive=True;self.lose_after_binding=False
            self._save()
        def _preparation_prior(self):return self.prepared_state
        def _save(self):M.atomic_json(self.directory,'journal.json',M.Carrier._journal_row(self))
        def projection_status(self):
            return {**PIN,'schema':'ikant-host-field-status/1','authority':0,'native_ui_attested':False,'child_alive':self.alive,'journal_readback':'MATCHED_LOCAL_READBACK' if self.journal_ok else 'MISMATCH_OR_FAILED','pending':self.pending is not None,'failed':self.failed,'reconciling':self.reconciling,'diary_control_pending':self.diary_command is not None,'delivery_gap':self.delivery_gap,'phase':self.phase,'diary_mode':self.diary_mode,'focus_read_pending':self.focus_query is not None or self.focus_pending is not None}
        def _send(self,q):
            if q['event']=='focus_binding':
                self.reads+=1
                if self.drift and self.reads>1:self.prepared_state={**self.prepared_state,'seq':self.prepared_state['seq']+1}
                F.accept_focus_binding(self,binding(M,q,self.prepared_state,self.focus_launch_mode,'NO_BINDING' if self.no_binding else 'BINDING_CANDIDATE_NOT_AUTHORIZED'),M.canonical)
                if self.lose_after_binding:self.alive=False
            else:self.sent.append(copy.deepcopy(q))
        def turn(self,text=TEXT,request=ID,pin=PIN):return M.Carrier.turn(self,text,request,pin)
        def reconcile(self):return M.Carrier.reconcile(self)
    with tempfile.TemporaryDirectory(prefix='n8-protocol-') as td:
        w=pathlib.Path(td);counter=0;orig=F._private_exchange
        def new(**kw):
            nonlocal counter
            counter+=1;p=w/str(counter);p.mkdir(mode=0o700);return Probe(p,**kw)
        c=None
        def exchange(port,q,uid,timeout,**kw):
            c.replies.append(copy.deepcopy(q))
            # Witness that the exact original request is durably fenced before IPC.
            journal=json.loads((c.directory/'journal.json').read_text())
            ck((journal.get('focus_publication') or {}).get('envelope',{}).get('address')==q['address'],'pre-IPC address fence')
            ck(journal['focus_publication']['request']['requestId']==q['request_id'],'pre-IPC ID fence')
            ck(journal['focus_publication']['request']['text']==TEXT,'exact pending text')
            ck('text' not in q and 'ticket' not in q and 'signature' not in q,'minimal private envelope')
            ck(kw.get('expected_identity')==(1,2),'socket epoch pinned')
            if isinstance(c.reply,Exception):raise c.reply
            if c.reply=='WRONG_ID':return {'schema':'ikant-focus-publication/1','source_head':q['source_head'],'request_id':'foreign','address':q['address'],'status':'PUBLICATION_REPORTED'}
            return {'schema':'ikant-focus-publication/1','source_head':q['source_head'],'request_id':q['request_id'],'address':q['address'],'status':c.reply}
        F._private_exchange=exchange
        try:
            for mode in ('OFF','SHADOW'):
                c=new(mode=mode);c.turn();ck(len(c.sent)==1 and c.sent[0]['text']==TEXT and c.reads==0 and not c.replies,'baseline bypasses broker only '+mode)
            c=new();c.lose_after_binding=True;blocked(lambda:c.turn(),'lost child after binding blocks sharing');ck(not c.replies and not c.sent,'no external effect on lost child')
            c=new(no_binding=True);c.turn();ck(c.reads==1 and not c.replies and len(c.sent)==1,'no binding: original decision only')
            c=new();c.turn();ck(len(c.sent)==1 and c.reads==1 and len(c.replies)==1,'definite denial: configured profile decides')
            ck(c.sent[0]['requestId']==ID and c.sent[0]['text']==TEXT and c.focus_pending is None,'same original turn')
            ck('focus_publication' not in json.loads((c.directory/'journal.json').read_text()),'atomic replacement by original pending turn')
            blocked(lambda:c.turn(),'no repeated cognitive dispatch');ck(len(c.sent)==1,'single dispatch')
            # A hypothetical publication report is not a grant. Re-read is mandatory.
            c=new(reply='PUBLICATION_REPORTED');c.turn();ck(c.reads==2 and len(c.replies)==1 and len(c.sent)==1,'report rechecked then one candidate dispatch')
            ck(c.sent[0]['event']=='turn' and 'ticket' not in c.sent[0] and 'authority' not in c.sent[0],'original core decides; no grant field')
            c=new(reply='PUBLICATION_REPORTED');c.drift=True;blocked(lambda:c.turn(),'binding drift blocks');ck(c.focus_pending['status']=='PUBLICATION_UNCERTAIN' and not c.sent,'drift no dispatch')
            for bad in (TimeoutError('lost reply'),'UNAVAILABLE','REQUIRES_SUBJECT_CONSENT','WRONG_ID'):
                c=new(reply=bad);blocked(lambda:c.turn(),'uncertainty/consent blocks original turn');ck(len(c.replies)==1 and not c.sent,'one publication attempt no dispatch')
                saved=copy.deepcopy(c.focus_pending);ck(json.loads((c.directory/'journal.json').read_text())['focus_publication']==saved,'uncertainty journal durable');
                # Field-plan routing only: old owner presence must never yield a new A while unresolved.
                fake=types.SimpleNamespace(admitted_frame=lambda *a,**k:{'A':'stale'},empty_frame=lambda *a,**k:{'A':''},field3_frame=lambda frame,snapshot:frame,field3_projection=lambda frame,*a:frame,composition_contract=lambda frame:frame,canonical_hash=lambda frame:'fixture')
                old_field=c.field_extension;c.field_extension=(fake,{},{});c.field_source=c.directory;c.field_owner={'old':True};c.field_diary=None
                ck(M.Carrier.field_plan(c)['A']=='','uncertain publication suppresses old A');c.field_extension=old_field
                ck(saved['status']==('SUBJECT_CONSENT_REQUIRED' if bad=='REQUIRES_SUBJECT_CONSENT' else 'PUBLICATION_UNCERTAIN'),'visible blocker')
                blocked(lambda:c.turn(request='different'),'new ID blocked');blocked(lambda:c.turn(),'same ID retry blocked');blocked(lambda:c.turn(text=TEXT+' '),'text drift blocked')
                blocked(lambda:M.Carrier.diary(c,'enable'),'diary effect blocked while uncertain')
                prep={'data':{'claimId':'beta','statement':'Attributed evidence','sourceId':'doc','sourceType':'document','relation':'SUPPORT'},'ack':'CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY'}
                blocked(lambda:M.Carrier.turn(c,'K2 preparation','prep',PIN,preparation=prep),'K2 effect blocked while uncertain')
                blocked(lambda:F.focus_binding(c,{'op':'focus_binding','text':TEXT,'requestId':'other','expectedPin':PIN},M.canonical),'manual publication bypass blocked')
                ck(len(c.replies)==1 and not c.sent and c.focus_pending==saved,'no retry or pending overwrite')
                c.journal_ok=False;blocked(lambda:c.reconcile(),'bad journal blocks readback');ck(len(c.replies)==1,'no external readback on drift');c.journal_ok=True
                c.reply='UNAVAILABLE';blocked(lambda:c.reconcile(),'readback unavailable');ck(c.replies[-1]['schema']=='ikant-focus-publication-readback-request/1' and not c.sent,'readback never issuer request')
                c.reply='PUBLICATION_REPORTED';c.reconcile();ck(c.focus_pending['status']=='READBACK_READY' and not c.sent,'readback never dispatches')
                blocked(lambda:c.turn(request='different'),'ready different ID blocked');blocked(lambda:c.turn(text=TEXT+' '),'ready changed text blocked');calls=len(c.replies)
                c.turn();ck(len(c.replies)==calls and len(c.sent)==1 and c.sent[0]['text']==TEXT,'same-ID after readback no second publication')
            c=new();saved_save=c._save
            def disk_failure():raise OSError('injected journal failure')
            c._save=disk_failure;blocked(lambda:c.turn(),'prewrite failure blocks publication');ck(not c.replies and not c.sent,'no IPC on failed journal');c._save=saved_save
            c=new();c.focus_channel=None;blocked(lambda:c.turn(),'CANARY missing channel');ck(not c.sent and not c.replies,'no unconfigured launch route dispatch')
        finally:F._private_exchange=orig
        # Actual private socket, no issuer, no cryptographic grant. Readiness reply deliberately denied.
        ch=w/'channel';ch.mkdir(mode=0o700);conf=w/'config';conf.mkdir(mode=0o700);port=ch/'port';cfg={'source_head':H,'session':SESSION,'principal':'session-chat-local','broker_socket':str(port),'broker_uid':os.geteuid(),'sharing_scope':'OPERATOR_APPROVED_MINIMIZED_BINDING'}
        cp=conf/'profile.json';cp.write_text(json.dumps(cfg));cp.chmod(0o600);env={'IKANT_OPERATOR_FOCUS_CHANNEL':str(cp)}
        blocked(lambda:F.load_focus_channel(H,SESSION,{}),'absent profile denied')
        with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as srv:
            srv.bind(str(port));port.chmod(0o600);srv.listen(1)
            seen=[]
            def serve():
                with srv.accept()[0] as conn:
                    q=B.receive(conn,time.monotonic()+2);seen.append(q);conn.sendall(b'{"status":"UNAVAILABLE"}\n')
            t=threading.Thread(target=serve);t.start()
            blocked(lambda:F.load_focus_channel(H,SESSION,env),'real Unix negative readiness');t.join(3)
            ck(len(seen)==1 and seen[0]=={'schema':'ikant-focus-operator-readiness-request/1','source_head':H,'session':SESSION,'principal':'session-chat-local'},'readiness only no publication')
            calls=[];old_exchange=F._private_exchange
            def must_not_contact(*args,**kw):calls.append(True);raise ValueError('EXTERNAL_CONTACT')
            F._private_exchange=must_not_contact
            try:
                cp.chmod(0o644);blocked(lambda:F.load_focus_channel(H,SESSION,env),'unsafe config');ck(not calls,'unsafe config cannot contact peer');cp.chmod(0o600)
                cp.write_text(json.dumps({**cfg,'session':'foreign'}));blocked(lambda:F.load_focus_channel(H,SESSION,env),'session scope');ck(not calls,'foreign session cannot contact peer')
                cp.write_text(json.dumps({**cfg,'sharing_scope':'IMPLICIT'}));blocked(lambda:F.load_focus_channel(H,SESSION,env),'sharing scope');ck(not calls,'missing sharing approval cannot contact peer')
                cp.write_text(json.dumps({**cfg,'private_key':'not-a-key'}));blocked(lambda:F.load_focus_channel(H,SESSION,env),'unknown technical field');ck(not calls,'unknown field cannot contact peer')
            finally:F._private_exchange=old_exchange
            # A different endpoint identity must be rejected before connecting.
            try:F._private_exchange(port,{},os.geteuid(),.1,expected_identity=(0,0))
            except (ValueError,OSError) as ex:ck(str(ex)=='FOCUS_CHANNEL_EPOCH_DRIFT','endpoint epoch pinned before exchange')
            else:ck(False,'foreign socket accepted')
        # Broker readiness negative uses real trust owner, without any configured grant.
        p=w/'issuer';p.mkdir(mode=0o700);ip=p/'port'
        with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as srv:
            srv.bind(str(ip));ip.chmod(0o600)
            bc={'source_head':H,'session':SESSION,'principal':'session-chat-local','issuer_socket':str(ip),'issuer_uid':os.geteuid()}
            rq={'schema':'ikant-focus-operator-readiness-request/1','source_head':H,'session':SESSION,'principal':'session-chat-local'}
            visits=[];old_readback=B.node_readback
            def must_not_read(*a,**kw):visits.append(True);raise ValueError('READBACK_REACHED')
            B.node_readback=must_not_read
            try:blocked(lambda:B.readiness({**rq,'session':'foreign'},bc,{'PATH':os.environ['PATH']},time.monotonic()+3),'broker readiness scope');ck(not visits,'foreign session cannot read trust state')
            finally:B.node_readback=old_readback
            blocked(lambda:B.readiness(rq,bc,{'PATH':os.environ['PATH']},time.monotonic()+3),'real trust owner no CANARY readiness')
        ck(F.channel_preflight({'status':'PREFLIGHT_SCOPED'},H,SESSION,{})['status']=='OPERATOR_CHANNEL_UNAVAILABLE','no socket not a scoped launch')
    return n

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--carrier',default=str(ROOT/'scripts/session-host-carrier.py'));p.add_argument('--continuity',default=str(ROOT/'scripts/host-continuity.py'));p.add_argument('--broker',default=str(ROOT/'scripts/focus-operator-broker.py'));a=p.parse_args()
    M=load('carrier',a.carrier);F=load('continuity',a.continuity);B=load('broker',a.broker)
    # Mutant source lives outside repo; trust readback remains pointed to original isolated source.
    B.ROOT=ROOT
    print(json.dumps({'assertions':suite(M,F,B),'scope':'carrier method + protocol observations + real negative Unix IPC; no grants, no positive cognitive admission','real_signed_positive':'NOT_RUN'}))
