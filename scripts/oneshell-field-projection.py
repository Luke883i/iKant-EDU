"""Read-only FIELD/1 projection of observed ordinary carrier events.

The caller must hold the actual verified carrier/owner events and independently
pinned helper blob. JSON consistency is not authentication. This module cannot
dispatch, grant, persist, install, or attest native ChatGPT rendering.
"""
import base64
import datetime
import hashlib
import html
import json
import pathlib
import re
import struct

ROOT = pathlib.Path(__file__).resolve().parents[1]
KEYS = ['ESITO', 'A', 'B', 'PROVA', 'EDGE', 'NEXT']
OWNER = 'ikant-edu-session-host-ingress/1'
DIARY = 'ikant-cognitive-diary-delivery/1'
HEX40 = re.compile(r'[0-9a-f]{40}\Z')
HEX64 = re.compile(r'[0-9a-f]{64}\Z')
TITLE = 'OneShell v.1.0 — Ambiente: iKant-EDU'
DIARY_BLOCK_REASONS = {'OPERATOR_PERMISSION_REQUIRED', 'EXPLICIT_USER_APPROVAL_REQUIRED',
                     'SESSION_SCOPED_APPROVAL_REQUIRED', 'CONSENT_SESSION_SCOPE_MISMATCH',
                     'PRIVATE_OUTPUT_DIRECTORY_REQUIRED', 'PRIVATE_OUTPUT_DIRECTORY_UNTRUSTED',
                     'PRIVATE_OUTPUT_DIRECTORY_ALIAS', 'PRIVATE_OUTPUT_DIRECTORY_PERMISSIONS_REQUIRED',
                     'PRIVATE_OUTPUT_DIRECTORY_UNAVAILABLE', 'DIARY_SOURCE_NOT_VERIFIED'}


def need(ok, reason):
    if not ok:
        raise ValueError(reason)


def sha(s):
    return hashlib.sha256(s.encode('utf-8')).hexdigest()


