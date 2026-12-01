#!/usr/bin/env node
// Single-roadmap, post-slice AND reconciler. No signer, no auto-runner or human authority.
// verifyEvidence is a trust boundary supplied by an independently approved runner;
// the CLI intentionally never accepts a user-supplied verifier or reported PASS.
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const sha=/^[0-9a-f]{40}$/;
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const classify=layer=>layer==='TARGET'?'TARGET_RUNTIME':layer;
const fail=(label)=>{throw new Error('CONTINUATION_'+label);};
export function verifyContinuationContract(c,a){
 const r=c?.refactor_hypothesis,p=r?.continuation,errors=[];
 if(!p||p.schema!=='ikant-cora-post-slice-replan/1'||p.authority!=='SUBORDINATE_TO_CANONICAL_ROADMAP_NOT_A_SECOND_PLAN'||p.gate!=='AFTER_EVERY_SLICE_AND_HEAD_CHANGE')errors.push('CONTINUATION_GATE_MISSING');
 if(p?.coverage!=='ALL_24_TYPED_AND_42_AUDIT4_AND_39_FINDINGS')errors.push('CONTINUATION_AUDIT_COVERAGE_DRIFT');
 if(p?.next_selection!=='FIRST_LIVE_UNRESOLVED_DEPENDENCY')errors.push('FIRST_UNRESOLVED_SELECTION_DISABLED');
 if(p?.fixed_pr_count!==false)errors.push('FIXED_PR_COUNT_FORBIDDEN');
 if(p?.no_progress!=='BLOCK_AND_REPLAN')errors.push('NO_PROGRESS_STOP_REMOVED');
 if(p?.closure!=='SOURCE_AND_TARGET_RUNTIME_AND_EXTERNAL_AND_INHERITED'||p?.evidence_authority!=='ONLY_VERIFIER_READBACK_NOT_PASS_REPORTED'||p?.stop!=='ONLY_AFTER_ALL_AND_LEAVES_INDEPENDENTLY_VERIFIED')errors.push('UNVERIFIED_COMPLETION');
 if(p?.invalidation!=='EACH_NEW_HEAD_REQUIRES_FRESH_SOURCE_AND_TARGET_EVIDENCE')errors.push('STALE_PROOF_ALLOWED');
 if(!Array.isArray(p?.rounds))errors.push('CONTINUATION_HISTORY_MISSING');
 const steps=r?.sequence??[],typed=steps.flatMap(s=>s.gates??[]);
 if(steps.length!==8||typed.length!==24||new Set(typed.map(x=>x.id)).size!==24||!same(typed.map(x=>x.id),r.global_leaf_ids))errors.push('CONTINUATION_TYPED_LEAF_LOSS');
 const dod=a?.dod??[],findings=a?.findings??[];
 if(dod.length!==42||findings.length!==39||new Set(dod.map(x=>x.id)).size!==42||new Set(findings.map(x=>x.id)).size!==39)errors.push('CONTINUATION_AUDIT_INVENTORY_LOSS');
 const assigned=steps.flatMap(s=>s.audit4_owner_ids??[]);
 const k0=dod.filter(x=>x.canonical_primary_stage==='K0').map(x=>x.id);
 if(assigned.length!==29||new Set(assigned).size!==29||k0.length!==13||new Set([...k0,...assigned]).size!==42||dod.some(x=>![...k0,...assigned].includes(x.id)))errors.push('CONTINUATION_OWNER_COVERAGE_LOSS');
 const owner=new Map(dod.map(x=>[x.id,x]));
 if(findings.some(x=>!owner.has(x.primary_dod)||owner.get(x.primary_dod).canonical_primary_stage!==x.stage))errors.push('CONTINUATION_FINDING_ORPHAN');
 const allowed=new Set([...typed.map(x=>x.id),...dod.map(x=>x.id)]);
 if(Array.isArray(p?.rounds))for(const [i,round] of p.rounds.entries()){
  if(round?.index!==i+1||!sha.test(round?.head_sha??'')||!steps.some(s=>s.id===round?.selected_slice)||!Array.isArray(round?.observations)||typeof round?.rollback!=='string'||round.rollback.length<8)errors.push('CONTINUATION_ROUND_MALFORMED');
  if(round?.claimed_done===true)errors.push('UNVERIFIED_COMPLETION');
  const seen=new Set();
  for(const obs of round?.observations??[]){
   if(!allowed.has(obs?.id)||seen.has(obs?.id))errors.push('CONTINUATION_OBSERVATION_ORPHAN_OR_DUPLICATE');
   seen.add(obs.id);
  }
 }
 return [...new Set(errors)];
}
function leafInventory(c,a){
 const typed=c.refactor_hypothesis.sequence.flatMap(s=>s.gates);
 const all=[...a.dod.map(x=>({id:x.id,layer:classify(x.layer),dependency:x.dependencies??[]})),...typed.map(x=>({id:x.id,layer:x.layer,dependency:[]}))];
 return all;
}
// Pure replay only. A signed-trust verifier is injected in approved native runner.
// No default verifier: an arbitrary observation is NOT an accepted witness.
export function replayContinuation(c,a,rounds=c.refactor_hypothesis.continuation.rounds,verifyEvidence=null){
 const errors=verifyContinuationContract(c,a);
 if(errors.length)fail(errors.join(','));
 if(!Array.isArray(rounds))fail('INVALID_ROUNDS');
 const steps=c.refactor_hypothesis.sequence,all=leafInventory(c,a);
 const allMap=new Map(all.map(x=>[x.id,x]));
 const findings=a.findings;
 let previous=null;const reports=[];
 for(let i=0;i<rounds.length;i++){
  const round=rounds[i],nextExpected=previous?.next_step?.slice??steps[0].id;
  if(round.index!==i+1||!sha.test(round.head_sha??'')||!Array.isArray(round.observations)||!steps.some(s=>s.id===round.selected_slice))fail('BAD_ROUND');
  if(round.selected_slice!==nextExpected)fail('SKIP_UNRESOLVED');
  const seen=new Set(),verified=new Set(),refuted=new Set(),rejected=[];
  for(const o of round.observations){
   if(!allMap.has(o.id)||seen.has(o.id))fail('ORPHAN_OR_DUPLICATE');
   seen.add(o.id);
   const leaf=allMap.get(o.id);
   const shape=o.source_sha===round.head_sha&&o.layer===leaf.layer&&
    typeof o.positive_oracle==='string'&&o.positive_oracle.length>8&&
    typeof o.negative_oracle==='string'&&o.negative_oracle.length>8&&
    typeof o.receipt_ref==='string'&&o.receipt_ref.length>8&&
    ['PASS_REPORTED','REFUTED'].includes(o.verdict);
   if(!shape){rejected.push(o.id+':STALE_OR_MISSING_WITNESS');continue;}
   if(o.verdict==='REFUTED'){refuted.add(o.id);continue;}
   // This predicate can only be trusted when supplied by the independently authorized runner.
   if(typeof verifyEvidence==='function'&&verifyEvidence(o,{head_sha:round.head_sha,leaf,c,a})===true)verified.add(o.id);
   else rejected.push(o.id+':NOT_ATTESTED');
  }
  const memo=new Map();
  function auditPass(id,stack=new Set()){
   if(memo.has(id))return memo.get(id);
   if(stack.has(id))fail('AUDIT_CYCLE');
   const item=allMap.get(id);
   if(!item||!verified.has(id))return false;
   stack.add(id);
   const ok=item.dependency.every(dep=>auditPass(dep,stack));
   stack.delete(id);memo.set(id,ok);return ok;
  }
  const acceptedDod=a.dod.filter(x=>auditPass(x.id)).map(x=>x.id);
  let prevClosed=true;
  const closed=[];
  const k0Prerequisites=a.dod.filter(x=>x.canonical_primary_stage==='K0').map(x=>x.id);
  for(const s of steps){
   const okay=prevClosed&&(s.id!=='K1.REVIEW'||k0Prerequisites.every(id=>auditPass(id)))&&s.audit4_owner_ids.every(id=>auditPass(id))&&s.gates.every(g=>verified.has(g.id));
   if(okay)closed.push(s.id);else prevClosed=false;
  }
  const missingDod=a.dod.map(x=>x.id).filter(id=>!auditPass(id));
  const acceptedTyped=steps.flatMap(s=>s.requires.every(id=>closed.includes(id))
   ?s.gates.filter(g=>verified.has(g.id)).map(g=>g.id):[]);
  const missingTyped=steps.flatMap(s=>s.gates.map(g=>g.id)).filter(id=>!acceptedTyped.includes(id));
  const missingFindings=findings.filter(f=>!auditPass(f.primary_dod)).map(f=>f.id);
  const first=steps.find(s=>!closed.includes(s.id));
  const nextLeaf=(first?.id==='K1.REVIEW'?k0Prerequisites.find(id=>!auditPass(id)):null)??first?.audit4_owner_ids.find(id=>!auditPass(id))??first?.gates.find(g=>!verified.has(g.id))?.id??null;
  const next=first?{slice:first.id,leaf:nextLeaf}:null;
  if(round.reported_next!==undefined&&!same(round.reported_next,next))fail('NEXT_UNRESOLVED_MISMATCH');
  const acceptedNow=new Set([...acceptedDod,...acceptedTyped]);
  const prevSet=new Set(previous?.accepted_ids??[]);
  const gained=[...acceptedNow].filter(id=>!prevSet.has(id));
  const noProgressTail=gained.length===0?(previous?.no_progress_tail??0)+1:0;
  const stalled=noProgressTail>0;
  // Policy cannot certify external truth: even a trusted test harness's positive model replay is NOT global acceptance.
  const status=stalled?'BLOCK_AND_REPLAN':next?'UNRESOLVED_AND':'MODEL_CLOSED_NOT_HUMAN_ATTESTED';
  if(round.claimed_done===true||round.claimed_global==='PASS_GLOBAL')fail('UNVERIFIED_COMPLETION');
  const report={
   iteration:i+1,observed_sha:round.head_sha,selected_slice:round.selected_slice,
   audit_dod_total:a.dod.length,audit_findings_total:findings.length,typed_total:24,
   accepted_ids:[...acceptedNow].sort(),
   survivors:{audit_dod:missingDod,findings:missingFindings,typed:missingTyped,refuted:[...refuted],unattested:rejected},
   closed_slices:closed,next_step:next,gained,no_progress_tail:noProgressTail,status,
   rollback:round.rollback
  };
  reports.push(report);previous=report;
  if(stalled&&i<rounds.length-1)fail('STALL_REQUIRES_REPLAN');
 }
 return {schema:'ikant-cora-replan-result/1',policy:'PASS_SCOPED_POLICY_ONLY',
  final:previous??{
   status:'NOT_RUN',next_step:{slice:steps[0].id,leaf:steps[0].audit4_owner_ids[0]},
   survivors:{audit_dod:a.dod.map(x=>x.id),findings:findings.map(x=>x.id),typed:steps.flatMap(s=>s.gates.map(g=>g.id))},
   audit_dod_total:a.dod.length,audit_findings_total:findings.length,typed_total:24,
   no_progress_tail:0
  },reports};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{
  const c=JSON.parse(readFileSync(resolve(root,'contracts/canonical-roadmap.json'),'utf8'));
  const a=JSON.parse(readFileSync(resolve(root,'contracts/audit4-reflection2-source.json'),'utf8'));
  const errors=[...verifyContinuationContract(c,a),...verifyLocalWorkPolicy(c,a)];
  if(errors.length)fail(errors.join(','));
  const report=replayContinuation(c,a);
  // Fail closed whenever an asserted historical round claims progression without independent replay.
  if(report.final.status==='BLOCK_AND_REPLAN')fail('NO_PROGRESS_STOP');
  console.log(JSON.stringify({schema:report.schema,status:report.final.status,policy:report.policy,
   leaves:report.final.typed_total,dod:report.final.audit_dod_total,findings:report.final.audit_findings_total,
   rounds:report.reports.length,next:report.final.next_step,local_next:c.roadmap_alignment?.local_order?.find(s=>s.status==='PROPOSED'&&s.needs.length===0)?.id??null,historical_local_next:replayLocalWork(c,a).final.next_step.slice,unattested:'NO_VERIFIER_IN_CLI'}));
 }catch(e){console.error(String(e.message));process.exitCode=1;}
}

