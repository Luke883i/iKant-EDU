import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyContinuationContract,replayContinuation} from '../scripts/roadmap-continuation.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const canonical=()=>load('contracts/canonical-roadmap.json');
const audit=()=>load('contracts/audit4-reflection2-source.json');
const h1='a'.repeat(40),h2='b'.repeat(40);
const trusted=(o)=>o.receipt_ref.startsWith('TEST_FIXTURE_ONLY:');
function observation(c,a,id,head=h1){
 const d=a.dod.find(x=>x.id===id);
 const g=c.refactor_hypothesis.sequence.flatMap(s=>s.gates).find(x=>x.id===id);
 const layer=d?(d.layer==='TARGET'?'TARGET_RUNTIME':d.layer):g.layer;
 return {id,layer,source_sha:head,positive_oracle:'TEST_POSITIVE_'+id,
  negative_oracle:'TEST_NEGATIVE_'+id,receipt_ref:'TEST_FIXTURE_ONLY:'+id,
  verdict:'PASS_REPORTED'};
}
const round=(index,head_sha,selected_slice,observations)=>({
 index,head_sha,selected_slice,observations,rollback:'REVERT_EXPERIMENTAL_SLICE_NO_REMOTE_EFFECT'
});
test('POST_SLICE G01: immutable 24+42+39 inventory, every planned leaf still open before execution',()=>{
 const c=canonical(),a=audit();
 assert.deepEqual(verifyContinuationContract(c,a),[]);
 const report=replayContinuation(c,a);
 assert.equal(report.policy,'PASS_SCOPED_POLICY_ONLY');
 assert.equal(report.final.status,'NOT_RUN');
 assert.equal(report.final.survivors.audit_dod.length,42);
 assert.equal(report.final.survivors.findings.length,39);
 assert.equal(report.final.survivors.typed.length,24);
 assert.equal(report.final.next_step.slice,'K1.REVIEW');
 assert.equal(c.refactor_hypothesis.continuation.fixed_pr_count,false);
});
test('POST_SLICE G02: self-reported green without independent verification blocks acceptance and replans',()=>{
 const c=canonical(),a=audit();
 const claim=round(1,h1,'K1.REVIEW',[observation(c,a,'S01')]);
 const result=replayContinuation(c,a,[claim]);
 assert.equal(result.final.status,'BLOCK_AND_REPLAN');
 assert.equal(result.final.no_progress_tail,1);
 assert.equal(result.final.survivors.audit_dod.length,42);
 assert.deepEqual(result.final.survivors.unattested,['S01:NOT_ATTESTED']);
 assert.equal(result.final.next_step.slice,'K1.REVIEW');
 assert.throws(()=>replayContinuation(c,a,[claim,round(2,h1,'K1.REVIEW',[])]),/CONTINUATION_STALL_REQUIRES_REPLAN/);
});
test('POST_SLICE G03: verified mock-only prerequisites move from K1 to first true K2 blocker',()=>{
 const c=canonical(),a=audit();
 const prereq=a.dod.filter(x=>x.canonical_primary_stage==='K0').map(x=>x.id);
 const k1=c.refactor_hypothesis.sequence[0];
 const ids=[...prereq,...k1.audit4_owner_ids,...k1.gates.map(x=>x.id)];
 assert.equal(ids.length,22);
 const result=replayContinuation(c,a,[round(1,h1,'K1.REVIEW',ids.map(id=>observation(c,a,id)))],trusted);
 assert.deepEqual(result.final.closed_slices,['K1.REVIEW']);
 assert.equal(result.final.next_step.slice,'K2.LINEAGE');
 assert.equal(result.final.next_step.leaf,'R07');
 assert.equal(result.final.survivors.audit_dod.length,42-19);
 assert.equal(result.final.survivors.typed.length,24-3);
 assert.equal(result.final.status,'UNRESOLVED_AND');
});
test('POST_SLICE G04: SHA drift reopens inherited AND, rejects attempts to skip its survivor',()=>{
 const c=canonical(),a=audit();
 const ids=[...a.dod.filter(x=>x.canonical_primary_stage==='K0').map(x=>x.id),
  ...c.refactor_hypothesis.sequence[0].audit4_owner_ids,
  ...c.refactor_hypothesis.sequence[0].gates.map(g=>g.id)];
 const prev=round(1,h1,'K1.REVIEW',ids.map(id=>observation(c,a,id)));
 const now=round(2,h2,'K2.LINEAGE',ids.map(id=>observation(c,a,id,h1)));
 const result=replayContinuation(c,a,[prev,now],trusted);
 assert.equal(result.reports[0].next_step.slice,'K2.LINEAGE');
 assert.equal(result.reports[1].next_step.slice,'K1.REVIEW');
 assert.equal(result.reports[1].status,'BLOCK_AND_REPLAN');
 assert.equal(result.reports[1].survivors.audit_dod.length,42);
 assert.ok(result.reports[1].survivors.unattested.some(x=>x.endsWith(':STALE_OR_MISSING_WITNESS')));
 assert.throws(()=>replayContinuation(c,a,[round(1,h1,'K2.LINEAGE',[])]),/CONTINUATION_SKIP_UNRESOLVED/);
});
test('POST_SLICE G05: omitted one AND leaf and forged next step do not close the slice',()=>{
 const c=canonical(),a=audit();
 const ids=[...a.dod.filter(x=>x.canonical_primary_stage==='K0').map(x=>x.id),
  ...c.refactor_hypothesis.sequence[0].audit4_owner_ids,
  ...c.refactor_hypothesis.sequence[0].gates.map(g=>g.id)].filter(x=>x!=='R01');
 const one=round(1,h1,'K1.REVIEW',ids.map(id=>observation(c,a,id)));
 const report=replayContinuation(c,a,[one],trusted).final;
 assert.equal(report.next_step.slice,'K1.REVIEW');
 assert.equal(report.next_step.leaf,'R01');
 assert.ok(report.survivors.audit_dod.includes('R01'));
 one.reported_next={slice:'K2.LINEAGE',leaf:'R07'};
 assert.throws(()=>replayContinuation(c,a,[one],trusted),/CONTINUATION_NEXT_UNRESOLVED_MISMATCH/);
});
test('POST_SLICE G06: one mock run can solve all declared AND leaves; not fixed to eight PRs and not certified externally',()=>{
 const c=canonical(),a=audit(),ids=[...a.dod.map(x=>x.id),...c.refactor_hypothesis.global_leaf_ids];
 assert.equal(ids.length,66);
 const report=replayContinuation(c,a,[round(1,h1,'K1.REVIEW',ids.map(id=>observation(c,a,id)))],trusted).final;
 assert.equal(report.next_step,null);
 assert.deepEqual(report.survivors.audit_dod,[]);
 assert.deepEqual(report.survivors.findings,[]);
 assert.deepEqual(report.survivors.typed,[]);
 assert.equal(report.status,'MODEL_CLOSED_NOT_HUMAN_ATTESTED');
 assert.equal(report.closed_slices.length,8);
});
test('POST_SLICE G07: wrong source oracle, orphan evidence, false global completion and coverage erosion fail closed',()=>{
 const c=canonical(),a=audit();
 const bad=observation(c,a,'S01');bad.source_sha=h2;
 assert.equal(replayContinuation(c,a,[round(1,h1,'K1.REVIEW',[bad])],trusted).final.survivors.audit_dod.length,42);
 assert.throws(()=>replayContinuation(c,a,[round(1,h1,'K1.REVIEW',[{...bad,id:'UNKNOWN_DOD'}])],trusted),/CONTINUATION_ORPHAN_OR_DUPLICATE/);
 const forged=round(1,h1,'K1.REVIEW',[]);forged.claimed_done=true;
 assert.throws(()=>replayContinuation(c,a,[forged]),/CONTINUATION_UNVERIFIED_COMPLETION/);
 const modified=structuredClone(c);
 modified.refactor_hypothesis.sequence[7].audit4_owner_ids.pop();
 assert.ok(verifyContinuationContract(modified,a).includes('CONTINUATION_OWNER_COVERAGE_LOSS'));
 const missing=structuredClone(a);missing.findings.pop();
 assert.ok(verifyContinuationContract(c,missing).includes('CONTINUATION_AUDIT_INVENTORY_LOSS'));
});

