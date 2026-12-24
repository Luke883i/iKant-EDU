import copy, importlib.util, itertools, json, os, subprocess, sys, tempfile
from pathlib import Path
spec=importlib.util.spec_from_file_location('adapter',sys.argv[1]);a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
with tempfile.TemporaryDirectory() as td:
    root=Path(td);repo=root/'repo';repo.mkdir()
    def git(*args):return subprocess.check_output(['git','-C',str(repo),*args],stderr=subprocess.DEVNULL)
    git('init','-q');git('config','user.name','AEB fixture');git('config','user.email','fixture@example.invalid')
    (repo/'test').mkdir();(repo/'.github/workflows').mkdir(parents=True)
    (repo/'ontology.json').write_text('{"gold":[{"id":"g_test"}]}')
    (repo/'test/e2e.test.mjs').write_text("test('GOLD g_test: positive',()=>{});\ntest('GOLD g_test negative: blocked',()=>{});\n")
    (repo/'test/falsify.mjs').write_text("const mutations=[\n ['m1','src/a.mjs'],\n ['m2','src/a.mjs'],\n];\n")
    (repo/'.github/workflows/ci.yml').write_text('name: fixture\n')
    git('add','.');git('commit','-qm','fixture')
    pre=a.prepare(repo,17,2);assert len(pre['native']['registry'])==2 and pre['physical']['available']==2
    count=0
    for i,j,k,l in itertools.product(range(10),repeat=4):
        if not (i or j or k or l):continue
        p=copy.deepcopy(pre)
        if i:p['native']['commit']=str(i)*40
        if j:p['native']['run_id']=17+j
        if k:p['native']['registry']['forged '+str(k)]='X_'+str(k)
        if l:p['physical']['expected_ids'].append('forged'+str(l))
        try:a.validate_context(p,pre,1,1)
        except ValueError:count+=1
        else:raise AssertionError((i,j,k,l))
    try:a.validate_context(pre,pre,True,0)
    except ValueError:count+=1
    else:raise AssertionError('bool exit')
    assert count==10000
    for rc,prc in [(0,0),(1,None),(7,1),(1,1)]:
        dest=root/f'case-{rc}-{prc}';dest.mkdir();a.put(dest/'aeb-prepared.json',a.encode(pre));raw=b'TAP version 13\n'+str(rc).encode()+b'\n';a.put(dest/'ikant-native-test.log',raw);a.put(dest/'ikant-native-exit',f'{rc} 0\n'.encode())
        if prc is not None:
            a.put(dest/'ikant-falsify-exit',f'{prc} 0\n'.encode());a.put(dest/'ikant-falsify.log',a.encode({'schema':'ikant-local-physical-mutation/1','available':2,'expected':2,'mutants':[],'counts':{}}))
        result=a.finish(repo,dest,17,2);assert result['native_exit']==rc and result['native_vote']=='UNCHANGED'
        cap=dest/'aeb-capture';assert (cap/'native.tap').read_bytes()==raw
        assert (cap/'READY').read_text()==a.digest((cap/'manifest.json').read_bytes())
        pins=a.parse((dest/'aeb-pins.json').read_bytes());assert pins['commit']==pre['native']['commit'];assert all(a.digest((cap/k).read_bytes())==v for k,v in pins['files'].items())
        assert ('physical.json' in pins['files'])==(prc is not None)
        try:a.finish(repo,dest,17,2)
        except (ValueError,OSError):pass
        else:raise AssertionError('overwrite')
    large=root/'large';large.mkdir();a.put(large/'aeb-prepared.json',a.encode(pre));a.put(large/'ikant-native-exit',b'0 0\n');a.put(large/'ikant-native-test.log',b'x'*256001)
    result=a.finish(repo,large,17,2);assert result['consumer_scope']=='CORA_FLAT_LIMIT_EXCEEDED' and (large/'aeb-capture/native.tap').stat().st_size==256001
    bad=root/'bad';bad.mkdir();a.put(bad/'aeb-prepared.json',a.encode(pre));a.put(bad/'ikant-native-exit',b'1 0\n');a.put(bad/'ikant-native-test.log',b'TAP\n');a.put(bad/'ikant-falsify-exit',b'1 0\n');a.put(bad/'ikant-falsify.log',b'not JSON')
    result=a.finish(repo,bad,17,2);assert result['physical_status']=='UNAVAILABLE' and result['native_exit']==1
    for label,raw in [('empty',b''),('oversize',b'x'*256001)]:
        path=root/label;path.write_bytes(raw)
        try:a.read_regular(path,256000)
        except ValueError:pass
        else:raise AssertionError(label)
    small=root/'small';small.write_bytes(b'original');link=root/'link';link.symlink_to(small)
    try:a.read_regular(link,256000)
    except OSError:pass
    else:raise AssertionError('symlink')
    try:a.retain({'context.json':a.encode(dict(pre['native'],exit_code=0)),'native.tap':b'raw'},root/'bad-exit',root/'bad-exit-pins',1)
    except ValueError:pass
    else:raise AssertionError('contradictory exit')
    for native,tee in itertools.product([0,1,7,130],[0,1,2]):
        command='set -o pipefail\n(exit '+str(native)+') | (exit '+str(tee)+')\ncodes=("${PIPESTATUS[@]}")\nprintf "%s %s\\n" "${codes[0]}" "${codes[1]}"\nexit "$((codes[1] != 0 ? codes[1] : codes[0]))"'
        p=subprocess.run(['bash','-c',command],capture_output=True);assert p.returncode==(tee or native) and p.stdout==f'{native} {tee}\n'.encode()
    print(json.dumps({'adverse_transactions_rejected':count,'native_capture_controls':4,'optional_physical_unavailable':1,'raw_only_large_capture':1,'file_controls':3,'pipeline_controls':12,'authority':0}))
