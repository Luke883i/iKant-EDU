"""Actual staged Node + guarded carrier; independent field projection controls.

All prompts, answers, grants and observer faults are synthetic. No live session,
network, external identity, or native ChatGPT field is asserted.
"""
import argparse
import copy
import datetime
import hashlib
import importlib.util
import json
import pathlib
import py_compile
import shutil
import socket
import subprocess
import tempfile
import threading
import time
import unittest
import sys

ROOT=pathlib.Path(__file__).resolve().parents[1]
P=argparse.ArgumentParser();P.add_argument('--checkout',default=str(ROOT));P.add_argument('--head',required=True);P.add_argument('--emit');P.add_argument('--no-mutations',action='store_true');P.add_argument('--report');args=P.parse_args()
ROOT=pathlib.Path(args.checkout).resolve()
def load(path,name):
    spec=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
C=load(ROOT/'scripts/session-host-carrier.py','field_carrier')
F=load(ROOT/'scripts/oneshell-field-projection.py','field_projection')
def git(*a):return subprocess.check_output(['git',*a],cwd=ROOT,text=True).strip()
HEAD=args.head;assert git('rev-parse','HEAD')==HEAD
BLOB=git('rev-parse','HEAD:scripts/session-host-carrier.py');assert C._CARRIER_BLOB==BLOB
KW={'expected_head':HEAD,'expected_blob':BLOB,'expected_sha':hashlib.sha256((ROOT/'scripts/session-host-carrier.py').read_bytes()).hexdigest(),'root':ROOT}
Q='Pianifica un percorso di verifica con checkpoint e rischi.'
A='Per verificare il percorso, mantieni distinti obiettivi e prove.\n\n- Definisci il perimetro e i criteri.\n- Esegui un pilota con evidenze attribuite.\n- Rivedi il risultato prima di qualsiasi approvazione.'
FIX={};FRAMES=[];REPORT={}

def receive(c):
    e=c.next(12);assert e is not None,c.status();return e

def issue(c,q,id):
    c.turn(q,id);e=receive(c)
    if e.get('schema')==C.ENVELOPE:c.complete(A);e=receive(c)
    assert e.get('status')=='PASS_SCOPED' and e.get('schema')==C.OWNER,e.get('owner_status')
    return e,receive(c),c.projection_status()

