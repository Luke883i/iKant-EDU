#!/usr/bin/env python3
"""Operator-only local publication coordinator. No signer, grant or cognitive writer.

An independently provisioned issuer service receives the minimized N6 request,
obtains the real consent/release/ticket, and publishes the signed rotation file.
This broker correlates the request and observes the actual delivery through the
original Focus Trust Policy. It never authorizes or invokes a cognitive turn.
"""
import argparse
import hashlib
import importlib.util
import json
import os
import pathlib
import re
import socket
import stat
import struct
import subprocess
import time

ROOT = pathlib.Path(__file__).resolve().parents[1]
KEYS = {'source_head', 'principal', 'session', 'listen_socket', 'issuer_socket',
        'host_uid', 'issuer_uid', 'attempt_directory'}
FIELDS = {'schema', 'source_head', 'request_id', 'principal', 'session', 'claimId',
          'requestSha256', 'stateSha256', 'stateSeq', 'address'}
IDENT = re.compile(r'[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}')
HEX = re.compile(r'[0-9a-f]{64}')
HEAD = re.compile(r'[0-9a-f]{40}')
FOCUS_KEYS = frozenset('IKANT_FOCUS_'+s for s in (
    'MODE', 'CANARY_ENABLED', 'CANARY_OPERATOR_ACK', 'TRUSTED_ISSUER',
    'CONSENT_ISSUER', 'RELEASE_ISSUER', 'REVOCATION_ISSUER', 'AUDIENCE',
    'ISSUER_PUBLIC_KEY_B64', 'CONSENT_PUBLIC_KEY_B64', 'RELEASE_PUBLIC_KEY_B64',
    'REVOCATION_PUBLIC_KEY_B64', 'ROTATION_DIR', 'ROTATION_GENESIS_SHA256', 'NONCE_DIR'))


def require(ok, code):
    if not ok:
        raise ValueError(code)


def unique(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, 'DUPLICATE_KEY')
        result[key] = value
    return result


def canonical(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=False,
                      separators=(',', ':'), allow_nan=False).encode()


def digest(value):
    return hashlib.sha256(canonical(value)).hexdigest()


def name(value, regex=IDENT):
    return type(value) is str and regex.fullmatch(value) is not None


def directory(path, uid):
    p = pathlib.Path(path)
    require(p.is_absolute() and p.resolve(strict=True) == p, 'DIRECTORY_ALIAS')
    s = p.lstat()
    require(stat.S_ISDIR(s.st_mode) and s.st_uid == uid and
            stat.S_IMODE(s.st_mode) == 0o700, 'DIRECTORY_SCOPE')
    return p


def private_socket(path, uid):
    p = pathlib.Path(path)
    directory(p.parent, uid)
    require(p.is_absolute() and p.resolve(strict=True) == p, 'SOCKET_ALIAS')
    s = p.lstat()
    require(stat.S_ISSOCK(s.st_mode) and s.st_uid == uid and
            stat.S_IMODE(s.st_mode) == 0o600, 'SOCKET_SCOPE')
    return p


def load_config(path):
    p = pathlib.Path(path)
    directory(p.parent, os.geteuid())
    require(p.is_absolute() and p.resolve(strict=True) == p, 'CONFIG_ALIAS')
    fd = os.open(p, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, 'rb') as f:
        s = os.fstat(f.fileno())
        require(stat.S_ISREG(s.st_mode) and s.st_nlink == 1 and
                s.st_uid == os.geteuid() and stat.S_IMODE(s.st_mode) == 0o600 and
                s.st_size <= 8192, 'CONFIG_SCOPE')
        raw = f.read(8193)
    require(len(raw) == s.st_size, 'CONFIG_DRIFT')
    cfg = json.loads(raw, object_pairs_hook=unique)
    require(type(cfg) is dict and set(cfg) == KEYS, 'CONFIG_FIELDS')
    require(name(cfg['source_head'], HEAD) and name(cfg['principal']) and
            cfg['principal'] == 'session-chat-local' and name(cfg['session'],re.compile(r'[A-Za-z0-9_-]{1,90}')) and
            all(type(cfg[k]) is int and cfg[k] >= 0 for k in ('host_uid','issuer_uid')),
            'CONFIG_IDENTITY')
    require(all(type(cfg[k]) is str for k in ('listen_socket','issuer_socket','attempt_directory')),
            'CONFIG_PATHS')
    listen = pathlib.Path(cfg['listen_socket'])
    require(listen.is_absolute() and listen.resolve() == listen, 'LISTEN_ALIAS')
    directory(listen.parent, os.geteuid())
    private_socket(cfg['issuer_socket'], cfg['issuer_uid'])
    attempt = directory(cfg['attempt_directory'], os.geteuid())
    require(listen != pathlib.Path(cfg['issuer_socket']) and attempt != listen.parent and
            attempt != pathlib.Path(cfg['issuer_socket']).parent, 'MIXED_CHANNELS')
    return cfg


