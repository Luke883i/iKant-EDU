"""AEB/1: retain native assurance bytes for CORA, not execute or vote on tests."""
from __future__ import annotations
import argparse, hashlib, json, os, re, stat, subprocess
from pathlib import Path

LIMITS = {'context.json': 256_000, 'native.tap': 4*1024*1024,
          'physical-context.json': 256_000, 'physical.json': 4*1024*1024}

def encode(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=True, separators=(',', ':'), allow_nan=False).encode('ascii')

def digest(raw):
    return hashlib.sha256(raw).hexdigest()

def read_regular(path, limit):
    fd=os.open(path, os.O_RDONLY | os.O_NONBLOCK | os.O_NOFOLLOW)
    with os.fdopen(fd, 'rb') as stream:
        a=os.fstat(stream.fileno())
        if not stat.S_ISREG(a.st_mode) or a.st_size>limit:
            raise ValueError('INPUT_KIND_OR_BOUND')
        raw=stream.read(limit+1)
        b=os.fstat(stream.fileno())
        if len(raw)>limit or not raw or len(raw)!=a.st_size or (a.st_dev,a.st_ino,a.st_size,a.st_mtime_ns,a.st_ctime_ns)!=(b.st_dev,b.st_ino,b.st_size,b.st_mtime_ns,b.st_ctime_ns):
            raise ValueError('INPUT_EMPTY_CHANGED_OR_BOUND')
        return raw

def parse(raw):
    def pairs(xs):
        result={}
        for k,v in xs:
            if k in result: raise ValueError('DUPLICATE_KEY')
            result[k]=v
        return result
    def reject(_): raise ValueError('NONFINITE')
    return json.loads(raw,object_pairs_hook=pairs,parse_constant=reject)

def git(repo,*args):
    return subprocess.check_output(['git','-C',str(repo),*args],timeout=15,stderr=subprocess.DEVNULL)

def inventory(ontology, oracle, mutator):
    # The canonical ontology and literal Gold declarations own the identities.
    # This is deliberately partial, not a census of dynamic Node tests.
    ids={g['id'] for g in parse(ontology)['gold']}
    registry={}
    for match in re.finditer(r"^\s*test\('((?:GOLD )([a-z0-9_]+)(?: negative)?: [^'\\\r\n]+)'\s*,",oracle.decode('utf-8'),re.M):
        title,gold=match.groups()
        if gold not in ids or title in registry: raise ValueError('GOLD_DECLARATION_AMBIGUOUS')
        registry[title]='G_'+digest(('test/e2e.test.mjs\0'+title).encode())[:30].upper()
    covered={title.split()[1].rstrip(':') for title in registry}
    if covered!=ids or not registry or len(set(registry.values()))!=len(registry):
        raise ValueError('GOLD_DECLARATION_INCOMPLETE')
    source=mutator.decode('utf-8').split('const mutations=[',1)[1].split('\n];',1)[0]
    selected=re.findall(r"^\s*\['([A-Za-z0-9_.-]+)'\s*,",source,re.M)
    if not selected or len(selected)!=len(set(selected)) or len(selected)>4096: raise ValueError('MUTANT_DECLARATION_AMBIGUOUS')
    return registry,selected

def prepare(repo,run_id,run_attempt):
    commit=git(repo,'rev-parse','HEAD').decode().strip()
    tree=git(repo,'rev-parse',commit+'^{tree}').decode().strip()
    workflow='.github/workflows/ci.yml'
    blob=git(repo,'rev-parse',commit+':'+workflow).decode().strip()
    registry,selected=inventory(*(git(repo,'show',commit+':'+p) for p in ('ontology.json','test/e2e.test.mjs','test/falsify.mjs')))
    shared=dict(commit=commit,tree=tree,workflow=workflow,workflow_blob=blob,run_id=run_id,run_attempt=run_attempt,job_id=1)
    # job_id=1 is a declared local slot for the existing CI test job, NOT API identity.
    return {'native':dict(shared,schema='cora-workflow-observation-input/1',recipe_sha256=digest(b'npm test'),exit_code=None,registry=registry),
            'physical':dict(shared,schema='cora-physical-expectation/1',recipe_sha256=digest(b'npm run falsify'),exit_code=None,available=len(selected),expected_ids=selected)}

def put(path,raw):
    with path.open('xb') as f:
        os.fchmod(f.fileno(),0o600); f.write(raw); f.flush(); os.fsync(f.fileno())

def validate_context(prepared, current, native_exit, physical_exit):
    if encode(prepared)!=encode(current) or type(native_exit) is not int or not 0<=native_exit<=255:
        raise ValueError('CONTEXT_OR_NATIVE_EXIT')
    if physical_exit is not None and (type(physical_exit) is not int or not 0<=physical_exit<=255):
        raise ValueError('PHYSICAL_EXIT')
    return dict(prepared['native'],exit_code=native_exit), (None if physical_exit is None else dict(prepared['physical'],exit_code=physical_exit))

