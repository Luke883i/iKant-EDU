"""Exercise actual carrier iKCP methods with synthetic projection and real planner.
No socket, live child, user state or external permission; source checks use isolated candidate bytes.
"""
import copy, hashlib, importlib.util, json, pathlib, sys, threading, types, tempfile, subprocess, shutil
ROOT=pathlib.Path(__file__).resolve().parents[1]
def load(path):
    s=importlib.util.spec_from_file_location(path.stem,path);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
def sha(x):return hashlib.sha256(x).hexdigest()
def canon(x):return json.dumps(x,sort_keys=True,separators=(',',':'),allow_nan=False)
def run(root,carrier_path):
    m=load(carrier_path);p=load(root/'scripts/host-brand-plan.py');f=load(root/'scripts/oneshell-field-projection.py');n=0
    def check(v,why):
        nonlocal n;n+=1
        if not v:raise AssertionError(why)
    def reject(fn,reason):
        try:fn()
        except m.GuardError as e:check(str(e)==reason,reason+' got '+str(e))
        else:check(False,'accepted '+reason)
    head='a'*40;assets={};metadata={}
    for role,(name,blob,digest,size,_) in p.brand.SPECS.items():
        path='assets/branding/'+name;assets[role]=(root/path).read_bytes();metadata[role]={'repository':p.brand.REPOSITORY,'path':path,'blob':blob,'size':size,'head':head}
    pin=dict(source_head=head,session='synthetic',epoch='e',child_pid=1,carrier_sha256='b'*64,carrier_blob='c'*40)
    scope=dict(rights={'logo':True,'voice':True},public_fetch_allowed=True,public_attempt_authorized=True)
    matrix=f.load_matrix(root); frame=f.empty_frame('HOST_ONLY','SYNTHETIC',expected_head=head,expected_blob='b'*40,expected_sha='c'*64,root=root); field=f.field3_projection(f.field3_frame(frame),matrix)
    def fixture(config='1.0.135-mna'):
        c=m.Carrier.__new__(m.Carrier);c.mu=threading.RLock();c.head=head;c.session='synthetic';c.boot=True;c.field_source=root
        for k in ('pending','failed','closed','delivery_gap','reconciling','diary_command','focus_query','focus_pending'):setattr(c,k,False)
        c.field_extension=(types.SimpleNamespace(_reference_pins={x:sha((root/x).read_bytes()) for x in m.FIELD_HOST_FILES|{'source-lock.json','project/ONESHELL_PRESENTATION.md'}}),)
        snapshot={**pin,'journal_readback':'MATCHED_LOCAL_READBACK','child_alive':True,'seq':0};c.projection_status=lambda:dict(snapshot)
        def reference(pin,frame_id,owner_observation,pending_original,ikcp_target,uncertain_effect=False):
            assert uncertain_effect is False, 'legacy MNA fixture must not receive cognitive uncertainty'
            r=p.prepare_v31_frame(field,expected_plan_sha256=field['plan_sha256'],head=head,trusted_head=head,frame_id=frame_id,assets=assets,metadata=metadata,owner_observation=owner_observation,pending_original=pending_original,**ikcp_target)
            return {'target_recipe':r,'target_recipe_sha256':sha(canon(r).encode())}
        c.oneshell_reference=reference
        def send(action,**kw):return copy.deepcopy(c.ikcp(dict(op='ikcp',action=action,expectedPin=pin,**kw)))
        con=send('contract',surface='synthetic-project',configuration=config)['contract'];h=lambda a:sha(json.dumps(a,separators=(',',':')).encode());a=h([con[k] for k in ('head','owner','session','surface','configuration','challenge','profile')]);pp=dict(contract_sha256=a,adapter='raw-markdown',implementation='OPAQUE',pin_sha256=h([a,'raw-markdown','OPAQUE']));send('bind',pin=pp)
        def call(action,**kw):return send(action,pinSha256=pp['pin_sha256'],**kw)
        def ref(id,ss=scope):return call('reference',frameId=id,ownerObservation=None,pendingOriginal=False,uncertainEffect=False,targetScope=ss)
        return send,call,ref,snapshot
    def decl(r):return {**{k:r['expected'][k] for k in ('pin_sha256','challenge','frame_id','recipe_sha256')},'adoption':r['adoption']}
    def report(r,outcome):return {**{k:r['expected'][k] for k in ('pin_sha256','challenge','frame_id','recipe_sha256')},'outcome':outcome}
    send,call,ref,snap=fixture();r=ref('one');d=decl(r);check(len(r['adoption']['anchors'])==2,'two anchors')
    for a,role,anchor,px in zip(r['adoption']['anchors'],('logo','voice'),('R0_HEADER','R2_A_IDENTITY'),(34,46)):
        check((a['role'],a['anchor'],a['display_px'])==(role,anchor,px),'exact position '+role);check(a['markdown']==f"![{'OneShell' if role=='logo' else 'iKant'}](https://raw.githubusercontent.com/Luke883i/iKant-EDU/{head}/{metadata[role]['path']})",'exact URI '+role)
    reject(lambda:call('report',report=report(r,'AUTHORED'),capture=None),'MNA_ADOPTION_REQUIRED')
    for key in ('pin_sha256','challenge','frame_id','recipe_sha256'):
        bad=copy.deepcopy(d);bad[key]='wrong';reject(lambda:call('adopt',declaration=bad),'MNA_ADOPTION_BINDING_MISMATCH')
    for key,value in [('markdown',None),('anchor','wrong'),('display_px',1),('role','other'),('reason','invented')]:
        for idx in (0,1):
            bad=copy.deepcopy(d);bad['adoption']['anchors'][idx][key]=value;reject(lambda:call('adopt',declaration=bad),'MNA_ANCHOR_MISMATCH')
    bad=copy.deepcopy(d);bad['adoption']['anchors'].reverse();reject(lambda:call('adopt',declaration=bad),'MNA_ANCHOR_MISMATCH')
    snap['seq']=1;reject(lambda:call('adopt',declaration=d),'MNA_ADOPTION_STALE');snap['seq']=0
    receipt=call('adopt',declaration=d);check(receipt['status']=='MNA_ADOPTION_DECLARATION_MATCHED' and receipt['native_visibility']=='NOT_ATTESTED','adopt is not pixel proof');reject(lambda:call('adopt',declaration=d),'MNA_ADOPTION_PENDING_OR_REUSED')
    receipt=call('report',report=report(r,'AUTHORED'),capture=None);check(receipt['adoption_status']=='DECLARATION_MATCHED' and receipt['native_visibility']=='NOT_ATTESTED','report no pixels');check(send('status')['transport_blocked'] is False,'no capture alone not blocked');reject(lambda:ref('one'),'IKCP_FRAME_PENDING_OR_REUSED')
    r=ref('two');receipt=call('report',report=report(r,'UNAVAILABLE'),capture=None);check(receipt['status']=='HOST_REPORTED_UNAVAILABLE_PRE_ADOPTION','pre-adoption typed');check(send('status')['transport_blocked'] is False,'pre-adoption no global poison');r=ref('three');check(all(a['markdown'] for a in r['adoption']['anchors']),'fresh frame reselects RAW');call('adopt',declaration=decl(r));call('report',report=report(r,'UNAVAILABLE'),capture=None);check(send('status')['transport_blocked'] is True,'post-adoption fence');r=ref('four');check(all(a['markdown'] is None for a in r['adoption']['anchors']),'denial persists');call('report',report=report(r,'UNAVAILABLE'),capture=None);check(send('status')['transport_blocked'] is True,'cannot clear denial')
    send,call,ref,snap=fixture();r=ref('partial',dict(scope,rights={'logo':True,'voice':False}));check(r['adoption']['anchors'][0]['markdown'] and r['adoption']['anchors'][1]['markdown'] is None,'partial role');call('adopt',declaration=decl(r));call('report',report=report(r,'AUTHORED'),capture=None)
    send,call,ref,snap=fixture('1.0.134');r=ref('legacy');check('adoption' not in r,'legacy compatible');call('report',report=report(r,'UNAVAILABLE'),capture=None);check(send('status')['transport_blocked'] is True,'legacy original behavior')
    return n
