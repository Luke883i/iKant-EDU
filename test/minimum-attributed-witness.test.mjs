import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {initialState,addEvidence,answerDialogueKnowledge,cognitiveTurn,verifyLocalTurnReceipt,retractSourceFamily} from '../src/core.mjs';
import {StateVault} from '../src/store.mjs';
process.env.IKANT_COGNITION_MODE='COMPLETE';
process.env.IKANT_COMPOSITION_MODE='ON';
process.env.IKANT_EPISTEMIC_REVISION_MODE='ON';
const now='2026-12-17T08:00:00.000Z';
const q='Following dependencies in model sample, does alpha depend on omega?';
const canonical='In transitive model sample, does alpha depend on omega?';
const digest=x=>createHash('sha256').update(x).digest('hex');
function fixture(edges){
 let state=initialState();
 const alias=new Map();
 for(let i=0;i<edges.length;i++){
  const [a,b,f,opt={}]=edges[i],sourceId=opt.id??'s'+i;
  const statement=`In model ${opt.model??'sample'}, ${a} ${opt.relation??'depends on'} ${b}.`;
  state=addEvidence(state,{claimId:'c'+i,statement,sourceId,sourceType:opt.sourceType??'document',sourceBody:f,
   relation:opt.op??'SUPPORT',observedAt:opt.observedAt??now,expiresAt:opt.expiresAt??null}).state;
  alias.set(`${opt.sourceType??'document'}:${sourceId}`,{a,b,f,opt});
 }
 return {state,alias};
}
const seed=[['alpha','beta','x'],['beta','omega','y'],['alpha','gamma','z'],['gamma','delta','z'],['delta','omega','z']];
function reported(answer,alias){
 const m=/Attributed sources: ([^.]+)\./.exec(answer);
 return m?m[1].split(', ').map(x=>{assert.ok(alias.has(x),x);return alias.get(x);}):[];
}
function proofFamilies(answer,alias){return new Set(reported(answer,alias).map(e=>e.f));}
async function turn(state,text=q,requestId='minimum-proof'){
 const before=structuredClone(state);let invoked=0;
 const result=await cognitiveTurn({text,state,now,requestId,provider:async()=>{invoked++;throw Error('UNEXPECTED_PROVIDER');}});
 assert.equal(invoked,0);assert.deepEqual(state,before);
 assert.equal(verifyLocalTurnReceipt({state:result.state,result:result.result,text}),true);
 assert.equal(result.result.integration.epistemic_projection.authority,0);
 assert.equal(result.result.integration.epistemic_projection.external_truth,false);
 return result;
}
test('longer clean derivation with one attributed family replaces two-family BFS proof',async()=>{
 const {state,alias}=fixture(seed),a=answerDialogueKnowledge(state,q,now);
 assert.deepEqual([...proofFamilies(a,alias)],['z']);assert.equal(reported(a,alias).length,3);
 const t=await turn(state);assert.equal(t.result.answer,a);assert.equal(t.result.integration.epistemic_projection.support_count,1);
 assert.deepEqual(t.state.claims,state.claims);
});
test('ties preserve baseline source order and existing answer',()=>{
 const {state}=fixture([['alpha','beta','x'],['beta','omega','y'],['alpha','gamma','u'],['gamma','omega','v']]);
 assert.match(answerDialogueKnowledge(state,q,now),/document:s0, document:s1\./);
});
test('negative premise, direct denial, expiry, foreign model, and unlicensed relation cannot buy a smaller witness',async()=>{
 for(const edges of [
  [...seed,['gamma','delta','opp',{relation:'does not depend on'}]],
  seed.map((e,i)=>i===3?[...e,{expiresAt:'2026-12-17T07:59:59.000Z',observedAt:'2026-12-16T08:00:00.000Z'}]:e),
  seed.map((e,i)=>i===3?[...e,{model:'foreign'}]:e),
  seed.map((e,i)=>i===3?[...e,{relation:'is part of'}]:e),
  seed.map((e,i)=>i===2?[...e,{relation:'is part of'}]:e),
  seed.map((e,i)=>i===3?[...e,{sourceType:'inference'}]:e),
 ]){
  const {state,alias}=fixture(edges);const t=await turn(state);
  assert.equal(t.result.integration.epistemic_projection.status,'DERIVED');
  assert.deepEqual([...proofFamilies(t.result.answer,alias)].sort(),['x','y']);
 }
 const {state}=fixture([...seed,['alpha','omega','negative',{relation:'does not depend on'}]]);
 assert.equal((await turn(state)).result.integration.epistemic_projection.status,'CONTESTED');
});
test('revocation replaces the minimal witness; no new writer or physical truth',async()=>{
 const {state,alias}=fixture(seed),vault=new StateVault();
 try{
  vault.commit('local','default',state);const before=vault.load('local','default');
  const revoked=retractSourceFamily(before,{sourceFingerprint:digest('z')});
  vault.commit('local','default',revoked.state,{eventType:'SOURCE_FAMILY_REVOKED'});
  const after=vault.load('local','default');assert.ok(after.seq>before.seq);
  assert.deepEqual([...proofFamilies(answerDialogueKnowledge(after,q,now),alias)].sort(),['x','y']);
  assert.deepEqual(vault.load('local','default'),after);
  const t=await turn(after);assert.equal(t.result.integration.epistemic_projection.support_count,2);
  assert.equal(t.result.integration.epistemic_projection.external_truth,false);
 }finally{vault.close();}
});
test('licensing remains scoped to the first dependency and subsequent explicitly licensed relations',async()=>{
 const edges=seed.map((e,i)=>i===3?[...e,{relation:'is part of'}]:e);
 const {state}=fixture(edges);const text='In transitive model sample with parts, does alpha depend on omega?';
 const t=await turn(state,text);assert.equal(t.result.integration.epistemic_projection.support_count,1);
 const first=fixture(seed.map((e,i)=>i===2?[...e,{relation:'is part of'}]:e)).state;
 assert.equal((await turn(first,text)).result.integration.epistemic_projection.support_count,2);
});
test('render budget preserves a representable baseline over a longer unrenderable minimal proof',async()=>{
 const edges=seed.slice(0,2);let prev='alpha';
 for(let i=0;i<49;i++){
  const dest=i===48?'omega':'node'+i;
  edges.push([prev,dest,'z',{id:'long'+i+'x'.repeat(80)}]);prev=dest;
 }
 const {state,alias}=fixture(edges);const a=answerDialogueKnowledge(state,q,now);
 assert.deepEqual([...proofFamilies(a,alias)].sort(),['x','y']);
 const t=await turn(state);assert.equal(t.result.integration.epistemic_projection.support_count,2);
 assert.equal(t.result.integration.epistemic_projection.status,'DERIVED');
});
test('proof budget fallback is deterministic, valid, and never authorizes an effect',async()=>{
 // A layered graph with 2^13 incomparable family combinations at the merge.
 // The search budget is bounded; a valid baseline must survive exhaustion.
 let e=[],prev='alpha';
 for(let i=0;i<13;i++){
  let next='merge'+i;
  for(let k=0;k<2;k++){
   const middle='branch'+i+'-'+k,f='unique'+i+'-'+k;
   e.push([prev,middle,f],[middle,next,f]);
  }prev=next;
 }
 e.push([prev,'omega','final']);
 const {state,alias}=fixture(e),a=answerDialogueKnowledge(state,q,now);
 assert.equal(proofFamilies(a,alias).size,14);assert.equal(answerDialogueKnowledge(state,q,now),a);
 const t=await turn(state);assert.equal(t.result.integration.epistemic_projection.status,'DERIVED');
 assert.equal(t.result.integration.epistemic_projection.support_count,14);
});
test('counterfactual read reuses the same witness owner without committing revocation',async()=>{
 const {state}=fixture(seed),text=canonical+' Without source family '+digest('z')+'.';
 const t=await turn(state,text);assert.equal(t.result.integration.epistemic_projection.support_count,1);
 assert.equal(t.result.integration.epistemic_projection.counterfactual_revision.outcome,'DERIVED');
 assert.deepEqual(t.state.revokedSourceFingerprints,state.revokedSourceFingerprints);
});
test('composition OFF preserves the existing disable gate',()=>{
 const {state}=fixture(seed);process.env.IKANT_COMPOSITION_MODE='OFF';
 try{assert.equal(answerDialogueKnowledge(state,q,now),null);}finally{process.env.IKANT_COMPOSITION_MODE='ON';}
});
// Independent exhaustive simple-path oracle. No import of the candidate
// search, no priority buckets, no dominance. Small graphs permit full search.
function oracle(edges){
 let min=Infinity;
 function walk(at,seen,families){if(at==='omega'){min=Math.min(min,families.size);return;}
  for(const [a,b,f] of edges)if(a===at&&!seen.has(b))walk(b,new Set([...seen,b]),new Set([...families,f]));
 }
 walk('alpha',new Set(['alpha']),new Set());return min;
}
test('2048 held-out directed multigraphs: exact minimum or no support, and actual witness continuity',()=>{
 let seed=0x9de451c3;const rnd=n=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)%n;};
 const names=['alpha','beta','gamma','delta','epsilon','omega'];let connected=0,unconnected=0;
 for(let i=0;i<2048;i++){
  let edges=[];const n=4+rnd(16);for(let j=0;j<n;j++){let a=rnd(names.length),b=rnd(names.length-1);if(b>=a)b++;edges.push([names[a],names[b],'f'+rnd(5)]);}
  const expected=oracle(edges),{state,alias}=fixture(edges),answer=answerDialogueKnowledge(state,q,now),proof=reported(answer,alias);
  if(expected===Infinity){unconnected++;assert.equal(proof.length,0,`case ${i}`);assert.match(answer,/does not determine/);continue;}
  connected++;assert.equal(new Set(proof.map(e=>e.f)).size,expected,`case ${i}`);
  // The actual selected aliases must themselves form a path.
  assert.ok(Number.isFinite(oracle(proof.map(e=>[e.a,e.b,e.f]))),`non-witness ${i}`);
 }
 console.log(JSON.stringify({scenarios:2048,connected,unconnected}));
});
