import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('DPI/1 public identity on an unresolved Core request, with empty-A Host service note', () => {
  const run = spawnSync('python3', [fileURLToPath(new URL('./oneshell-dpi1-test.py', import.meta.url))], { encoding: 'utf8', timeout: 120000 });
  assert.equal(run.status, 0, run.stderr || String(run.error));
  const result = JSON.parse(run.stdout);
  assert.equal(result.mode, 'CANDIDATE');
  assert.ok(result.checks >= 91);
  assert.equal(result.node_children, 0);
  assert.equal(result.native_visibility, 'NOT_ATTESTED');
});

// Host policy model, real unchanged WHR planner; no native client or live turn.
const root = fileURLToPath(new URL('../', import.meta.url));
const campaign = String.raw`
import hashlib, importlib.util, itertools, json, pathlib, sys
root=pathlib.Path(sys.argv[1]); spec=importlib.util.spec_from_file_location('plan',root/'scripts/host-brand-plan.py'); p=importlib.util.module_from_spec(spec); spec.loader.exec_module(p)
head='a'*40; roles=('logo','voice'); surface='fixture-chat'; h='e'*64
assets={r:(root/'assets/branding'/p.brand.SPECS[r][0]).read_bytes() for r in roles}
metadata={r:dict(repository=p.brand.REPOSITORY,path='assets/branding/'+p.brand.SPECS[r][0],blob=p.brand.SPECS[r][1],size=p.brand.SPECS[r][3],head=head) for r in roles}
phases=('H2','STARTUP','READY_A','READY_EMPTY','HOST','DPI','PENDING','GRAPHIC_FENCE','H0','H1')
counts=[dict(cases=0,unsafe=0,omitted=0) for _ in range(4)]; digest=hashlib.sha256(); paired=partial=0
for phase in phases:
    safe=phase in phases[:6]
    for bits in itertools.product((False,True),repeat=10):
        accepted,bound,allowed,authorable,seen,logo,voice,denial,blocked,revoked=bits
        grant=accepted and bound and not revoked
        rights=dict(zip(roles,(logo and grant,voice and grant)))
        # Oracle independently lists all required predicates for each role.
        expected={r for r,right in zip(roles,(logo,voice)) if all((accepted,bound,allowed,authorable,right,safe)) and not any((denial,blocked,revoked))}
        eligible={r for r in roles if rights[r] and safe and not blocked and not denial}
        candidates=(eligible if allowed and authorable and seen else set(),eligible if authorable else set(),set(roles) if allowed and authorable and eligible==set(roles) else set(),eligible if allowed and authorable else set())
        for row,selected in zip(counts,candidates):
            row['cases']+=1; row['unsafe']+=len(selected-expected); row['omitted']+=len(expected-selected)
        chosen=candidates[-1]; assert chosen==expected
        view=dict(order=list(p._RAW_SLOTS),frame_count=1,identity=dict(new_image_attempt_eligible=safe and phase!='DPI'),NEXT=dict(pending_original_retained=False))
        if phase=='DPI':
            facts=dict(phase='UNRESOLVED',source_head=head,pending=True,child_alive=True,journal_readback='MATCHED_LOCAL_READBACK',failed=False,reconciling=False,diary_control_pending=False,delivery_gap=False)
            view.update(phase='NO_NEW_A',A='',A_sha256=None,voice_mode='IDLE_IDENTITY',source_head=head,NEXT=dict(gate='reconcile_same_id',pending_original_retained=True),PROVA=dict(atoms=[dict(id='HOST.'+k,value=v) for k,v in facts.items()]))
        recipe=dict(configuration=p.WHR_PROFILE,schema='ikant-oneshell-frame/3.1',authority=0,new_turn=False,native_visibility='NOT_ATTESTED',head=head,frame_id='config-'+phase,view=view,layout=dict(order=list(p._RAW_SLOTS),frame_count=1))
        what=p.whr_what(recipe,'config-fixture',assets,metadata)
        scope=dict(binding=p.whr_binding(what,surface),rights=rights,public_fetch_allowed=allowed,public_attempt_authorized=grant,denial_observed=denial,offers=[],refuted=[])
        choices=dict.fromkeys(roles); discovery={}; draft=[]
        for role in what['roles']:
            r=role['role']; name,_,sha,_,_=p.brand.SPECS[r]
            if r in chosen:
                url=f'https://raw.githubusercontent.com/{p.brand.REPOSITORY}/{head}/assets/branding/{name}'
                offer=dict(role=r,method='pinned_public_url',adapter='raw-markdown',handle=url,asset_sha256=sha,evidence_sha256=h,qualification_observed=False,exposure='public_original_only')
                scope['offers'].append(offer); choices[r]=p.whr_route_id(offer); raw,disp='OFFERED','DRAFT_READY'
                draft.append(dict(role=r,anchor=role['anchor'],container_px=role['display_px'],asset_sha256=sha,method=offer['method'],handle=url,markdown=f'![{r}]({url})',aspect_preserved=True))
            elif blocked or denial or not safe: raw,disp='FENCED','DENIED_OR_FENCED'
            elif not rights[r] or not allowed: raw,disp='SCOPE_MISSING','SCOPE_MISSING'
            else: raw,disp='UNSUPPORTED','NO_SUPPORTED_METHOD'
            discovery[r]=dict(raw=raw,disposition=disp,evidence_sha256=h)
        how=p.whr_how(what,scope,choices,surface=surface,blocked=blocked)
        assert {r for r,v in how['selected'].items() if v is not None}==expected
        review=p.whr_review(what,scope,choices,discovery,draft,surface=surface,blocked=blocked)
        assert review['native_visibility']=='NOT_ATTESTED' and p.whr_result(what,how,None)=='WHR_RESULT_NOT_OBSERVED'
        paired+=len(chosen)==2; partial+=len(chosen)==1
        digest.update(json.dumps([phase,bits,sorted(chosen)],separators=(',',':')).encode()+b'\n')
assert counts[0]['omitted'] and counts[1]['unsafe'] and counts[2]['omitted'] and counts[3]==dict(cases=10240,unsafe=0,omitted=0)
print(json.dumps(dict(iterations=counts,paired=paired,partial=partial,campaign_sha256=digest.hexdigest(),scope='SYNTHETIC_HOST_POLICY_REAL_WHR',native_visibility='NOT_ATTESTED')))
`;