def make_fixtures(tmp):
    runtime=tmp/'runtime';stage=json.loads(subprocess.check_output(['node','scripts/build-session-handoff.mjs','--stage',str(runtime)],cwd=ROOT,text=True,timeout=60));assert stage['head']==HEAD and stage['files']==27
    diary=tmp/'diary';diary.mkdir(mode=0o700)
    session='field-synthetic'
    env={'IKANT_DIARY_AUTO_ENABLED':'1','IKANT_DIARY_OPERATOR_APPROVED':'1','IKANT_DIARY_USER_APPROVED':'0','IKANT_DIARY_APPROVED_SESSION':session,'IKANT_DIARY_OUTPUT_DIR':str(diary)}
    c=C.Carrier(tmp/'carrier',runtime,HEAD,session,lock_path=runtime/'source-lock.json',env=env)
    try:
        boot=receive(c);assert boot['status']=='PASS_SCOPED';pre=c.projection_status();assert pre['diary_mode']=='UNDECIDED'
        c.diary('status');diary_status=receive(c);assert diary_status['status']=='AVAILABLE' and diary_status['can_enable'] is True
        FIX['h2']=F.empty_frame('H2_CONSENT','Sorgente locale autentica, handoff di 27 file e bootstrap osservato. Consenso sintetico non ancora espresso.',snapshot=c.projection_status(),metadata={'operator_approved':True,'diary_status':diary_status},**KW)
        c.diary('enable');enabled=receive(c);assert enabled['event']=='diary_enabled' and enabled['status']=='READY_SCOPED'
        ready=c.projection_status();FIX['ready']=F.empty_frame('READY','Processo locale verificato; scelta sintetica del diario osservata.',snapshot=ready,metadata=boot,**KW)
        FIX['boot']=boot;FIX['ready_snapshot']=ready
        # Observe two ordinary turns in one real authorized synthetic process.
        first=issue(c,'Sei cosciente?','field-1');second=issue(c,Q,'field-2');FIX['first']=first;FIX['second']=second
        assert first[2]['child_pid']==second[2]['child_pid'] and first[2]['epoch']==second[2]['epoch']
        for data in (first,second):
            owner,d,s=data;assert d['status']=='CREATED_SCOPED';assert c.projection_status()['pending'] is False
        assert c.artifact_eligibility(second[1])['eligible'] is True
        FIX['artifact_bytes']=pathlib.Path(second[1]['artifact']['path']).read_bytes()
        FIX['artifact_sha']=second[1]['artifact']['sha256']
        # Real projection_status socket operation: observation only.
        thread=threading.Thread(target=C.serve_local,args=(c,),daemon=True);thread.start();port=c.directory/'port'
        deadline=time.monotonic()+5
        while not port.exists() and time.monotonic()<deadline:time.sleep(.01)
        with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as s:
            s.settimeout(3);s.connect(str(port));s.sendall(b'{"op":"projection_status"}\n')
            with s.makefile('rb') as f:readback=json.loads(f.readline())
        assert readback['status']=='OBSERVATION_ONLY' and readback['projection']==second[2]
        # Readback tamper cannot assert closure; do not mutate a real user session.
        journal=c.directory/'journal.json';original=journal.read_bytes();row=json.loads(original);row['phase']='IDLE';journal.write_text(json.dumps(row));FIX['tampered']=c.projection_status();journal.write_bytes(original)
        assert c.projection_status()['journal_readback']=='MATCHED_LOCAL_READBACK'
        c.diary('revoke');rev=receive(c);assert rev['event']=='diary_revoked';assert not c.artifact_eligibility(second[1])['eligible']
        FIX['revoked']=c.projection_status();third=issue(c,'Sei cosciente?','field-3');FIX['third']=third;assert third[1]['status']=='DOCUMENT_NOT_CREATED'
    finally:
        c.close()
        if 'thread' in locals():thread.join(2)
    # Synthetic observer fault: actual Node owner is observed, diary event withheld
    # at the carrier observation boundary. No new dispatch or replay.
    class Withhold(C.Carrier):
        def _observe(self,e):
            if e.get('schema')==C.DIARY:return
            return super()._observe(e)
    c=Withhold(tmp/'withheld',runtime,HEAD,'field-withheld',lock_path=runtime/'source-lock.json',env={'IKANT_DIARY_AUTO_ENABLED':'0'})
    try:
        receive(c);c.opt_out();receive(c);c.turn(Q,'withheld-1');e=receive(c)
        if e.get('schema')==C.ENVELOPE:c.complete(A);e=receive(c)
        assert e['status']=='PASS_SCOPED';snap=c.projection_status();assert snap['pending'] is True
        FIX['pending']=(e,None,snap)
        try:c.turn(Q,'withheld-2');raise AssertionError('unsafe second dispatch')
        except C.GuardError:pass
    finally:c.close()
    FIX['h0_metadata']={'qualified':True,'run_head_branch':'main','artifact_head_branch':'main','head':HEAD,'run_id':1,'artifact_id':2,'sha256':'a'*64,'expired':False,'expires_at':'2030-01-01T00:00:00Z','repository':'Luke883i/iKant-EDU','workflow':'Conversation Handoff Package','workflow_path':'.github/workflows/session-handoff.yml','status':'completed','conclusion':'success','name':'ikant-session-'+HEAD}


def project(m,key='second',*override):
    return m.admitted_frame(*(override or FIX[key]),**KW)

def h0(m,meta=None,phase='H0_REFRESH'):
    return m.empty_frame(phase,'Controllo sintetico dei metadati, nessuna esecuzione.',metadata=meta,now=datetime.datetime(2026,12,18,tzinfo=datetime.timezone.utc),**KW)

def rejects(fn):
    try:fn()
    except ValueError:return
    raise AssertionError('negative control was accepted')

