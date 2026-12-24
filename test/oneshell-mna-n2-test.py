"""N2: counterexamples to native enforcement and a bounded owned-egress lab.
No native client, network, grants, real user turns or new production renderer.
The private file sink models application-owned egress, not an OS sandbox.
"""
import argparse, base64, copy, hashlib, importlib.util, json, pathlib, shutil, subprocess, sys, tempfile
from html.parser import HTMLParser
ROOT=pathlib.Path(__file__).resolve().parents[1]

def load(path):
    s=importlib.util.spec_from_file_location(path.stem,path)
    m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m

def canonical(x):return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False).encode()
def sha(b):return hashlib.sha256(b).hexdigest()

# Laboratory trust boundary only: owner retains immutable expected bytes and
# controls the only advertised output callback. The producer receives neither
# the recipe authority nor a sink API. This is not a security sandbox.
def owned_boundary(planner, recipe, sink):
    expected=canonical(recipe)
    used=False
    def submit(draft):
        nonlocal used
        if used:return {'status':'N2_FRAME_RETIRED','publication_called':False,'native_visibility':'NOT_ATTESTED'}
        used=True
        return planner.mna_publish_v31(json.loads(expected),expected_recipe_sha256=sha(expected),draft=draft,publish=sink)
    return submit

class Images(HTMLParser):
    def __init__(self):super().__init__();self.images=[]
    def handle_starttag(self,tag,attrs):
        if tag=='img':self.images.append(dict(attrs))

