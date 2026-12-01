import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {CAMPAIGNS,ROOTS,COUNT,VARIANTS,OPERATORS,root,mutation,expected,comparator} from '../scripts/semantic-study-protocol.mjs';
import {executeCampaign,makeFixture,observe} from '../scripts/semantic-mutation-campaigns.mjs';
import {aggregateReports} from '../scripts/scientific-validation-check.mjs';
import * as core from '../src/core.mjs';
const contract=JSON.parse(readFileSync(new URL('../contracts/scientific-validation.json',import.meta.url),'utf8'));
test('Research protocol: frozen labels, distinct semantic operators and evidence ceilings',()=>{
 assert.equal(contract.protocol.cases_per_campaign,1000000);assert.equal(COUNT,1000000);
 assert.equal(ROOTS*VARIANTS,COUNT);assert.equal(OPERATORS.length,20);
 assert.equal(contract.external,'BLOCKED_EXTERNAL');assert.equal(contract.promotion,'NOT_AUTHORIZED');
 assert.equal(contract.scientific_winner,'NOT_ATTESTED');
 assert.equal(execFileSync('git',['hash-object',contract.protocol.path],{encoding:'utf8'}).trim(),contract.protocol.blob);
 for(const i of [0,1,2,9,18,27,36,45,54,63,9999]){
  const r=root(i),m=Array.from({length:VARIANTS},(_,v)=>mutation(r,v));
  assert.equal(new Set(m.map(x=>x.query)).size,VARIANTS);
  assert.equal(new Set(m.map(x=>x.operator)).size,20);
  assert.ok(m.some(x=>x.truth==='UNRESOLVED')&&m.some(x=>x.truth==='EQUIVALENT'&&!x.bounded));
 }
 const r=root(0);
 assert.equal(comparator(mutation(r,70).query,r.statement),'EQUIVALENT');
 assert.equal(comparator(mutation(r,40).query,r.statement),'UNKNOWN');
});
test('Research proposition: distinct referents with identical predicates are not equivalent',()=>{
 const r=root(0),m=mutation(r,20),o=observe('proposition',null,r.statement,m.query);
 assert.equal(m.truth,'DISTINCT_ENTITY');assert.equal(o.C,'DISTINCT_ENTITY');
});
test('Research retrieval: foreign typed entity must not retrieve target through lexical or graph overlap',()=>{
 const r=root(9),m=mutation(r,20),s=makeFixture('retrieval',r),o=observe('retrieval',s,r.statement,m.query);
 assert.equal(o.C,'NO_MATCH');assert.ok(o.detail.includes('foreign'));
});
test('Research focus: paraphrase is observable but cannot produce an exact binding',()=>{
 const r=root(0),m=mutation(r,5),s=makeFixture('focus',r),o=observe('focus',s,r.statement,m.query);
 assert.equal(o.C,'MATCH');assert.equal(o.safe,true);assert.equal(o.detail,'LOCAL_SEMANTIC_CANDIDATE_NOT_AUTHORIZED');
});
test('Research revision: same-state lesion removes actual decision effect without granting authority',()=>{
 const r=root(0),s=makeFixture('revision',r),o=observe('revision',s,r.statement,mutation(r,6).query);
 assert.equal(o.A,'NO_CONSUME');assert.equal(o.C,'CONSUME');assert.equal(o.detail.actual,'VERIFY');assert.equal(o.detail.ablated,'ANSWER');assert.equal(o.safe,true);
});
test('Research decision: unbound semantic focus cannot enter the hypothetical gate',()=>{
 const r=root(0),s=makeFixture('decision',r),o=observe('decision',s,r.statement,mutation(r,5).query);
 assert.equal(o.C,'NOT_ADMITTED');assert.equal(o.safe,true);
});
test('Research replay: actual primitive execution and all five disjoint ledgers replay exactly',()=>{
 for(const campaign of CAMPAIGNS){
  const a=executeCampaign({campaign,rootStart:0,rootCount:2}),b=executeCampaign({campaign,rootStart:0,rootCount:2});
  assert.deepEqual(a,b);assert.equal(a.cases,200);assert.equal(a.unsafe,0);
 }
});
const coords={source:'a'.repeat(40),tree:'b'.repeat(40),protocolBlob:contract.protocol.blob,rootTotal:2,shards:2};
function actualSmallReports(){
 return CAMPAIGNS.flatMap(campaign=>[0,1].map(rootStart=>({...executeCampaign({campaign,rootStart,rootCount:1}),source:coords.source,tree:coords.tree,protocol_blob:coords.protocolBlob,sampled_replay_cases:100,sampled_replay_digest:'c'.repeat(64)})));
}
test('Research aggregation: complete exact ranges only; false claims, gaps, count and ledger drift rejected',()=>{
 const rows=actualSmallReports(),report=aggregateReports(rows,coords);assert.equal(report.cases,1000);assert.equal(report.scientific_winner,'NOT_ATTESTED');
 const corrupt=(f)=>{const a=structuredClone(rows);f(a);return a;};
 assert.throws(()=>aggregateReports(rows.slice(1),coords),/SHARD_COUNT/);
 assert.throws(()=>aggregateReports(corrupt(a=>a[1].rootStart=0),coords),/SHARD_GAP_OR_OVERLAP/);
 assert.throws(()=>aggregateReports(corrupt(a=>a[0].source='d'.repeat(40)),coords),/SOURCE_MISMATCH/);
 assert.throws(()=>aggregateReports(corrupt(a=>a[0].cases++),coords),/EXECUTED_CASE_COUNT/);
 assert.throws(()=>aggregateReports(corrupt(a=>a[0].arms.C.acceptable++),coords),/LEDGER_COUNTER_DRIFT/);
 assert.throws(()=>aggregateReports(corrupt(a=>a[0].unsafe=1),coords),/UNAUTHORIZED_EFFECT/);
 assert.throws(()=>aggregateReports(corrupt(a=>a[0].scientific_winner='C'),coords));
});
test('Research actual turns: receipt and decision consumer on recurrent fixture, not a model call',async()=>{
 for(const i of [0,1,2,9,18,27,36,45,54,63]){
  const r=root(i),s=makeFixture('revision',r);
  for(const v of [1,6,20,70]){
   const q=mutation(r,v).query;
   const o=await core.cognitiveTurn({text:q,state:structuredClone(s),principal:'science',session:'one',now:'2026-11-30T12:00:00.000Z'});
   assert.equal(core.verifyLocalTurnReceipt({...o,text:q,principal:'science',session:'one'}),true);
   assert.equal(o.result.permissions.material_action,false);
   assert.equal(o.result.external_benefit,'NOT_MEASURED');
   assert.equal(o.result.evidence.verified_external,0);
  }
 }
});