# Independent expected outcomes: the module under test never supplies the oracle.
def check(name,m):
    o,d,s=FIX['second'];r=o['owner_receipt'];
    if name=='matrix':
        a=m.load_matrix(ROOT);assert a['order']==['ESITO','A','B','PROVA','EDGE','NEXT'];assert len(a['depths'])==4;assert len(a['roles'])==7;assert a['authority']==0
    elif name=='exact_a':assert project(m)['A']==o['oneshell']['slots']['A']==A
    elif name=='slots':
        a=project(m);assert a['machine_originals']==o['oneshell']['slots'];assert a['domains']['CORE']['receipt']['answer_sha256']==r['answer_sha256']
    elif name=='continuity':
        a=project(m,'first');b=project(m,'second');assert a['phase']==b['phase']=='ADMITTED';assert a['domains']['CORE']['receipt']['turn']==1 and b['domains']['CORE']['receipt']['turn']==2
    elif name=='carrier_pin':
        z=copy.deepcopy(s);z['carrier_blob']='f'*40;rejects(lambda:project(m,'second',o,d,z))
    elif name=='carrier_digest':
        z=copy.deepcopy(s);z['carrier_sha256']='f'*64;rejects(lambda:project(m,'second',o,d,z))
    elif name=='source_pin':
        z=copy.deepcopy(s);z['source_head']='f'*40;rejects(lambda:project(m,'second',o,d,z))
    elif name=='owner_digest':
        z=copy.deepcopy(o);z['owner_receipt']['answer_sha256']='f'*64;rejects(lambda:project(m,'second',z,d,s))
    elif name=='visual_copy':
        z=copy.deepcopy(o);z['visual']['slots']['A']='altered';rejects(lambda:project(m,'second',z,d,s))
    elif name=='owner_observed':
        z=copy.deepcopy(s);z['last_terminal']['owner_observed']['seq']+=1;rejects(lambda:project(m,'second',o,d,z))
    elif name=='native_claim':
        z=copy.deepcopy(o);z['visual']['host_render_plan']['native_ui_attested']=True;rejects(lambda:project(m,'second',z,d,s))
    elif name=='multiple_cards':
        z=copy.deepcopy(o);z['visual']['host_render_plan']['separate_slot_cards']=True;rejects(lambda:project(m,'second',z,d,s))
    elif name=='pending':
        z=copy.deepcopy(s);z['pending']=True;a=project(m,'second',o,d,z);assert a['phase']=='UNRESOLVED' and a['A']==A and any('CARRIER_CLOSURE_UNKNOWN' in x for x in a['edge'])
    elif name=='withheld':
        a=project(m,'pending');assert a['phase']=='UNRESOLVED' and a['A']==A and a['domains']['HOST']['pending'] is True
    elif name=='journal':
        a=project(m,'second',o,d,FIX['tampered']);assert FIX['tampered']['journal_readback']=='MISMATCH_OR_FAILED' and a['phase']=='UNRESOLVED'
    elif name=='diary_id':
        z=copy.deepcopy(d);z['request_id']='foreign';assert project(m,'second',o,z,s)['phase']=='UNRESOLVED'
    elif name=='diary_reason':
        z=copy.deepcopy(d);z['reason']='invented';assert project(m,'second',o,z,s)['phase']=='UNRESOLVED'
    elif name=='delivery_gap':
        z=copy.deepcopy(s);z['delivery_gap']=True;a=project(m,'second',o,d,z);assert any('DELIVERY_GAP' in x for x in a['edge']) and 'Non ripetere' in a['next']
    elif name=='child_loss':
        z=copy.deepcopy(s);z['child_alive']=False;a=project(m,'second',o,d,z);assert any('PROCESS_NOT_LIVE' in x for x in a['edge']) and 'Non ripetere' in a['next']
    elif name=='no_new_a':assert m.empty_frame('NO_NEW_A','Readback senza nuova A.',**KW)['A']==''
    elif name=='safe_original':
        a=project(m);text=json.dumps(a['domains']);assert 'challenge' not in text and 'prompt_sha256' not in text and 'field-2' not in text and Q not in text and '/tmp/' not in text;assert 'answer_sha256' in a['domains']['CORE']['receipt']
    elif name=='h0_valid':
        assert h0(m,FIX['h0_metadata'])['link']['url'].endswith('/1/artifacts/2')
        for branch in ('run_head_branch','artifact_head_branch'):
            for invalid in ('feat/candidate',None,['main']):
                assert 'link' not in h0(m,{**FIX['h0_metadata'],branch:invalid})
            missing=dict(FIX['h0_metadata']);del missing[branch];assert 'link' not in h0(m,missing)
        original=m.field3_frame(h0(m,FIX['h0_metadata']));matrix=m.load_matrix(ROOT);compiled=m.field3_projection(original,matrix)
        for branch in ('run_head_branch','artifact_head_branch'):
            atom_id='HOST.handoff.'+branch
            assert [a['value'] for a in compiled['plan']['atoms'] if a['id']==atom_id]==['main']
            broken=copy.deepcopy(original);del broken['domains']['HOST']['handoff'][branch]
            rejects(lambda:m.semantic_plan(broken,matrix))
            broken=copy.deepcopy(compiled);broken['plan']['atoms']=[a for a in broken['plan']['atoms'] if a['id']!=atom_id]
            broken['plan']['atom_inventory_sha256']=m.canonical_hash(broken['plan']['atoms']);broken['plan_sha256']=m.canonical_hash(broken['plan'])
            rejects(lambda:m.brand_obligation(broken))
        for phase in ('H0_INITIAL','H0_REFRESH'):
            positive=m.field3_projection(m.field3_frame(h0(m,FIX['h0_metadata'],phase)),matrix)
            for leaf in ('sha256','expires_at'):
                for lesion in ('absent','bad_value','scope','provenance','domain','kind','duplicate'):
                    broken=copy.deepcopy(positive);atoms=broken['plan']['atoms']
                    i=next(i for i,a in enumerate(atoms) if a['id']=='HOST.handoff.'+leaf)
                    if lesion=='absent':atoms.pop(i)
                    elif lesion=='bad_value':atoms[i]['value']='bad'
                    elif lesion=='scope':atoms[i]['scope']['source_head']='f'*40
                    elif lesion=='provenance':atoms[i]['provenance']='CORE_RUNTIME'
                    elif lesion=='domain':atoms[i]['domain']='CORE'
                    elif lesion=='kind':atoms[i]['kind']='text'
                    elif lesion=='duplicate':atoms.append(copy.deepcopy(atoms[i]))
                    broken['plan']['atom_inventory_sha256']=m.canonical_hash(atoms);broken['plan_sha256']=m.canonical_hash(broken['plan'])
                    rejects(lambda:m.brand_obligation(broken))
    elif name=='h0_expiry':
        z={**FIX['h0_metadata'],'expires_at':'2020-01-01T00:00:00Z'};assert 'link' not in h0(m,z)
    elif name=='h0_mismatch':
        z={**FIX['h0_metadata'],'head':'f'*40};assert 'link' not in h0(m,z)
    elif name=='h0_wrong_link':rejects(lambda:h0(m,{**FIX['h0_metadata'],'url':'https://example.invalid/'}))
    elif name=='h0_workflow':assert 'link' not in h0(m,{**FIX['h0_metadata'],'conclusion':'failure'})
    elif name=='consent':
        a=m.empty_frame('H2_CONSENT','Preflight.',metadata={},**KW);assert len(a['actions'])==1 and a['actions'][0]['intent']=='DIARY_OPT_OUT'
    elif name=='ready':
        a=m.empty_frame('READY','Observed.',snapshot=FIX['ready_snapshot'],metadata=FIX['boot'],**KW);assert a['A']=='' and a['status']=='PASS_SCOPED'
        z=copy.deepcopy(FIX['ready_snapshot']);z['diary_mode']='UNDECIDED';rejects(lambda:m.empty_frame('READY','Not ready.',snapshot=z,metadata=FIX['boot'],**KW))
    elif name=='revoked':assert project(m,'third')['domains']['DIARY']['status']=='DOCUMENT_NOT_CREATED' and FIX['revoked']['diary_mode']=='REVOKED'
    elif name=='logo_bytes':assert m.verified_assets(ROOT)['logo']['status']=='VERIFIED_LOCAL_BYTES' and m.verified_assets(ROOT)['voice']['status']=='VERIFIED_LOCAL_BYTES'
    elif name=='asset_invalid':
        with tempfile.TemporaryDirectory() as td:
            fake=pathlib.Path(td);(fake/'assets/branding').mkdir(parents=True);(fake/'assets/branding/ikant-oneshell.png').write_bytes(b'bad');assert m.verified_assets(fake)['logo']['reference_uri'] is None
    elif name=='list':
        a=m.answer_html(A);assert '<ul class="original-list">' in a and a.count('<li>')==3 and 'Definisci' in a
    elif name=='escape':assert '<script>' not in m.answer_html('<script>alert(1)</script>')
    elif name=='display':
        a=project(m);assert a['native_ui_attested'] is False and a['native_delivery']=='NOT_ATTESTED';assert a['actions']==[]
    elif name=='fallback':
        html=m.reference_html([project(m)],ROOT);assert html.count('class="shell"')==1 and html.count('data-slot=')==6 and 'data-depth="1"' in html and 'data-depth="3"' in html and 'data-original-a' in html and 'NON ATTESTATE' in html
    elif name=='semantic_plan':
        a=project(m);p=m.semantic_plan(a,m.load_matrix(ROOT));assert p['A']==A and p['status']['literal']==a['status'] and p['status']['primary']=='PASS_SCOPED';assert p['reading_effect']=='NONE' and p['authority']==0 and 'A' not in p['originals'];assert p['originals']['B']==a['machine_originals']['B']
    elif name=='semantic_atom_identity':
        a=project(m);p=m.semantic_plan(a,m.load_matrix(ROOT));atoms={x['id']:x for x in p['atoms']};x=atoms['CORE.receipt.answer_sha256'];y=atoms['DISPLAY.A_sha256'];assert x['value']==y['value'] and x['id']!=y['id'] and x['provenance']!=y['provenance'];assert x['scope'].get('turn')==2 and m.semantic_plan(project(m,'first'),m.load_matrix(ROOT))['atoms'][0]['scope'].get('turn')==1
    elif name=='semantic_unknown_field':
        a=project(m);a['domains']['CORE']['receipt']['challenge']='secret';rejects(lambda:m.semantic_plan(a,m.load_matrix(ROOT)))
    elif name=='semantic_bad_type':
        a=project(m);a['domains']['HOST']['pending']=0;rejects(lambda:m.semantic_plan(a,m.load_matrix(ROOT)))
    elif name=='semantic_text_privacy':
        a=project(m);a['domains']['CORE']['original_receipt_access']='/tmp/private';rejects(lambda:m.semantic_plan(a,m.load_matrix(ROOT)))
    elif name=='semantic_native_nested':
        a=project(m);a['domains']['DISPLAY']['native_ui_attested']=True;rejects(lambda:m.semantic_plan(a,m.load_matrix(ROOT)))
    elif name=='semantic_digest':
        a=project(m);a['domains']['DISPLAY']['A_sha256']='a'*64;rejects(lambda:m.semantic_plan(a,m.load_matrix(ROOT)))
    elif name=='semantic_action':
        a=project(m);a['actions']=[{'label':'Attiva il diario cognitivo','intent':'DIARY_ENABLE','kind':'primary','effect':'EXPLICIT_USER_TURN_REVALIDATE'}];rejects(lambda:m.semantic_plan(a,m.load_matrix(ROOT)))
    elif name=='semantic_link':
        a=h0(m,FIX['h0_metadata']);a['link']['url']='https://example.invalid/';rejects(lambda:m.semantic_plan(a,m.load_matrix(ROOT)))
    elif name=='semantic_material':
        a=project(m,'pending');p=m.semantic_plan(a,m.load_matrix(ROOT));assert p['edge']==a['edge'] and any('CARRIER_CLOSURE_UNKNOWN' in x for x in p['edge']);a['edge']=[];rejects(lambda:m.semantic_plan(a,m.load_matrix(ROOT)))
    elif name=='semantic_fallback':
        a=project(m);matrix=m.load_matrix(ROOT);p=m.semantic_plan(a,matrix);q=m.semantic_plan(a,matrix,'markdown_only');r=m.fallback_regions(a,matrix);assert p['mode']=='IN_FLOW' and q['mode']=='INLINE' and q['max_read_steps']==0 and p['atoms']==q['atoms']==r['PROVA']['facts'];assert r['A']==A and r['EDGE']==a['edge'] and r['B']['machine_original']==a['machine_originals']['B'] and r['reading_effect']=='NONE'
    elif name=='semantic_titles':
        a=project(m);b=m.semantic_plan(a,m.load_matrix(ROOT));assert [x['title'] for x in b['summaries']]==['Ammissione cognitiva','Disposizione operativa','Diario cognitivo'];h=m.reference_html([a],ROOT);assert 'data-atom="HOST.pending"' in h and 'Richiesta pendente' in h and 'Disposizione operativa' in h
    elif name=='r3_action_record':
        matrix=m.load_matrix(ROOT);a=copy.deepcopy(FIX['h2']);assert m.semantic_plan(a,matrix)['actions'][0]['intent']=='DIARY_ENABLE'
        for key,value in [('label','Prosegui senza diario'),('kind','outline'),('effect','NONE'),('extra',True)]:
            bad=copy.deepcopy(a);bad['actions'][0][key]=value;rejects(lambda:m.semantic_plan(bad,matrix))
        assert m.semantic_plan(a,matrix)['actions']==a['actions']
    elif name=='r3_asset_record':
        a=project(m);matrix=m.load_matrix(ROOT);assert m.semantic_plan(a,matrix)['A']==A
        for key,value in [('reference_uri','https://example.invalid/'),('sha256','0'*64),('blob','f'*40),('reference_uri',a['assets']['voice']['reference_uri'])]:
            bad=copy.deepcopy(a);bad['assets']['logo'][key]=value;rejects(lambda:m.semantic_plan(bad,matrix))
        assert m.semantic_plan(a,matrix)['A']==A
    elif name=='r3_asset_size':
        raw=(ROOT/'project/ONESHELL_PRESENTATION.md').read_text();assert m.load_matrix(ROOT)['tokens']['avatar']==34
        bad=raw.replace('"display_px":34','"display_px":28');assert bad!=raw;rejects(lambda:m.load_matrix(ROOT,raw=bad))
        assert m.load_matrix(ROOT,raw=raw)['tokens']['avatar']==34
    else:raise AssertionError(name)

