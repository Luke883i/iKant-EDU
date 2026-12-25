"""MNA/1 scoped controlled-publisher tests. Synthetic scope; no network or native UI."""
import argparse
import copy
import hashlib
import importlib.util
import json
from pathlib import Path
import shutil
import tempfile

ROOT=Path(__file__).resolve().parents[1]

def load(root,name):
    s=importlib.util.spec_from_file_location(name,root/'scripts'/(name+'.py'))
    m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m

def canonical(x):
    return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False).encode('utf-8')

def sha(x):return hashlib.sha256(x).hexdigest()

def run(root,head,base=None):
    p=load(root,'host-brand-plan'); f=load(root,'oneshell-field-projection')
    count=0
    def check(ok,name):
        nonlocal count
        count+=1
        if not ok:raise AssertionError(name)
    assets={};metadata={}
    for role,(name,blob,digest,size,dim) in p.brand.SPECS.items():
        path='assets/branding/'+name;data=(root/path).read_bytes()
        check(p.brand.checked(role,data),'canonical bytes '+role)
        assets[role]=data;metadata[role]={'repository':p.brand.REPOSITORY,'path':path,'blob':blob,'size':size,'head':head}
    matrix=f.load_matrix(root)
    def fixture(phase='HOST_ONLY',**changes):
        frame=f.empty_frame(phase,'SYNTHETIC_LAB_NO_USER_DATA',expected_head=head,expected_blob='b'*40,expected_sha='c'*64,root=root)
        field=f.field3_projection(f.field3_frame(frame),matrix)
        scope=dict(expected_plan_sha256=field['plan_sha256'],head=head,trusted_head=head,frame_id='synthetic-'+phase,assets=assets,metadata=metadata,rights={'logo':True,'voice':True},surface='synthetic-controlled-publisher',configuration='1.0.135-mna',public_fetch_allowed=True,public_attempt_authorized=True)
        scope.update(changes)
        return field,scope,p.prepare_v31_frame(field,**scope)
    def probe(field,scope,raw,status,calls=0,emit_result=True):
        published=[]
        def emit(data):
            published.append(data)
            if emit_result=='exception':raise RuntimeError('synthetic publication uncertainty')
            return emit_result
        actual=p.author_v31_frame(field,emit=emit,draft=raw,**scope)
        check(actual['status']==status,'status '+status+' got '+actual['status'])
        check(len(published)==calls,'publication call count '+status)
        check(actual['publication_called']==bool(calls),'publication flag '+status)
        check(actual['native_visibility']=='NOT_ATTESTED','no self-native pass')
        check(actual['new_turn'] is False and actual['authority']==0,'no cognitive effect or grant')
        if calls:check(published==[raw] and type(published[0]) is bytes,'exact immutable adapter input')
        return actual
    for phase in ('H0_INITIAL','H0_REFRESH','H1_BLOCKED','HOST_ONLY','NO_NEW_A'):
        field,scope,r=fixture(phase);raw=canonical(r)
        check(r['view']['A']=='','empty A '+phase)
        check([x['role'] for x in r['roles']]==['logo','voice'] and all(x['uri'] for x in r['roles']),'permanent eligible original roles '+phase)
        check(len(r['view']['NEXT']['proposals'])==6,'six NEXT '+phase)
        check(p._bridge_hash(r)==sha(raw),'existing recipe digest '+phase)
        probe(field,scope,raw,'MNA_CALL_RETURNED_NO_CAPTURE',1)
        if base:
            old=load(base,'host-brand-plan')
            check(old.prepare_v31_frame(field,**scope)==r,'unchanged v31 recipe '+phase)
    field,scope,r=fixture();raw=canonical(r);digest=sha(raw)
    # A real local publisher writes the exact bytes; no simulated native pixels.
    with tempfile.TemporaryDirectory() as td:
        out=Path(td)/'adapter-input.json'
        def publisher(data):out.write_bytes(data);return True
        obs=p.author_v31_frame(field,emit=publisher,draft=raw,**scope)
        check(obs['status']=='MNA_CALL_RETURNED_NO_CAPTURE' and out.read_bytes()==raw,'actual local publication readback')
    # Exact omission, substitution, duplicate, anchors, slots, and source changes.
    def alter(fn):
        v=copy.deepcopy(r);fn(v);return canonical(v)
    draft_attacks=[
      ('omit logo',lambda v:v['roles'].pop(0)),('omit avatar',lambda v:v['roles'].pop(1)),
      ('null logo URI',lambda v:v['roles'][0].update(uri=None)),('null avatar URI',lambda v:v['roles'][1].update(uri=None)),
      ('duplicate role',lambda v:v['roles'].append(v['roles'][0])),('swap roles',lambda v:v['roles'].reverse()),
      ('wrong anchor',lambda v:v['roles'][0].update(placement='R2_A_IDENTITY')),
      ('wrong geometry',lambda v:v['roles'][1].update(display_px=34)),
      ('foreign RAW',lambda v:v['roles'][0].update(uri='https://example.invalid/logo.png')),
      ('mutable HEAD',lambda v:v['roles'][0].update(uri=v['roles'][0]['uri'].replace(head,'main'))),
      ('fake A',lambda v:v['view'].update(A='fabricated')),('different B',lambda v:v['view']['B'].update(host='omitted')),
      ('missing EDGE',lambda v:v['view']['EDGE'].update(material=[])),('missing NEXT',lambda v:v['view']['NEXT']['proposals'].pop()),
      ('extra frame',lambda v:v['layout'].update(frame_count=2)),('wrong frame',lambda v:v.update(frame_id='other')),
      ('wrong head',lambda v:v.update(head='d'*40)),('fake witness',lambda v:v.update(native_visibility='PASS'))]
    for name,fn in draft_attacks:probe(field,scope,alter(fn),'MNA_AUTHORING_MISMATCH')
    probe(field,scope,raw+b' ','MNA_AUTHORING_MISMATCH')
    probe(field,scope,None,'MNA_INPUT_INVALID')
    probe(field,scope,raw.decode(),'MNA_INPUT_INVALID')
    probe(field,scope,raw,'MNA_CALL_UNCERTAIN',1,False)
    probe(field,scope,raw,'MNA_CALL_UNCERTAIN',1,'exception')
    # Exact independently held recipe is binding, not a digest supplied by the draft.
    def direct(recipe,expected,draft,status):
        calls=[];o=p.mna_publish_v31(recipe,expected_recipe_sha256=expected,draft=draft,publish=lambda b:calls.append(b) or True)
        check(o['status']==status and not calls and not o['publication_called'],'direct '+status)
    direct(r,'0'*64,raw,'MNA_RECIPE_BINDING_MISMATCH')
    for name,fn in [('anchor',lambda v:v['roles'][0].update(placement='wrong')),('required',lambda v:v['roles'][0].update(required=False)),('URI',lambda v:v['roles'][0].update(uri='https://example.invalid/x')),('reason',lambda v:v['roles'][0].update(uri=None,reason='RAW_PUBLIC_CANDIDATE')),('bad count',lambda v:v['view'].update(frame_count=2)),('bad authority',lambda v:v.update(authority=True))]:
        z=copy.deepcopy(r);fn(z);b=canonical(z);direct(z,sha(b),b,'MNA_RECIPE_INVALID')
    # Permission, denial and uncertain-effect fences: no synthetic grant.
    for opts in ({'rights':{}},{'public_fetch_allowed':False},{'public_attempt_authorized':False},{'denied':['all']},{'denied':['pinned_public_url']}):
        a,b,c=fixture(**opts);check(not any(x['uri'] for x in c['roles']),'no transport under denied/missing scope');probe(a,b,canonical(c),'MNA_DEGRADED_REQUIRED')
    for opts in ({'rights':{'logo':True,'voice':False}}, {'assets':{**assets,'voice':b'bad'}},{'metadata':{**metadata,'voice':{**metadata['voice'],'head':'d'*40}}}):
        a,b,c=fixture(**opts);check(sum(bool(x['uri']) for x in c['roles'])==1,'one eligible role');probe(a,b,canonical(c),'MNA_DEGRADED_CALL_RETURNED_NO_CAPTURE',1)
    a,b,c=fixture(uncertain_effect=True);probe(a,b,canonical(c),'MNA_RECONCILE_FIRST')
    # Historical callback ABI remains reachable, not an installed native hook.
    legacy={**scope,'configuration':'1.0.134'};legacy_calls=[]
    old=p.author_v31_frame(field,emit=lambda data:legacy_calls.append(data) or True,**legacy)
    check(old['status']=='AUTHOR_CALL_RETURNED_NO_CAPTURE' and len(legacy_calls)==1 and type(legacy_calls[0]) is dict,'legacy callback ABI')
    # Source-level gate cannot detect a downstream publisher that discards bytes.
    # This counterexample is expected and is the external enforcement blocker.
    dropped=p.author_v31_frame(field,emit=lambda _ignored:True,draft=raw,**scope)
    check(dropped['status']=='MNA_CALL_RETURNED_NO_CAPTURE' and dropped['native_visibility']=='NOT_ATTESTED','publisher bypass is not native proof')
    # Selected documentary guards from actual inherited MIC-01/iKCP tests.
    prompt=(root/'project/PROMPT.md').read_text();owner=(root/'project/ONESHELL_PRESENTATION.md').read_text();guide=(root/'project/INSTALL_SESSION_CHAT.md').read_text()
    check(len(prompt.encode())<8000,'prompt hard cap')
    for text,clause in [(prompt,'Every reply: render one contiguous graphical OneShell frame.'),(prompt,'ESITO | A | B | PROVA | EDGE | NEXT: six regions only'),(prompt,'Markdown fallback same order, no proof gate.'),(prompt,'scoped RAW preferred per owner, MUST emit eligible RAW; AXON/1 recheck map; no sandbox refs.'),(prompt,'operative only, legacy inert.'),(prompt,'First orientation in B'),(prompt,'First input starts bootstrap/orientation even Host'),(prompt,'Optional illustrated Atlas'),(prompt,'Ask for one ZIP'),(prompt,'by blob identity; unchanged bytes valid'),(prompt,'accessible disclosure or full inline'),(prompt,'MUST emit eligible RAW;'),(owner,'Recall -> Bind -> Compose -> Check.'),(owner,'Every OneShell response (H0/H1/H2, READY, turn, Host/help, control, recovery)'),(owner,'under observed delivery rights'),(owner,'A exact or empty, material EDGE and first gate visible, six bound NEXT'),(owner,'repair composition only, never dispatch/retry/restart, change pin, consent, grant or diary'),(owner,'faithful ordered fallback and explicit gaps'),(owner,'Distinguish composition attempted from independently witnessed client visibility'),(owner,'prefer the existing scoped PINNED_PUBLIC_URL transport'),(owner,'missing capture alone does not justify omission'),(owner,'configuration `1.0.135-mna`'),(guide,'before each OneShell emission, including before Node')]:
        check(clause in text,'document clause '+clause)
    check(owner.count('### Recurring native frame micro-contract')==1,'single MIC owner')
    return count

