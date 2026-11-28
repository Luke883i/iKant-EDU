import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyLocalWorkPolicy,replayLocalWork,replayContinuation} from '../scripts/roadmap-continuation.mjs';
const load=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const c=()=>load('contracts/canonical-roadmap.json');
const a=()=>load('contracts/audit4-reflection2-source.json');
const A='a'.repeat(40),B='b'.repeat(40);
function obs(canon,audit,id,head=A){
 const d=audit.dod.find(x=>x.id===id);
 const g=canon.refactor_hypothesis.sequence.flatMap(s=>s.gates).find(x=>x.id===id);
 if(!d&&!g)throw Error('BAD_FIXTURE_ID');
 return {id,layer:d?(d.layer==='TARGET'?'TARGET_RUNTIME':d.layer):g.layer,
  source_sha:head,positive_oracle:'FIXTURE_POSITIVE_'+id,negative_oracle:'FIXTURE_NEGATIVE_'+id,
  receipt_ref:'TEST_FIXTURE_ONLY:'+id,verdict:'PASS_REPORTED'};
}
const trusted=(o)=>o.receipt_ref.startsWith('TEST_FIXTURE_ONLY:');
const round=(index,head_sha,selected_slice,observations)=>({
 index,head_sha,selected_slice,observations,rollback:'REVERT_LOCAL_FIXTURE_ONLY_NO_REMOTE_EFFECT'});
