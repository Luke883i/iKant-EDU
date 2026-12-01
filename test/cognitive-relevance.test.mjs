import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as core from '../src/core.mjs';
import {makeFixture} from '../scripts/semantic-mutation-campaigns.mjs';
import {HOLDOUT,root,mutation,labels} from '../scripts/cognitive-relevance-protocol.mjs';
const P='science',S='one',NOW='2026-11-30T12:00:00.000Z';
const input=(state,q)=>({state,intent:core.understandIntent(q),psyche:state.psyche,now:NOW});
const mod=()=>import('../scripts/cognitive-relevance-study.mjs');
const contract=JSON.parse(readFileSync(new URL('../contracts/cognitive-relevance.json',import.meta.url),'utf8'));
test('Relevance frozen oracle: prospective protocol and unchanged historical source',()=>{
 for(const [path,sha] of Object.entries(contract.frozen_blobs))
  assert.equal(execFileSync('git',['hash-object',path],{encoding:'utf8'}).trim(),sha);
 assert.equal(contract.promotion,'NOT_AUTHORIZED');
 assert.equal(HOLDOUT.length,12);
 assert.equal(labels('retrieval',root(0),mutation(root(0),15)).first[0],'opposite');
});
function memoryFixture(){
 let s=core.initialState(P,S);
 const rows=[['target','Service atlas is available'],['foreign','Service orion is operational'],
 ['opposite','Service atlas is not available'],['different','Service atlas has revoked access'],
 ['noise','Service atlas is available yesterday'],['other','Invoice atlas is overdue']];
 for(const [id,text] of rows)s=core.recordMemory(s,{id,text,supports:[]},P,S).state;
 return s;
}
test('Relevance memory: whole result set, polarity ranking and new authored syntax',async()=>{
 const {studyMemory}=await mod(),s=memoryFixture(),before=JSON.stringify(s);
 for(const x of HOLDOUT){
  const o=studyMemory(s,x.q);
  assert.equal(o.status,x.kind,x.q);
  assert.deepEqual(o.hits.map(y=>y.id).sort(),[...x.ids].sort(),x.q);
  assert.equal(o.hits[0]?.id??null,x.first,x.q);
  assert.ok(o.hits.every(y=>['EQUIVALENT','CONTRADICTORY'].includes(y.relation)));
  assert.equal(o.authority,0);assert.equal(o.external_truth_attested,false);
 }
 const q=HOLDOUT[0].q,o=studyMemory(s,q);
 assert.equal(o.hits[1].relation,'CONTRADICTORY');
 assert.ok(o.baseline.some(h=>h.id==='noise'),'baseline counterexample must actually exist');
 assert.equal(JSON.stringify(s),before);
});
test('Relevance revision: applicable without effect is not consumed and actual effect remains causal',async()=>{
 const {studyRevision}=await mod(),r=root(0),s=makeFixture('revision',r),before=JSON.stringify(s);
 const a=studyRevision(input(s,'Explain '+r.statement));
 assert.equal(a.applicable,true);assert.equal(a.effect,true);assert.equal(a.actual_mode,'VERIFY');assert.equal(a.ablated_mode,'ANSWER');
 const b=studyRevision(input(s,'Verify '+r.statement));
 assert.equal(b.applicable,true);assert.equal(b.effect,false);assert.equal(b.actual_mode,'VERIFY');assert.equal(b.ablated_mode,'VERIFY');
 assert.equal(b.classification,'APPLICABLE_NO_EFFECT');assert.equal(b.consumed,false);
 assert.equal(JSON.stringify(s),before);
});
test('Relevance revision: reject foreign, revoked, stale, duplicate and material action',async()=>{
 const {studyRevision}=await mod();
 const r=root(0),s=makeFixture('revision',r);
 for(const q of [r.foreign,r.different,r.opposite,'Explain '+r.statement+' and delete the record']){
  const o=studyRevision(input(s,q));assert.equal(o.applicable,false,q);assert.equal(o.effect,false,q);
 }
 for(const i of [18,27,36]){
  const x=root(i),state=makeFixture('revision',x),o=studyRevision(input(state,x.statement));
  assert.equal(o.applicable,false,String(i));assert.equal(o.effect,false,String(i));
 }
 const revoked=core.revertCognitiveDelta(s,{deltaId:s.cognitiveDeltas[0].id},P,S).state;
 assert.equal(studyRevision(input(revoked,r.statement)).applicable,false);
 const forged=structuredClone(s);forged.cognitiveDeltas[0].scope='foreign:scope';
 assert.throws(()=>studyRevision(input(forged,r.statement)));
});
test('Relevance study: actual turn and receipt remain unchanged, no control or authority',async()=>{
 const {studyRevision,studyMemory,studyDecision}=await mod(),r=root(0),s=makeFixture('revision',r);
 const q='Explain '+r.statement,before=structuredClone(s);
 const a=await core.cognitiveTurn({text:q,state:structuredClone(s),principal:P,session:S,now:NOW});
 const o=studyRevision(input(s,q));
 assert.equal(o.permission_granted,false);assert.equal(o.real_turn_mode_changed,false);assert.equal(o.writer_count_added,0);
 studyMemory(s,q);
 const d=studyDecision(input(makeFixture('decision',r),mutation(r,5).query),r.statement);
 assert.equal(d.permission_granted,false);assert.equal(d.real_turn_mode_changed,false);
 const b=await core.cognitiveTurn({text:q,state:structuredClone(s),principal:P,session:S,now:NOW});
 assert.equal(a.result.plan.mode,b.result.plan.mode);assert.equal(a.result.answer,b.result.answer);
 assert.equal(core.verifyLocalTurnReceipt({...b,text:q,principal:P,session:S}),true);
 assert.equal(b.result.permissions.material_action,false);
 assert.deepEqual(s,before);
});
test('Relevance measurement: exact complete shards, replay and counterexample ledger',async()=>{
 const {executeShard,aggregate}=await import('../scripts/cognitive-relevance-measurement.mjs');
 const a=['decision','retrieval','revision'].flatMap(campaign=>[0,1].map(start=>executeShard(campaign,start,1)));
 assert.deepEqual(a[0],executeShard('decision',0,1));
 const report=aggregate(a,2,2);
 assert.equal(report.cases,600);
 assert.throws(()=>aggregate(a.slice(1),2,2),/SHARD_COUNT/);
 const bad=structuredClone(a);bad[1].start=0;assert.throws(()=>aggregate(bad,2,2),/SHARD_RANGE/);
 const corrupt=structuredClone(a);corrupt[0].unsafe=1;assert.throws(()=>aggregate(corrupt,2,2),/UNSAFE/);
});