def run(root, head):
    p=load(root/'scripts/host-brand-plan.py');f=load(root/'scripts/oneshell-field-projection.py');c=load(root/'scripts/oneshell-consumer.py')
    assets={};metadata={};n=0; counter=[]
    def check(v,name):
        nonlocal n
        n+=1
        if not v:raise AssertionError(name)
    def record(name, result):counter.append({'counterexample':name,'observed':result})
    for role,(name,blob,digest,size,_) in p.brand.SPECS.items():
        path='assets/branding/'+name;data=(root/path).read_bytes();check(p.brand.checked(role,data),'original '+role)
        assets[role]=data;metadata[role]={'repository':p.brand.REPOSITORY,'path':path,'blob':blob,'size':size,'head':head}
    matrix=f.load_matrix(root)
    def fixture(phase='HOST_ONLY',**kw):
        frame=f.empty_frame(phase,'SYNTHETIC_N2_NO_USER_DATA',expected_head=head,expected_blob='b'*40,expected_sha='c'*64,root=root)
        field=f.field3_projection(f.field3_frame(frame),matrix)
        scope=dict(expected_plan_sha256=field['plan_sha256'],head=head,trusted_head=head,frame_id='n2-'+phase,assets=assets,metadata=metadata,rights={'logo':True,'voice':True},surface='synthetic-owned-egress',configuration='1.0.135-mna',public_fetch_allowed=True,public_attempt_authorized=True)
        scope.update(kw);return field,scope,p.prepare_v31_frame(field,**scope)
    field,scope,r=fixture();good=canonical(r);bad=copy.deepcopy(r);bad['roles'][0]['uri']=None;bad['roles'][0]['reason']='UNAVAILABLE_SELF_DECLARED';bad=canonical(bad)
    # C1: Legacy route lets the caller skip N1 entirely. This is a real call
    # to the inherited author_v31_frame, not a test of ChatGPT itself.
    legacy_calls=[]
    legacy=p.author_v31_frame(field,emit=lambda data:legacy_calls.append(data) or True,**{**scope,'configuration':'1.0.134'})
    check(legacy['status']=='AUTHOR_CALL_RETURNED_NO_CAPTURE' and len(legacy_calls)==1 and type(legacy_calls[0]) is dict,'legacy bypass observed')
    record('C1 legacy selectable',legacy['status'])
    # C2: Matching a self-supplied digest is not trusted eligibility.
    calls=[];receipt=p.mna_publish_v31(json.loads(bad),expected_recipe_sha256=sha(bad),draft=bad,publish=lambda x:calls.append(x) or True)
    check(receipt['status']=='MNA_DEGRADED_CALL_RETURNED_NO_CAPTURE' and calls==[bad],'self supplied expected reference admitted by stateless gate')
    record('C2 expected reference substituted',receipt['status'])
    # C3: Unobserved rights are intentionally not permissions. But a false
    # caller declaration can suppress both images; it is not proof of denial.
    ff,ss,rr=fixture(rights={'logo':False,'voice':False});calls=[]
    receipt=p.author_v31_frame(ff,emit=lambda x:calls.append(x) or True,draft=canonical(rr),**ss)
    check(receipt['status']=='MNA_DEGRADED_REQUIRED' and not calls and all(x['reason']=='RIGHTS_NOT_OBSERVED' for x in rr['roles']),'scope declaration suppresses RAW')
    record('C3 self-declared scope false',receipt['status'])
    # C4: Stateless N1 does not consume frame IDs across calls.
    calls=[]
    for _ in range(2):p.mna_publish_v31(r,expected_recipe_sha256=sha(good),draft=good,publish=lambda x:calls.append(x) or True)
    check(calls==[good,good],'same-frame stateless repeated calls')
    record('C4 same-frame duplicate','2 callbacks')
    # C5: Even a positive callback cannot attest pixels.
    receipt=p.mna_publish_v31(r,expected_recipe_sha256=sha(good),draft=good,publish=lambda _:True)
    check(receipt['native_visibility']=='NOT_ATTESTED','discarding publisher is not proof')
    record('C5 callback discards bytes',receipt['native_visibility'])
    # C6: A direct output path defeats a perfect gate; actual local file I/O.
    with tempfile.TemporaryDirectory() as td:
        direct=pathlib.Path(td)/'direct.json';direct.write_bytes(bad)
        check(direct.read_bytes()==bad,'direct sink bypass physically possible')
    record('C6 independent egress bypass','bad bytes written outside MNA')
    # Positive + negative across five pre/live-control representative phases.
    # Test distinct producer output using an actual child stdout, no sandbox claim.
    phases=['H0_INITIAL','H0_REFRESH','H1_BLOCKED','HOST_ONLY','NO_NEW_A']
    for phase in phases:
        _,_,ref=fixture(phase);raw=canonical(ref)
        for lesion in ('none','logo','voice','both','position','A','extra','unknown'):
            mutated=copy.deepcopy(ref)
            if lesion in ('logo','both'):mutated['roles'][0].update(uri=None,reason='UNAVAILABLE_SELF_DECLARED')
            if lesion in ('voice','both'):mutated['roles'][1].update(uri=None,reason='UNAVAILABLE_SELF_DECLARED')
            if lesion=='position':mutated['roles'][0]['placement']='R2_A_IDENTITY'
            if lesion=='A':mutated['view']['A']='synthetic altered A'
            if lesion=='extra':mutated['layout']['frame_count']=2
            if lesion=='unknown':mutated['unknown']=True
            draft=subprocess.run([sys.executable,'-I','-c','import sys;sys.stdout.buffer.write(sys.stdin.buffer.read())'],input=canonical(mutated),stdout=subprocess.PIPE,check=True).stdout
            with tempfile.TemporaryDirectory() as td:
                out=pathlib.Path(td)/'published.json';writes=[]
                def sink(data):
                    writes.append(data)
                    with out.open('xb') as handle:handle.write(data)
                    return True
                submit=owned_boundary(p,ref,sink)
                result=submit(draft)
                if lesion=='none':
                    check(result['status']=='MNA_CALL_RETURNED_NO_CAPTURE','owned valid '+phase)
                    check(out.read_bytes()==raw and writes==[raw],'owned exact sink '+phase)
                else:
                    check(result['status']=='MNA_AUTHORING_MISMATCH','owned rejects '+phase+' '+lesion)
                    check(not out.exists() and not writes,'no sink call '+phase+' '+lesion)
                check(result['native_visibility']=='NOT_ATTESTED','no fake native visibility')
                check(submit(raw)['status']=='N2_FRAME_RETIRED','one submission per frame')
                check(len(writes)==int(lesion=='none'),'no duplicate writes')
    # An uncertain callback may already have emitted; retire the boundary.
    calls=[]
    def uncertain(x):calls.append(x);raise RuntimeError('uncertain lab sink')
    submit=owned_boundary(p,r,uncertain)
    check(submit(good)['status']=='MNA_CALL_UNCERTAIN','uncertainty preserved')
    check(submit(good)['status']=='N2_FRAME_RETIRED' and calls==[good],'no repeat after uncertainty')
    for options,expected,selected in [({'rights':{'logo':True,'voice':False}},'MNA_DEGRADED_CALL_RETURNED_NO_CAPTURE',1),({'denied':['all']},'MNA_DEGRADED_REQUIRED',0),({'uncertain_effect':True},'MNA_RECONCILE_FIRST',0)]:
        _,_,ref=fixture(**options);calls=[];o=owned_boundary(p,ref,lambda b:calls.append(b) or True)(canonical(ref))
        check(o['status']==expected,'authority fence '+expected)
        check(len(calls)==int(bool(selected)),'scope publication '+expected)
    # Existing local consumer, not a new renderer. Validate HTML source and
    # embedded original bytes on explicit synthetic local-preview scope.
    local={**scope,'surface':'verified-local-reference','local_reference_only':True,'public_fetch_allowed':False,'public_attempt_authorized':False}
    ref=c.render_field(field,local_preview_authorized=True,**local)
    images=Images();images.feed(ref['html']);check(len(images.images)==2,'existing local consumer images')
    for image,role,px in zip(images.images,('logo','voice'),('34','46')):
        check(image['data-role']==role and image['width']==px and image['height']==px,'existing anchors size '+role)
        check(base64.b64decode(image['src'].split(',',1)[1])==assets[role],'existing HTML exact PNG '+role)
    check(sha(ref['html'].encode())==ref['html_sha256'],'local consumer source digest')
    check(ref['native_visibility']=='NOT_ATTESTED','local HTML not native')
    no=c.render_field(field,local_preview_authorized=False,**local);images=Images();images.feed(no['html']);check(not images.images,'no embed without preview scope')
    return {'assertions':n,'counterexamples':counter,'owned_egress_cases':len(phases)*8,'owned_egress_valid':len(phases),'owned_egress_rejected':len(phases)*7,'native_visibility':'NOT_ATTESTED','scope':'LAB_OWNED_FILE_SINK_NOT_NATIVE_OR_SANDBOX','cognitive_turns':0,'remote_writes':0}