def focus_env(cfg):
    values = {k:v for k,v in os.environ.items() if k.startswith('IKANT_FOCUS_')}
    require(set(values) == FOCUS_KEYS and values['IKANT_FOCUS_MODE'] == 'CANARY', 'OPERATOR_PROFILE_MISSING')
    dirs = [directory(values[k], os.geteuid()) for k in
            ('IKANT_FOCUS_ROTATION_DIR','IKANT_FOCUS_NONCE_DIR')]
    dirs.append(directory(cfg['attempt_directory'], os.geteuid()))
    dirs += [directory(pathlib.Path(cfg['listen_socket']).parent, os.geteuid()),
             directory(pathlib.Path(cfg['issuer_socket']).parent, cfg['issuer_uid'])]
    require(all(a != b and a not in b.parents and b not in a.parents
                for i,a in enumerate(dirs) for b in dirs[i+1:]), 'MIXED_PRIVATE_DIRECTORIES')
    return {'PATH':os.environ.get('PATH',''), **values,
            'IKANT_RUNNING_SOURCE_HEAD':cfg['source_head']}


def git(*args):
    return subprocess.check_output(['git','--no-replace-objects',*args], cwd=ROOT,
        env={'PATH':os.environ.get('PATH',''),'GIT_OPTIONAL_LOCKS':'0'},
        stderr=subprocess.DEVNULL, timeout=2).decode().strip()


def source_check(cfg):
    # The operator installs a separately reviewed immutable checkout. This readback
    # is not independent proof of who approved the source or provisioned the keys.
    require(git('rev-parse','HEAD') == cfg['source_head'], 'SOURCE_HEAD_DRIFT')
    tracked=git('ls-tree','-r','-z',cfg['source_head'],'--','src','package.json',
                'scripts/focus-operator-broker.py','scripts/host-continuity.py')
    seen=set()
    for row in tracked.split('\0'):
        if not row:continue
        meta,path=row.split('\t',1);mode,kind,sha=meta.split()
        require(mode=='100644' and kind=='blob','SOURCE_OBJECT')
        p=ROOT/path
        require(p.resolve(strict=True)==p and p.is_file(),'SOURCE_ALIAS')
        b=p.read_bytes();seen.add(path)
        require(hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()==sha,'SOURCE_BLOB_DRIFT')
    require({'scripts/focus-operator-broker.py','scripts/host-continuity.py','package.json',
             'src/focus-trust-policy.mjs','src/store.mjs','src/core.mjs'}<=seen,'SOURCE_INVENTORY')


def binding_ok(q, cfg):
    if type(q) is not dict or set(q) != FIELDS or q['schema'] != 'ikant-focus-publication-request/1':
        return False
    if any(q[k] != cfg[k] for k in ('source_head','principal','session')):
        return False
    if not name(q['request_id'], re.compile(r'[A-Za-z0-9_-]{1,90}')) or not name(q['claimId']):
        return False
    if not all(name(q[k],HEX) for k in ('requestSha256','stateSha256','address')):
        return False
    if type(q['stateSeq']) is not int or not 0 <= q['stateSeq'] <= 9007199254740991:
        return False
    return q['address'] == digest({k:q[k] for k in
        ('principal','session','claimId','requestSha256','stateSha256','stateSeq')})


