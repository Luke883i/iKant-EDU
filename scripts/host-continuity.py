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

def focus_binding(c,obj,normalize):
    if set(obj)!={'op','text','requestId','expectedPin'} or obj['op']!='focus_binding' or not _name(obj['requestId']) or type(obj['text']) is not str or not normalize(obj['text']) or len(obj['text'].encode('utf-16-le'))>8192 or re.search('[\x00-\x08\x0b\x0c\x0e-\x1f]',obj['text']):raise ValueError('FOCUS_BINDING_ARGUMENT')
    with c.changed:
        if c.focus_query is not None or not c.boot or not c.diary_ready or c.out or obj['requestId'] in c.used_ids or not (c.allow_prepare or c.focus_launch_mode=='CANARY') or c._preparation_prior() is None or assess(obj['expectedPin'],c.projection_status())!='SAME_PROCESS_LOCAL_OBSERVATION':raise ValueError('FOCUS_BINDING_BLOCKED')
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
def _private_exchange(port,obj,uid,timeout):
    port=pathlib.Path(port)
    if type(uid) is not int or uid<0 or not port.is_absolute() or port.resolve()!=port:raise ValueError('FOCUS_CHANNEL_SCOPE')
    d=port.parent.lstat();s=port.lstat()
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