function firstIds(canon,audit){
 return ['S01','S02','R01','R02','R07','R08','R21',
  'K2.LINEAGE:S','K2.LINEAGE:T'];
}
test('LOCAL_FIRST G01: exact inventory of deferred external gates, K1 source-human approval and all 42/39 owners',()=>{
 const canon=c(),audit=a(),policy=canon.refactor_hypothesis.local_work_policy;
 assert.deepEqual(verifyLocalWorkPolicy(canon,audit),[]);
 assert.equal(policy.external_gate_ids.length,8);
 assert.equal(policy.deferred_audit_ids.length,11);
 assert.ok(policy.deferred_audit_ids.includes('S04'));
 assert.ok(policy.deferred_audit_ids.includes('X10'));
 assert.equal(policy.local_order.length,7);
 assert.equal(policy.local_slices.at(-1).id,'K5.VALUE');
 assert.equal(policy.no_fixed_pr_count,true);
 assert.equal(canon.stages[1].status,'OPEN');
 assert.equal(canon.stages[4].status,'NOT_CONNECTED');
});
test('LOCAL_FIRST G02: no runner/issuer gives K2.LINEAGE work invitation but no false advancement',()=>{
 const canon=c(),audit=a(),local=replayLocalWork(canon,audit);
 assert.equal(local.final.status,'NOT_RUN');
 assert.equal(local.final.next_step.slice,'K2.LINEAGE');
 assert.equal(local.final.global_next,'K1.REVIEW');
 assert.equal(local.final.global_acceptance,'BLOCKED_EXTERNAL_NOT_WAIVED');
 assert.equal(local.final.ready_slices.length,0);
 assert.equal(replayContinuation(canon,audit).final.next_step.slice,'K1.REVIEW');
});
test('LOCAL_FIRST G03: local trusted *test harness* proves source and runtime but does not waive K1 or issuer',()=>{
 const canon=c(),audit=a(),ids=firstIds(canon,audit);
 const r=replayLocalWork(canon,audit,[round(1,A,'K2.LINEAGE',ids.map(id=>obs(canon,audit,id)))],trusted).final;
 assert.deepEqual(r.ready_slices,['K2.LINEAGE']);
 assert.equal(r.next_step.slice,'K2.PRECOMMIT');
 assert.equal(r.next_step.mode,'LOCAL_SAFE_ONLY');
 assert.equal(r.global_next,'K1.REVIEW');
 assert.equal(r.global_acceptance,'BLOCKED_EXTERNAL_NOT_WAIVED');
 assert.ok(r.deferred_external.includes('K2.LINEAGE:E'));
 assert.ok(r.deferred_external.includes('S04'));
});
test('LOCAL_FIRST G04: a partial but verified leaf is progress; no evidence stalls and blocks the next round',()=>{
 const canon=c(),audit=a();
 const good=round(1,A,'K2.LINEAGE',[obs(canon,audit,'S01')]);
 const partial=replayLocalWork(canon,audit,[good],trusted).final;
 assert.equal(partial.status,'LOCAL_WORK_CONTINUES');
 assert.equal(partial.next_step.slice,'K2.LINEAGE');
 const stalled=replayLocalWork(canon,audit,[good]).final;
 assert.equal(stalled.status,'BLOCK_AND_REPLAN_LOCAL_ONLY');
 assert.equal(stalled.no_progress_tail,1);
 assert.equal(replayLocalWork(canon,audit,[good,round(2,A,'K2.LINEAGE',[])],trusted).final.status,'BLOCK_AND_REPLAN_LOCAL_ONLY');
 assert.throws(()=>replayLocalWork(canon,audit,[good,round(2,A,'K2.LINEAGE',[]),round(3,A,'K2.LINEAGE',[])],trusted),/CONTINUATION_LOCAL_STALL_REQUIRES_REPLAN/);
});
test('LOCAL_FIRST G05: stale HEAD cannot inherit local readiness, fake NEXT/global PASS cannot be asserted',()=>{
 const canon=c(),audit=a(),ids=firstIds(canon,audit);
 const first=round(1,A,'K2.LINEAGE',ids.map(id=>obs(canon,audit,id)));
 const second=round(2,B,'K2.PRECOMMIT',ids.map(id=>obs(canon,audit,id,A)));
 const r=replayLocalWork(canon,audit,[first,second],trusted);
 assert.equal(r.reports[0].next_step.slice,'K2.PRECOMMIT');
 assert.equal(r.final.next_step.slice,'K2.LINEAGE');
 assert.equal(r.final.status,'BLOCK_AND_REPLAN_LOCAL_ONLY');
 assert.ok(r.final.refused_claims.some(x=>x.includes('STALE_OR_MISSING_WITNESS')));
 assert.throws(()=>replayLocalWork(canon,audit,[round(1,A,'K2.PRECOMMIT',[])],trusted),/CONTINUATION_LOCAL_SKIP_OR_BAD_ROUND/);
 const bad=round(1,A,'K2.LINEAGE',[]);bad.reported_global_pass=true;
 assert.throws(()=>replayLocalWork(canon,audit,[bad],trusted),/CONTINUATION_LOCAL_FORGED_GLOBAL_PASS/);
});
test('LOCAL_FIRST G06: explicitly defer external observations even when a test harness falsely endorses them',()=>{
 const canon=c(),audit=a(),arr=[obs(canon,audit,'S04'),obs(canon,audit,'X08'),obs(canon,audit,'K2.LINEAGE:E')];
 const r=replayLocalWork(canon,audit,[round(1,A,'K2.LINEAGE',arr)],trusted).final;
 assert.deepEqual(r.ready_slices,[]);
 assert.equal(r.status,'BLOCK_AND_REPLAN_LOCAL_ONLY');
 assert.equal(r.refused_claims.length,3);
 assert.ok(r.refused_claims.every(x=>x.endsWith(':EXTERNAL_NOT_LOCAL')));
});
test('LOCAL_FIRST G07: finite local mock-only convergence is NOT external acceptance or live MCP',()=>{
 const canon=c(),audit=a();
 const ids=[...audit.dod.filter(d=>d.layer!=='EXTERNAL'&&d.id!=='S04').map(d=>d.id),
  ...canon.refactor_hypothesis.sequence.flatMap(s=>s.gates.filter(g=>g.layer!=='EXTERNAL').map(g=>g.id))];
 const r=replayLocalWork(canon,audit,[round(1,A,'K2.LINEAGE',ids.map(id=>obs(canon,audit,id)))],trusted).final;
 assert.equal(r.next_step,null);
 assert.equal(r.ready_slices.length,7);
 assert.equal(r.status,'LOCAL_PROTOTYPES_READY_EXTERNAL_DEFERRED');
 assert.equal(r.global_next,'K1.REVIEW');
 assert.equal(r.global_acceptance,'BLOCKED_EXTERNAL_NOT_WAIVED');
});
test('LOCAL_FIRST G08: mutating the contract cannot waive external owners, safety limits or CI gate',()=>{
 const canon=c(),audit=a();
 const mutate=fn=>{const x=structuredClone(canon);fn(x.refactor_hypothesis.local_work_policy);return verifyLocalWorkPolicy(x,audit).join(',');};
 assert.match(mutate(p=>p.deferred_audit_ids.pop()),/LOCAL_FIRST_DEFERRED_COVERAGE_LOSS/);
 assert.match(mutate(p=>p.external_gate_ids.pop()),/LOCAL_FIRST_DEFERRED_COVERAGE_LOSS/);
 assert.match(mutate(p=>p.first_local_slice='K1.REVIEW'),/LOCAL_FIRST_NEXT_SELECTION_DRIFT/);
 assert.match(mutate(p=>p.global_gate='OPTIONAL'),/LOCAL_FIRST_GLOBAL_AUTHORITY_FORGED/);
 assert.match(mutate(p=>p.no_implicit_deployment=false),/LOCAL_FIRST_UNSAFE_SIDE_EFFECT/);
 assert.match(mutate(p=>p.no_fixed_pr_count=false),/LOCAL_FIRST_REPLAN_DISABLED/);
 assert.match(mutate(p=>p.local_slices[0].negative_oracle=''),/LOCAL_FIRST_OWNERS_OR_ORACLES_MISSING/);
 const ci=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
 assert.ok(ci.includes('node scripts/roadmap-continuation.mjs --check'));
 assert.ok(ci.includes('node scripts/canonical-roadmap-mutants.mjs'));
 assert.doesNotMatch(ci,/continue-on-error:\\s*true/);
});