export function renderContinuationPolicy(p){
 if(p?.schema!=='ikant-cora-post-slice-replan/1')return '';
 return "\n### Vincolo CORA · Revalidazione dopo ogni slice\n\n**DoD AND invariabile:** dopo ogni slice o cambio HEAD rivalutare l'intera superficie: 24 foglie tipizzate SOURCE/TARGET_RUNTIME/EXTERNAL, 42 DoD e 39 finding AUDIT4. Nessuna prova SOURCE/TARGET di una HEAD precedente viene promossa automaticamente; una dichiarazione `PASS_REPORTED` senza verifica autorizzata resta `NOT_ATTESTED`.\n\n**Selezione:** la prima dipendenza ancora irrisolta prevale sul numero previsto di PR. Il motore puro `scripts/roadmap-continuation.mjs` produce `survivors`, `next_step`, `no_progress_tail` e `rollback`. Fallimento senza progresso → `BLOCK_AND_REPLAN`; nessun numero massimo di iterazioni prestabilito. L'esecuzione e l'autenticazione delle prove esterne restano responsabilità del runner e dei reviewer, non del prompt o della simulazione.\n\n**Stato iniziale:** nessuna slice della proposta dichiarata completata; lo storico è vuoto. Test e mutazioni fisiche attestano il contratto del processo, non il beneficio cognitivo o la connessione MCP.\n";
}