def retain(raw, destination, pins_path, native_exit):
    # No parser or authority for the native test result. Private root, no retry.
    if type(native_exit) is not int or not 0<=native_exit<=255: raise ValueError('NATIVE_EXIT')
    if set(raw) not in ({'context.json','native.tap'},set(LIMITS)) or any(type(v) is not bytes or not 0<len(v)<=LIMITS[k] for k,v in raw.items()):
        raise ValueError('INPUT_SET_OR_BOUND')
    ctx=parse(raw['context.json'])
    if type(ctx.get('exit_code')) is not int or ctx['exit_code']!=native_exit: raise ValueError('EXIT_MISMATCH')
    manifest=encode({'schema':'ikant-aoa-capture/1','native_exit':native_exit,'native_vote':'UNCHANGED','files':{k:{'bytes':len(v),'sha256':digest(v)} for k,v in sorted(raw.items())}})
    pins=encode({'schema':'cora-aoa-capture-pins/1','commit':ctx['commit'],'files':{k:digest(v) for k,v in raw.items()}|{'manifest.json':digest(manifest)}})
    if pins_path.parent.resolve()!=destination.parent.resolve() or pins_path==destination or pins_path.exists() or pins_path.is_symlink(): raise ValueError('PIN_DESTINATION')
    destination.mkdir(mode=0o700,parents=False,exist_ok=False)
    try:
        for k,v in raw.items(): put(destination/k,v)
        put(destination/'manifest.json',manifest)
        put(pins_path,pins)
        put(destination/'READY',digest(manifest).encode('ascii'))
    except (OSError,ValueError):
        (destination/'READY').unlink(missing_ok=True)
        raise
    return {'status':'BYTES_RETAINED_NOT_ATTESTED','native_exit':native_exit,'native_vote':'UNCHANGED','pins_sha256':digest(pins),'manifest_sha256':digest(manifest)}

def finish(repo,root,run_id,run_attempt):
    pre=parse(read_regular(root/'aeb-prepared.json',256_000))
    current=prepare(repo,run_id,run_attempt)
    def exit_pair(name):
        data=read_regular(root/name,64).decode('ascii')
        m=re.fullmatch(r'([0-9]+) ([0-9]+)\n',data)
        if not m or int(m[2])!=0: raise ValueError('PIPELINE_CAPTURE_FAILED')
        return int(m[1])
    rc=exit_pair('ikant-native-exit')
    # Missing/skipped physical phase is not rerun and is not reported as killed.
    ctx,_=validate_context(pre,current,rc,None)
    raw={'context.json':encode(ctx),'native.tap':read_regular(root/'ikant-native-test.log',LIMITS['native.tap'])}
    physical_status='NOT_OBSERVED'
    if (root/'ikant-falsify-exit').exists():
        try:
            prc=exit_pair('ikant-falsify-exit')
            if 'MUTANT_START' in os.environ or 'MUTANT_END' in os.environ: raise ValueError('PHYSICAL_SELECTION_NOT_QUALIFIED')
            _,physical=validate_context(pre,current,rc,prc)
            report=read_regular(root/'ikant-falsify.log',LIMITS['physical.json'])
            # Exact JSON bytes only; never strip banners or truncate.
            if parse(report).get('schema')!='ikant-local-physical-mutation/1': raise ValueError('PHYSICAL_REPORT_UNQUALIFIED')
            raw.update({'physical-context.json':encode(physical),'physical.json':report})
            physical_status='BYTES_RETAINED_NOT_ATTESTED'
        except (OSError,ValueError,TypeError,AttributeError,RecursionError):
            physical_status='UNAVAILABLE'
    return dict(retain(raw,root/'aeb-capture',root/'aeb-pins.json',rc),physical_status=physical_status,
                consumer_scope='CORA_FLAT_LIMIT_EXCEEDED' if len(raw['native.tap'])>256_000 else 'CORA_FLAT_CANDIDATE')

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('action',choices=['prepare','finish']);p.add_argument('--repo',type=Path,default=Path('.'))
    p.add_argument('--root',required=True,type=Path);p.add_argument('--run-id',required=True,type=int);p.add_argument('--run-attempt',required=True,type=int)
    a=p.parse_args()
    try:
        if min(a.run_id,a.run_attempt)<1 or a.root.is_symlink() or not a.root.is_dir(): raise ValueError('CAPTURE_SCOPE')
        if a.action=='prepare':
            put(a.root/'aeb-prepared.json',encode(prepare(a.repo,a.run_id,a.run_attempt)))
            result={'status':'PARTIAL_GOLD_REGISTRY_PREPARED','native_vote':'UNCHANGED'}
        else: result=finish(a.repo,a.root,a.run_id,a.run_attempt)
        print(json.dumps(result,sort_keys=True));return 0
    except (OSError,ValueError,TypeError,KeyError,AttributeError,IndexError,RecursionError,subprocess.SubprocessError):
        print('{"status":"UNAVAILABLE","native_vote":"UNCHANGED"}');return 2
if __name__=='__main__':raise SystemExit(main())