test('LOCAL_FIRST G09: local evidence history may be appended without self-certifying global outcomes',()=>{
 const canon=c(),audit=a(),h=structuredClone(canon);
 h.refactor_hypothesis.local_work_policy.rounds=[round(1,A,'K2.LINEAGE',[obs(canon,audit,'S01')])];
 assert.deepEqual(verifyLocalWorkPolicy(h,audit),[]);
 const noRunner=replayLocalWork(h,audit);
 assert.equal(noRunner.final.status,'BLOCK_AND_REPLAN_LOCAL_ONLY');
 assert.equal(noRunner.final.next_step.slice,'K2.LINEAGE');
 assert.equal(noRunner.final.global_acceptance,'BLOCKED_EXTERNAL_NOT_WAIVED');
 const withRunner=replayLocalWork(h,audit,undefined,trusted);
 assert.equal(withRunner.final.status,'LOCAL_WORK_CONTINUES');
 assert.deepEqual(withRunner.final.accepted_ids,['S01']);
});
test('LOCAL_FIRST G10: historical round cannot smuggle external proof or claimed global PASS',()=>{
 const canon=c(),audit=a(),h=structuredClone(canon);
 const r=round(1,A,'K2.LINEAGE',[obs(canon,audit,'K2.LINEAGE:E')]);
 h.refactor_hypothesis.local_work_policy.rounds=[r];
 assert.match(verifyLocalWorkPolicy(h,audit).join(','),/LOCAL_FIRST_HISTORY_EXTERNAL_FORBIDDEN/);
 r.observations=[];
 r.reported_global_pass=true;
 assert.match(verifyLocalWorkPolicy(h,audit).join(','),/LOCAL_FIRST_HISTORY_FALSE_PASS/);
});