def blob(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest()


def load_matrix(root=ROOT, *, raw=None):
    if raw is None:raw = (root / 'project/ONESHELL_PRESENTATION.md').read_text(encoding='utf-8')
    section = raw.split('<!-- FIELD_MATRIX_BEGIN -->')[1].split('<!-- FIELD_MATRIX_END -->')[0]
    result = json.loads(section.split('```json\n')[1].split('```')[0])
    need(result['schema'] == 'ikant-oneshell-field-matrix/1' and type(result['authority']) is int
         and result['authority'] == 0 and result['title'] == TITLE and result['order'] == KEYS
         and len(result['depths']) == 4 and [x['slot'] for x in result['roles']] == [None] + KEYS
         and [x['id'] for x in result['roles']] == [f'R{i}' for i in range(7)]
         and all(p['noEffects'] is True for p in result['phases']), 'MATRIX_INVALID')
    descriptor = json.loads(raw.split('> VOICE_AVATAR_DESCRIPTOR: ',1)[1].splitlines()[0])
    size = result['tokens']['avatar']
    need(type(size) is int and 24 <= size <= 48 and type(descriptor.get('display_px')) is int
         and descriptor['display_px'] == size, 'ASSET_SIZE_CONTRADICTION')
    p=result.get('semantic_profile') or {}
    need(p.get('schema')=='ikant-oneshell-semantic-profile/2' and p.get('max_read_steps')==3
         and p.get('l0_summary_target')==3 and set(p.get('domains',{}))=={'CORE','HOST','DIARY','DISPLAY'}
         and p.get('capabilities')=={'native_readonly':'IN_FLOW','native_no_disclosure':'INLINE','markdown_only':'INLINE'}
         and len(p.get('fields',{}))>0 and all(x['depth'] in (2,3) and bool(x['label']) for x in p['fields'].values()),'SEMANTIC_PROFILE_INVALID')
    return result


ASSET_SPECS = {
    'logo': ('assets/branding/ikant-oneshell.png', 'cc6fa4eeb31ae76c4db35d8a571799c355014a1a',
             '8e8942acd7a3673bac453c4bedc50d73564e9c43e43a8995a8f07763bf47c15f', (192,190)),
    'voice': ('assets/branding/ikant-voice-avatar.png', 'bc621e3300ead2a16f1ec11cebb4ccf2fa44d507',
              '2b1c46a61709c4a0f16f257563d57311ebeca0feb870ac998281c5541dafc245', (112,112)),
}
DIARY_ACTIONS = {
    'DIARY_OPT_OUT': {'label':'Prosegui senza diario','intent':'DIARY_OPT_OUT','kind':'outline','effect':'EXPLICIT_USER_TURN_REVALIDATE'},
    'DIARY_ENABLE': {'label':'Attiva il diario cognitivo','intent':'DIARY_ENABLE','kind':'primary','effect':'EXPLICIT_USER_TURN_REVALIDATE'},
}


def verify_png(data, expected_blob, expected_sha, dimensions):
    need(len(data) <= 65536 and data[:8] == b'\x89PNG\r\n\x1a\n'
         and struct.unpack('>II', data[16:24]) == dimensions
         and blob(data) == expected_blob and hashlib.sha256(data).hexdigest() == expected_sha,
         'ASSET_MISMATCH')


def asset(path, expected_blob, expected_sha, dimensions, root=ROOT):
    """Only exact original PNG; reference renderer only, not a native image URL."""
    try:
        data = (root / path).read_bytes()
        verify_png(data, expected_blob, expected_sha, dimensions)
        return {'status': 'VERIFIED_LOCAL_BYTES', 'blob': expected_blob, 'sha256': expected_sha,
                'reference_uri': 'data:image/png;base64,' + base64.b64encode(data).decode('ascii')}
    except (OSError, ValueError, struct.error):
        return {'status': 'UNKNOWN_OR_INVALID', 'reference_uri': None}


def verified_assets(root=ROOT):
    return {key: asset(*spec, root) for key, spec in ASSET_SPECS.items()}


def validate_assets(assets):
    """Validate the exact records at the common projection/render boundary."""
    need(type(assets) is dict and set(assets) == set(ASSET_SPECS), 'ASSET_ROLE_INVALID')
    for key, record in assets.items():
        if record == {'status': 'UNKNOWN_OR_INVALID', 'reference_uri': None}:
            continue
        _, expected_blob, expected_sha, dimensions = ASSET_SPECS[key]
        need(type(record) is dict and set(record) == {'status','blob','sha256','reference_uri'}
             and record['status'] == 'VERIFIED_LOCAL_BYTES' and record['blob'] == expected_blob
             and record['sha256'] == expected_sha, 'ASSET_RECORD_INVALID')
        uri = record['reference_uri']; prefix = 'data:image/png;base64,'
        need(type(uri) is str and uri.startswith(prefix) and len(uri) <= len(prefix)+87384, 'ASSET_URI_INVALID')
        try:
            data = base64.b64decode(uri[len(prefix):], validate=True)
            verify_png(data, expected_blob, expected_sha, dimensions)
        except (ValueError, struct.error):
            raise ValueError('ASSET_BYTES_INVALID') from None



def field_identity(snapshot, expected_head, expected_blob, expected_sha):
    return (isinstance(snapshot, dict) and snapshot.get('schema') == 'ikant-host-field-status/1'
            and HEX40.fullmatch(expected_head or '') is not None
            and HEX40.fullmatch(expected_blob or '') is not None
            and snapshot.get('source_head') == expected_head and snapshot.get('carrier_blob') == expected_blob
            and HEX64.fullmatch(expected_sha or '') is not None and snapshot.get('carrier_sha256') == expected_sha
            and type(snapshot.get('child_pid')) is int and snapshot['child_pid'] > 0
            and isinstance(snapshot.get('session'), str) and bool(snapshot['session'])
            and isinstance(snapshot.get('epoch'), str) and bool(snapshot['epoch'])
            and type(snapshot.get('authority')) is int and snapshot['authority'] == 0
            and snapshot.get('native_ui_attested') is False
            and snapshot.get('evidence') == 'LOCAL_CARRIER_SELF_OBSERVATION_NOT_INDEPENDENT')


def safe_receipt(r):
    """Positive allowlist, not a substitute for the private original receipt."""
    names = ('schema','evidence_class','turn','seq','answer_sha256','request_sha256','state_sha256',
             'provider_invoked','native_chat_delivery','source_git_head','identity_projection_sha256')
    return {k:r[k] for k in names if k in r and type(r[k]) in (str,int,bool,type(None))}


def empty_frame(phase, observation, *, expected_head, expected_blob, expected_sha, snapshot=None, metadata=None, root=ROOT, now=None):
    """Non-turn phase views. Observation input is trusted-caller text, not A."""
    need(phase in ('H0_INITIAL','H0_REFRESH','H1_BLOCKED','H2_CONSENT','READY','HOST_ONLY','NO_NEW_A'), 'PHASE_INVALID')
    need(isinstance(observation,str) and bool(observation.strip()),'OBSERVATION_INVALID')
    assets = verified_assets(root)
    identity = field_identity(snapshot, expected_head, expected_blob, expected_sha)
    if phase == 'READY':
        need(identity and snapshot.get('child_alive') is True and snapshot.get('pending') is False
             and snapshot.get('journal_readback') == 'MATCHED_LOCAL_READBACK'
             and snapshot.get('diary_mode') in ('ACTIVE','OPTED_OUT','REVOKED')
             and not snapshot.get('failed') and not snapshot.get('diary_control_pending')
             and isinstance(metadata,dict) and metadata.get('status')=='PASS_SCOPED'
             and metadata.get('expected_head')==expected_head, 'READY_NOT_OBSERVED')
    result = {'schema':'ikant-field-projection/1','authority':0,'phase':phase,'matrix_owner':'project/ONESHELL_PRESENTATION.md',
              'order':KEYS[:],'status':'PASS_SCOPED' if phase=='READY' else 'NOT_RUN','A':'','host':observation,
              'summaries':[['Core','Pronto, nessun nuovo turno' if phase=='READY' else 'Nessuna nuova A'],
                           ['Carrier','Identità locale corrispondente' if identity else 'CARRIER_ADOPTION_UNKNOWN']],
              'edge':['Native ChatGPT e consegna non attestate'], 'next':'Nessuna azione necessaria',
              'actions':[], 'domains':{'CORE':{},'HOST':{'source_head':expected_head},'DIARY':{},'DISPLAY':{}},
              'assets':assets,'native_ui_attested':False,'native_delivery':'NOT_ATTESTED',
              'scope':'OBSERVED_LOCAL_CALLER_NOT_INDEPENDENT'}
    if not assets['logo']['reference_uri']:result['edge'].append('R0_RENDER_BLOCKED_EXTERNAL — logo non verificato')
    if phase.startswith('H0'):
        # Only the independently observed artifact metadata can yield the one operational link.
        try:
            expiry=datetime.datetime.fromisoformat(metadata['expires_at'].replace('Z','+00:00'))
            expiry_ok=expiry.tzinfo is not None and expiry>(now or datetime.datetime.now(datetime.timezone.utc))
        except (ValueError,TypeError,KeyError,AttributeError):expiry_ok=False
        if isinstance(metadata,dict) and metadata.get('qualified') is True and metadata.get('head')==expected_head \
                and type(metadata.get('run_id')) is int and metadata['run_id']>0 \
                and type(metadata.get('artifact_id')) is int and metadata['artifact_id']>0 \
                and HEX64.fullmatch(metadata.get('sha256','')) and metadata.get('expired') is False and expiry_ok \
                and metadata.get('repository')=='Luke883i/iKant-EDU' and metadata.get('workflow')=='Conversation Handoff Package' \
                and metadata.get('workflow_path')=='.github/workflows/session-handoff.yml' and metadata.get('conclusion')=='success' \
                and metadata.get('run_head_branch')=='main' and metadata.get('artifact_head_branch')=='main' \
                and metadata.get('status')=='completed' and metadata.get('name')=='ikant-session-'+expected_head:
            name='ikant-session-'+expected_head+'.zip'
            url=f"https://github.com/Luke883i/iKant-EDU/actions/runs/{metadata['run_id']}/artifacts/{metadata['artifact_id']}"
            need(metadata.get('url',url)==url,'CONTRARY_ARTIFACT_LINK')
            result['link']={'title':name,'url':url};result['domains']['HOST']['handoff']={k:metadata[k] for k in ('head','run_id','artifact_id','sha256','expires_at','run_head_branch','artifact_head_branch') if k in metadata}
            result['next']='Scarica e allega lo ZIP verificato, senza estrarlo.'
            result['edge'].append('Metadati verificati dal chiamante; byte e accesso browser non attestati.')
        else:result['edge'].append('DIRECT_LINK_NOT_ATTESTED');result['next']='Recuperare i metadati autorizzati.'
    elif phase=='H2_CONSENT':
        result['next']='Esprimi in chat la scelta sul diario; nessun consenso implicito.'
        # Controls are intent specifications, never callbacks or effects in this reference.
        result['actions']=[DIARY_ACTIONS['DIARY_OPT_OUT'].copy()]
        diary = (metadata or {}).get('diary_status') or {}
        status = diary.get('status')
        reason = diary.get('reason')
        observed = status == 'BLOCKED' and diary.get('can_enable') is False and isinstance(reason, str) and reason in DIARY_BLOCK_REASONS
        available = (status == 'AVAILABLE' and reason is None and diary.get('can_enable') is True
                     and (metadata or {}).get('operator_approved') is True)
        result['domains']['DIARY'].update(status='BLOCKED' if observed else 'AVAILABLE' if available else 'UNKNOWN',
                                          reason=reason if observed else None if available else 'DIARY_STATUS_NOT_OBSERVED')
        if observed:
            result['edge'].append('DIARY_BLOCKED — ' + reason)
        elif not available:
            result['edge'].append('DIARY_STATUS_NOT_OBSERVED — disponibilità del diario non verificata.')
        if available:
            result['actions'].insert(0,DIARY_ACTIONS['DIARY_ENABLE'].copy())
    elif phase=='READY':
        result['next']='Rivolgi la prima domanda a iKant.'
        result['domains']['HOST'].update({k:snapshot[k] for k in ('carrier_blob','carrier_sha256','journal_readback','phase','pending','child_alive')})
        result['domains']['DIARY']['mode']=snapshot['diary_mode']
    elif phase=='H1_BLOCKED':result['next']='Verificare il pacchetto con il digest indipendente.'
    elif phase=='NO_NEW_A':result['next']='Seguire la disposizione osservata; nessun replay.'
    return result


def admitted_frame(owner, diary, snapshot, *, expected_head, expected_blob, expected_sha, root=ROOT):
    """Project an actually observed owner; this check cannot authenticate pasted JSON."""
    need(field_identity(snapshot,expected_head,expected_blob,expected_sha),'CARRIER_ADOPTION_UNKNOWN')
    r=owner.get('owner_receipt') or {};frame=owner.get('oneshell') or {};s=frame.get('slots') or {};v=owner.get('visual') or {};plan=v.get('host_render_plan') or {}
    need(owner.get('schema')==OWNER and owner.get('status')=='PASS_SCOPED' and owner.get('new_turn') is True
         and owner.get('origin')=='SESSION_CHAT_LOCAL_NODE' and owner.get('source_git_head')==expected_head
         and owner.get('native_chat_delivery')=='NOT_ATTESTED' and owner.get('mcp_invoked') is False
         and r.get('evidence_class')=='LOCAL_SOFTWARE_SELF_RECEIPT' and r.get('scope')=='session-chat-local:'+snapshot['session'], 'OWNER_INVALID')
    need(set(s)==set(KEYS) and all(isinstance(s[k],str) for k in KEYS) and bool(s['A'])
         and v.get('slots')==s and v.get('machine_order')==KEYS
         and frame.get('text')=='\n'.join(k+' | '+s[k].replace('\n','\n  ') for k in KEYS)
         and r.get('answer_sha256')==sha(s['A'])==v.get('original_a_sha256')
         and v.get('slot_sha256')=={k:sha(s[k]) for k in KEYS},'A_OR_SLOTS_INVALID')
    need(plan.get('order')==KEYS and plan.get('enclosure')=='SINGLE_CONTIGUOUS_SIX_SLOT_FRAME'
         and plan.get('columns')==1 and plan.get('separate_slot_cards') is False and plan.get('stack_axis')=='VERTICAL' and plan.get('side_by_side') is False
         and plan.get('native_ui_attested') is False and plan.get('host_delivery_attested') is False
         and v.get('native_ui_attested') is False and v.get('host_delivery_attested') is False,'PLAN_INVALID')
    t=snapshot.get('last_terminal') or {};seen=t.get('owner_observed') if t.get('request_id')==r.get('request_id') else snapshot.get('owner_observed')
    need(isinstance(seen,dict) and all(seen.get(k)==r.get(k) for k in ('request_id','turn','seq','answer_sha256','state_sha256')),'OWNER_NOT_OBSERVED')
    diary=diary or {}
    diary_matched=(diary.get('schema')==DIARY and diary.get('source_head')==expected_head
                   and diary.get('request_id')==r.get('request_id') and diary.get('turn')==r.get('turn')
                   and diary.get('status')==t.get('diary_status') and diary.get('reason')==t.get('diary_reason')
                   and diary.get('status') in ('CREATED_SCOPED','DOCUMENT_NOT_CREATED')
                   and diary.get('chat_attachment')=='NOT_ATTESTED'
                   and (diary.get('status')!='CREATED_SCOPED' or (diary.get('reason') is None and isinstance(diary.get('artifact'),dict))))
    closed=(snapshot.get('phase')=='TERMINAL' and snapshot.get('pending') is False and snapshot.get('reconciling') is False
            and snapshot.get('journal_readback')=='MATCHED_LOCAL_READBACK' and snapshot.get('failed') is False
            and t.get('request_id')==r.get('request_id') and t.get('turn')==r.get('turn') and diary_matched
            and t.get('basis') in ('OWNER_AND_DIARY_OBSERVED','SAME_ID_LOCAL_READBACK'))
    assets=verified_assets(root)
    # Exact machine slots remain distinct from the host observations. No private raw event export.
    identity=owner.get('identity_projection') or {}
    safe_identity={k:identity[k] for k in ('projection_sha256','delivery','phenomenology','authority') if k in identity and type(identity[k]) in (str,int,bool)}
    edge=[s['EDGE']]
    if 'UI ChatGPT' not in s['EDGE']:edge.append('Rendering e consegna nativa ChatGPT non attestate.')
    if not closed:edge.append('CARRIER_CLOSURE_UNKNOWN — nessun nuovo turno; riconciliare lo stesso ID se consentito.')
    if not snapshot.get('child_alive'):edge.append('PROCESS_NOT_LIVE — continuità non disponibile.')
    if snapshot.get('diary_control_pending'):edge.append('DIARY_CONTROL_PENDING — nessuna nuova consegna o turno.')
    if snapshot.get('delivery_gap'):edge.append('DELIVERY_GAP — nessun replay; non equivale a mancata ammissione.')
    if not assets['logo']['reference_uri']:edge.append('R0_RENDER_BLOCKED_EXTERNAL — logo non verificato.')
    if not assets['voice']['reference_uri']:edge.append('R2_AVATAR_BLOCKED — ritratto non verificato.')
    # Do not silently hide material exact machine NEXT: it remains a separate original.
    return {'schema':'ikant-field-projection/1','authority':0,'phase':'ADMITTED' if closed else 'UNRESOLVED',
            'matrix_owner':'project/ONESHELL_PRESENTATION.md','order':KEYS[:], 'status':s['ESITO'],'A':s['A'],
            'host':'Owner Node osservato; '+('journal terminale correlato.' if closed else 'chiusura operativa non dimostrata.'),
            'summaries':[['Core',f"Turno {r['turn']} · A integra"],['Carrier','Pin verificato · TERMINAL' if closed else 'Chiusura UNKNOWN'],
                         ['Diario',t.get('diary_status','UNKNOWN') if diary_matched else 'UNKNOWN']],
            'edge':edge,'next':'Nessuna azione tecnica richiesta.' if closed and snapshot.get('child_alive') and not snapshot.get('diary_control_pending') and not snapshot.get('delivery_gap') else 'Non ripetere il turno; verificare la disposizione originale.',
            'actions':[], 'machine_originals':s, 'domains':{
                'CORE':{'receipt':safe_receipt(r),'identity':safe_identity,'original_receipt_access':'Originale privato nel carrier; export minimo, non ricevuta integrale.'},
                'HOST':{'source_head':expected_head,'carrier_blob':snapshot['carrier_blob'],'carrier_sha256':snapshot['carrier_sha256'],
                        'journal_readback':snapshot.get('journal_readback'),'pending':snapshot.get('pending'),'phase':snapshot.get('phase'),
                        'child_alive':snapshot.get('child_alive'),'terminal_basis':t.get('basis','UNKNOWN'),'closure':closed},
                'DIARY':{'mode':snapshot.get('diary_mode'),'status':t.get('diary_status') if diary_matched else 'UNKNOWN',
                         'reason':t.get('diary_reason') if diary_matched else 'UNKNOWN','delivery':'NOT_ATTESTED',
                         'artifact_access':'No private path or raw JSONL exported; local eligibility and native attachment require distinct observed evidence.'},
                'DISPLAY':{'matrix':'FIELD/1','A_sha256':sha(s['A']),'native_ui_attested':False,'native_delivery':'NOT_ATTESTED'}},
            'assets':assets,'native_ui_attested':False,'native_delivery':'NOT_ATTESTED','scope':'OBSERVED_LOCAL_CALLER_NOT_INDEPENDENT'}


def typed_value(value, kind):
    """Strict type and range checks; a false value is not UNKNOWN or null."""
    if kind == 'bool':return type(value) is bool
    if kind == 'positive':return type(value) is int and value > 0
    if kind == 'zero':return type(value) is int and value == 0
    if kind == 'git':return isinstance(value,str) and HEX40.fullmatch(value) is not None
    if kind == 'sha256':return isinstance(value,str) and HEX64.fullmatch(value) is not None
    if kind == 'nullable_token' and value is None:return True
    if kind in ('token','nullable_token'):return isinstance(value,str) and re.fullmatch(r'[A-Za-z0-9_./:-]{1,128}',value) is not None
    if kind == 'datetime':
        try:return isinstance(value,str) and datetime.datetime.fromisoformat(value.replace('Z','+00:00')).tzinfo is not None
        except ValueError:return False
    if kind == 'text':return isinstance(value,str) and 0<len(value)<=1024 and '\x00' not in value
    return False


def semantic_plan(frame, matrix, capability='native_readonly'):
    """Compile an already observed FIELD frame; this is not authentication.

    IDs are path + provenance, never titles or equal values. All permitted
    leaves are reachable; unknown schema fields stop this adapter, not A.
    Reading controls cannot call the runtime. No native renderer witness.
    """
    p=matrix['semantic_profile'];domains=p['domains'];registry=p['fields']
    need(capability in p['capabilities'],'CAPABILITY_UNKNOWN')
    need(frame['order']==KEYS and type(frame['authority']) is int and frame['authority']==0
         and frame['native_ui_attested'] is False and frame['native_delivery']=='NOT_ATTESTED', 'SEMANTIC_FRAME_INVALID')
    need(set(frame['domains'])==set(domains),'SEMANTIC_DOMAIN_INVALID')
    phase=frame['phase'];allowed={x['id']:x for x in matrix['phases']};need(phase in allowed,'SEMANTIC_PHASE_INVALID')
    originals=frame.get('machine_originals')
    if frame['A']:
        need(phase in ('ADMITTED','UNRESOLVED') and isinstance(originals,dict) and set(originals)==set(KEYS)
             and originals['A']==frame['A'] and originals['ESITO']==frame['status'],'SEMANTIC_A_INVALID')
    else:need(phase!='ADMITTED','SEMANTIC_A_REQUIRED')
    need(all(isinstance(x,str) and x for x in frame['edge']) and bool(frame['edge']) and isinstance(frame['next'],str) and bool(frame['next']), 'SEMANTIC_MATERIAL_MISSING')
    need(not frame.get('link') or phase in ('H0_INITIAL','H0_REFRESH'),'SEMANTIC_LINK_PHASE')
    actions=frame.get('actions',[]);need(not actions or phase=='H2_CONSENT','SEMANTIC_ACTION_PHASE')
    need(type(actions) is list and all(type(a) is dict and isinstance(a.get('intent'),str)
         and a == DIARY_ACTIONS.get(a['intent']) for a in actions)
         and len({a['intent'] for a in actions})==len(actions),'SEMANTIC_ACTION_INVALID')
    validate_assets(frame.get('assets'))
    receipt=frame['domains']['CORE'].get('receipt',{});display=frame['domains']['DISPLAY']
    if frame['A']:
        need(receipt.get('answer_sha256')==sha(frame['A'])==display.get('A_sha256'),'SEMANTIC_DIGEST_INVALID')
    need(display.get('native_ui_attested',False) is False and display.get('native_delivery','NOT_ATTESTED')=='NOT_ATTESTED'
         and receipt.get('native_chat_delivery','NOT_ATTESTED')=='NOT_ATTESTED'
         and frame['domains']['DIARY'].get('delivery','NOT_ATTESTED')=='NOT_ATTESTED','SEMANTIC_NATIVE_INVALID')
    if frame.get('link'):
        h=frame['domains']['HOST'].get('handoff',{});link=frame['link'];head=h.get('head')
        need(h.get('run_head_branch')=='main' and h.get('artifact_head_branch')=='main','SEMANTIC_HANDOFF_BRANCH_INVALID')
        need(typed_value(head,'git') and typed_value(h.get('run_id'),'positive') and typed_value(h.get('artifact_id'),'positive')
             and link=={'title':'ikant-session-'+head+'.zip','url':f"https://github.com/Luke883i/iKant-EDU/actions/runs/{h['run_id']}/artifacts/{h['artifact_id']}"},'SEMANTIC_LINK_INVALID')
    scope={'source_head':frame['domains']['HOST'].get('source_head'),'phase':phase,'turn':receipt.get('turn'),'seq':receipt.get('seq')}
    seen=set();atoms=[]
    def walk(domain, prefix, value):
        for k,v in value.items():
            path=prefix+'.'+k
            if isinstance(v,dict):
                need(any(x.startswith(path+'.') for x in registry),'SEMANTIC_UNKNOWN_OBJECT');walk(domain,path,v);continue
            spec=registry.get(path);need(spec is not None,'SEMANTIC_UNKNOWN_FIELD')
            need(path not in seen and typed_value(v,spec['type']),'SEMANTIC_VALUE_INVALID');seen.add(path)
            if spec['type']=='text':
                allowed_text={'CORE.original_receipt_access':'Originale privato nel carrier; export minimo, non ricevuta integrale.',
                              'DIARY.artifact_access':'No private path or raw JSONL exported; local eligibility and native attachment require distinct observed evidence.'}
                need(allowed_text.get(path)==v,'SEMANTIC_TEXT_NOT_PERMITTED')
            # Domain and key are stable even if values coincide across sources.
            atoms.append({'id':path,'domain':domain,'provenance':domains[domain],'scope':scope.copy(),'title':spec['label'],
                          'depth':spec['depth'],'value':v,'kind':spec['type']})
    for domain,values in frame['domains'].items():walk(domain,domain,values)
    summaries=[]
    for k,v in frame['summaries']:
        need(k in p['summary_titles'] and isinstance(v,str) and bool(v),'SEMANTIC_SUMMARY_INVALID')
        summaries.append({'id':k,'title':p['summary_titles'][k],'value':v})
    need(len(summaries)<=p['l0_summary_target'] and len({x['id'] for x in summaries})==len(summaries),'SEMANTIC_SUMMARY_DUPLICATE')
    literal=frame['status'];parts=literal.split(' | ',1)
    mode=p['capabilities'][capability]
    return {'schema':'ikant-oneshell-semantic-plan/2','authority':0,'capability_class':capability,
            'mode':mode,'native_ui_attested':False,'max_read_steps':3 if mode=='IN_FLOW' else 0,
            'status':{'literal':literal,'primary':parts[0],'qualifiers':parts[1] if len(parts)==2 else ''},
            'A':frame['A'],'edge':frame['edge'][:],'next':frame['next'],'summaries':summaries,
            'atoms':atoms,'reading_effect':'NONE','actions':actions,'originals':{k:v for k,v in (originals or {}).items() if k!='A'}}

def fallback_regions(frame, matrix):
    """Full inline read-only projection; no fabricated widget or hidden evidence."""
    plan=semantic_plan(frame,matrix,'markdown_only')
    return {'order':KEYS[:], 'ESITO':plan['status']['literal'], 'A':plan['A'],
            'B':{'observation':frame['host'],'machine_original':plan['originals'].get('B')},
            'PROVA':{'summary':plan['summaries'],'facts':plan['atoms'],'originals':plan['originals'],'link':frame.get('link')},
            'EDGE':plan['edge'],'NEXT':{'text':plan['next'],'intents':plan['actions']},
            'authority':0,'reading_effect':'NONE','native_ui_attested':False}


FIELD3_CARRIER_FIELDS = ('carrier_blob','carrier_sha256','journal_readback','phase','pending','child_alive',
                        'failed','reconciling','diary_control_pending','delivery_gap')
FIELD3_BLOCKERS = (('failed','CARRIER_FAILED'),('reconciling','RECONCILIATION_PENDING'),
                   ('diary_control_pending','DIARY_CONTROL_PENDING'),('delivery_gap','DELIVERY_GAP'))


def nonturn_material(host):
    """Derive material operational gaps from an observed non-turn snapshot."""
    markers=[]
    if host['pending']:markers.append('REQUEST_PENDING')
    if not host['child_alive']:markers.append('PROCESS_NOT_LIVE')
    if host['journal_readback']!='MATCHED_LOCAL_READBACK':markers.append('CARRIER_READBACK_UNKNOWN')
    for key,marker in FIELD3_BLOCKERS:
        if host[key]:markers.append(marker)
    return markers


def nonturn_summary(phase, carrier_observed):
    return [['Core','Pronto, nessun nuovo turno' if phase=='READY' else 'Nessuna nuova A'],
            ['Carrier','Identità locale corrispondente' if carrier_observed else 'CARRIER_ADOPTION_UNKNOWN']]


def field3_frame(frame, snapshot=None):
    """Specialize an observed FIELD/2 frame; no new cognitive admission."""
    from copy import deepcopy
    f = deepcopy(frame)
    if f['A']:
        need(snapshot is not None, 'FIELD3_SNAPSHOT_REQUIRED')
        for k in ('failed','reconciling','diary_control_pending','delivery_gap'):
            need(type(snapshot.get(k)) is bool, 'FIELD3_OBSERVATION_MISSING')
            f['domains']['HOST'][k] = snapshot[k]
        f['domains']['DISPLAY']['matrix'] = 'FIELD/3'
        if snapshot['failed']: f['edge'].append('CARRIER_FAILED — nessun nuovo effetto.')
        if snapshot['reconciling']: f['edge'].append('RECONCILIATION_PENDING — solo stesso ID.')
    else:
        phase=f['phase']; observed=snapshot is not None
        if observed:
            need(snapshot.get('source_head')==f['domains']['HOST']['source_head'] and all(k in snapshot for k in FIELD3_CARRIER_FIELDS) and 'diary_mode' in snapshot,'FIELD3_NON_TURN_SNAPSHOT_INVALID')
            f['domains']['HOST'].update({k:snapshot[k] for k in FIELD3_CARRIER_FIELDS})
            f['domains']['DIARY']['mode']=snapshot['diary_mode']
            for marker in nonturn_material(f['domains']['HOST']):
                f['edge'].append(marker+' — nessun nuovo effetto; mantenere lo stesso processo.')
            if nonturn_material(f['domains']['HOST']):
                need(phase=='NO_NEW_A','FIELD3_UNSAFE_NON_TURN_PHASE')
                f['next']='Non inviare un nuovo turno; verificare la disposizione originale.'
        f['summaries']=nonturn_summary(phase,observed)
    if not any('R0_RENDER_BLOCKED_EXTERNAL' in x for x in f['edge']):
        f['edge'].append('R0_RENDER_BLOCKED_EXTERNAL — visibilità nativa non attestata.')
    if f['A'] and not any('R2_AVATAR_BLOCKED' in x for x in f['edge']):
        f['edge'].append('R2_AVATAR_BLOCKED — visibilità nativa non attestata.')
    return f


def canonical_hash(value):
    return sha(json.dumps(value,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False))


def field3_plan(frame, matrix, capability='markdown_only'):
    """Strict adoption view. Actual native delivery and independent identity stay open."""
    spec = matrix.get('field3_profile') or {}
    need(spec.get('schema')=='ikant-field-adoption-profile/1' and spec.get('native_attestation')=='EXTERNAL_ONLY'
         and spec.get('reading_effect')=='NONE' and set(spec.get('required',{}))=={x['id'] for x in matrix['phases']}, 'FIELD3_PROFILE_INVALID')
    plan=semantic_plan(frame,matrix,capability)
    fields={x['id']:x['value'] for x in plan['atoms']}
    required=set(spec['required'][frame['phase']])
    if frame.get('link'):required.update(spec['required_if_link'])
    need(required and required<=set(matrix['semantic_profile']['fields']) and required<=set(fields),'FIELD3_REQUIRED_ATOM_MISSING')
    need(not frame.get('link') or fields['HOST.handoff.head']==fields['HOST.source_head'],'FIELD3_HANDOFF_PIN_MISMATCH')
    need(any('R0_RENDER_BLOCKED_EXTERNAL' in x for x in plan['edge']),'FIELD3_R0_GAP_MISSING')
    if frame['A']:
        host=frame['domains']['HOST']; receipt=frame['domains']['CORE']['receipt']; diary=frame['domains']['DIARY']; originals=frame['machine_originals']
        closed=host['closure']
        need((frame['phase']=='ADMITTED')==closed and (not closed or (host['pending'] is False
             and host['journal_readback']=='MATCHED_LOCAL_READBACK' and host['phase']=='TERMINAL'
             and host['terminal_basis'] in ('OWNER_AND_DIARY_OBSERVED','SAME_ID_LOCAL_READBACK')
             and not host['failed'] and not host['reconciling'] and diary['status'] in ('CREATED_SCOPED','DOCUMENT_NOT_CREATED'))), 'FIELD3_CLOSURE_CONTRADICTION')
        need(receipt.get('source_git_head',host['source_head'])==host['source_head']
             and receipt.get('identity_projection_sha256',fields['CORE.identity.projection_sha256'])==fields['CORE.identity.projection_sha256']
             and fields['DISPLAY.matrix']=='FIELD/3','FIELD3_SOURCE_OR_PROFILE_MISMATCH')
        expected=[['Core',f"Turno {receipt['turn']} · A integra"],['Carrier','Pin verificato · TERMINAL' if closed else 'Chiusura UNKNOWN'],['Diario',diary['status']]]
        need(frame['summaries']==expected,'FIELD3_SUMMARY_CONTRADICTION')
        markers=['R2_AVATAR_BLOCKED']
        if not closed:markers.append('CARRIER_CLOSURE_UNKNOWN')
        if not host['child_alive']:markers.append('PROCESS_NOT_LIVE')
        for key,marker in [('failed','CARRIER_FAILED'),('reconciling','RECONCILIATION_PENDING'),('diary_control_pending','DIARY_CONTROL_PENDING'),('delivery_gap','DELIVERY_GAP')]:
            if host[key]:markers.append(marker)
        need(originals['EDGE'] in plan['edge'] and all(any(x in y for y in plan['edge']) for x in markers),'FIELD3_MATERIAL_GAP_MISSING')
        safe=closed and host['child_alive'] and not any(host[k] for k in ('failed','reconciling','diary_control_pending','delivery_gap'))
        expected_next='Nessuna azione tecnica richiesta.' if safe else 'Non ripetere il turno; verificare la disposizione originale.'
        need(plan['next']==expected_next,'FIELD3_UNSAFE_NEXT')
    else:
        host=frame['domains']['HOST'];phase=frame['phase'];observed=any(k in host for k in FIELD3_CARRIER_FIELDS)
        need(frame['summaries']==nonturn_summary(phase,observed),'FIELD3_SUMMARY_CONTRADICTION')
        if observed:
            observed_required={'HOST.'+k for k in FIELD3_CARRIER_FIELDS}|{'DIARY.mode'}
            need(observed_required<=set(fields),'FIELD3_NON_TURN_REQUIRED_MISSING')
            required.update(observed_required)
            markers=nonturn_material(host)
            need(all(any(x in y for y in plan['edge']) for x in markers),'FIELD3_NON_TURN_MATERIAL_GAP_MISSING')
            if markers:
                need(phase=='NO_NEW_A' and not plan['actions'] and plan['next']=='Non inviare un nuovo turno; verificare la disposizione originale.','FIELD3_UNSAFE_NON_TURN_NEXT')
            if phase in ('H2_CONSENT','READY'):
                mode=frame['domains']['DIARY']['mode']
                need(not markers and (mode=='UNDECIDED' if phase=='H2_CONSENT' else mode in ('ACTIVE','OPTED_OUT','REVOKED')),'FIELD3_NON_TURN_PHASE_CONTRADICTION')
                if phase=='H2_CONSENT':
                    diary=frame['domains']['DIARY']; status=diary.get('status'); reason=diary.get('reason')
                    intents=[a['intent'] for a in plan['actions']]
                    need((status=='AVAILABLE' and reason is None and intents==['DIARY_ENABLE','DIARY_OPT_OUT'])
                         or (status=='BLOCKED' and isinstance(reason,str) and reason in DIARY_BLOCK_REASONS and intents==['DIARY_OPT_OUT']
                             and 'DIARY_BLOCKED — '+reason in plan['edge'])
                         or (status=='UNKNOWN' and reason=='DIARY_STATUS_NOT_OBSERVED' and intents==['DIARY_OPT_OUT']
                             and any(x.startswith('DIARY_STATUS_NOT_OBSERVED — ') for x in plan['edge'])),
                         'FIELD3_DIARY_INTENT_CONTRADICTION')
    # One value graph, not separate native and inline evidence sets. Asset bytes
    # are not exported as data URLs for native rendering.
    assets={k:{'bytes_status':v['status'],'blob':v.get('blob'),'sha256':v.get('sha256'),
               'native_visible':'NOT_ATTESTED','display_px':matrix['tokens']['avatar'],
               'role':'R0_HEADER' if k=='logo' else 'R2_ADMITTED_A',
               'placement_required':k=='logo' or (bool(frame['A']) and frame['phase']=='ADMITTED'),
               'cause':('NOT_APPLICABLE' if k=='voice' and (not frame['A'] or frame['phase']!='ADMITTED') else
                        'BYTES_UNVERIFIED' if v['status']!='VERIFIED_LOCAL_BYTES' else
                        'NATIVE_VISIBILITY_NOT_ATTESTED')} for k,v in frame['assets'].items()}
    plan.update({'profile':'FIELD/3','phase':frame['phase'],'order':KEYS[:], 'frame_count':1,'host':frame['host'],
                 'link':frame.get('link'),'assets':assets,'required_count':len(required),
                 'required_matched':len(required & set(fields)),'atom_inventory_sha256':canonical_hash(plan['atoms']),
                 'native_delivery':'NOT_ATTESTED','requested_capability':capability})
    return {'plan':plan,'plan_sha256':canonical_hash(plan),'authored_match':'NOT_ATTESTED','native_delivery':'NOT_ATTESTED'}


def field3_projection(frame, matrix, capability='markdown_only'):
    """Bind branding after the independently falsifiable strict semantic plan."""
    result=field3_plan(frame,matrix,capability)
    result['brand_obligation']=brand_obligation(result)
    return result


def brand_obligation(expected):
    """Phase binding for the Host bridge. Not fresh admission, rendering or a grant."""
    plan=expected['plan']
    digest=canonical_hash(plan)
    need(expected.get('plan_sha256')==digest and plan.get('profile')=='FIELD/3'
         and type(plan.get('authority')) is int and plan.get('authority')==0 and plan.get('order')==KEYS and plan.get('frame_count')==1
         and plan.get('native_ui_attested') is False and plan.get('native_delivery')=='NOT_ATTESTED', 'BRAND_PLAN_INVALID')
    atoms=plan['atoms']; heads=[a['value'] for a in atoms if a['id']=='HOST.source_head']
    need(len(heads)==1 and typed_value(heads[0],'git'), 'BRAND_HEAD_INVALID')
    phase=plan['phase']; answer=plan['A']; need(type(answer) is str and phase in ('H0_INITIAL','H0_REFRESH','H1_BLOCKED','H2_CONSENT','READY','HOST_ONLY','NO_NEW_A','ADMITTED','UNRESOLVED') and bool(answer)==(phase in ('ADMITTED','UNRESOLVED')),'BRAND_A_INVALID')
    if plan.get('link') is not None:
        for branch in ('run_head_branch','artifact_head_branch'):
            need([a['value'] for a in atoms if a['id']=='HOST.handoff.'+branch]==['main'],'BRAND_HANDOFF_BRANCH_INVALID')
        # A rehashed plan must not shed or misattribute required handoff evidence.
        expected_scope={'source_head':heads[0],'phase':phase,'turn':None,'seq':None}
        evidence={'HOST.source_head':'git','HOST.handoff.head':'git',
                  'HOST.handoff.run_id':'positive','HOST.handoff.artifact_id':'positive',
                  'HOST.handoff.sha256':'sha256','HOST.handoff.expires_at':'datetime',
                  'HOST.handoff.run_head_branch':'token','HOST.handoff.artifact_head_branch':'token'}
        facts={}
        for path,kind in evidence.items():
            rows=[a for a in atoms if a['id']==path]
            need(len(rows)==1 and rows[0].get('domain')=='HOST'
                 and rows[0].get('provenance')=='LOCAL_HOST_OBSERVATION'
                 and rows[0].get('scope')==expected_scope and rows[0].get('kind')==kind
                 and typed_value(rows[0].get('value'),kind),'BRAND_HANDOFF_EVIDENCE_INVALID')
            facts[path]=rows[0]['value']
        need(facts['HOST.handoff.head']==heads[0] and phase in ('H0_INITIAL','H0_REFRESH'),
             'BRAND_HANDOFF_EVIDENCE_INVALID')
    required=phase=='ADMITTED'
    if answer:
        answers=[a['value'] for a in atoms if a['id']=='CORE.receipt.answer_sha256']
        need(bool(answer) and answers==[sha(answer)],'BRAND_A_DIGEST_INVALID')
    need(plan['assets']['logo']['placement_required'] is True and
         plan['assets']['voice']['placement_required'] is required,'BRAND_ROLE_INVALID')
    owner_binding=None
    if required:
        facts={a['id']:a['value'] for a in atoms}
        owner_binding={'head':heads[0],'turn':facts.get('CORE.receipt.turn'),'seq':facts.get('CORE.receipt.seq'),
                       'answer_sha256':sha(answer),'request_sha256':facts.get('CORE.receipt.request_sha256'),
                       'state_sha256':facts.get('CORE.receipt.state_sha256'),'new_turn':True}
        need(all(typed_value(owner_binding[k],'positive') for k in ('turn','seq')) and
             all(typed_value(owner_binding[k],'sha256') for k in ('answer_sha256','request_sha256','state_sha256')),'BRAND_OWNER_BINDING_INVALID')
    return {'schema':'ikant-host-brand-obligation/1','head':heads[0], 'phase':phase,
            'plan_sha256':digest,'A_sha256':sha(answer) if answer else None,
            'roles':['logo','voice'] if required else ['logo'], 'owner_binding':owner_binding, 'fresh_admission':'HOST_OBSERVATION_REQUIRED' if required else 'NOT_APPLICABLE',
            'authority':0,'native_visibility':'NOT_ATTESTED'}


def composition_contract(expected):
    """Deterministic, read-only authored composition contract, not a UI renderer.

    An adapter must supply its independently serialized intended content/roles.
    Exact equality is necessary, never sufficient for client visibility.
    """
    plan=expected['plan']
    need(expected.get('plan_sha256')==canonical_hash(plan), 'COMPOSITION_PLAN_DIGEST_INVALID')
    from copy import deepcopy
    return deepcopy({'schema':'ikant-field-composition/1','plan_sha256':expected['plan_sha256'],
            'order':plan['order'],'frame_count':plan['frame_count'],
            'status':plan['status']['literal'],'A':plan['A'],'host':plan['host'],
            'machine_originals':plan['originals'],
            'atoms':plan['atoms'],'summaries':plan['summaries'],'edge':plan['edge'],
            'next':plan['next'],'link':plan['link'],'actions':plan['actions'],
            'assets':plan['assets'],'native_delivery':'NOT_ATTESTED'})


def compare_composition(expected, payload):
    """No caller-provided claim can establish native pixels or a new turn."""
    contract=composition_contract(expected)
    try:
        matched=type(payload) is dict and canonical_hash(payload)==canonical_hash(contract)
    except (ValueError, TypeError):
        matched=False
    return {'status':'MATCHED_SUPPLIED_COMPOSITION_ONLY' if matched else 'COMPOSITION_MISMATCH',
            'native_ui_attested':False,'reading_effect':'NONE','new_turn':False}


def compare_capture_context(expected, observation, capture_bytes):
    """Necessary binding check only; no observer authentication or native witness.

    expected is independently acquired from the intended message/turn. The
    observer supplies the capture identity and hash of the actual capture bytes.
    A caller who fabricates both is not made trustworthy by this function.
    """
    keys={'scope','head','session','epoch','request_id','turn','A_sha256','plan_sha256','client_id','message_id'}
    try:
        valid=(type(expected) is dict and type(observation) is dict and set(expected)==keys
               and set(observation)==keys|{'capture_sha256'}
               and expected['scope'] in ('LOCAL_REFERENCE_ONLY','TARGET_CLIENT_OBSERVATION')
               and HEX40.fullmatch(expected['head']) is not None
               and all(type(expected[k]) is str and 0<len(expected[k])<=256 for k in ('session','epoch','request_id','client_id','message_id'))
               and type(expected['turn']) is int and expected['turn']>0
               and all(HEX64.fullmatch(expected[k]) is not None for k in ('A_sha256','plan_sha256'))
               and all(type(expected[k]) is type(observation[k]) and expected[k]==observation[k] for k in keys)
               and type(capture_bytes) is bytes and 0<len(capture_bytes)<=16*1024*1024
               and capture_bytes.startswith(b'\x89PNG\r\n\x1a\n')
               and hashlib.sha256(capture_bytes).hexdigest()==observation['capture_sha256'])
    except (TypeError,KeyError,ValueError):
        valid=False
    return {'status':'MATCHED_CAPTURE_CONTEXT_ONLY' if valid else 'CAPTURE_CONTEXT_MISMATCH',
            'observer_identity':'NOT_ATTESTED','native_ui_attested':False,'reading_effect':'NONE','new_turn':False}


def compare_authored(expected, authored):
    """Compare a supplied proposed payload, not the actual ChatGPT UI."""
    return {'status':'MATCHED_SUPPLIED_PAYLOAD_ONLY' if expected.get('plan_sha256')==canonical_hash(expected['plan']) and expected['plan']==authored else 'AUTHORED_PAYLOAD_MISMATCH',
            'native_ui_attested':False,'reading_effect':'NONE'}


def css(matrix):
    t=matrix['tokens'];light=t['light'];dark=t['dark'];variables=lambda p:';'.join('--'+k+':'+v for k,v in p.items())
    return f''':root{{{variables(light)};font-family:{t['font']};color:var(--ink);background:var(--surface);font-size:{t['body']}px}}[data-theme=dark]{{{variables(dark)}}}*{{box-sizing:border-box}}body{{margin:0;background:var(--surface);color:var(--ink)}}.lab{{max-width:{t['maxWidth']}px;margin:auto;padding:16px}}.labbar{{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}}.labbar p{{margin:0;flex:1 1 100%;font-size:14px;color:var(--muted)}}button,select,summary{{font:inherit;color:var(--ink);border:1px solid var(--muted);background:var(--control);border-radius:{t['controlRadius']}px;min-height:{t['controlMinHeight']}px;padding:8px 12px;cursor:pointer}}button:focus-visible,select:focus-visible,summary:focus-visible,a:focus-visible{{outline:3px solid var(--focus);outline-offset:3px}}.shell{{border:1px solid var(--line);border-radius:{t['frameRadius']}px;padding:16px;background:var(--surface);overflow-wrap:anywhere;min-width:0}}.identity,.hostlabel,.voicehead{{display:flex;align-items:flex-start;gap:{t['gap']}px}}h1{{font-size:{t['title']}px;font-weight:600;line-height:1.35;margin:0}}.asset{{width:{t['avatar']}px;height:{t['avatar']}px;object-fit:contain;flex:0 0 {t['avatar']}px;background:#fff;border-radius:6px;padding:2px}}.host-icon{{width:28px;height:28px;display:grid;place-items:center;flex:0 0 28px;background:var(--control);border-radius:8px;font-family:monospace;font-size:16px}}section{{margin-top:{t['regionGap']}px;min-width:0}}.status{{display:flex;gap:8px;align-items:baseline;justify-content:space-between;flex-wrap:wrap;color:var(--muted);font-size:{t['support']}px}}.label{{font-size:{t['label']}px;font-weight:600;letter-spacing:.025em;margin:0 0 4px}}.answer{{font-size:{t['answer']}px;font-weight:400;line-height:{t['answerLeading']};white-space:pre-wrap;min-width:0;flex:1}}.original-list{{list-style:none;padding:0;margin:0}}.original-list li{{padding-left:12px;margin:0 0 4px;white-space:pre-wrap}}.host,.proof,.edge,.next{{font-size:{t['support']}px;line-height:1.5}}.host{{border-top:1px solid var(--line);padding-top:{t['voiceGap']}px;margin-top:{t['voiceGap']}px}}.hostlabel h2{{font-size:14px;font-weight:600;margin:4px 0}}p{{margin:8px 0}}dl{{margin:4px 0 8px}}.row{{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:8px;padding:5px 0;border-bottom:1px solid var(--line)}}dt{{color:var(--muted)}}dd{{margin:0}}details{{margin:8px 0}}details details{{margin:8px 0 8px 8px}}summary{{display:list-item;list-style-position:inside;font-size:14px;font-weight:600}}.detailbody{{padding:4px 0 4px 8px}}pre{{white-space:pre-wrap;overflow-wrap:anywhere;font-family:ui-monospace,monospace;font-size:14px;line-height:1.5;margin:6px 0;max-width:100%}}.edge p{{color:var(--ink)}}.edge .label{{color:var(--warning)}}.next{{font-weight:500}}a{{color:var(--focus);text-underline-offset:3px}}.neutral{{color:var(--muted)}}.status-value{{font-weight:500}}.status-good{{color:var(--success)}}.shell[data-phase=HOST_ONLY] .host,.shell[data-phase=H0_INITIAL] .host{{font-size:16px}}.detail-heading{{font-size:14px;font-weight:600;margin:8px 0 4px}}.sr{{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}}[hidden]{{display:none!important}}@media(max-width:400px){{.lab{{padding:8px}}.shell{{padding:12px}}.row{{grid-template-columns:1fr;gap:2px}}.voicehead{{display:block}}.voicehead .asset{{float:left;margin:0 8px 4px 0}}}}'''


def answer_html(text):
    """Flat original list grammar only. Keep the original text node sequence.

    CSS list markers are suppressed because the original prefix is preserved in
    each text node; no invented bullets or numbering. Other input stays prose.
    """
    lines=text.splitlines(keepends=True)
    out=[];i=0
    esc=lambda x:html.escape(x,quote=True)
    while i<len(lines):
        kind='ul' if re.match(r'^- ',lines[i]) else 'ol' if re.match(r'^1[.)] ',lines[i]) else None
        j=i
        if kind:
            while j<len(lines) and (re.match(r'^- ',lines[j]) if kind=='ul' else re.match(r'^'+str(j-i+1)+r'[.)] ',lines[j])):j+=1
        if j-i>=2:
            out.append(f'<{kind} class="original-list">'+''.join('<li>'+esc(line)+'</li>' for line in lines[i:j])+f'</{kind}>');i=j
        else:out.append(esc(lines[i]));i+=1
    return ''.join(out)


def reference_html(frames, root=ROOT):
    """Self-contained local browser reference, not a ChatGPT component or effect surface."""
    m=load_matrix(root);e=lambda v:html.escape(str(v),quote=True)
    initial=next((i for i,f in enumerate(frames) if f['phase']=='ADMITTED' and '- ' in f['A']),0)
    def j(v):return e(json.dumps(v,ensure_ascii=False,indent=2))
    def details(title,body,depth):return f'<details data-depth="{depth}"><summary>{e(title)}</summary><div class="detailbody">{body}</div></details>'
    def img(a,alt):return f'<img class="asset" src="{e(a["reference_uri"])}" alt="{e(alt)}">' if a.get('reference_uri') else ''
    def section(k,body,klass=''):return f'<section data-slot="{k}" class="{klass}">{body}</section>'
    def label(t):return f'<h2 class="label">{e(t)}</h2>'
    def frame(f,i):
        plan=semantic_plan(f,m);assets=f['assets'];need(f['order']==KEYS and f['authority']==0 and f['native_ui_attested'] is False,'FRAME_INVALID')
        head=f'<header class="identity">{img(assets["logo"],"Logo iKant")}<h1>{e(TITLE)}</h1></header>'
        literal=plan['status']['literal'];primary=plan['status']['primary'];qualifiers=plan['status']['qualifiers'];rendered=e(literal)
        if qualifiers:rendered='<span class="'+('status-good' if primary=='PASS_SCOPED' else 'neutral')+'">'+e(primary)+'</span><span class="neutral"> | '+e(qualifiers)+'</span>'
        elif primary=='PASS_SCOPED':rendered='<span class="status-good">PASS_SCOPED</span>'
        status=section('ESITO','<span class="label">ESITO</span><span class="status-value">'+rendered+'</span>','status')
        # Preserve text nodes byte-for-byte; no markup interpolation, headings or transformation of A.
        portrait=img(assets['voice'],'iKant') if f['phase']=='ADMITTED' else ''
        av=f'<div class="voicehead">{portrait}<div class="answer" data-original-a>{answer_html(f["A"])}</div></div>' if f['A'] else '<div data-original-a hidden></div>'
        a=section('A',av);b=section('B',f'<div class="hostlabel"><span class="host-icon" aria-hidden="true">&gt;_</span><h2>Host / Local Agent</h2></div><p>{e(f["host"])}</p>','host')
        rows=''.join(f'<div class="row"><dt>{e(x["title"])}</dt><dd>{e(x["value"])}</dd></div>' for x in plan['summaries'])
        domainlabels={x['id']:x['title'] for x in m['domains']};domains=''
        def human(x):return 'Sì' if x is True else 'No' if x is False else 'Nessun motivo dichiarato' if x is None else str(x)
        for k,d in f['domains'].items():
            values=''.join(f'<div class="row" data-atom="{e(x["id"])}"><dt>{e(x["title"])}</dt><dd>{e(human(x["value"]))}</dd></div>' for x in plan['atoms'] if x['domain']==k and x['depth']==2) or '<p class="neutral">Nessuna evidenza aggiuntiva osservata.</p>'
            original='<pre>'+j(d)+'</pre>'
            if k=='CORE' and f.get('machine_originals'):
                # A is already fully visible and its digest is here; no duplicate private A.
                original+='<p>Slot macchina originali (A visibile sopra):</p><pre>'+j({k:v for k,v in f['machine_originals'].items() if k!='A'})+'</pre>'
            domains+=details(domainlabels[k],'<dl>'+values+'</dl>'+details('Originali e provenienza',original,3),2)
        link=f'<p><a data-operational-link href="{e(f["link"]["url"])}">{e(f["link"]["title"])}</a></p>' if f.get('link') else ''
        proof=section('PROVA',label('PROVA')+link+'<dl>'+rows+'</dl>'+details('Approfondisci le evidenze',domains,1),'proof')
        edge=section('EDGE',label('EDGE')+''.join('<p>'+e(x)+'</p>' for x in f['edge']),'edge')
        intents=''.join('<p class="neutral">Intento Host (non eseguibile nel lab): '+e(x['label'])+'</p>' for x in f.get('actions',[]))
        nxt=section('NEXT',label('NEXT')+'<p>'+e(f['next'])+'</p>'+intents,'next')
        binding=''
        if f['A'] and f['domains']['DISPLAY']['matrix']=='FIELD/3':
            receipt=f['domains']['CORE']['receipt'];compiled=field3_projection(f,m)
            binding=f' data-source-head="{e(f["domains"]["HOST"]["source_head"])}" data-turn="{receipt["turn"]}" data-plan-sha256="{compiled["plan_sha256"]}"'
        return f'<article class="shell" data-phase="{e(f["phase"])}" data-index="{i}"'+binding+(' hidden' if i!=initial else '')+'>'+head+status+a+b+proof+edge+nxt+'</article>'
    names={'H0_INITIAL':'Bootstrap','H0_REFRESH':'Aggiornamento link','H1_BLOCKED':'Verifica bloccata','H2_CONSENT':'Scelta sul diario','READY':'Sessione pronta','ADMITTED':'Turno ammesso','UNRESOLVED':'Turno irrisolto','HOST_ONLY':'Audit Host','NO_NEW_A':'Nessuna nuova A'}
    choices=''.join(f'<option value="{i}"'+(' selected' if i==initial else '')+'>'+e(f'{i+1:02d} · {names.get(f["phase"],f["phase"])}')+'</option>' for i,f in enumerate(frames))
    # All interactive controls are local viewing controls. No fake consent/revoke, no runtime calls.
    js="""const sel=document.querySelector('#frame'),theme=document.querySelector('#theme');sel.addEventListener('change',()=>{document.querySelectorAll('.shell').forEach(x=>{x.hidden=x.dataset.index!==sel.value; x.querySelectorAll('details').forEach(d=>d.open=false)})});theme.addEventListener('click',()=>{let dark=document.documentElement.dataset.theme!=='dark';document.documentElement.dataset.theme=dark?'dark':'light';theme.textContent=dark?'Tema chiaro':'Tema scuro';theme.setAttribute('aria-pressed',String(dark))});"""
    return '<!doctype html><html lang="it" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>OneShell FIELD/1 — laboratorio</title><style>'+css(m)+'</style></head><body><main class="lab"><div class="labbar"><p>LABORATORIO LOCALE · osservazioni sintetiche reali, nessuna sessione ChatGPT o azione sul core.</p><label for="frame">Scenario</label><select id="frame">'+choices+'</select><button id="theme" aria-pressed="false">Tema scuro</button></div>'+''.join(frame(f,i) for i,f in enumerate(frames))+'</main><script>'+js+'</script></body></html>'

# OS/3.1 candidate: a display-only successor of the exact FIELD/3 readback.
# Keep legacy ABI, brand obligation and renderer untouched until S4 adoption.
# All arguments come from the trusted Host's observed events, NOT user JSON.
_FIELD31_READ_ONLY = ('inspect_evidence','explain_boundary','compare_versions','read_recovery','stop')
_FIELD31_DIALOGUE = ('challenge','sources','alternatives','apply','perspective','revise')
_FIELD31_HOST = ('inspect_evidence','explain_boundary','compare_versions','read_recovery','review_sources','stop')


def field31_view(expected, *, expected_plan_sha256, owner_observation=None, pending_original=False,
                 uncertain_effect=False, runner_lost=False):
    """Project a verified FIELD/3 observation into a versioned visual contract.

    This is consistency checking, not independent authentication or a renderer.
    The Host must bind the actual fresh owner event, not reconstruct freshness
    from the cached FIELD plan. No authorization, callback, or state mutation.
    Keep the supplied original FIELD object with the existing owner.
    """
    from copy import deepcopy
    need(all(type(x) is bool for x in (pending_original,uncertain_effect,runner_lost)), 'FIELD31_CONTEXT_INVALID')
    binding=brand_obligation(expected)
    need(expected_plan_sha256==binding['plan_sha256'] and expected.get('brand_obligation')==binding,
         'FIELD31_BINDING_INVALID')
    composition=composition_contract(expected)
    plan=expected['plan']; phase=binding['phase']; source_A=composition['A']
    atoms=composition['atoms']; facts={a['id']:a['value'] for a in atoms}
    need(len(facts)==len(atoms), 'FIELD31_DUPLICATE_ATOM')
    need(composition['order']==KEYS and composition['frame_count']==1 and
         type(composition['status']) is str and bool(composition['status']) and
         type(composition['host']) is str and bool(composition['host']) and
         type(composition['edge']) is list and bool(composition['edge']) and
         all(type(x) is str and bool(x) for x in composition['edge']) and
         type(composition['next']) is str and bool(composition['next']), 'FIELD31_PAYLOAD_INVALID')
    originals=composition['machine_originals']
    need(type(originals) is dict and (set(originals)==set(KEYS)-{'A'} if source_A else not originals) and
         all(type(v) is str for v in originals.values()) and
         (not source_A or originals['ESITO']==composition['status'] and originals['EDGE'] in composition['edge']),
         'FIELD31_ORIGINALS_INVALID')
    # Carrier envelopes are checked for every wrapped phase, not only fresh A.
    # Bare offline/pre-bootstrap projections remain usable for diagnostics;
    # READY, consent and admitted views must not shed their carrier envelope.
    need(expected.get('authored_match')=='NOT_ATTESTED' and expected.get('native_delivery')=='NOT_ATTESTED',
         'FIELD31_PROJECTION_ATTESTATION_INVALID')
    envelope_keys={'schema','status','source_head','new_turn','reading_effect','native_ui_attested',
                   'publication','composition_sha256','compiler','carrier_blob','carrier_sha256'}
    if envelope_keys.intersection(expected) or phase in ('READY','H2_CONSENT','ADMITTED'):
        compiler=expected.get('compiler')
        need(expected.get('schema')=='ikant-host-field-adoption/1' and expected.get('status')=='LOCAL_PLAN_COMPILED'
             and expected.get('source_head')==binding['head'] and expected.get('new_turn') is False
             and expected.get('reading_effect')=='NONE' and expected.get('native_ui_attested') is False
             and expected.get('publication')=='READ_ONLY_EXISTING_EVENT'
             and expected.get('composition_sha256')==canonical_hash(composition)
             and type(compiler) is dict and compiler.get('path')=='scripts/oneshell-field-projection.py'
             and typed_value(compiler.get('sha'),'git') and typed_value(compiler.get('sha256'),'sha256')
             and typed_value(expected.get('carrier_blob'),'git') and typed_value(expected.get('carrier_sha256'),'sha256')
             and expected.get('carrier_blob')==facts.get('HOST.carrier_blob')
             and expected.get('carrier_sha256')==facts.get('HOST.carrier_sha256'), 'FIELD31_CARRIER_ENVELOPE_INVALID')
    if owner_observation is not None:
        need(phase=='ADMITTED' and type(owner_observation) is dict and canonical_hash(owner_observation)==canonical_hash(binding['owner_binding'])
             and owner_observation.get('new_turn') is True, 'FIELD31_FRESHNESS_INVALID')
    # Cached ADMITTED without a separate fresh event must not be re-authored.
    # Unknown delivery/pending effects have precedence even if an owner exists.
    uncertain=(uncertain_effect or phase=='UNRESOLVED' or any(facts.get('HOST.'+k) is True for k in
        ('pending','reconciling','failed','diary_control_pending','delivery_gap')) or
        ('HOST.journal_readback' in facts and facts['HOST.journal_readback']!='MATCHED_LOCAL_READBACK'))
    runner_lost=runner_lost or facts.get('HOST.child_alive') is False
    fresh=phase=='ADMITTED' and owner_observation is not None and not uncertain
    A=source_A if fresh else ''
    link=composition['link']
    if link is not None:
        head=facts.get('HOST.handoff.head'); run=facts.get('HOST.handoff.run_id'); artifact=facts.get('HOST.handoff.artifact_id')
        need(phase in ('H0_INITIAL','H0_REFRESH') and head==binding['head'] and typed_value(run,'positive') and typed_value(artifact,'positive') and
             link=={'title':'ikant-session-'+head+'.zip','url':f'https://github.com/Luke883i/iKant-EDU/actions/runs/{run}/artifacts/{artifact}'}, 'FIELD31_LINK_INVALID')
    actions=composition['actions']
    need(type(actions) is list and all(type(a) is dict and a==DIARY_ACTIONS.get(a.get('intent')) for a in actions)
         and len({a['intent'] for a in actions})==len(actions) and (not actions or phase=='H2_CONSENT'), 'FIELD31_ACTION_INVALID')
    # A diary control is serialized but has no cognitive request ID. Wait for
    # its existing acknowledgement; never route it to a new turn/reconcile.
    diary_wait=(facts.get('HOST.diary_control_pending') is True and not uncertain_effect
                and phase!='UNRESOLVED' and not runner_lost
                and not any(facts.get('HOST.'+k) is True for k in ('pending','reconciling','failed','delivery_gap'))
                and facts.get('HOST.journal_readback')=='MATCHED_LOCAL_READBACK')
    diary_uncertain=(facts.get('HOST.diary_control_pending') is True and not diary_wait
                     and not uncertain_effect and phase!='UNRESOLVED'
                     and facts.get('HOST.pending') is False and facts.get('HOST.reconciling') is False)
    if diary_wait: gate='await_diary_control'
    elif diary_uncertain: gate='recover_diary_control'
    elif uncertain: gate='reconcile_same_id'
    elif phase in ('H0_INITIAL','H0_REFRESH'): gate='handoff_transfer' if link else 'recover_handoff_metadata'
    elif phase=='H1_BLOCKED': gate='verify_handoff'
    elif runner_lost: gate='recover_runner'
    elif phase=='H2_CONSENT': gate='decide_diary'
    elif phase=='READY' and pending_original: gate='resume_original_if_authorized'
    else: gate=None
    ids=(gate,)+_FIELD31_READ_ONLY if gate else _FIELD31_DIALOGUE if fresh or phase=='READY' else _FIELD31_HOST
    proposals=[{'id':i,'kind':'NECESSARY_PROPOSAL' if i==gate else 'READ_ONLY' if i in _FIELD31_HOST else 'OPTIONAL_PROPOSAL',
                'dispatch':False,'revalidate':True} for i in ids]
    material=list(composition['edge'])
    # Keep original machine EDGE intact. Only append caller context, never
    # present it as a new carrier/owner observation.
    if uncertain_effect: material.append('HOST_CONTEXT_UNCERTAIN_EFFECT — esito incerto; verificare la richiesta originale senza reinvio.')
    if runner_lost and not any(x.startswith('PROCESS_NOT_LIVE') for x in material):
        material.append('HOST_CONTEXT_RUNNER_LOST — continuità non disponibile; verificare il runner originale.')
    if pending_original: material.append('HOST_CONTEXT_PENDING_ORIGINAL — richiesta originale da conservare; nessun invio implicito.')
    if diary_wait: material.append('HOST_CONTEXT_DIARY_WAIT — attendere la ricevuta del controllo già inviato; nessun nuovo controllo o turno.')
    if diary_uncertain: material.append('HOST_CONTEXT_DIARY_UNCERTAIN — verificare il controllo originale; nessun ID cognitivo da riconciliare, nessun reinvio.')
    result={'schema':'ikant-oneshell-display-contract/3.1','version':'OneShell v3.1 — Ambiente: iKant-EDU',
            'source_head':binding['head'],'source_plan_sha256':binding['plan_sha256'],'phase':phase,'order':KEYS[:],
            'frame_count':1,'authority':0,'new_turn':False,'reading_effect':'NONE','native_visibility':'NOT_ATTESTED',
            'ESITO':composition['status'],'A':A,'A_region':True,'voice_mode':'NEW_ADMITTED' if fresh else 'IDLE_IDENTITY',
            'historical_A_disposition':'RETAIN_AT_OWNER_NOT_NEW_A' if source_A and not fresh else 'NONE',
            'A_sha256':sha(A) if A else None,
            'identity':{'logo':{'role':'R0_HEADER','required':True,'display_px':34},
                        'voice':{'role':'R2_A_IDENTITY','required':True,'display_px':46},'host':{'display_px':28},
                        'new_image_attempt_eligible':not uncertain,'permission':'REVALIDATE_EXISTING_TRANSPORT','visibility':'NOT_ATTESTED'},
            'B':{'host':composition['host'],'machine_original':originals.get('B')},
            'PROVA':{'atoms':atoms,'summaries':composition['summaries'],'machine_original':originals.get('PROVA'),'link':link},
            'EDGE':{'material':material,'machine_original':originals.get('EDGE'),
                    'freshness':'OBSERVED_CALLER_BINDING' if fresh else 'NO_NEW_A','presentation':'NOT_ATTESTED'},
            'NEXT':{'original':originals.get('NEXT'),'observed':composition['next'],'gate':gate,'proposals':proposals,
                    'diary_intents':actions if gate=='decide_diary' else [],'pending_original_retained':pending_original,
                    'operational_links_max':1 if phase.startswith('H0') and not uncertain else 0,
                    'link_disposition':'EVIDENCE_ONLY_RECONCILE_FIRST' if link and uncertain else 'QUALIFIED_TRANSFER' if link else 'NONE'},
            'disclosure':{'mode':plan['mode'],'reading_effect':'NONE','material_limits_always_visible':True}}
    return deepcopy(result)


def compare_field31_view(expected, authored, *, expected_plan_sha256, owner_observation=None, pending_original=False,
                         uncertain_effect=False, runner_lost=False):
    """Compare a separately captured semantic payload, never attest pixels."""
    target=field31_view(expected,expected_plan_sha256=expected_plan_sha256,
                        owner_observation=owner_observation,pending_original=pending_original,
                        uncertain_effect=uncertain_effect,runner_lost=runner_lost)
    try:
        matched=type(authored) is dict and canonical_hash(authored)==canonical_hash(target)
    except (ValueError,TypeError):
        matched=False
    return {'matched':matched,'authority':0,'new_turn':False,
            'native_visibility':'NOT_ATTESTED','source_plan_sha256':expected_plan_sha256}

# Strict correlation of a sidecar to an already validated owner event. This
# checks local bytes only; calling it on pasted JSON never proves provenance.
_FOCUS_SELECTION_KEYS = frozenset(('schema','status','source_head','pre_state_sha256','pre_state_seq',
    'request_sha256','authorization_sha256','baseline_mode','selected_mode','scope','request_id','turn','seq',
    'answer_sha256','state_sha256','receipt_sha256','authority','external'))


def focus_selection_matches(event, mode, owner, head, prior):
    try:
        w=event.get('focus_selection'); r=event['owner_receipt']
        if mode!='CANARY' or type(w) is not dict or set(w)!=_FOCUS_SELECTION_KEYS:
            return False
        if not (w['schema']=='ikant-focus-turn-observation/1'
                and w['status']=='LOCAL_SELECTION_NOT_INDEPENDENT_AUTHORITY'
                and w['source_head']==head and event.get('source_git_head')==head
                and w['baseline_mode']=='VERIFY' and w['selected_mode']=='ANSWER'
                and type(w['authority']) is int and w['authority']==0 and w['external']=='NOT_ATTESTED'
                and all(type(w[k]) is int and 0<=w[k]<=9007199254740991 for k in ('pre_state_seq','turn','seq'))
                and w['turn']>0 and w['pre_state_seq']+1==w['seq']
                and all(type(w[k]) is str and HEX64.fullmatch(w[k]) for k in ('pre_state_sha256','request_sha256','authorization_sha256','answer_sha256','state_sha256','receipt_sha256'))
                and all(type(w[k]) is type(r[k]) and w[k]==r[k] for k in ('scope','request_id','turn','seq','request_sha256','answer_sha256','state_sha256'))
                and all(type(w[k]) is type(owner[k]) and w[k]==owner[k] for k in ('request_id','turn','seq','answer_sha256','state_sha256'))
                and w['receipt_sha256']==sha(json.dumps(r,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False))):
            return False
        if prior is not None:
            if not (type(prior.get('seq')) is int and prior.get('seq')==w['pre_state_seq'] and prior.get('state_sha256')==w['pre_state_sha256']
                    and type(prior.get('turn')) is int and prior['turn']+1==w['turn']):
                return False
        else:
            # Missing earlier owner evidence must not be treated as continuity.
            if w['turn']!=1 or w['pre_state_seq']!=0:return False
        return True
    except (KeyError,TypeError,ValueError,AttributeError):
        return False


def focus_terminal_matches(focus, terminal, check, phase, pending, failed, closed, delivery_gap, reconciling):
    seen=terminal.get('owner_observed') or {}
    return (type(focus) is dict and check=='MATCHED_LOCAL_READBACK' and phase=='TERMINAL'
            and pending is None and failed is False and closed is False and delivery_gap is False
            and reconciling is False and terminal.get('basis')=='OWNER_AND_DIARY_OBSERVED'
            and terminal.get('request_id')==focus.get('request_id')
            and type(terminal.get('turn')) is int and terminal['turn']==focus.get('turn')
            and all(k in seen and k in focus and type(focus[k]) is type(seen[k]) and focus[k]==seen[k]
                    for k in ('request_id','turn','seq','answer_sha256','state_sha256')))