NAMES=['matrix','exact_a','slots','continuity','carrier_pin','carrier_digest','source_pin','owner_digest','visual_copy','owner_observed','native_claim','multiple_cards','pending','withheld','journal','diary_id','diary_reason','delivery_gap','child_loss','no_new_a','safe_original','h0_valid','h0_expiry','h0_mismatch','h0_wrong_link','h0_workflow','consent','ready','revoked','logo_bytes','asset_invalid','list','escape','display','fallback']
NAMES += ['semantic_plan','semantic_atom_identity','semantic_unknown_field','semantic_bad_type','semantic_text_privacy','semantic_native_nested','semantic_digest','semantic_action','semantic_link','semantic_material','semantic_fallback','semantic_titles']
NAMES += ['r3_action_record','r3_asset_record','r3_asset_size']
MUTANTS=[
 ('A_EDIT','exact_a',"'status':s['ESITO'],'A':s['A'],","'status':s['ESITO'],'A':s['A']+' changed',"),
 ('CARRIER_PIN','carrier_pin',"and snapshot.get('source_head') == expected_head and snapshot.get('carrier_blob') == expected_blob","and snapshot.get('source_head') == expected_head"),
 ('CARRIER_DIGEST','carrier_digest',"and snapshot.get('carrier_sha256') == expected_sha","and True"),
 ('SOURCE_PIN','source_pin',"and snapshot.get('source_head') == expected_head and snapshot.get('carrier_blob') == expected_blob","and snapshot.get('carrier_blob') == expected_blob"),
 ('VISUAL_COPY','visual_copy',"and v.get('slots')==s and v.get('machine_order')==KEYS","and v.get('machine_order')==KEYS"),
 ('OWNER_OBSERVED','owner_observed',"('request_id','turn','seq','answer_sha256','state_sha256')),'OWNER_NOT_OBSERVED'","('request_id','turn','answer_sha256','state_sha256')),'OWNER_NOT_OBSERVED'"),
 ('NATIVE_CLAIM','native_claim',"and plan.get('native_ui_attested') is False and plan.get('host_delivery_attested') is False","and plan.get('host_delivery_attested') is False"),
 ('CARDS','multiple_cards',"and plan.get('separate_slot_cards') is False and plan.get('stack_axis')","and plan.get('stack_axis')"),
 ('PENDING','pending',"and snapshot.get('pending') is False and snapshot.get('reconciling') is False","and snapshot.get('reconciling') is False"),
 ('JOURNAL','journal',"and snapshot.get('journal_readback')=='MATCHED_LOCAL_READBACK' and snapshot.get('failed') is False","and snapshot.get('failed') is False"),
 ('DIARY_ID','diary_id',"and diary.get('request_id')==r.get('request_id') and diary.get('turn')==r.get('turn')","and diary.get('turn')==r.get('turn')"),
 ('DELIVERY','delivery_gap',"if snapshot.get('delivery_gap'):edge.append(","if False:edge.append("),
 ('CHILD','child_loss',"if not snapshot.get('child_alive'):edge.append(","if False:edge.append("),
 ('EXPIRE','h0_expiry',"and expiry_ok \\","and True \\"),
 ('H0_WORKFLOW','h0_workflow',"and metadata.get('conclusion')=='success' \\"," \\"),
 ('H0_URL','h0_wrong_link',"need(metadata.get('url',url)==url,'CONTRARY_ARTIFACT_LINK')","pass"),
 ('CONSENT','consent',"if available:","if True:"),
 ('READINESS','ready',"and snapshot.get('diary_mode') in ('ACTIVE','OPTED_OUT','REVOKED')","and True"),
 ('ASSET','asset_invalid',"return {'status': 'UNKNOWN_OR_INVALID', 'reference_uri': None}","return {'status':'VERIFIED_LOCAL_BYTES','reference_uri':'invented'}"),
 ('RAW_SECRET','safe_original',"'CORE':{'receipt':safe_receipt(r),","'CORE':{'receipt':{**safe_receipt(r),'challenge':'secret'},"),
 ('LIST','list',"if j-i>=2:","if False:"),
 ('ESCAPE','escape',"esc=lambda x:html.escape(x,quote=True)","esc=lambda x:x"),
 ('SEMANTIC_SCOPE','semantic_atom_identity',"'scope':scope.copy()","'scope':{}"),
 ('SEMANTIC_FIELD','semantic_unknown_field',"spec=registry.get(path);need(spec is not None,'SEMANTIC_UNKNOWN_FIELD')","spec=registry.get(path,{'type':'token','depth':2,'label':'invented'})"),
 ('SEMANTIC_BOOL','semantic_bad_type',"if kind == 'bool':return type(value) is bool","if kind == 'bool':return isinstance(value,(bool,int))"),
 ('SEMANTIC_TEXT','semantic_text_privacy',"need(allowed_text.get(path)==v,'SEMANTIC_TEXT_NOT_PERMITTED')","pass"),
 ('SEMANTIC_NATIVE','semantic_native_nested',"display.get('native_ui_attested',False) is False and ",""),
 ('SEMANTIC_DIGEST','semantic_digest',"need(receipt.get('answer_sha256')==sha(frame['A'])==display.get('A_sha256'),'SEMANTIC_DIGEST_INVALID')","pass"),
 ('SEMANTIC_ACTION','semantic_action',"need(not actions or phase=='H2_CONSENT','SEMANTIC_ACTION_PHASE')","pass"),
 ('SEMANTIC_LINK','semantic_link','and link=={\'title\':\'ikant-session-\'+head+\'.zip\',\'url\':f"https://github.com/Luke883i/iKant-EDU/actions/runs/{h[\'run_id\']}/artifacts/{h[\'artifact_id\']}"}',""),
 ('SEMANTIC_EDGE','semantic_material',"and bool(frame['edge']) and isinstance(frame['next'],str)","and isinstance(frame['next'],str)"),
 ('SEMANTIC_INLINE','semantic_fallback',"mode=p['capabilities'][capability]","mode='IN_FLOW'"),
 ('SEMANTIC_TITLES','semantic_titles',"'title':p['summary_titles'][k]","'title':k"),
 ('R3_ACTION_RECORD','r3_action_record',"and a == DIARY_ACTIONS.get(a['intent']) for a in actions)","and a['intent'] in DIARY_ACTIONS for a in actions)"),
 ('R3_ASSET_RECORD','r3_asset_record',"validate_assets(frame.get('assets'))","pass"),
 ('R3_ASSET_SIZE','r3_asset_size',"and descriptor['display_px'] == size","and True"),
 ('HANDOFF_SCOPE','h0_valid',"and rows[0].get('scope')==expected_scope and rows[0].get('kind')==kind","and rows[0].get('kind')==kind"),
 ('HANDOFF_VALUE','h0_valid',"and typed_value(rows[0].get('value'),kind),'BRAND_HANDOFF_EVIDENCE_INVALID')",",'BRAND_HANDOFF_EVIDENCE_INVALID')"),

]