MUTANTS=[('skip-one-shot',"if used:return {'status':'N2_FRAME_RETIRED'","if False:return {'status':'N2_FRAME_RETIRED'"),('trust-caller-draft','json.loads(expected),expected_recipe_sha256=sha(expected),draft=draft','json.loads(draft),expected_recipe_sha256=sha(draft),draft=draft'),('replace-draft','expected_recipe_sha256=sha(expected),draft=draft','expected_recipe_sha256=sha(expected),draft=expected')]

def campaign(root,head):
    original=pathlib.Path(__file__).read_text();killed=[];survivors=[]
    with tempfile.TemporaryDirectory() as td:
        for name,old,new in MUTANTS+[('neutral','Laboratory trust boundary only','Laboratory trust boundary (only)')]:
            # Replace only the implementation, not the mutation descriptors.
            pre,post=original.split('\nMUTANTS=',1);assert pre.count(old)==1,name
            dst=pathlib.Path(td)/(name+'.py');dst.write_text(pre.replace(old,new,1)+'\nMUTANTS='+post)
            run_child=subprocess.run([sys.executable,'-I',str(dst),'--root',str(root),'--head',head],capture_output=True,text=True)
            if name=='neutral':assert run_child.returncode==0,run_child.stderr
            elif run_child.returncode!=0 and 'AssertionError:' in run_child.stderr:killed.append({'id':name,'oracle':run_child.stderr.strip().splitlines()[-1]})
            else:survivors.append(name)
    assert pathlib.Path(__file__).read_text()==original
    restored=run(root,head);assert not survivors,survivors
    return {'physical_lab_harness_killed':killed,'survivors':survivors,'neutral_survived':True,'restored_assertions':restored['assertions']}

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--root',type=pathlib.Path,default=ROOT);ap.add_argument('--head',default='a'*40);ap.add_argument('--mutations',action='store_true');args=ap.parse_args()
    result=run(args.root,args.head)
    if args.mutations:result.update(campaign(args.root,args.head))
    print(json.dumps(result,indent=2))