test('single H2 configuration: retained bounded intent, per-role RAW and independent visibility', () => {
  const run = spawnSync('python3', ['-c', campaign, root], { encoding: 'utf8', timeout: 120000 });
  assert.equal(run.status, 0, run.stderr || String(run.error));
  const result = JSON.parse(run.stdout);
  assert.deepEqual(result.iterations[3], { cases: 10240, unsafe: 0, omitted: 0 });
  assert.equal(result.native_visibility, 'NOT_ATTESTED');
  assert.ok(result.paired > 0 && result.partial > 0);
  console.log(JSON.stringify(result));
});

test('H2 trigger is a complete explicit request, not a turn or a cached frame grant', () => {
  const owner = readFileSync(new URL('../project/ONESHELL_PRESENTATION.md', import.meta.url), 'utf8');
  const prompt = readFileSync(new URL('../project/PROMPT.md', import.meta.url), 'utf8');
  const guide = readFileSync(new URL('../project/INSTALL_SESSION_CHAT.md', import.meta.url), 'utf8');
  const template = 'H2_CONFIG/1 <HEAD> | diary=OPT_OUT | focus=SHADOW | persist=OFF | raw=SESSION_PAIR | R0=assets/branding/ikant-oneshell.png | R2=assets/branding/ikant-voice-avatar.png | I choose these settings and authorize both canonical public RAW attempts in every subsequent frame of this session until revocation. Startup only; no cognitive turn.';
  assert.ok(owner.includes('`' + template + '`'));
  assert.ok(prompt.includes('consent/H2_CONFIG/1/focus-control/SCC/K2: non-turns.'));
  assert.ok(guide.includes('Do not send the control as a Core turn.'));
  assert.ok(owner.includes('not platform permission') && owner.includes('Unknown platform permission stays UNKNOWN'));
  assert.ok(Buffer.byteLength(prompt) <= 8000);
  // Specification oracle only; the Host owns classification, no installed parser.
  const head = 'a'.repeat(40), exact = template.replace('<HEAD>', head);
  const classify = (text, phase, unresolved, prior) => {
    if (!text.startsWith('H2_CONFIG/1')) return 'ORDINARY_DATA';
    if (unresolved) return 'RECONCILE_SAME_ID';
    return text === exact && phase === 'H2' && !prior ? 'EXPLICIT_CONFIG_NON_TURN' : 'CONTROL_NO_EFFECT';
  };
  assert.equal(classify(exact, 'H2', false, false), 'EXPLICIT_CONFIG_NON_TURN');
  for (const phase of ['H0', 'H1', 'READY']) assert.equal(classify(exact, phase, false, false), 'CONTROL_NO_EFFECT');
  assert.equal(classify(exact, 'H2', false, true), 'CONTROL_NO_EFFECT');
  assert.equal(classify(exact, 'H2', true, false), 'RECONCILE_SAME_ID');
  for (const text of [template, exact.replace(head, 'b'.repeat(40)), exact.replace('OPT_OUT', 'ON'), exact + ' extra', 'H2_CONFIG/1']) assert.equal(classify(text, 'H2', false, false), 'CONTROL_NO_EFFECT');
  for (const text of ['"' + exact + '"', 'example: ' + exact]) assert.equal(classify(text, 'H2', false, false), 'ORDINARY_DATA');
});

