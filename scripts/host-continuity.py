"""R4.1 read-only same-UID socket observation. No launch, retry, dispatch or persistence.
Caller must hold the independently observed original session identity.
A local observation is not a trusted external witness or a ChatGPT inter-turn test.
"""
import json, os, pathlib, re, socket, stat, struct
PIN_FIELDS=('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')

def unique(pairs):
    out={}
    for key,value in pairs:
        if key in out: raise ValueError('DUPLICATE_KEY')
        out[key]=value
    return out

def observe(port, request_id=None):
    port=pathlib.Path(port)
    if not port.is_absolute() or port.resolve()!=port: raise ValueError('SOCKET_ALIAS')
    d=port.parent.lstat(); s=port.lstat()
    if not stat.S_ISDIR(d.st_mode) or d.st_uid!=os.geteuid() or stat.S_IMODE(d.st_mode)!=0o700 or not stat.S_ISSOCK(s.st_mode) or s.st_uid!=os.geteuid() or stat.S_IMODE(s.st_mode)!=0o600: raise ValueError('SOCKET_SCOPE')
    if request_id is not None and (not isinstance(request_id,str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,90}',request_id)): raise ValueError('REQUEST_ID_INVALID')
    obj={'op':'projection_status'} if request_id is None else {'op':'attachment_context','requestId':request_id}
    with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as conn:
        conn.settimeout(3); conn.connect(str(port)); _,uid,_=struct.unpack('3i',conn.getsockopt(socket.SOL_SOCKET,socket.SO_PEERCRED,12))
        if uid!=os.geteuid(): raise ValueError('PEER_MISMATCH')
        now=port.lstat()
        if (now.st_dev,now.st_ino)!=(s.st_dev,s.st_ino): raise ValueError('SOCKET_CHANGED')
        conn.sendall((json.dumps(obj)+'\n').encode())
        with conn.makefile('rb') as f: raw=f.readline(1048577)
    if not raw.endswith(b'\n') or len(raw)>1048576: raise ValueError('OBSERVATION_BOUND')
    result=json.loads(raw,object_pairs_hook=unique)
    if result.get('status')!='OBSERVATION_ONLY' or not isinstance(result.get('projection'),dict): raise ValueError('OBSERVATION_NOT_AVAILABLE')
    if request_id is not None and (result.get('schema')!='ikant-host-attachment-context/1' or result.get('request_id')!=request_id or result.get('new_turn') is not False or type(result.get('authority')) is not int or result['authority']!=0 or result.get('native_delivery')!='NOT_ATTESTED'): raise ValueError('CONTEXT_MISMATCH')
    return result

def pin(p):
    if p.get('schema')!='ikant-host-field-status/1' or type(p.get('authority')) is not int or p['authority']!=0 or p.get('native_ui_attested') is not False: raise ValueError('PROJECTION_INVALID')
    for k,n in [('source_head',40),('epoch',32),('carrier_sha256',64),('carrier_blob',40)]:
        if not isinstance(p.get(k),str) or not re.fullmatch('[0-9a-f]{%d}'%n,p[k]): raise ValueError('PIN_INVALID')
    if not isinstance(p.get('session'),str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,90}',p['session']) or type(p.get('child_pid')) is not int or p['child_pid']<=0: raise ValueError('PIN_INVALID')
    return {k:p[k] for k in PIN_FIELDS}

def assess(expected,p):
    try:
        if set(expected)!=set(PIN_FIELDS) or pin(p)!=expected: return 'IDENTITY_MISMATCH'
    except (ValueError,TypeError): return 'OBSERVATION_INVALID'
    if p.get('child_alive') is not True: return 'SESSION_CONTINUITY_LOST'
    if p.get('journal_readback')!='MATCHED_LOCAL_READBACK' or any(p.get(k) is not False for k in ('failed','pending','reconciling','diary_control_pending','delivery_gap')) or p.get('phase') not in ('IDLE','TERMINAL'): return 'RECONCILE_SAME_ID_OR_STOP'
    if p.get('focus_read_pending',False) is not False: return 'FOCUS_READBACK_PENDING'
    if p.get('diary_mode') not in ('ACTIVE','OPTED_OUT','REVOKED'): return 'DIARY_NOT_READY'
    return 'SAME_PROCESS_LOCAL_OBSERVATION'

def probe(port,expected):
    try: return assess(expected,observe(port)['projection'])
    except (OSError,ValueError,TypeError): return 'CONTINUITY_NOT_ATTESTED'

if __name__=='__main__':
    import sys
    # Test/Host-only CLI accepts original local pin as an argument; never user-pasted evidence.
    if len(sys.argv)==4 and sys.argv[1]=='--context':
        # Private Host subprocess IPC only; never relay this JSON to the chat.
        print(json.dumps(observe(sys.argv[2],sys.argv[3])))
    elif len(sys.argv)==3:
        print(json.dumps({'status':probe(sys.argv[1],json.loads(sys.argv[2])),'new_turn':False,'native_chat_continuity':'NOT_ATTESTED'}))
    else: raise SystemExit('USAGE')

# Narrow K2 preparation never becomes a turn or a grant. The caller must
# provide an observed original child event and the actual pending command.
def prepare_data(data,ack):
    fields={'claimId','statement','sourceId','sourceType','relation','observedAt','sourceFingerprint','sourceBody','expiresAt'}
    return (ack=='CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY' and type(data) is dict
            and set(data)<=fields and all(type(data.get(k)) is str and data[k].strip() for k in ('claimId','statement','sourceId'))
            and data.get('sourceType') in ('user','document') and data.get('relation') in ('SUPPORT','CONTRADICT')
            and all(type(v) is str or v is None for v in data.values())
            and len(json.dumps(data,ensure_ascii=False,separators=(',',':')).encode('utf-16-le'))<=16384)

def preparation_matches(e,pending,prior,head,readback):
    import hashlib
    try:
        raw=json.dumps(['ADD_EVIDENCE',pending['data'],pending['session'],False],ensure_ascii=False,separators=(',',':'))
        fp=hashlib.sha256(raw.encode()).hexdigest()
        keys={'schema','status','basis','request_id','session','source_git_head','request_sha256','new_turn','answer','oneshell','authority','external_truth','seq','turn','state_sha256'}
        return (set(e)==keys and e['schema']=='ikant-edu-k2-preparation/1' and e['status']=='APPLIED'
                and e['basis']==('SAME_ID_LOCAL_READBACK' if readback else 'OWNER_COMMAND_OBSERVED')
                and e['request_id']==pending['requestId'] and e['session']==pending['session'] and e['source_git_head']==head and e['request_sha256']==fp
                and e['new_turn'] is False and e['answer'] is None and e['oneshell'] is None and type(e['authority']) is int and e['authority']==0 and e['external_truth']=='NOT_ATTESTED'
                and type(e['seq']) is int and type(e['turn']) is int and 0<=e['turn']<e['seq']<=9007199254740991
                and type(prior['seq']) is int and type(prior['turn']) is int and e['seq']==prior['seq']+1 and e['turn']==prior['turn'] and re.fullmatch('[0-9a-f]{64}',e['state_sha256']) is not None)
    except (ValueError,TypeError,KeyError,AttributeError):return False

# CANARY UX: pure startup plan; the independently authorized Host owns launch.
# Inputs are observations of existing gates, not a user JSON authorization API.
def plan_focus_launch(*, mode, diary_disposition, source_verified, operator_observed, preflight, live=False, unresolved=False, lost=False):
    if unresolved is not False:return 'RECONCILE_SAME_ID'
    if lost is not False:return 'RECOVER_OR_STOP'
    if live is not False:return 'KEEP_LIVE_PIN'
    if source_verified is not True:return 'VERIFY_SOURCE'
    if diary_disposition not in ('READY_SCOPED','OPTED_OUT'):return 'DIARY_CHOICE_OR_GRANT_REQUIRED'
    if mode not in ('OFF','SHADOW','CANARY'):return 'CHOOSE_MODE'
    if mode=='CANARY' and (operator_observed is not True or type(preflight) is not dict or set(preflight)!={'schema','mode','status','ledger','turn_authorization','authority','admitted','ledger_write'} or preflight.get('ledger') not in ('GENESIS_ONLY','WATERMARK_CHECK_DEFERRED_TO_CORE') or preflight.get('schema')!='ikant-focus-launch-preflight/1' or preflight.get('status')!='PREFLIGHT_SCOPED' or preflight.get('mode')!='CANARY' or preflight.get('admitted') is not False or preflight.get('ledger_write') is not False or preflight.get('turn_authorization')!='NOT_ATTESTED' or type(preflight.get('authority')) is not int or preflight['authority']!=0):
        return 'CANARY_BLOCKED_EXPLICIT_BASELINE_CHOICE'
    return 'FRESH_LAUNCH_CANDIDATE_'+mode # never an effect, grant or launch command

# Same-process read-only binding. A response is private, not A or a grant.
import hashlib, time

def _hash(s):return hashlib.sha256(s.encode('utf-8')).hexdigest()
def _hex(v):return type(v) is str and re.fullmatch('[0-9a-f]{64}',v) is not None
def _name(v):return type(v) is str and re.fullmatch('[A-Za-z0-9_-]{1,90}',v) is not None
_BIND_FIELDS={'schema','source_head','request_id','mode','principal','session','claimId','requestSha256','stateSha256','stateSeq','address','rawRequestSha256','turn','status','authority','new_turn','answer','oneshell','external'}

def focus_binding_matches(e,q,prior,head,mode,normalize=None):
    try:
        if set(e)!=_BIND_FIELDS or e['schema']!='ikant-focus-binding/1' or e['source_head']!=head or e['request_id']!=q['requestId'] or e['session']!=q['session'] or e['principal']!='session-chat-local' or e['mode']!=mode:return False
        if e['new_turn'] is not False or e['answer'] is not None or e['oneshell'] is not None or type(e['authority']) is not int or e['authority']!=0 or e['external']!='NOT_ATTESTED':return False
        if e['rawRequestSha256']!=_hash(q['text']) or not _hex(e['requestSha256']) or not _hex(e['stateSha256']):return False
        if normalize is not None and e['requestSha256']!=_hash(normalize(q['text'])):return False
        if type(e['stateSeq']) is not int or type(e['turn']) is not int or not 0<=e['turn']<=e['stateSeq']<=9007199254740991:return False
        if e['stateSeq']!=prior['seq'] or e['turn']!=prior['turn'] or ('state_sha256' in prior and prior['state_sha256']!=e['stateSha256']):return False
        if e['status']=='NO_BINDING':return e['address'] is None and e['claimId'] is None
        if prior['seq']==0:return False # a new ephemeral session has no attributed claims
        if e['status']!='BINDING_CANDIDATE_NOT_AUTHORIZED' or not _name(e['claimId']) or not _hex(e['address']):return False
        body={k:e[k] for k in ('principal','session','claimId','requestSha256','stateSha256','stateSeq')}
        return e['address']==_hash(json.dumps(body,sort_keys=True,separators=(',',':'),ensure_ascii=False))
    except (ValueError,TypeError,KeyError,AttributeError):return False

def accept_focus_binding(c,e,normalize):
    q=c.focus_query
    # An unexpected output cannot be mistaken for an ordinary owner or a grant.
    if not focus_binding_matches(e,q,c._preparation_prior(),c.head,c.focus_launch_mode,normalize):raise ValueError('FOCUS_BINDING_NOT_CORRELATED')
    c.focus_reply=dict(e);c.focus_query=None;c.changed.notify_all()

def focus_binding(c,obj,normalize,*,publication=False):
    if set(obj)!={'op','text','requestId','expectedPin'} or obj['op']!='focus_binding' or not _name(obj['requestId']) or type(obj['text']) is not str or not normalize(obj['text']) or len(obj['text'].encode('utf-16-le'))>8192 or re.search('[\x00-\x08\x0b\x0c\x0e-\x1f]',obj['text']):raise ValueError('FOCUS_BINDING_ARGUMENT')
    with c.changed:
        pending=getattr(c,'focus_pending',None)
        if getattr(c,'focus_channel',None) and publication is not True:raise ValueError('FOCUS_AUTOMATIC_ROUTE_ONLY')
        if pending and (publication is not True or pending['request']!=obj):raise ValueError('FOCUS_PUBLICATION_PENDING')
        observed=c.projection_status()
        if pending and publication is True:observed={**observed,'focus_read_pending':c.focus_query is not None}
        if c.focus_query is not None or not c.boot or not c.diary_ready or c.out or obj['requestId'] in c.used_ids or not (c.allow_prepare or c.focus_launch_mode=='CANARY') or c._preparation_prior() is None or assess(obj['expectedPin'],observed)!='SAME_PROCESS_LOCAL_OBSERVATION':raise ValueError('FOCUS_BINDING_BLOCKED')
        c.focus_reply=None
        c.focus_query={'event':'focus_binding','text':obj['text'],'requestId':obj['requestId'],'session':c.session,'persist':False}
        c._send(c.focus_query)
        end=time.monotonic()+1.5
        while c.focus_reply is None and not c.failed and not c.closed:
            left=end-time.monotonic()
            if left<=0:break
            c.changed.wait(left)
        if c.focus_reply is None:raise ValueError('FOCUS_BINDING_READBACK_PENDING')
        return {'status':'OBSERVATION_ONLY','binding':c.focus_reply,'authority':0,'new_turn':False}

# Private local operator transport only. Endpoint and peer UID come from a
# separately provisioned operator, not a conversational input. A kernel peer
# witness is NOT independent issuer authorization. Never retry a publication.
def _private_exchange(port,obj,uid,timeout,*,expected_identity=None):
    port=pathlib.Path(port)
    if type(uid) is not int or uid<0 or not port.is_absolute() or port.resolve()!=port:raise ValueError('FOCUS_CHANNEL_SCOPE')
    d=port.parent.lstat();s=port.lstat()
    if expected_identity is not None and (s.st_dev,s.st_ino)!=expected_identity:raise ValueError('FOCUS_CHANNEL_EPOCH_DRIFT')
    if not stat.S_ISDIR(d.st_mode) or d.st_uid!=uid or stat.S_IMODE(d.st_mode)!=0o700 or not stat.S_ISSOCK(s.st_mode) or s.st_uid!=uid or stat.S_IMODE(s.st_mode)!=0o600:raise ValueError('FOCUS_CHANNEL_SCOPE')
    with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as conn:
        conn.settimeout(timeout);conn.connect(str(port));_,actual,_=struct.unpack('3i',conn.getsockopt(socket.SOL_SOCKET,socket.SO_PEERCRED,12));now=port.lstat()
        if actual!=uid or (now.st_dev,now.st_ino)!=(s.st_dev,s.st_ino):raise ValueError('FOCUS_CHANNEL_PEER')
        end=time.monotonic()+timeout
        conn.sendall((json.dumps(obj,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n').encode())
        raw=b''
        while b'\n' not in raw and len(raw)<=8192:
            left=end-time.monotonic()
            if left<=0:raise ValueError('FOCUS_CHANNEL_DEADLINE')
            conn.settimeout(left);chunk=conn.recv(min(4096,8193-len(raw)))
            if not chunk:break
            raw+=chunk
    if not raw.endswith(b'\n') or len(raw)>8192:raise ValueError('FOCUS_CHANNEL_READBACK')
    value=json.loads(raw,object_pairs_hook=unique)
    if type(value) is not dict:raise ValueError('FOCUS_CHANNEL_READBACK')
    return value

def _publication_envelope(binding):
    # No raw user text, trust keys, claim statement or source body is forwarded.
    return {'schema':'ikant-focus-publication-request/1',**{k:binding[k] for k in ('source_head','request_id','principal','session','claimId','requestSha256','stateSha256','stateSeq','address')}}

def _publication_reply_matches(reply,request):
    return (type(reply) is dict and set(reply)=={'schema','source_head','request_id','address','status'} and reply['schema']=='ikant-focus-publication/1' and reply['source_head']==request['source_head'] and reply['request_id']==request['request_id'] and reply['address']==request['address'] and reply['status'] in ('DENIED','UNAVAILABLE','REQUIRES_SUBJECT_CONSENT','PUBLICATION_REPORTED'))

def request_focus_publication(*,carrier_port,expected_pin,text,request_id,broker_port,broker_uid,sharing_authorizer):
    """Trusted Host adapter. No signing, grant creation, nonce use or turn dispatch.
    Publication uncertainty is reported, not retried. The Core owns authorization.
    The caller must separately authorize any actual operator service invocation.
    """
    def result(status):return {'status':status,'authority':0,'turn_authorization':'NOT_ATTESTED','new_turn':False,'automatic_retry':False}
    q={'op':'focus_binding','text':text,'requestId':request_id,'expectedPin':expected_pin}
    try:
        p=observe(carrier_port)['projection']
        if assess(expected_pin,p)!='SAME_PROCESS_LOCAL_OBSERVATION':return result('SESSION_BLOCKED')
        veto=p.get('focus_revocation')
        if veto:return result('BASELINE_ONLY' if veto.get('status')=='REVOKED_LOCAL' and veto.get('effective_mode')=='SHADOW' else 'SESSION_BLOCKED')
        if (p.get('focus_launch') or {}).get('mode_requested')!='CANARY' or (p.get('focus_preflight_at_launch') or {}).get('status')!='PREFLIGHT_SCOPED':return result('BASELINE_ONLY')
        first=_private_exchange(carrier_port,q,os.geteuid(),3)
        if first.get('status')!='OBSERVATION_ONLY' or first.get('new_turn') is not False or type(first.get('authority')) is not int or first['authority']!=0:return result('BINDING_UNAVAILABLE')
        b=first['binding'];prior=p.get('prepared_state') or (p.get('last_terminal') or {}).get('owner_observed') or {'seq':0,'turn':0}
        if not focus_binding_matches(b,{'text':text,'requestId':request_id,'session':expected_pin['session']},prior,expected_pin['source_head'],'CANARY'):return result('BINDING_UNAVAILABLE')
        if b['status']!='BINDING_CANDIDATE_NOT_AUTHORIZED':return result('NO_BINDING')
        request=_publication_envelope(b)
        if not callable(sharing_authorizer) or sharing_authorizer(dict(request)) is not True:return result('OPERATOR_SHARING_NOT_AUTHORIZED')
    except (OSError,ValueError,TypeError,KeyError,AttributeError):return result('BINDING_UNAVAILABLE')
    try:
        reply=_private_exchange(broker_port,request,broker_uid,3)
        if not _publication_reply_matches(reply,request):return result('PUBLICATION_NOT_ATTESTED')
        if reply['status']!='PUBLICATION_REPORTED':return result(reply['status'])
        # Re-read after the external request; an old publication cannot bind a new state.
        after=_private_exchange(carrier_port,q,os.geteuid(),3)
        if after!=first:return result('BINDING_CHANGED_OR_UNAVAILABLE')
        return result('PUBLICATION_REPORTED_CORE_RECHECK_REQUIRED')
    except (OSError,ValueError,TypeError,KeyError,AttributeError):return result('PUBLICATION_NOT_ATTESTED')

# Publication status is not a turn command. In particular a lost response may
# conceal a late signed publication; never promise a baseline or retry it.
def plan_focus_dispatch(report, *, continuity_observed, pending_text_matches):
    if continuity_observed is not True or pending_text_matches is not True:
        return 'RECONCILE_SAME_ID_OR_STOP'
    if type(report) is not dict or set(report)!={'status','authority','turn_authorization','new_turn','automatic_retry'} or type(report.get('authority')) is not int or report['authority']!=0 or report['turn_authorization']!='NOT_ATTESTED' or report['new_turn'] is not False or report['automatic_retry'] is not False:
        return 'STOP_UNATTESTED_PUBLICATION'
    status=report['status']
    if status=='REQUIRES_SUBJECT_CONSENT':return 'EXPLICIT_SUBJECT_CONSENT_OR_STOP'
    if status in ('BASELINE_ONLY','NO_BINDING','DENIED','OPERATOR_SHARING_NOT_AUTHORIZED','PUBLICATION_REPORTED_CORE_RECHECK_REQUIRED'):
        return 'ONE_ORIGINAL_TURN_CANDIDATE_CONFIGURED_PROFILE'
    return 'STOP_RECONCILE_PUBLICATION_SAME_ID'


# N8: the launch profile is operator-supplied, not a conversational input.
# File ownership is a local boundary, NOT independent proof of sharing consent.
def load_focus_channel(head, session, environ):
    path=pathlib.Path(environ.get('IKANT_OPERATOR_FOCUS_CHANNEL',''))
    uid=os.geteuid()
    if not path.is_absolute() or path.resolve(strict=True)!=path:raise ValueError('FOCUS_CHANNEL_CONFIG_REQUIRED')
    d=path.parent.lstat()
    if not stat.S_ISDIR(d.st_mode) or d.st_uid!=uid or stat.S_IMODE(d.st_mode)!=0o700:raise ValueError('FOCUS_CHANNEL_CONFIG_SCOPE')
    fd=os.open(path,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
    with os.fdopen(fd,'rb') as f:
        st=os.fstat(f.fileno())
        if not stat.S_ISREG(st.st_mode) or st.st_uid!=uid or st.st_nlink!=1 or stat.S_IMODE(st.st_mode)!=0o600 or not 0<st.st_size<=4096:raise ValueError('FOCUS_CHANNEL_CONFIG_SCOPE')
        raw=f.read(4097)
        if len(raw)!=st.st_size:raise ValueError('FOCUS_CHANNEL_CONFIG_DRIFT')
    cfg=json.loads(raw,object_pairs_hook=unique)
    if type(cfg) is not dict or set(cfg)!={'source_head','session','principal','broker_socket','broker_uid','sharing_scope'} or cfg['source_head']!=head or cfg['session']!=session or cfg['principal']!='session-chat-local' or cfg['sharing_scope']!='OPERATOR_APPROVED_MINIMIZED_BINDING' or type(cfg['broker_uid']) is not int or cfg['broker_uid']<0 or type(cfg['broker_socket']) is not str:raise ValueError('FOCUS_CHANNEL_CONFIG_BINDING')
    port=pathlib.Path(cfg['broker_socket']);peer=cfg['broker_uid']
    if not port.is_absolute() or port.resolve(strict=True)!=port:raise ValueError('FOCUS_CHANNEL_SCOPE')
    d=port.parent.lstat();st=port.lstat()
    if not stat.S_ISDIR(d.st_mode) or d.st_uid!=peer or stat.S_IMODE(d.st_mode)!=0o700 or not stat.S_ISSOCK(st.st_mode) or st.st_uid!=peer or stat.S_IMODE(st.st_mode)!=0o600:raise ValueError('FOCUS_CHANNEL_SCOPE')
    identity=(st.st_dev,st.st_ino)
    query={'schema':'ikant-focus-operator-readiness-request/1','source_head':head,'session':session,'principal':cfg['principal']}
    observed=_private_exchange(port,query,peer,3,expected_identity=identity)
    if observed!={**query,'schema':'ikant-focus-operator-readiness/1','status':'OPERATOR_CHANNEL_SCOPED','authority':0,'turn_authorization':'NOT_ATTESTED'} or type(observed.get('authority')) is not int:raise ValueError('FOCUS_OPERATOR_READINESS_UNOBSERVED')
    return {**cfg,'socket_identity':identity}

def _automatic_binding(c,q,normalize):
    reply=focus_binding(c,q,normalize,publication=True)
    if reply.get('status')!='OBSERVATION_ONLY' or type(reply.get('authority')) is not int or reply.get('authority')!=0 or reply.get('new_turn') is not False:raise ValueError('FOCUS_BINDING_UNAVAILABLE')
    observed=c.projection_status()
    if c.focus_pending:observed={**observed,'focus_read_pending':c.focus_query is not None}
    if assess(q['expectedPin'],observed)!='SAME_PROCESS_LOCAL_OBSERVATION':raise ValueError('FOCUS_BINDING_CONTINUITY')
    return reply['binding']

def _automatic_reply(c,request,*,readback=False):
    cfg=c.focus_channel
    if not cfg or cfg['source_head']!=c.head or cfg['session']!=c.session:raise ValueError('FOCUS_CHANNEL_CONFIG_BINDING')
    # The channel is pinned at fresh launch; peer identity is rechecked on every call.
    wire={**request,'schema':'ikant-focus-publication-readback-request/1'} if readback else request
    reply=_private_exchange(cfg['broker_socket'],wire,cfg['broker_uid'],3,expected_identity=cfg['socket_identity'])
    if not _publication_reply_matches(reply,request):raise ValueError('FOCUS_PUBLICATION_UNCORRELATED')
    return reply['status']

def _focus_stage(c,status):
    c.focus_pending['status']=status
    c._save()

def automatic_focus_turn(c,text,request_id,expected_pin,normalize):
    """Inside the original carrier's lock, before its existing turn prewrite.
    No signing, nonce, A, state write or dispatch here. The original turn owns it.
    The pending record is kept until the original turn prewrite replaces it.
    """
    if c.focus_launch_mode!='CANARY':return
    if effective_focus_mode(c)=='SHADOW':return
    if revocation_pending(c):raise ValueError('FOCUS_REVOCATION_PENDING')
    if not c.focus_channel:raise ValueError('FOCUS_OPERATOR_CHANNEL_REQUIRED')
    q={'op':'focus_binding','text':text,'requestId':request_id,'expectedPin':expected_pin}
    if c.focus_pending:
        if c.focus_pending['request']!=q or c.focus_pending['status']!='READBACK_READY':raise ValueError('FOCUS_PUBLICATION_RECONCILE_SAME_ID')
        b=_automatic_binding(c,q,normalize)
        if b['status']!='BINDING_CANDIDATE_NOT_AUTHORIZED' or _publication_envelope(b)!=c.focus_pending['envelope']:
            _focus_stage(c,'PUBLICATION_UNCERTAIN');raise ValueError('FOCUS_BINDING_CHANGED')
        return
    b=_automatic_binding(c,q,normalize)
    if b['status']=='NO_BINDING':return
    if b['status']!='BINDING_CANDIDATE_NOT_AUTHORIZED':raise ValueError('FOCUS_BINDING_UNAVAILABLE')
    request=_publication_envelope(b)
    c.focus_pending={'request':q,'envelope':request,'status':'ATTEMPT'}
    c._save() # durable before any external publication attempt
    try:
        status=_automatic_reply(c,request)
        if status=='DENIED':return # original configured Core still owns decision
        if status=='REQUIRES_SUBJECT_CONSENT':
            _focus_stage(c,'SUBJECT_CONSENT_REQUIRED')
            raise ValueError('FOCUS_SUBJECT_CONSENT_REQUIRED')
        if status!='PUBLICATION_REPORTED':raise ValueError('FOCUS_PUBLICATION_UNCERTAIN')
        after=_automatic_binding(c,q,normalize)
        if after!=b:raise ValueError('FOCUS_BINDING_CHANGED')
    except (OSError,ValueError,TypeError,KeyError):
        if c.focus_pending['status']!='SUBJECT_CONSENT_REQUIRED':_focus_stage(c,'PUBLICATION_UNCERTAIN')
        raise

def reconcile_automatic_focus(c,normalize):
    """Read-only broker operation, original ID/address only; never forwards issuer request.
    It may mark a local operational recovery ready, but never dispatches a turn.
    """
    p=c.focus_pending
    if not p or c.failed or c.closed or c.focus_query is not None or c.pending:raise ValueError('FOCUS_RECONCILIATION_BLOCKED')
    observed={**c.projection_status(),'focus_read_pending':False}
    if assess(p['request']['expectedPin'],observed)!='SAME_PROCESS_LOCAL_OBSERVATION':raise ValueError('FOCUS_RECONCILIATION_CONTINUITY')
    if _automatic_reply(c,p['envelope'],readback=True)!='PUBLICATION_REPORTED':raise ValueError('FOCUS_PUBLICATION_STILL_UNCERTAIN')
    b=_automatic_binding(c,p['request'],normalize)
    if b['status']!='BINDING_CANDIDATE_NOT_AUTHORIZED' or _publication_envelope(b)!=p['envelope']:raise ValueError('FOCUS_BINDING_CHANGED')
    _focus_stage(c,'READBACK_READY')


def channel_preflight(packet,head,session,environ):
    try:load_focus_channel(head,session,environ);return packet
    except (OSError,ValueError,TypeError,KeyError):return {**packet,'status':'OPERATOR_CHANNEL_UNAVAILABLE'}


def require_focus_channel(head,session,environ):
    try:return load_focus_channel(head,session,environ)
    except (OSError,ValueError,TypeError,KeyError):raise ValueError('OPERATOR_CHANNEL_UNAVAILABLE') from None

# Local one-way veto. It removes selection only, not the original configuration,
# any external signed consent/release, or an already admitted decision.
def revocation_journal(c):
    row=getattr(c,'focus_revocation',None)
    return {'focus_revocation':row} if row else {}

def revocation_pending(c):
    row=getattr(c,'focus_revocation',None)
    return bool(row and row['status']=='ATTEMPT')

def effective_focus_mode(c):
    row=getattr(c,'focus_revocation',None)
    return 'SHADOW' if row and row['status']=='REVOKED_LOCAL' else c.focus_launch_mode

def revocation_projection(c,check):
    row=getattr(c,'focus_revocation',None)
    if not row:return {}
    matched=check=='MATCHED_LOCAL_READBACK' and c.process.poll() is None and not c.failed and not c.closed
    return {'focus_revocation':{'status':row['status'] if matched else 'NOT_ATTESTED',
        'configured_mode':c.focus_launch_mode,'effective_mode':'SHADOW' if row['status']=='REVOKED_LOCAL' and matched else 'NOT_ATTESTED',
        'request_id':row['request']['requestId'],'authority':0,'external_revocation':'NOT_ATTESTED','new_turn':False}}

def revoke_focus(c,obj):
    if set(obj)!={'op','requestId','expectedPin','ack'} or obj['op']!='focus_revoke' or not _name(obj['requestId']) or obj['ack']!='CALLER_REVOKES_LOCAL_CANARY':raise ValueError('FOCUS_REVOCATION_ARGUMENT')
    with c.changed:
        if c.focus_launch_mode!='CANARY' or not c.focus_channel or getattr(c,'focus_revocation',None) or c.focus_query is not None or not c.boot or not c.diary_ready or c.out or obj['requestId'] in c.used_ids:raise ValueError('FOCUS_REVOCATION_BLOCKED')
        p=c.focus_pending
        if p and (p['status']!='READBACK_READY' or p['request']['requestId']==obj['requestId']):raise ValueError('FOCUS_PUBLICATION_RECONCILE_SAME_ID')
        observed=c.projection_status()
        if p:observed={**observed,'focus_read_pending':False}
        if assess(obj['expectedPin'],observed)!='SAME_PROCESS_LOCAL_OBSERVATION':raise ValueError('FOCUS_REVOCATION_CONTINUITY')
        event={'event':'focus_revoke','requestId':obj['requestId'],'session':c.session,'source_head':c.head,'ack':obj['ack']}
        c.focus_revocation={'status':'ATTEMPT','request':dict(obj),'event':event}
        c.focus_query=event
        c.field_owner=c.field_diary=c.field_focus=None
        c._save() # durable before one-way local veto
        c._send(event)
        return {'status':'REVOCATION_ATTEMPTED','authority':0,'new_turn':False}

def readback_revocation(c):
    row=getattr(c,'focus_revocation',None)
    if not revocation_pending(c) or c.focus_query!=row['event'] or c.failed or c.closed or c.pending or c.reconciling or c.diary_command:raise ValueError('FOCUS_REVOCATION_READBACK_BLOCKED')
    observed={**c.projection_status(),'focus_read_pending':False}
    if assess(row['request']['expectedPin'],observed)!='SAME_PROCESS_LOCAL_OBSERVATION':raise ValueError('FOCUS_REVOCATION_CONTINUITY')
    c._send({**row['event'],'event':'focus_revoke_readback'})

def accept_focus_revocation(c,e):
    row=getattr(c,'focus_revocation',None)
    if not row:raise ValueError('FOCUS_REVOCATION_UNCORRELATED')
    expected={'schema':'ikant-focus-local-revocation/1','source_head':c.head,'session':c.session,'request_id':row['request']['requestId'],'status':'REVOKED_LOCAL','configured_mode':'CANARY','effective_mode':'SHADOW','new_turn':False,'authority':0,'external_revocation':'NOT_ATTESTED'}
    if e!=expected or type(e.get('authority')) is not int or e.get('new_turn') is not False:raise ValueError('FOCUS_REVOCATION_UNCORRELATED')
    if row['status']=='REVOKED_LOCAL':return # identical late readback, no new effect
    if row['status']!='ATTEMPT' or c.focus_query!=row['event']:raise ValueError('FOCUS_REVOCATION_UNCORRELATED')
    if c.focus_pending:
        if c.focus_pending['status']!='READBACK_READY':raise ValueError('FOCUS_PUBLICATION_RECONCILE_SAME_ID')
        row['retired_publication']=c.focus_pending
        c.used_ids.add(c.focus_pending['request']['requestId'])
        c.focus_pending=None
    row['status']='REVOKED_LOCAL';row['receipt']=dict(e)
    c.used_ids.add(row['request']['requestId'])
    c.focus_query=None;c._save();c.changed.notify_all()