test('LOCAL_FIRST RED: defer unowned external gates without granting global PASS or blocking K2 prototyping',()=>{
 const c=canonical(),r=c.refactor_hypothesis;
 assert.equal(r?.local_work_policy?.schema,'ikant-cora-local-first-deferred/1','MISSING_LOCAL_FIRST_DEFERRED_CONTRACT');
 assert.equal(r.local_work_policy?.first_local_slice,'K2.LINEAGE');
 assert.equal(r.local_work_policy?.global_gate,'ALL_EXTERNAL_STILL_REQUIRED');
 assert.equal(r.local_work_policy?.no_fixed_pr_count,true);
 assert.equal(r.local_work_policy?.external_gate_ids.length,8);
 assert.ok(r.local_work_policy?.deferred_audit_ids.includes('S04'));
 assert.ok(r.local_work_policy?.deferred_audit_ids.includes('X08'));
 assert.ok(r.local_work_policy?.local_order.includes('K2.CONSUMER'));
});

test('F04 operational selection is independent of historical global replay',async()=>{
 const {operationalNext}=await import('../scripts/roadmap-alignment.mjs');const c=canonical();assert.equal(operationalNext(c),'ENGINEERING');assert.equal(c.refactor_hypothesis.current_first_open,'K1.REVIEW');
});