export function verifyLocalWorkPolicy(c,a){
 const p=c?.refactor_hypothesis?.local_work_policy,errors=[];
 if(p?.schema!=='ikant-cora-local-first-deferred/1'||p.authority!=='SUBORDINATE_TO_SINGLE_CANONICAL_ROADMAP')return ['LOCAL_FIRST_POLICY_MISSING'];
 const r=c.refactor_hypothesis,steps=r.sequence,expected=steps.slice(1).map(s=>s.id);
 const gates=steps.flatMap(s=>s.gates.filter(g=>g.layer==='EXTERNAL').map(g=>g.id));
 const external=a.dod.filter(d=>d.layer==='EXTERNAL'||d.id==='S04').map(d=>d.id);
 if(p.status!=='PROPOSED_NOT_RUN'||p.global_gate!=='ALL_EXTERNAL_STILL_REQUIRED'||p.reviewer_defer!=='DEFERRED_NOT_WAIVED_NOT_APPROVED'||p.global_next_selection!=='K1.REVIEW_UNCHANGED')errors.push('LOCAL_FIRST_GLOBAL_AUTHORITY_FORGED');
 if(p.first_local_slice!=='K2.LINEAGE'||!same(p.local_order,expected)||p.local_next_selection!=='FIRST_UNVERIFIED_LOCAL_SLICE')errors.push('LOCAL_FIRST_NEXT_SELECTION_DRIFT');
 if(!same(p.external_gate_ids,gates)||gates.length!==8||!same(p.deferred_audit_ids,external)||!p.deferred_operator_source_ids?.includes('S04'))errors.push('LOCAL_FIRST_DEFERRED_COVERAGE_LOSS');
 if(p.no_fixed_pr_count!==true||p.replan_after_each_slice!==true||p.stalled!=='BLOCK_AND_REPLAN_LOCAL_ONLY')errors.push('LOCAL_FIRST_REPLAN_DISABLED');
 if(p.local_attestation!=='SOURCE_AND_TARGET_RUNTIME_AT_EXACT_HEAD_WITH_NATIVE_POSITIVE_NEGATIVE_AND_ROLLBACK'||p.local_result!=='LOCAL_PROTOTYPE_ONLY_NOT_RELEASE_OR_TRUTH')errors.push('LOCAL_FIRST_FALSE_EVIDENCE');
 if(p.allowed_mode!=='FIXTURE_OR_LOOPBACK_ONLY_WITHOUT_REMOTE_CREDENTIALS_OR_SIDE_EFFECTS'||p.no_second_writer!==true||p.no_implicit_deployment!==true||p.no_fabricated_external_review!==true||p.stopped_by!=='UNSAFE_EFFECT_OR_MISSING_OWNER_OR_ORACLE')errors.push('LOCAL_FIRST_UNSAFE_SIDE_EFFECT');
 if(!Array.isArray(p.local_slices)||!same(p.local_slices?.map(s=>s.id),expected)||p.local_slices.some(s=>['local_deliverable','external_deferred','negative_oracle'].some(k=>typeof s[k]!=='string'||s[k].length<35)))errors.push('LOCAL_FIRST_OWNERS_OR_ORACLES_MISSING');
 if(!Array.isArray(p.rounds))errors.push('LOCAL_FIRST_HISTORY_MALFORMED');
 else{
  const known=new Map([...a.dod.map(d=>[d.id,classify(d.layer)]),
    ...steps.flatMap(s=>s.gates.map(g=>[g.id,g.layer]))]);
  for(const [i,round] of p.rounds.entries()){
   if(round?.index!==i+1||!sha.test(round?.head_sha??'')||!expected.includes(round.selected_slice)||
    !Array.isArray(round.observations)||typeof round.rollback!=='string'||round.rollback.length<8)errors.push('LOCAL_FIRST_HISTORY_MALFORMED');
   if(round?.reported_global_pass===true||round?.reported_external_closed===true||round?.claimed_done===true)errors.push('LOCAL_FIRST_HISTORY_FALSE_PASS');
   const seen=new Set();
   for(const o of round?.observations??[]){
    if(!known.has(o.id)||seen.has(o.id))errors.push('LOCAL_FIRST_HISTORY_ORPHAN');
    if(known.get(o.id)==='EXTERNAL'||p.deferred_audit_ids.includes(o.id))errors.push('LOCAL_FIRST_HISTORY_EXTERNAL_FORBIDDEN');
    if(o.source_sha!==round.head_sha||o.layer!==known.get(o.id)||o.verdict!=='PASS_REPORTED')errors.push('LOCAL_FIRST_HISTORY_MALFORMED');
    seen.add(o.id);
   }
  }
 }
 if(c?.stages?.[1]?.status!=='OPEN'||c?.stages?.[2]?.status!=='BLOCKED_EXTERNAL'||c?.stages?.[3]?.status!=='NOT_DEPLOYED'||c?.stages?.[4]?.status!=='NOT_CONNECTED'||c?.stages?.[5]?.status!=='BLOCKED_EXTERNAL')errors.push('LOCAL_FIRST_PREMATURE_STAGE_PASS');
 if(c.refactor_hypothesis.continuation?.closure!=='SOURCE_AND_TARGET_RUNTIME_AND_EXTERNAL_AND_INHERITED')errors.push('LOCAL_FIRST_GLOBAL_AND_REMOVED');
 return [...new Set(errors)];
}
// Separate local engineering lane, NOT a second roadmap. A runner-provided verifier
// is necessary to advance ANY local step, and cannot replace external authority.
// The existing replayContinuation continues to report K1.REVIEW as globally unresolved.
export function replayLocalWork(c,a,rounds=c.refactor_hypothesis.local_work_policy.rounds,verifyEvidence=null){
 const errs=[...verifyContinuationContract(c,a),...verifyLocalWorkPolicy(c,a)];
 if(errs.length)fail(errs.join(','));
 if(!Array.isArray(rounds))fail('LOCAL_BAD_ROUNDS');
 const p=c.refactor_hypothesis.local_work_policy;
 const stageMap=new Map(c.refactor_hypothesis.sequence.map(s=>[s.id,s]));
 const dodMap=new Map(a.dod.map(d=>[d.id,d]));
 const typedMap=new Map(c.refactor_hypothesis.sequence.flatMap(s=>s.gates.map(g=>[g.id,g])));
 const deferred=new Set(p.deferred_audit_ids);
 let prior=null;
 const reports=[];
 for(let i=0;i<rounds.length;i++){
  const round=rounds[i],expected=prior?.next_step?.slice??p.first_local_slice;
  if(!expected||round?.index!==i+1||round?.selected_slice!==expected||!sha.test(round?.head_sha??'')||!Array.isArray(round?.observations)||typeof round.rollback!=='string'||round.rollback.length<8)fail('LOCAL_SKIP_OR_BAD_ROUND');
  const verified=new Set(),invalid=[],seen=new Set();
  for(const o of round.observations){
   if(seen.has(o.id))fail('LOCAL_DUPLICATE');seen.add(o.id);
   const d=dodMap.get(o.id),g=typedMap.get(o.id);
   if(!d&&!g)fail('LOCAL_UNKNOWN_LEAF');
   const layer=d?classify(d.layer):g.layer;
   if(deferred.has(o.id)||layer==='EXTERNAL'){invalid.push(o.id+':EXTERNAL_NOT_LOCAL');continue;}
   const shape=o.source_sha===round.head_sha&&o.layer===layer&&o.verdict==='PASS_REPORTED'&&
    typeof o.positive_oracle==='string'&&o.positive_oracle.length>8&&
    typeof o.negative_oracle==='string'&&o.negative_oracle.length>8&&
    typeof o.receipt_ref==='string'&&o.receipt_ref.length>8;
   if(!shape){invalid.push(o.id+':STALE_OR_MISSING_WITNESS');continue;}
   if(typeof verifyEvidence==='function'&&verifyEvidence(o,{head_sha:round.head_sha,leaf:d??g,c,a,mode:'LOCAL_FIXTURE_ONLY'})===true)verified.add(o.id);
   else invalid.push(o.id+':NOT_ATTESTED');
  }
  const memo=new Map();
  function localDodPass(id,stack=new Set()){
   if(memo.has(id))return memo.get(id);
   if(stack.has(id))fail('LOCAL_CYCLE');
   const d=dodMap.get(id);
   if(!d||deferred.has(id))return false;
   if(!verified.has(id))return false;
   stack.add(id);
   const okay=(d.dependencies??[]).every(dep=>{
    // Skip external witness only for OFFLINE readiness; report it as deferred.
    if(deferred.has(dep))return true;
    return localDodPass(dep,stack);
   });
   stack.delete(id);memo.set(id,okay);return okay;
  }
  const ready=[];
  for(const id of p.local_order){
   const s=stageMap.get(id);
   const required=s.audit4_owner_ids.filter(x=>!deferred.has(x));
   const localGates=s.gates.filter(g=>g.layer!=='EXTERNAL');
   const prevReady=ready.length===p.local_order.indexOf(id);
   if(prevReady&&required.every(x=>localDodPass(x))&&localGates.every(g=>verified.has(g.id)))ready.push(id);
   else break;
  }
  const nextId=p.local_order.find(id=>!ready.includes(id))??null;
  const current=nextId?stageMap.get(nextId):null;
  const wanted=current?[...current.audit4_owner_ids.filter(id=>!deferred.has(id)).filter(id=>!localDodPass(id)),...current.gates.filter(g=>g.layer!=='EXTERNAL'&&!verified.has(g.id)).map(g=>g.id)]:[];
  const next=nextId?{slice:nextId,leaf:wanted[0]??null,mode:'LOCAL_SAFE_ONLY'}:null;
  const accepted_ids=[...verified].filter(id=>typedMap.has(id)||localDodPass(id)).sort();
  const before=prior?.head_sha===round.head_sha?new Set(prior?.accepted_ids??[]):new Set();
  const gained=accepted_ids.filter(id=>!before.has(id));
  const noProgressTail=gained.length===0?(prior?.no_progress_tail??0)+1:0;
  const status=noProgressTail>0?'BLOCK_AND_REPLAN_LOCAL_ONLY':next?'LOCAL_WORK_CONTINUES':'LOCAL_PROTOTYPES_READY_EXTERNAL_DEFERRED';
  const report={iteration:i+1,head_sha:round.head_sha,selected_slice:round.selected_slice,
   ready_slices:ready,accepted_ids,gained,next_step:next,status,no_progress_tail:noProgressTail,
   deferred_external:[...p.external_gate_ids,...p.deferred_audit_ids],
   refused_claims:invalid,rollback:round.rollback,
   global_next:'K1.REVIEW',global_acceptance:'BLOCKED_EXTERNAL_NOT_WAIVED'};
  if(round.reported_global_pass===true||round.reported_external_closed===true)fail('LOCAL_FORGED_GLOBAL_PASS');
  if(round.reported_next!==undefined&&!same(round.reported_next,next))fail('LOCAL_FORGED_NEXT');
  reports.push(report);prior=report;
  if(noProgressTail>0&&i<rounds.length-1)fail('LOCAL_STALL_REQUIRES_REPLAN');
 }
 return {schema:'ikant-cora-local-progress/1',status:'PASS_SCOPED_POLICY_ONLY',
  final:prior??{status:'NOT_RUN',next_step:{slice:p.first_local_slice,leaf:null,mode:'LOCAL_SAFE_ONLY'},
   deferred_external:[...p.external_gate_ids,...p.deferred_audit_ids],
   ready_slices:[],global_next:'K1.REVIEW',global_acceptance:'BLOCKED_EXTERNAL_NOT_WAIVED',
   no_progress_tail:0},reports};
}

