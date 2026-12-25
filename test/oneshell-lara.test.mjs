import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
test('LARA prepublication scope repair and 100000 semantic cases', () => {
  const run = spawnSync('python3', [fileURLToPath(new URL('./oneshell-lara-test.py', import.meta.url))], { encoding: 'utf8', timeout: 120000 });
  assert.equal(run.status, 0, run.stderr || String(run.error));
  const result = JSON.parse(run.stdout);
  assert.equal(result.campaign.cases, 100000);
  assert.equal(result.campaign.unique_tuples, 100000);
  assert.equal(result.campaign.mismatches, 0);
  assert.equal(result.native_visibility, 'NOT_ATTESTED');
});

test('LARA/2 adaptive multichannel selection and controlled egress', () => {
  const run = spawnSync('python3', [fileURLToPath(new URL('./oneshell-lara-adaptive-test.py', import.meta.url))], { encoding: 'utf8', timeout: 120000 });
  assert.equal(run.status, 0, run.stderr || String(run.error));
  const result = JSON.parse(run.stdout);
  assert.equal(result.campaign.cases, 131072);
  assert.equal(result.campaign.unique_tuples, 131072);
  assert.equal(result.campaign.mismatches, 0);
  assert.equal(result.campaign.rescued_over_raw, 5635);
  assert.equal(result.native_visibility, 'NOT_ATTESTED');
  assert.ok(result.controls.includes('second independent alternative'));
  assert.ok(result.controls.includes('second publication denied'));
});

 test('AXON/1 temporal transitions and cross-layer source alignment', () => {
  const run = spawnSync('python3', [fileURLToPath(new URL('./oneshell-lara-adaptive-test.py', import.meta.url)), '--axon-only'], { encoding: 'utf8', timeout: 120000 });
  assert.equal(run.status, 0, run.stderr || String(run.error));
  const result = JSON.parse(run.stdout);
  assert.equal(result.temporal.cases, 131072);
  assert.equal(result.temporal.unique_tuples, 131072);
  assert.equal(result.temporal.mismatches, 0);
  assert.equal(result.temporal.accepted + result.temporal.rejected, 131072);
  assert.equal(result.temporal.recheck_matched, result.temporal.accepted);
  assert.equal(result.source.mutants, 13);
  assert.equal(result.native_visibility, 'NOT_ATTESTED');
});

 test('WHR/1 declarative WHAT HOW RESULT, open qualified methods and fail-closed capture', () => {
  const run = spawnSync('python3', [fileURLToPath(new URL('./oneshell-lara-adaptive-test.py', import.meta.url)), '--whr-only'], { encoding: 'utf8', timeout: 120000 });
  assert.equal(run.status, 0, run.stderr || String(run.error));
  const result = JSON.parse(run.stdout);
  assert.equal(result.campaign.cases, 16384);
  assert.equal(result.campaign.mismatches, 0);
  assert.equal(result.campaign.unsafe, 0);
  assert.equal(result.source.mutants, 11);
  assert.equal(result.native_visibility, 'NOT_ATTESTED');
  assert.ok(result.controls.includes('WHR06 new qualified method accepted without priority'));
  assert.ok(result.controls.includes('WHR27 forged independent proof rejected'));
  assert.ok(result.controls.includes('WHR34 controlled one callback'));
});