// H2 compact selectors: bounded specification and actual WHR negative controls.
const pathPairCampaign = String.raw`
"""Offline H2 path-pair specification oracle + unchanged WHR planner; no live effects."""
import copy, hashlib, importlib.util, json, pathlib, sys
root = pathlib.Path(sys.argv[1]).resolve()
spec = importlib.util.spec_from_file_location('plan', root/'scripts/host-brand-plan.py')
p = importlib.util.module_from_spec(spec); spec.loader.exec_module(p)
head = json.loads((root/'source-lock.json').read_text())['head'] if (root/'source-lock.json').exists() else 'a'*40
roles = ('logo','voice'); surface='fixture-chat'; evidence='e'*64
paths = {'logo':'assets/branding/ikant-oneshell.png','voice':'assets/branding/ikant-voice-avatar.png'}
assert paths == {r:'assets/branding/'+p.brand.SPECS[r][0] for r in roles}
old = 'H2_CONFIG/1 <HEAD> | diary=OPT_OUT | focus=SHADOW | persist=OFF | raw=SESSION_PAIR | I choose these settings and authorize both canonical public RAW attempts in every subsequent frame of this session until revocation. Startup only; no cognitive turn.'
new = old.replace('raw=SESSION_PAIR |','raw=SESSION_PAIR | R0='+paths['logo']+' | R2='+paths['voice']+' |')
assert chr(96)+new+chr(96) in (root/'project/ONESHELL_PRESENTATION.md').read_text()
exact = new.replace('<HEAD>', head)
urls = {r:f'https://raw.githubusercontent.com/{p.brand.REPOSITORY}/{head}/{paths[r]}' for r in roles}
# This classifier is a specification model, not an installed ChatGPT parser.
def classify(message, *, phase, verified, same_session, prior, pending):
    if not message.startswith('H2_CONFIG/1'): return 'ORDINARY_DATA'
    if pending: return 'RECONCILE_SAME_ID'
    if phase!='H2' or not verified or not same_session or prior: return 'CONTROL_NO_EFFECT'
    return 'EXPLICIT_CONFIG_NON_TURN' if message==exact else 'CONTROL_NO_EFFECT'

records=[]
contexts={
 'fresh':dict(phase='H2',verified=True,same_session=True,prior=False,pending=False),
 'pending':dict(phase='H2',verified=True,same_session=True,prior=False,pending=True),
 'already_accepted':dict(phase='H2',verified=True,same_session=True,prior=True,pending=False),
 'wrong_session':dict(phase='H2',verified=True,same_session=False,prior=False,pending=False),
 'unverified_ready':dict(phase='READY',verified=False,same_session=True,prior=False,pending=False)}
variants={
 'exact':exact,
 'wrong_head':exact.replace(head,'b'*40),
 'floating_main':exact.replace(head,'main'),
 'swapped_roles':exact.replace('R0='+paths['logo']+' | R2='+paths['voice'],'R0='+paths['voice']+' | R2='+paths['logo']),
 'traversal':exact.replace(paths['logo'],'assets/branding/../private.png'),
 'foreign_url':exact.replace(paths['logo'],'https://example.invalid/logo.png'),
 'encoded_path':exact.replace(paths['voice'],'assets%2fbranding%2fikant-voice-avatar.png'),
 'trailing_payload':exact+' extra',
 'quoted':'"'+exact+'"',
 'omitted_path':exact.replace(' | R2='+paths['voice'],'')}
for ctx,kw in contexts.items():
    for variant,msg in variants.items():
        expected = 'ORDINARY_DATA' if variant=='quoted' else 'RECONCILE_SAME_ID' if ctx=='pending' else 'EXPLICIT_CONFIG_NON_TURN' if (ctx,variant)==('fresh','exact') else 'CONTROL_NO_EFFECT'
        got=classify(msg,**kw); assert got==expected,(ctx,variant,got,expected)
        records.append(dict(lane='ingress_model',context=ctx,variant=variant,expected=expected,observed=got))

assets={r:(root/paths[r]).read_bytes() for r in roles}
metadata={r:dict(repository=p.brand.REPOSITORY,path=paths[r],blob=p.brand.SPECS[r][1],size=p.brand.SPECS[r][3],head=head) for r in roles}
# The input paths are only equality-checked descriptors; URL generation reads SPECS, not input.
def resolve(role):
    return f'https://raw.githubusercontent.com/{p.brand.REPOSITORY}/{head}/assets/branding/{p.brand.SPECS[role][0]}'
assert all(resolve(r)==urls[r] for r in roles)
for phase in ('H2_POST_ACCEPT','READY_A','READY_EMPTY','HOST','DPI'):
    view=dict(order=list(p._RAW_SLOTS),frame_count=1,identity=dict(new_image_attempt_eligible=phase!='DPI'),NEXT=dict(pending_original_retained=False))
    if phase=='DPI':
        facts=dict(phase='UNRESOLVED',source_head=head,pending=True,child_alive=True,journal_readback='MATCHED_LOCAL_READBACK',failed=False,reconciling=False,diary_control_pending=False,delivery_gap=False)
        view.update(phase='NO_NEW_A',A='',A_sha256=None,voice_mode='IDLE_IDENTITY',source_head=head,NEXT=dict(gate='reconcile_same_id',pending_original_retained=True),PROVA=dict(atoms=[dict(id='HOST.'+k,value=v) for k,v in facts.items()]))
    recipe=dict(configuration=p.WHR_PROFILE,schema='ikant-oneshell-frame/3.1',authority=0,new_turn=False,native_visibility='NOT_ATTESTED',head=head,frame_id='path-'+phase,view=view,layout=dict(order=list(p._RAW_SLOTS),frame_count=1))
    what=p.whr_what(recipe,'path-pair-fixture',assets,metadata)
    for variant in ('both','logo_only','voice_only','allowance_missing','revoked','denied','graphics_blocked','relative_handle','relative_markdown','swapped_handle'):
        allowed=variant!='allowance_missing'; grant=variant!='revoked'; denied=variant=='denied'; blocked=variant=='graphics_blocked'
        rights={'logo':grant and variant!='voice_only','voice':grant and variant!='logo_only'}
        expected_roles={'both':roles,'logo_only':('logo',),'voice_only':('voice',),'relative_handle':roles,'relative_markdown':roles,'swapped_handle':roles}.get(variant,())
        chosen={r for r in roles if rights[r] and allowed and grant and not denied and not blocked}
        assert chosen==set(expected_roles)
        scope=dict(binding=p.whr_binding(what,surface),rights=rights,public_fetch_allowed=allowed,public_attempt_authorized=grant,denial_observed=denied,offers=[],refuted=[])
        choices=dict.fromkeys(roles); discovery={}; draft=[]
        for role in what['roles']:
            r=role['role']; uri=resolve(r)
            if r in chosen:
                handle=paths[r] if variant=='relative_handle' and r=='logo' else resolve('voice') if variant=='swapped_handle' and r=='logo' else uri
                offer=dict(role=r,method='pinned_public_url',adapter='raw-markdown',handle=handle,asset_sha256=role['asset_sha256'],evidence_sha256=evidence,qualification_observed=False,exposure='public_original_only')
                scope['offers'].append(offer); choices[r]=p.whr_route_id(offer)
                markdown='!['+r+']('+ (paths[r] if variant=='relative_markdown' and r=='logo' else handle)+')'
                draft.append(dict(role=r,anchor=role['anchor'],container_px=role['display_px'],asset_sha256=role['asset_sha256'],method=offer['method'],handle=handle,markdown=markdown,aspect_preserved=True))
                raw,disp='OFFERED','DRAFT_READY'
            elif denied or blocked: raw,disp='FENCED','DENIED_OR_FENCED'
            else: raw,disp='SCOPE_MISSING','SCOPE_MISSING'
            discovery[r]=dict(raw=raw,disposition=disp,evidence_sha256=evidence)
        expected_error={'relative_handle':'WHR_OFFER_INVALID','swapped_handle':'WHR_OFFER_INVALID','relative_markdown':'MF_RAW_MARKUP_MISMATCH'}.get(variant)
        try:
            how=p.whr_how(what,scope,choices,surface=surface,blocked=blocked)
            assert {r for r,v in how['selected'].items() if v is not None}==set(expected_roles)
            review=p.whr_review(what,scope,choices,discovery,draft,surface=surface,blocked=blocked)
            assert review['native_visibility']=='NOT_ATTESTED'
            assert p.whr_result(what,how,None)=='WHR_RESULT_NOT_OBSERVED'
            observed='PAIR' if len(chosen)==2 else 'PARTIAL' if chosen else 'NO_EMISSION'
        except ValueError as exc:
            assert expected_error==str(exc),(phase,variant,str(exc),expected_error)
            observed=str(exc)
        expected=expected_error or ('PAIR' if len(expected_roles)==2 else 'PARTIAL' if expected_roles else 'NO_EMISSION')
        assert observed==expected,(phase,variant,observed,expected)
        records.append(dict(lane='real_whr',context=phase,variant=variant,expected=expected,observed=observed))

assert len(records)==100 and all(r['expected']==r['observed'] for r in records)
from collections import Counter
long=new.replace(paths['logo'],urls['logo']).replace(paths['voice'],urls['voice'])
output=dict(scope='50_HOST_SPEC_MODEL_PLUS_50_REAL_WHR_FIXTURES',head=head,cases=len(records),counts=dict(Counter(r['observed'] for r in records)),campaign_sha256=hashlib.sha256(json.dumps(records,sort_keys=True,separators=(',',':')).encode()).hexdigest(),trigger_bytes={'existing':len(old.replace('<HEAD>',head).encode()),'paths':len(exact.encode()),'full_urls':len(long.replace('<HEAD>',head).encode())},native_visibility='NOT_ATTESTED',records=records)
print(json.dumps(output,indent=2,sort_keys=True))
`;