export function renderLocalWorkPolicy(p){
 if(p?.schema!=='ikant-cora-local-first-deferred/1')return '';
 return "\n### CORA · Sviluppo locale prima delle approvazioni esterne\n\n**Regola:** le approvazioni esterne sono `DEFERRED_NOT_WAIVED_NOT_APPROVED`, non eliminate. La chiusura globale rimane K1.REVIEW → ... → K5.VALUE, con tutti gli AND necessari. Sulla stessa roadmap si può invece avanzare in modalità `LOCAL_SAFE_ONLY` senza credenziali reali, deployment o auto-certificazioni.\n\n**Prossimo sviluppo realizzabile:** `K2.LINEAGE` con fixture, deduplicazione delle fonti, ritrattazione selettiva, test positivi e negativi sulla HEAD Git. La revisione K1, l'issuer OAuth, la verifica privacy, Render live, ChatGPT workspace, valutatori e trial ciechi restano esterni, registrati come mancanti.\n\n| Slice | Noi due possiamo sviluppare e testare | Richiede soggetto o prova esterna prima di chiudere globalmente |\n| --- | --- | --- |\n"+p.local_slices.map(s=>'| '+s.id+' | '+s.local_deliverable.replace(/\|/g,'\\|')+' | '+s.external_deferred.replace(/\|/g,'\\|')+' |').join('\n')+"\n\n**Confine di sicurezza:** un test con fixture o SDK loopback non diventa una firma OAuth, un rilascio Render, un client ChatGPT nativo o una prova di efficacia sugli utenti. Dopo ogni slice si rivalutano le 24 foglie, i 42 DoD e i 39 finding. `LOCAL_PROTOTYPE_ONLY_NOT_RELEASE_OR_TRUTH` non può promuovere K1/K2/K3/K4/K5 a PASS. Nessun numero fisso di PR future.\n";
}
