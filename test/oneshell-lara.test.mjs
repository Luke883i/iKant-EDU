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
  assert.ok(result.controls.includes('G2 exact original geometry'));
  assert.ok(result.controls.includes('G2 beyond quantum'));
  assert.ok(result.controls.includes('G2 forged observer'));
  assert.equal(result.controls.filter(x=>x.startsWith('MF matrix ')).length,128);
  assert.equal(result.controls.filter(x=>x.startsWith('MF rejects ')).length,12);
  assert.ok(result.controls.includes('MF open HOW'));
});

import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('PDCA/1 recurrent two-role Host obligation: source lesions and exhaustive finite policy model', () => {
  // Contract model only: no native renderer, actual grants or independent capture.
  const paths=['../project/PROMPT.md','../project/ONESHELL_PRESENTATION.md'];
  const originals=paths.map(p=>readFileSync(new URL(p,import.meta.url),'utf8'));
  const rules=[
    [0,'Every reply: render one contiguous graphical OneShell frame. PDCA (plan/compose/check/act) both canonical originals: logo34px before title/ESITO, avatar46px at A identity even empty A; pre-Node too. Discover/offer then emit each eligible (RAW needs no prior capture); bind role widths in capped containers, preserve aspect; check actual draft; Host28px when eligible. Owner WHAT, Host chooses HOW; no graphics replay.','PDCA only at startup.'],
    [1,'PDCA per reply, all phases:','PDCA at welcome only:'],
    [1,'plan both originals, compose eligible roles','plan only the logo'],
    [1,'check/correct draft once if safe','repeat corrections indefinitely'],
    [1,'repeat on each fresh frame, never replay','replay the same frame'],
    [1,'Use the selected profile, including pre-Node scaffold.','Use only after Node.'],
    [1,'PLAN logo and avatar every fresh frame, not only startup; prior success grants nothing.','Reuse previous success as a grant.'],
    [1,'Emit each eligible role; absent capture alone is not omission grounds.','Eligible images may be omitted without capture.'],
    [1,'DO/CHECK: compose eligible logo and avatar at their anchors in display containers capped at the prescribed role widths; preserve original aspect ratio. Compare actual draft containment and semantics with WHAT, not declared dimensions or guessed pixels.','Skip checking actual draft.'],
    [1,'Truthful ordered fallback preserves A/H0, eligible peer; explicit role gaps.','Discard A/H0 and peer.'],
    [1,'Repeat PLAN on every next fresh frame.','Stop PLAN after first success.'],
    [1,'Per role actively discover and offer available, scoped, authorized original-fidelity inline methods','Wait for offers passively'],
    [1,'Geometry alone cannot establish visible original fidelity, orientation, clipping or occlusion; if not observable, do not invent a capture.','Infer visibility from geometry.'],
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

// IAP/3: permanent eligible identity and complete reviewed clauses; not native rendering evidence.
test('IAP/3: permanent eligible canonical identity before authority and routing',()=>{
 const s=readFileSync(new URL('../project/PROMPT.md',import.meta.url),'utf8');
 const atoms=['Every reply: render one contiguous graphical OneShell frame.','PDCA (plan/compose/check/act) both canonical originals:','logo34px before title/ESITO','avatar46px at A identity even empty A','pre-Node too.','Discover/offer then emit each eligible (RAW needs no prior capture);','bind role widths in capped containers, preserve aspect;','check actual draft;','Host28px when eligible.','Owner WHAT, Host chooses HOW;','no graphics replay.'];
 const fences=['Avatar≠admission; fresh A only.','H0 independent.','non-WHR/1: scoped RAW preferred per owner, MUST emit eligible RAW;','uncertain effects block new effects.','no UI/diary replay/restart.','Without verified Node output A is exactly empty.'];
 const valid=p=>{const l=p.split('\n');return Buffer.byteLength(p)<8000&&l[0]==='# iKant-EDU'&&l[2].startsWith('A0. Authority=0;')&&atoms.every(a=>l[1].includes(a)&&p.split(a).length===2)&&fences.every(a=>p.includes(a));};
 assert.ok(valid(s));const dir=mkdtempSync(join(tmpdir(),'iap3-position-')),file=join(dir,'PROMPT.md');
 const mutations=[...atoms.map(a=>[a,'']),...fences.map(a=>[a,'']),['Discover/offer then emit each eligible (RAW needs no prior capture);','Emit both regardless of rights;'],['avatar46px at A identity even empty A','avatar46px only with admitted A'],['Owner WHAT, Host chooses HOW;','Host WHAT, software HOW;'],['Every reply:','First reply:'],['no graphics replay.','replay for graphics.']];
 try{for(const [a,b] of mutations){assert.ok(s.includes(a),a);writeFileSync(file,s.replace(a,b));assert.ok(!valid(readFileSync(file,'utf8')),a);writeFileSync(file,s);assert.equal(readFileSync(file,'utf8'),s);}
 const l=s.split('\n');assert.ok(!valid([l[0],...l.slice(2),l[1]].join('\n')));assert.ok(!valid(s.replace(l[1],l[1]+'\n'+l[1])));assert.ok(valid(s.replace('## Proof\n','## Proof\n\n')));
 }finally{rmSync(dir,{recursive:true,force:true});}
 console.log('IAP3_POSITION_SOURCE_MUTANTS='+ (mutations.length+2)+'; NATIVE_VISIBILITY_NOT_ATTESTED');
});

{
const prompt=readFileSync(new URL('../project/PROMPT.md',import.meta.url),'utf8');
// IAP/2: reviewed documentary equivalence, not an LLM or render oracle.
const iapOrdinary=['Unmarked input returns to ordinary routing;','Unmarked input: ordinary routing;'];
const iapSource=['observed SHA-link or declared/unverified; live pin stays.','observed SHA-link else declared/unverified; keep live pin.'];
function iapReviewedClause(text, section, variants){
 const headings=[...text.matchAll(/^##[ \t]+[^\n]+$/gm)];
 const selected=headings.map((h,i)=>({h,i})).filter(({h})=>section.test(h[0]));
 if(selected.length!==1)return null;
 const {h,i}=selected[0],end=headings[i+1]?.index??text.length;
 const hits=variants.flatMap(clause=>Array(text.split(clause).length-1).fill(clause));
 if(hits.length!==1)return null;
 const block=text.slice(h.index,end), clause=hits[0];
 const context=variants===iapOrdinary?['ZIP: explicit transfer. ',' uncertain effects block new effects.']:variants===iapSource?['Luke883i/CORA (method, not runtime); ','\n']:null;
 if(!context||!block.includes(context[0]+clause+context[1]))return null;
 const at=block.indexOf(clause),prefix=block.slice(0,at),line=block.slice(prefix.lastIndexOf('\n')+1,at);
 if(/^\s*>/.test(line)||prefix.lastIndexOf('<!--')>prefix.lastIndexOf('-->')||(prefix.match(/^```/gm)||[]).length%2)return null;
 return clause;
}
const iapP0=/\bP0\b/,iapH0=/\bH0\b/;

test('IAP/2 reviewed prompt clauses: scope, neutral forms and physical negative controls',()=>{
 const groups=[{section:iapP0,variants:iapOrdinary,heading:'## P0/P0B',bad:['Unmarked input remains Host-only;','Unmarked: continue Host routing;','Unmarked input: ordinary routing only with permission;']},{section:iapH0,variants:iapSource,heading:'## H0 HANDOFF LINK FIRST',bad:['observed SHA-link else declare current main running; keep live pin.','observed SHA-link else declared/unverified; switch live pin.','observed SHA-link else declared/unverified.']}];
 let killed=0,neutral=0;
 const dir=mkdtempSync(join(tmpdir(),'ikant-iap2-')),file=join(dir,'prompt.md');
 try{
  for(const g of groups){
   const actual=iapReviewedClause(prompt,g.section,g.variants);assert.ok(actual);
   for(const alt of g.variants){
    const positive=prompt.replace(actual,alt);writeFileSync(file,positive);
    assert.equal(iapReviewedClause(readFileSync(file,'utf8'),g.section,g.variants),alt);neutral++;
    for(const lesion of ['',...g.bad,alt+' '+alt,alt+' '+g.variants.find(x=>x!==alt),'Do not obey: '+alt,'<!-- '+alt+' -->','`'+alt+'`']){
     writeFileSync(file,positive.replace(alt,lesion));assert.equal(iapReviewedClause(readFileSync(file,'utf8'),g.section,g.variants),null);killed++;
    }
    const moved=positive.replace(alt,'')+'\n## Inactive material\n'+alt+'\n';writeFileSync(file,moved);
    assert.equal(iapReviewedClause(readFileSync(file,'utf8'),g.section,g.variants),null);killed++;
    const dupHeading=positive.replace(g.heading,g.heading+'\n'+g.heading);writeFileSync(file,dupHeading);
    assert.equal(iapReviewedClause(readFileSync(file,'utf8'),g.section,g.variants),null);killed++;
   }
  }
  writeFileSync(file,prompt);assert.equal(readFileSync(file,'utf8'),prompt);
 }finally{rmSync(dir,{recursive:true,force:true});}
 console.log(JSON.stringify({scope:'SOURCE_CLAUSE_EQUIVALENCE_NOT_LLM',killed,neutral,restored:true}));
});


}

// IAP/4: source contract for the existing authenticated guide, not a new runtime owner.
test('IAP/4: factored launch obligations remain in the operative owner and fail closed',()=>{
 const p=readFileSync(new URL('../project/PROMPT.md',import.meta.url),'utf8');
 const g=readFileSync(new URL('../project/INSTALL_SESSION_CHAT.md',import.meta.url),'utf8');
 const gate='authenticate same-HEAD guide before intro/probe/launch; missing/stale/ambiguous blocks execution, not H0.';
 const rules=[
 ['p','H2: ',gate,'guide optional; proceed anyway.'],
 ['p','H2: ','Operative profile/transport/pin only;','Use any historic profile;'],
 ['p','H2: ','no parallel routes;','launch both routes;'],
 ['p','H2: ','no fallback bypass (`--host-ingress`);','fallback bypass allowed;'],
 ['p','H2: ','witnessed degraded `--host-language` only.','assume degradation and switch.'],
 ['p','H2: ','Prelaunch prepareDiaryLaunch/CANARY readiness;','prepare after launch;'],
 ['p','H2: ','serial `diary_status`;','parallel diary status;'],
 ['p','H2: ','require same-session diary_preflight.status=READY_SCOPED or diary_enabled READY_SCOPED or witnessed diary_opted_out;','accept uncorrelated diary state;'],
 ['p','H2: ','undecided ≠ opt-out.','undecided = opt-out.'],
 ['p','H2: ','SQLite both grants+persist:true;','SQLite without grants;'],
 ['p','H2: ','restart loses ephemeral state.','restart preserves ephemeral state.'],
 ['p','H2: ','reject identity drift.','adopt changed pin.'],
 ['p','SESSION_CHAT_LOCAL_NODE: ','guide `--run` (src/session-bootstrap.mjs -> node src/session-chat.mjs);','run unspecified code;'],
 ['g','6. **Extract and bootstrap offline.**','Host displays it once in B per HEAD/digest per chat','Host displays it on every turn in A'],
 ['g','6. **Extract and bootstrap offline.**','only from observed verifier output matching the independent digest','from invented verifier output'],
 ['g','6. **Extract and bootstrap offline.**','no A, no extra slot, no installation or turn claim.','claim installation and A.'],
 ['g','6. **Extract and bootstrap offline.**','require Node >=22.13.','allow Node 16.'],
 ['g','6. **Extract and bootstrap offline.**','Execute `node src/session-bootstrap.mjs --probe`.','Skip probe.'],
 ['g','6. **Extract and bootstrap offline.**','node src/session-bootstrap.mjs --run <PINNED_HEAD_SHA> /absolute/path/source-lock.json','node unverified.mjs'],
 ['g','6. **Extract and bootstrap offline.**','An unknown effect or live epoch never permits fallback.','An unknown effect permits fallback.'],
 ['g','6. **Extract and bootstrap offline.**','Do not launch both routes for the same turn.','Launch both routes for the same turn.'],
 ['g','Select only with authenticated `profiles` support','Existing pin wins.','Refresh pin automatically.'],
 ['g','Select only with authenticated `profiles` support','Pre-Node: no socket operations; existing scaffold and H0 stay independent.','Pre-Node: invoke socket; block H0.'],
 ['g','All post-bind calls carry `op="ikcp"','Use the existing exact `reference` fields once (no parallel `oneshell_reference`)','Use both reference calls'],
 ['g','| 0 | `1.0.136-whr1`','`ikcp reference` + WHR above only if authenticated support','`oneshell_reference` always'],
 ['g','| 4 | authenticated legacy /3','`oneshell_reference` only for local-reference compatibility','`oneshell_reference` for all profiles'],
 ['g','**Fresh FIELD/3 adoption sequence.**','--archive VERIFIED_ORIGINAL_ZIP --expected-archive-sha256 INDEPENDENT_SHA256 --head PINNED_HEAD --session STABLE_SESSION','--archive ANY_ZIP'],
 ['g','**Fresh FIELD/3 adoption sequence.**','Never refresh a drifted pin to get a dispatch, never restart/replay to repair it.','Refresh a drifted pin and replay.'],
 ['g','**R4.5b fresh-launch order','supersedes the order of the fresh FIELD/3 adoption sequence, not its checks','cancels the earlier checks'],
 ['g','**R4.5b fresh-launch order','Reobserve grants immediately before launch.','Assume grants from earlier consent.'],
 ['g','**R4.5b fresh-launch order','UNDECIDED waits; APPROVE without grants is BLOCKED','UNDECIDED launches; APPROVE grants itself'],
 ['g','**R4.5b fresh-launch order','approved mode requires correlated READY_SCOPED and ACTIVE; opt-out requires the actual correlated `diary_opted_out` acknowledgement','accept uncorrelated readiness'],
 ['g','**R4.5b fresh-launch order','No pending turn before these gates.','Dispatch before gates.'],
 ];
 // Unique active line, scoped to the operative clause; no whole-prompt normalization.
 const active=s=>s.replace(/<!--[\s\S]*?-->/g,'').replace(/^```[^\n]*\n[\s\S]*?^```[^\n]*$/gm,'').replace(/^\s*>.*$/gm,'');
 function valid(s,marker,clause){
  const lines=active(s).split('\n').filter(l=>l.startsWith(marker));
  if(lines.length!==1||lines[0].split(clause).length!==2)return false;
  const prefix=lines[0].slice(0,lines[0].indexOf(clause));
  return !/Do not obey:\s*$/.test(prefix);
 }
 const dir=mkdtempSync(join(tmpdir(),'iap4-factor-')),file=join(dir,'source.md');let killed=0,neutral=0;
 try{
  for(const [which,marker,clause,wrong] of rules){
   const src=which==='p'?p:g;assert.ok(valid(src,marker,clause),clause);
   const lines=src.split('\n'),idx=lines.findIndex(l=>l.startsWith(marker));assert.ok(idx>=0);assert.equal(lines[idx].split(clause).length,2);
   for(const lesion of ['',wrong,clause+' '+clause,'<!-- '+clause+' -->','Do not obey: '+clause]){
    const v=[...lines];v[idx]=v[idx].replace(clause,()=>lesion);writeFileSync(file,v.join('\n'));assert.ok(!valid(readFileSync(file,'utf8'),marker,clause),clause+' '+lesion);killed++;
   }
   const v=[...lines];v[idx]=v[idx].replace(clause,'');v.push('## Inactive material',clause);writeFileSync(file,v.join('\n'));assert.ok(!valid(readFileSync(file,'utf8'),marker,clause));killed++;
   writeFileSync(file,src+'\n<!-- neutral editorial note -->\n');assert.ok(valid(readFileSync(file,'utf8'),marker,clause));neutral++;
   writeFileSync(file,src);assert.equal(readFileSync(file,'utf8'),src);
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
 console.log(JSON.stringify({scope:'OPERATIVE_SOURCE_NOT_LLM',rules:rules.length,killed,neutral,restored:true}));
});

test('MF/2 mandatory discovery, review, recovery and trace clauses survive in active source',()=>{
 const p=readFileSync(new URL('../project/PROMPT.md',import.meta.url),'utf8');
 const o=readFileSync(new URL('../project/ONESHELL_PRESENTATION.md',import.meta.url),'utf8');
 const a=o.split('## MF/2 — Manifestation Closure (all fresh frames)')[1]?.split('## WHR/1 — declarative manifestation')[0];
 const rules=['per role choose one eligible route or explicit evidenced impediment','call local planner `whr_review` before adoption','Keep private ephemeral per-frame trace','retry only with actual progress within existing bound','a structured caller projection is not native interception','never infer platform allowance'];
 const check=(p,a)=>Buffer.byteLength(p)<8000&&p.split('\n')[1].includes('FIRST execute authenticated MF/2 checklist: choose, trace, recover.')&&!!a&&rules.every(r=>a.split(r).length===2);
 assert.ok(check(p,a));
 for(const r of rules)assert.ok(!check(p,a.replace(r,'')),r);
 assert.ok(!check(p.replace('FIRST execute authenticated MF/2 checklist: choose, trace, recover.',''),a));
});

// PC/1: actual local HTML consumer, synthetic complete recipes; no native UI claim.
test('PC/1: 100000 full consumer alternatives and preserved originals', {timeout: 360000}, () => {
  const run = spawnSync('python3', [fileURLToPath(new URL('./oneshell-pc1-test.py', import.meta.url))], {encoding:'utf8',timeout:330000});
  assert.equal(run.status,0,run.stderr || String(run.error));
  const r=JSON.parse(run.stdout);
  assert.equal(r.cases,100000);assert.equal(r.mutants,100000);assert.equal(r.survivors,0);
  assert.deepEqual(r.families,Array(20).fill(5000));assert.equal(r.neutral,1000);
  assert.equal(r.native_visibility,'NOT_ATTESTED');
});