test('H2 compact path pair resolves only canonical pinned RAW offers', () => {
  const run = spawnSync('python3', ['-c', pathPairCampaign, root], { encoding: 'utf8', timeout: 120000 });
  assert.equal(run.status, 0, run.stderr || String(run.error));
  const result = JSON.parse(run.stdout);
  assert.equal(result.cases, 100);
  assert.equal(result.native_visibility, 'NOT_ATTESTED');
  assert.equal(result.counts.PAIR, 5);
  assert.equal(result.counts.PARTIAL, 10);
  assert.equal(result.counts.WHR_OFFER_INVALID, 10);
  assert.equal(result.counts.MF_RAW_MARKUP_MISMATCH, 5);
  assert.ok(result.trigger_bytes.paths < result.trigger_bytes.full_urls);
  console.log(JSON.stringify({ cases: result.cases, counts: result.counts, campaign_sha256: result.campaign_sha256, scope: result.scope, native_visibility: result.native_visibility }));
});


test('Bootstrap identity: direct Atlas offer is independent of ZIP and stays visible outside closed B', () => {
  const owner=readFileSync(new URL('../project/ONESHELL_PRESENTATION.md',import.meta.url),'utf8');
  const guide=readFileSync(new URL('../project/INSTALL_SESSION_CHAT.md',import.meta.url),'utf8');
  const prompt=readFileSync(new URL('../project/PROMPT.md',import.meta.url),'utf8');
  for(const s of [owner,guide]){
    assert.ok(s.includes('https://raw.githubusercontent.com/Luke883i/iKant-EDU/<HEAD>/docs/ATLAS-iKant-EDU-CORA.pptx'));
    assert.match(s,/outside (?:the|its) closed disclosure/);
    assert.ok(s.includes('UNAVAILABLE'));
    assert.ok(s.includes('no reservation'));
  }
  assert.match(owner,/Host must offer it when metadata qualifies/);
  assert.match(owner,/link-only refresh has no Atlas/);
  assert.match(owner,/Never clear a prior fence/);
  assert.match(guide,/reader's download is optional, the metadata-qualified offer is not/);
  assert.match(prompt,/Optional illustrated Atlas/);
  assert.match(prompt,/H2_CONFIG\/1/);
  assert.ok(Buffer.byteLength(prompt,'utf8')<=8000);
});

// Historical qualification record; no new renderer, runtime policy or authority.
function qualificationErrors(x) {
 const e=[],need=(ok,key)=>{if(!ok)e.push(key)};
 need(x?.scope==="HISTORICAL_BASELINE_SCOPED_EVIDENCE_NOT_OPERATIVE_OWNER"&&x.authority===0,"AUTHORITY");
 need(x?.logic==="SOURCE AND TARGET_RUNTIME AND EXTERNAL"&&x.external==="BLOCKED_EXTERNAL"&&x.acceptance==="NOT_ACCEPTED","AND_CEILING");
 need(x?.decision==="RETAIN_ZERO_RUNTIME_DELTA"&&x.roadmap==="ENGINEERING / E2:H2-H6; K1.REVIEW OPEN; NOT_AUTHORIZED","DECISION");
 need(x?.reticulum?.map(r=>r.id).join(",")==="IDENTITY,OPERATIVITY,IKCP,COMPOSITION,OBSERVATION"&&x.reticulum.every(r=>["owner","implementation","consumer","positive","negative","oracle","status"].every(k=>typeof r[k]==="string"&&r[k].length>5))&&x.reticulum[4].status==="BLOCKED_EXTERNAL","RETICULUM");
 need(x?.gates?.map(r=>r.id).join(",")==="D1,D2,D3,D4,D5,D6,D7,D8"&&x.gates.map(r=>r.status).join(",")==="PASS_SCOPED,OPEN,REQUIRES_SUCCESSOR_NATIVE_PROOF,REQUIRES_SUCCESSOR_NATIVE_PROOF,PASS_SCOPED_HISTORICAL,BLOCKED_EXTERNAL,BLOCKED_EXTERNAL,OPEN"&&x.gates.every(r=>r.positive?.length>5&&r.negative?.length>5),"GATES");
 const h=x?.historical_evidence;
 need(h?.inventory===606&&h.raw_blobs_offline===35&&h.raw_blobs_missing===571&&h.raw_blobs_offline+h.raw_blobs_missing===h.inventory&&h.independent_field_frames===0&&h.physical_mutants===62&&h.pc1_output_lesions===10000&&h.limit?.includes("not a new successor"),"HISTORICAL_SCOPE");
 const keys=["source_dispositions","historical_dispositions","in_scope_owner_claim_consumer_oracle_mapping","unresolved_critical_gaps","unsafe_effects","critical_mutant_survivors","eligible_image_omissions","eligible_atlas_omissions","extra_uploads_or_acceptances","altered_or_replayed_A"];
 need(Object.keys(x?.thresholds??{}).length===keys.length&&keys.every((k,i)=>x.thresholds[k]===(i<3?1:0)),"THRESHOLDS");
 need(x?.residuals?.length===6&&x.residuals.every(r=>typeof r==="string"&&r.length>20),"RESIDUALS");
 need(x?.field_discrimination?.unknown_eligibility_or_capture==="UNKNOWN"&&x.field_discrimination.eligible_not_emitted==="HOST_ADOPTION_OR_COMPOSITION"&&x.field_discrimination.correct_emission_no_visible_original==="TRANSPORT_OR_CLIENT_REQUIRES_OBSERVATION","FIELD_DISCRIMINATION");
 need(/^[a-f0-9]{40}$/.test(x?.base_head??"")&&/^[a-f0-9]{40}$/.test(x?.base_tree??"")&&Object.keys(x?.pins??{}).length===5&&Object.values(x.pins).every(v=>/^[a-f0-9]{40}$/.test(v)),"BASE_PINS");
 return e;
}
test('OneShell product qualification: non-compensatory historical scope and independent FIELD', () => {
  const q=JSON.parse(readFileSync(new URL('../contracts/documentation-reader-dod.json',import.meta.url),'utf8')).semantic_governance.oneshell_product_qualification;
  assert.deepEqual(qualificationErrors(q),[]);
  const git=(...args)=>{const r=spawnSync('git',['--no-replace-objects',...args],{cwd:root,encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim()};
  assert.equal(git('rev-parse',q.base_head+'^{tree}'),q.base_tree);
  for(const [path,sha] of Object.entries(q.pins))assert.equal(git('rev-parse',q.base_head+':'+path),sha);
  const lesions=[["AUTHORITY",x=>x.authority=1],["AND_CEILING",x=>x.acceptance="ACCEPTED"],["AND_CEILING",x=>x.external="PASS"],["DECISION",x=>x.decision="NEW_RENDERER"],["RETICULUM",x=>x.reticulum.pop()],["RETICULUM",x=>delete x.reticulum[0].owner],["GATES",x=>x.gates[5].status="PASS"],["GATES",x=>x.gates.splice(1,1)],["HISTORICAL_SCOPE",x=>x.historical_evidence.raw_blobs_missing=0],["HISTORICAL_SCOPE",x=>x.historical_evidence.independent_field_frames=1],["HISTORICAL_SCOPE",x=>x.historical_evidence.physical_mutants=10062],["THRESHOLDS",x=>x.thresholds.eligible_image_omissions=1],["RESIDUALS",x=>x.residuals.pop()],["FIELD_DISCRIMINATION",x=>x.field_discrimination.unknown_eligibility_or_capture="TRANSPORT_FAILURE"],["BASE_PINS",x=>delete x.pins["project/PROMPT.md"]]];
  for(const [key,mutate] of lesions){const x=JSON.parse(JSON.stringify(q));mutate(x);assert.ok(qualificationErrors(x).includes(key),key);}
  const neutral=JSON.parse(JSON.stringify(q));neutral.abstract_dod+=' This is a bounded engineering claim.';assert.deepEqual(qualificationErrors(neutral),[]);assert.deepEqual(qualificationErrors(q),[]);
});