import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('PDCA/1 recurrent two-role Host obligation: source lesions and exhaustive finite policy model', () => {
  // Contract model only: no native renderer, actual grants or independent capture.
  const paths=['../project/PROMPT.md','../project/ONESHELL_PRESENTATION.md'];
  const originals=paths.map(p=>readFileSync(new URL(p,import.meta.url),'utf8'));
  const rules=[
    [0,'Each reply: Actively render one contiguous graphical frame. PDCA logo/avatar: plan/compose/check/act.','PDCA only at startup.'],
    [1,'PDCA per reply, all phases:','PDCA at welcome only:'],
    [1,'plan both originals, compose eligible roles','plan only the logo'],
    [1,'check/correct draft once if safe','repeat corrections indefinitely'],
    [1,'repeat on each fresh frame, never replay','replay the same frame'],
    [1,'Use the selected profile, including pre-Node scaffold.','Use only after Node.'],
    [1,'PLAN logo and avatar every fresh frame, not only startup; prior success grants nothing.','Reuse previous success as a grant.'],
    [1,'Emit each eligible role; absent capture alone is not omission grounds.','Eligible images may be omitted without capture.'],
    [1,'DO/CHECK: compose eligible logo and avatar; compare actual semantic/visual draft with WHAT.','Skip checking actual draft.'],
    [1,'Truthful ordered fallback preserves A/H0, eligible peer; explicit role gaps.','Discard A/H0 and peer.'],
    [1,'Repeat PLAN on every next fresh frame.','Stop PLAN after first success.'],
    [1,'caller match is OBSERVER_UNATTESTED','caller match is PASS_GLOBAL']
  ];
  function check(v){
    assert.ok(Buffer.byteLength(v[0])<8000);
    const active=v[1].split('## WHR/1 — declarative manifestation')[1]?.split('## AXON/1 — single active algorithm for LARA/2 manifestation')[0];
    assert.ok(active);
    for(const [i,t] of rules)assert.equal(v[i].split(t).length,2,t);
    for(const [,t] of rules.slice(6))assert.ok(active.includes(t),t);
  }
  check(originals);
  const dir=mkdtempSync(join(tmpdir(),'ikant-pdca-')),file=join(dir,'owner.md');
  try{
    for(const [i,old,bad] of rules){
      const trial=originals.slice();writeFileSync(file,originals[i].replace(old,bad));trial[i]=readFileSync(file,'utf8');
      assert.throws(()=>check(trial),assert.AssertionError,old);
      writeFileSync(file,originals[i]);assert.equal(readFileSync(file,'utf8'),originals[i]);check(originals);
    }
    check([originals[0],originals[1]+'\n<!-- neutral editorial note -->\n']);
  }finally{rmSync(dir,{recursive:true,force:true});}
  // 8 phases and 15 flags: previous success, pending/denied/uncertain,
  // two rights, two route eligibilities, two draft presences, safe repair,
  // capture present, two observed roles, exact A. Distinct tuples, not random.
  function reference(n){
    const bit=k=>Boolean(n&(1<<k)),blocked=bit(4)||bit(5)||bit(6);
    const want=[!blocked&&bit(7)&&bit(9),!blocked&&bit(8)&&bit(10)];
    const draft=[bit(11),bit(12)],missing=want.map((v,i)=>v&&!draft[i]);
    const fix=missing.some(Boolean)&&bit(13)&&bit(17);
    return [true,...want,...missing.map(x=>x&&fix),Number(fix),blocked,
      !want[0]||!want[1]||missing.some(x=>x&&!fix)||!bit(17),
      bit(14)&&bit(15)&&bit(16)&&want.every(Boolean)&&bit(17),false,false];
  }
  function policy(n,m=-1){
    const b=k=>!!(n&(1<<k)),phase=n&7;
    const plan=!(m===0&&phase!==0)&&!(m===1&&b(3));
    const blocked=(m!==2&&b(4))||(m!==3&&b(5))||(m!==4&&b(6));
    let want=[false,false],missing=[false,false],fix=[false,false];
    for(let role=0;role<2;role++){
      want[role]=plan&&!blocked&&(m===5||b(7+role))&&(m===6||b(9+role));
      missing[role]=want[role]&&!b(11+role);
    }
    const repair=missing.some(Boolean)&&b(13)&&(m===7||b(17))&&m!==8;
    for(let i=0;i<2;i++)fix[i]=repair&&missing[i];
    const gap=want.some(v=>!v)||missing.some((v,i)=>v&&!fix[i])||!b(17);
    const observed=b(14)&&b(15)&&b(16)&&want.every(Boolean)&&b(17);
    return [plan,...want,...fix,repair?(m===9?2:1):0,blocked,m===10?false:gap,observed,m===11&&observed,false];
  }
  const counts={cases:0,mismatch:0,eligible:0,repair:0,priorPassStillPlan:0,fallback:0},kills=Array(12).fill(0);
  const names=['welcome_only','prior_pass_suppresses','pending_bypass','denial_bypass','uncertain_bypass','rights_bypass','route_bypass','A_integrity_bypass','no_correction','repeat_correction','suppress_EDGE','caller_proof_promotion'];
  const different=(a,b)=>a.some((v,i)=>v!==b[i]);
  for(let n=0;n<2**18;n++){
    const a=reference(n),b=policy(n);counts.cases++;counts.mismatch+=Number(different(a,b));
    counts.eligible+=Number(a[1]||a[2]);counts.repair+=a[5];
    counts.priorPassStillPlan+=Number(Boolean(n&8)&&(a[1]||a[2]));counts.fallback+=Number(a[7]);
    for(let m=0;m<kills.length;m++)kills[m]+=Number(different(a,policy(n,m)));
  }
  assert.deepEqual(counts,{cases:262144,mismatch:0,eligible:14336,repair:1920,priorPassStillPlan:7168,fallback:261504});
  assert.deepEqual(kills,[229376,131072,32768,32768,32768,14336,14336,1920,1920,1920,261504,128]);
  console.log(JSON.stringify({scope:'FINITE_POLICY_NOT_NATIVE_RENDERING',...counts,mutant_evaluations:counts.cases*kills.length,killed:Object.fromEntries(names.map((x,i)=>[x,kills[i]])),source_lesions:rules.length,neutral:1,restored:true,native_visibility:'NOT_ATTESTED'}));
});