def main(root):
    path=root/'scripts/session-host-carrier.py';n=run(root,path);original=path.read_text();killed=[];survivors=[]
    mutations=[('skip-adopt','require(pending[\'adopted\'],\'MNA_ADOPTION_REQUIRED\')','require(True,\'MNA_ADOPTION_REQUIRED\')'),('skip-anchor','require(json.dumps(d[\'adoption\']','require(True or json.dumps(d[\'adoption\']'),('skip-freshness',"require(pending['snapshot_sha256']==digest(json.dumps(snapshot,sort_keys=True,separators=(',',':'),allow_nan=False)),'MNA_ADOPTION_STALE')", "require(True or pending['snapshot_sha256']==digest(json.dumps(snapshot,sort_keys=True,separators=(',',':'),allow_nan=False)),'MNA_ADOPTION_STALE')"),('poison-pre-adoption','and not pre_adoption_unavailable and (report','and (report'),('clear-fence',"if mna:receipt['adoption_status']", "if mna:state['transport_blocked']=False\n                if mna:receipt['adoption_status']"),('skip-single',"pending is not None and not pending['adopted']","pending is not None")]
    with tempfile.TemporaryDirectory() as td:
        for name,old,new in mutations:
            assert original.count(old)==1,name
            dst=pathlib.Path(td)/(name+'.py');dst.write_text(original.replace(old,new,1))
            try:run(root,dst)
            except AssertionError as e:killed.append({'id':name,'oracle':str(e)})
            else:survivors.append(name)
        dst=pathlib.Path(td)/'neutral.py';dst.write_text(original+'\n# neutral\n');assert run(root,dst)==n
    assert path.read_text()==original;assert run(root,path)==n;assert not survivors,survivors
    print(json.dumps(dict(assertions=n,physical_carrier_killed=killed,survivors=survivors,neutral_survived=True,restored_assertions=n,scope='ACTUAL_CARRIER_METHOD_SYNTHETIC_PROJECTION_REAL_PLANNER',native_visibility='NOT_ATTESTED')))

if __name__=='__main__':
    # A full Git checkout has no generated source-lock.json. Isolate the method
    # fixture rather than creating or trusting a runtime lock in the worktree.
    with tempfile.TemporaryDirectory() as td:
        root=pathlib.Path(td)
        owner=load(ROOT/'scripts/session-host-carrier.py')
        paths=owner.FIELD_HOST_FILES|{'assets/branding/ikant-oneshell.png','project/ONESHELL_PRESENTATION.md'}
        for rel in paths:
            dest=root/rel;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/rel,dest)
        (root/'source-lock.json').write_text('{"scope":"SYNTHETIC_METHOD_FIXTURE_NOT_BOOTSTRAP"}\n')
        main(root)