MUTANTS=[
 ('omit-draft-guard','if draft!=source:', 'if False:'),
 ('ignore-bound-digest','if brand.hashlib.sha256(source).hexdigest()!=expected_recipe_sha256:', 'if False:'),
 ('skip-anchor','r.get(\'required\') is not True or r.get(\'placement\')!=anchor or r.get(\'display_px\')!=px','r.get(\'required\') is not True or r.get(\'display_px\')!=px'),
 ('skip-required','r.get(\'required\') is not True or r.get(\'placement\')!=anchor or r.get(\'display_px\')!=px','r.get(\'placement\')!=anchor or r.get(\'display_px\')!=px'),
 ('skip-canonical-uri',"if r['uri']!=uri or r.get('reason')!='RAW_PUBLIC_CANDIDATE':","if r.get('reason')!='RAW_PUBLIC_CANDIDATE':"),
 ('skip-null-reason',"if not isinstance(r.get('reason'),str) or not r['reason'] or r['reason']=='RAW_PUBLIC_CANDIDATE':","if False:"),
 ('skip-uncertain',"if view.get('identity',{}).get('new_image_attempt_eligible') is not True:","if False:"),
 ('force-zero-role-publish','if selected==0:', 'if False:'),
 ('duplicate-publication','try: acknowledged=publish(draft) is True','try: publish(draft); acknowledged=publish(draft) is True'),
 ('alter-publisher-input','try: acknowledged=publish(draft) is True','try: acknowledged=publish(draft+b" ") is True'),
 ('false-native-proof',"'native_visibility':'NOT_ATTESTED','publication_called':False", "'native_visibility':'PASS','publication_called':False"),
]