def attempt_once(q, cfg):
    # Durable publication-attempt fence, distinct from the Core nonce ledger.
    # Never reset automatically, including after a timeout or denied request.
    d = directory(cfg['attempt_directory'], os.geteuid())
    key = digest({k:q[k] for k in ('source_head','principal','session','request_id')})
    for tag in ('id-'+key,'address-'+q['address']):
        fd=os.open(d/(tag+'.attempt'),os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,0o600)
        with os.fdopen(fd,'wb') as f:
            f.write(canonical({'request_id':q['request_id'],'address':q['address']})+b'\n');f.flush();os.fsync(f.fileno())
        df=os.open(d,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW)
        try:os.fsync(df)
        finally:os.close(df)


def attempt_matches(q,cfg):
    d=directory(cfg['attempt_directory'],os.geteuid())
    key=digest({k:q[k] for k in ('source_head','principal','session','request_id')})
    expected=canonical({'request_id':q['request_id'],'address':q['address']})+b'\n'
    for tag in ('id-'+key,'address-'+q['address']):
        fd=os.open(d/(tag+'.attempt'),os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
        with os.fdopen(fd,'rb') as f:
            st=os.fstat(f.fileno())
            require(stat.S_ISREG(st.st_mode) and st.st_uid==os.geteuid() and st.st_nlink==1 and stat.S_IMODE(st.st_mode)==0o600 and st.st_size==len(expected),'ATTEMPT_SCOPE')
            require(f.read(len(expected)+1)==expected,'ATTEMPT_BINDING')
    return True


def node_readback(env, q=None, timeout=1.0):
    # Actual trust owner, no signing, SQLite access, nonce reservation or grant.
    code = """import {inspectFocusLaunchReadiness,readOperatorFocusContext} from './src/focus-trust-policy.mjs';
import {readFileSync} from 'node:fs';
const q=JSON.parse(readFileSync(0,'utf8'));
const ready=inspectFocusLaunchReadiness();
const c=q&&ready.status==='PREFLIGHT_SCOPED'?readOperatorFocusContext({...q,now:new Date().toISOString()}):null;
console.log(JSON.stringify({preflight:ready.status,delivery:!!c}));"""
    r = subprocess.run(['node','--input-type=module','-e',code],cwd=ROOT,env=env,
        input=canonical(q), stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=timeout)
    require(r.returncode == 0 and len(r.stdout) <= 1024,'TRUST_READBACK_UNAVAILABLE')
    v = json.loads(r.stdout,object_pairs_hook=unique)
    require(type(v) is dict and set(v)=={'preflight','delivery'} and type(v['delivery']) is bool,
            'TRUST_READBACK_INVALID')
    return v


def receive(conn, deadline, limit=8192):
    raw = b''
    while b'\n' not in raw and len(raw)<=limit:
        left=deadline-time.monotonic()
        require(left>0,'REQUEST_DEADLINE')
        conn.settimeout(left)
        chunk=conn.recv(min(4096,limit+1-len(raw)))
        if not chunk: break
        raw+=chunk
    require(raw.endswith(b'\n') and raw.count(b'\n')==1 and len(raw)<=limit,'REQUEST_BOUND')
    return json.loads(raw,object_pairs_hook=unique)


def reply(q, status):
    return {'schema':'ikant-focus-publication/1', 'source_head':q['source_head'],
            'request_id':q['request_id'], 'address':q['address'], 'status':status}


def handle(q, cfg, env, exchange, deadline):
    require(binding_ok(q,cfg),'REQUEST_SCOPE')
    def remaining():
        left=deadline-time.monotonic()
        require(left>0,'PUBLICATION_DEADLINE')
        return left
    try:
        remaining();attempt_once(q,cfg)
        # Only the independently provisioned issuer can obtain and publish the
        # signed artifacts. It receives exactly the already authorized envelope.
        upstream=exchange(cfg['issuer_socket'],q,cfg['issuer_uid'],min(1.0,remaining()))
        require(type(upstream) is dict and upstream==reply(q,upstream.get('status')) and
                upstream['status'] in ('DENIED','UNAVAILABLE','REQUIRES_SUBJECT_CONSENT','PUBLICATION_REPORTED'),
                'ISSUER_REPLY_INVALID')
        if upstream['status']!='PUBLICATION_REPORTED':return upstream
        v=node_readback(env,q,min(1.0,remaining()))
        if v['preflight']!='PREFLIGHT_SCOPED' or v['delivery'] is not True:
            return reply(q,'UNAVAILABLE')
        # A matched signed delivery is NOT a checked ticket/consent/release or
        # fresh watermark, much less an authorized cognitive decision.
        return reply(q,'PUBLICATION_REPORTED')
    except (OSError,ValueError,TypeError,KeyError,subprocess.SubprocessError):
        return reply(q,'UNAVAILABLE')


def reconcile_publication(q,cfg,env,deadline):
    # Read-only same-ID observation; never sends a second issuer request.
    require(type(q) is dict and q.get('schema')=='ikant-focus-publication-readback-request/1','READBACK_SCHEMA')
    q={**q,'schema':'ikant-focus-publication-request/1'}
    require(binding_ok(q,cfg),'REQUEST_SCOPE')
    try:
        require(attempt_matches(q,cfg),'ATTEMPT_NOT_OBSERVED')
        remaining=deadline-time.monotonic();require(remaining>0,'PUBLICATION_DEADLINE')
        v=node_readback(env,q,min(1.0,remaining))
        if v['preflight']=='PREFLIGHT_SCOPED' and v['delivery'] is True:return reply(q,'PUBLICATION_REPORTED')
    except (OSError,ValueError,TypeError,KeyError,subprocess.SubprocessError):pass
    return reply(q,'UNAVAILABLE')


def readiness(q,cfg,env,deadline):
    expected={'schema':'ikant-focus-operator-readiness-request/1',**{k:cfg[k] for k in ('source_head','session','principal')}}
    require(q==expected,'READINESS_SCOPE')
    private_socket(cfg['issuer_socket'],cfg['issuer_uid'])
    remaining=deadline-time.monotonic();require(remaining>0,'READINESS_DEADLINE')
    observed=node_readback(env,timeout=min(1.0,remaining))
    require(observed=={'preflight':'PREFLIGHT_SCOPED','delivery':False},'READINESS_NOT_SCOPED')
    return {**expected,'schema':'ikant-focus-operator-readiness/1','status':'OPERATOR_CHANNEL_SCOPED','authority':0,'turn_authorization':'NOT_ATTESTED'}


def serve_request(conn,cfg,env,exchange):
    _,uid,_=struct.unpack('3i',conn.getsockopt(socket.SOL_SOCKET,socket.SO_PEERCRED,12))
    require(uid==cfg['host_uid'],'HOST_PEER_MISMATCH')
    deadline=time.monotonic()+2.5
    q=receive(conn,deadline)
    source_check(cfg)
    if type(q) is dict and q.get('schema')=='ikant-focus-operator-readiness-request/1':result=readiness(q,cfg,env,deadline)
    else:result=reconcile_publication(q,cfg,env,deadline) if type(q) is dict and q.get('schema')=='ikant-focus-publication-readback-request/1' else handle(q,cfg,env,exchange,deadline)
    conn.settimeout(max(0.01,deadline-time.monotonic()))
    conn.sendall(canonical(result)+b'\n')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--config',required=True)
    parser.add_argument('--serve',action='store_true',help='operator-only explicit service launch')
    args=parser.parse_args()
    cfg=load_config(args.config);env=focus_env(cfg);source_check(cfg)
    status=node_readback(env)
    if status['preflight']!='PREFLIGHT_SCOPED':raise SystemExit('OPERATOR_PREFLIGHT_BLOCKED:'+status['preflight'])
    if not args.serve:
        print(json.dumps({'status':'OPERATOR_PREFLIGHT_SCOPED','authority':0,
            'issuer_authority':'NOT_ATTESTED','turn_authorization':'NOT_ATTESTED'}));return
    spec=importlib.util.spec_from_file_location('host_continuity',ROOT/'scripts/host-continuity.py')
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    path=pathlib.Path(cfg['listen_socket']);os.umask(0o077)
    with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as server:
        # Never unlink an existing socket, restart a live instance or infer recovery.
        server.bind(str(path));os.chmod(path,0o600);s=path.lstat();server.listen(1)
        try:
            while True:
                conn,_=server.accept()
                with conn:
                    try:
                        serve_request(conn,cfg,env,mod._private_exchange)
                    except (OSError,ValueError,TypeError,KeyError,subprocess.SubprocessError):
                        pass # fail closed; no response or new attempt on invalid input
        finally:
            now=path.lstat()
            if (now.st_dev,now.st_ino)==(s.st_dev,s.st_ino):path.unlink()


if __name__=='__main__':
    main()