def main():
    with tempfile.TemporaryDirectory(prefix='field-lab-') as td:
        tmp=pathlib.Path(td);make_fixtures(tmp)
        for n in NAMES:check(n,F)
        source=ROOT/'scripts/oneshell-field-projection.py';raw=source.read_text();sha_before=hashlib.sha256(source.read_bytes()).hexdigest();mutations=[]
        if not args.no_mutations:
            for i,(tag,case,old,new) in enumerate(MUTANTS):
                assert raw.count(old)==1,(tag,raw.count(old));path=tmp/f'mutant{i}.py';path.write_text(raw.replace(old,new,1));py_compile.compile(str(path),doraise=True);mut=load(path,'mutant'+str(i))
                try:check(case,mut)
                except AssertionError:mutations.append({'id':tag,'oracle':case,'status':'KILLED'})
                else:raise AssertionError('SURVIVING_MUTANT '+tag)
            # Equivalent rewrite must survive; no indiscriminate rejection of source changes.
            p=tmp/'equivalent.py';p.write_text(raw.replace('and snapshot.get(\'source_head\') == expected_head and snapshot.get(\'carrier_blob\') == expected_blob',"and snapshot.get('carrier_blob') == expected_blob and snapshot.get('source_head') == expected_head",1));eq=load(p,'equivalent')
            for n in NAMES:check(n,eq)
        for n in NAMES:check(n,F)
        assert hashlib.sha256(source.read_bytes()).hexdigest()==sha_before
        report={'schema':'ikant-field-lab-receipt/1','head':HEAD,'carrier_blob':BLOB,'projection_sha256':sha_before,'controls':len(NAMES),'restored':len(NAMES),'mutants':mutations,'equivalent_preserved':not args.no_mutations,'consecutive_turns':3,'same_process':True,'withheld_diary_preserves_A':True,'native_chatgpt':'BLOCKED_EXTERNAL','scope':'ACTUAL_ISOLATED_NODE_AND_CARRIER_SYNTHETIC_INPUTS_AND_OBSERVER_FAULTS'}
        if args.emit:
            out=pathlib.Path(args.emit);out.mkdir(parents=True,exist_ok=True)
            # H0 candidate is deliberately unavailable remotely: no invented link.
            frames=[F.empty_frame('H0_INITIAL','Candidate locale: nessun artefatto GitHub pubblicato per questa HEAD.',**KW),FIX['h2'],FIX['ready'],project(F,'first'),project(F,'second'),project(F,'third'),project(F,'pending'),F.empty_frame('HOST_ONLY','Audit Host in sola lettura. Nessun nuovo turno.',**KW)]
            (out/'OneShell_FIELD1.html').write_text(F.reference_html(frames,ROOT),encoding='utf-8');(out/'frames.json').write_text(json.dumps(frames,ensure_ascii=False,indent=2)+'\n')
            # Synthetic diary bytes, copied with an independent local hash readback.
            data=FIX['artifact_bytes'];assert hashlib.sha256(data).hexdigest()==FIX['artifact_sha'];(out/'diario-sintetico-turno-02.html').write_bytes(data)
            (out/'lab-receipt.json').write_text(json.dumps(report,indent=2)+'\n')
        if args.report:pathlib.Path(args.report).write_text(json.dumps(report,indent=2)+'\n')
        print(json.dumps(report))

if __name__=='__main__':main()