def campaign(root,head):
    target='scripts/host-brand-plan.py';original=(root/target).read_text()
    killed=[];survivors=[]
    with tempfile.TemporaryDirectory() as td:
        temp=Path(td)
        for name,old,new in MUTANTS+[('neutral','MNA/1 candidate: a controlled publisher','MNA/1 candidate: one controlled publisher')]:
            if original.count(old)!=1:raise RuntimeError('invalid mutation target '+name)
            dest=temp/name;dest.mkdir()
            for sub in ('scripts','project','assets'):
                shutil.copytree(root/sub,dest/sub,ignore=shutil.ignore_patterns('__pycache__'))
            (dest/target).write_text(original.replace(old,new,1))
            try:
                run(dest,head)
            except AssertionError as e:
                if name=='neutral':raise
                killed.append({'id':name,'oracle':str(e)})
            else:
                if name!='neutral':survivors.append(name)
        # Original source is unchanged; restore/replay exact clean bytes.
    assert (root/target).read_text()==original
    restored=run(root,head)
    if survivors:raise AssertionError('surviving physical lesions '+','.join(survivors))
    return {'physical_killed':killed,'survivors':survivors,'neutral_survived':True,'restored_assertions':restored}

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('--head',default='a'*40);ap.add_argument('--base',type=Path);ap.add_argument('--mutations',action='store_true');args=ap.parse_args()
    evidence={'scope':'SYNTHETIC_LOCAL_CONTROLLED_PUBLISHER','assertions':run(ROOT,args.head,args.base),'head_fixture':args.head,'native_visibility':'NOT_ATTESTED','cognitive_turns':0,'remote_writes':0}
    if args.mutations:evidence.update(campaign(ROOT,args.head))
    print(json.dumps(evidence,ensure_ascii=False,indent=2))
