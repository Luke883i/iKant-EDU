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
