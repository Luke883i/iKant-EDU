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
  const template = 'H2_CONFIG/1 <HEAD> | diary=OPT_OUT | focus=SHADOW | persist=OFF | raw=SESSION_PAIR | I choose these settings and authorize both canonical public RAW attempts in every subsequent frame of this session until revocation. Startup only; no cognitive turn.';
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
