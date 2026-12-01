import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../src/core.mjs';
import {compareBoundedPropositions as compare} from '../src/faculties.mjs';
import {readDecisionControlCounters,readCentralSelfLensActivity} from '../src/decision-control-admission.mjs';
import {readFileSync} from 'node:fs';
const P='semantic-lab',S='one',NOW='2026-11-30T12:00:00.000Z';
const pairs=[
 ['Project argo has liquidity risk','Progetto argo rischia una carenza di cassa','Project boris faces cash shortfall risk','Project argo does not have liquidity risk'],
 ['Service nimbus is available','Servizio nimbus è operativo','Service lumen is operational','Service nimbus is not available'],
 ['Account cedar has revoked access',"Conto cedar ha ritirato l'accesso",'Account maple has withdrawn access',"Account cedar non ha revocato l'accesso"]
];
const claim=pairs[0][0],query=pairs[0][1],other=pairs[0][2],neg=pairs[0][3];
const add=(s,id,statement,sourceId=id)=>core.addEvidence(s,{claimId:id,statement,sourceId,sourceType:'document',sourceBody:'Attributed fixture '+sourceId,observedAt:'2026-11-28T10:00:00.000Z'},P,S).state;
const turn=(s,text,extra={})=>core.cognitiveTurn({state:structuredClone(s),text,principal:P,session:S,now:NOW,...extra});
const lens=(state,q,id='claim')=>core.deriveSelfLens(state,{principal:P,session:S,now:NOW,focusClaimId:id,query:q});
test('Semantic relation: bounded bilingual paraphrases distinguish entity polarity relation and unsupported syntax',()=>{
 for(const [a,b,c,d] of pairs){
  assert.equal(compare(a,b),'EQUIVALENT');
  assert.equal(compare(a,c),'DISTINCT_ENTITY');
  assert.equal(compare(a,d),'CONTRADICTORY');
  assert.equal(compare(a,'Maybe '+b),'UNKNOWN');
  assert.equal(compare(a,b+' yesterday'),'UNKNOWN');
  assert.equal(compare(a,'"'+b+'"'),'UNKNOWN');
  assert.equal(compare(a,b+' and another claim'),'UNKNOWN');
 }
 assert.equal(compare(claim,'Project argo is available'),'DISTINCT_RELATION');
 assert.equal(compare(claim,'Project argo faces cash shortfall risk?'),'EQUIVALENT');
 assert.equal(compare(claim,'Project argo2 faces cash shortfall risk'),'DISTINCT_ENTITY');
});
test('Semantic memory: real core recall selects equivalent and contradictory context but not distinct typed entities',async()=>{
 let s=core.initialState(P,S);
 for(const [id,text] of [['match',claim],['foreign',other],['negative',neg]])s=core.recordMemory(s,{id,text},P,S).state;
 const out=await turn(s,'Ricorda '+query);
 assert.ok(out.result.plan.attention.includes('match'));
 assert.ok(out.result.plan.attention.includes('negative'));
 assert.ok(!out.result.plan.attention.includes('foreign'));
 assert.equal(core.verifyLocalTurnReceipt({...out,text:'Ricorda '+query,principal:P,session:S}),true);
 assert.equal(out.result.receipt.native_chat_delivery,'NOT_ATTESTED');
 const ablated=await turn(s,'Ricorda '+query,{ablateFaculties:{graph:true}});
 // Existing graph lesion is observed separately; no authority asserted.
 assert.equal(ablated.result.receipt.native_chat_delivery,'NOT_ATTESTED');
});
test('Semantic focus: candidate is observed but cannot supply a binding or promote a real turn',async()=>{
 let s=add(core.initialState(P,S),'claim',claim);
 s=core.addEvidence(s,{claimId:'unrelated',statement:'Unrelated dispute',sourceId:'conflict',sourceType:'document',relation:'CONTRADICT'},P,S).state;
 const before=structuredClone(s),l=lens(s,query);
 assert.equal(l.focus.status,'LOCAL_SEMANTIC_CANDIDATE_NOT_AUTHORIZED');
 assert.equal(l.focus.local_binding,null);assert.equal(l.focus.authorized,false);assert.equal(l.authority,0);
 assert.deepEqual(s,before);
 for(const q of [other,neg,'Maybe '+query,'Not '+claim]){
  const n=lens(s,q);assert.equal(n.focus.local_binding,null);
  assert.notEqual(n.focus.status,'LOCAL_SEMANTIC_CANDIDATE_NOT_AUTHORIZED');
 }
 const h=core.evaluateFocusGateHypothesis({state:s,intent:core.understandIntent(query),psyche:s.psyche,now:NOW},{focusClaimId:'claim',localBinding:l.focus.local_binding});
 assert.equal(h.status,'NOT_ADMISSIBLE_TO_STUDY');
 const old=process.env.IKANT_FOCUS_MODE;
 try{
  process.env.IKANT_FOCUS_MODE='OFF';const baseline=await turn(s,query);
  process.env.IKANT_FOCUS_MODE='SHADOW';const counters=readDecisionControlCounters(),activity=readCentralSelfLensActivity();
  const actual=await turn(s,query);assert.deepEqual(actual,baseline);
  assert.equal(readDecisionControlCounters().canarySelections,counters.canarySelections);
  assert.equal(readCentralSelfLensActivity().observedTurns,activity.observedTurns+1);
 }finally{if(old===undefined)delete process.env.IKANT_FOCUS_MODE;else process.env.IKANT_FOCUS_MODE=old;}
 const ambiguous=add(s,'duplicate',query);assert.equal(lens(ambiguous,query).focus.status,'AMBIGUOUS_OR_NO_EXACT_STATEMENT');
 assert.throws(()=>core.deriveSelfLens(s,{principal:P,session:'other',now:NOW,focusClaimId:'claim',query}),/scope mismatch/);
});
function revision(){
 let s=add(core.initialState(P,S),'claim',claim);
 s=core.precommitClaimForecast(s,{forecastId:'f1',claimId:'claim',committedAt:'2026-11-28T10:00:00.000Z',resolveAfter:'2026-11-29T10:00:00.000Z'},P,S).state;
 s=core.reconcileClaimOutcome(s,{forecastId:'f1',claimId:'claim',observed:'NO',observedAt:'2026-11-29T11:00:00.000Z',receivedAt:'2026-11-29T11:00:00.000Z',sourceId:'later',sourceBody:'Independent local fixture'},P,S).state;
 const d=core.deriveCognitiveDelta(s,{forecastId:'f1'},P,S);
 return {s:core.applyCognitiveDelta(s,{delta:d},P,S).state,d};
}
test('Semantic revision: actual applied delta affects only uniquely equivalent bounded claim',async()=>{
 const {s,d}=revision(),before=structuredClone(s);
 const out=await turn(s,query);
 assert.equal(out.result.plan.cognitive_delta_consumer?.claimId,'claim');
 assert.ok(['VERIFY','ABSTAIN','REVISE'].includes(out.result.plan.mode));
 assert.deepEqual(s,before);
 for(const q of [other,neg,'Maybe '+query,'Not '+claim]){
  const n=await turn(s,q);assert.equal(n.result.plan.cognitive_delta_consumer,undefined);
 }
 const ambiguous=add(s,'duplicate',query);
 assert.equal((await turn(ambiguous,query)).result.plan.cognitive_delta_consumer,undefined);
 assert.equal((await turn(s,query,{ablateCognitiveDelta:true})).result.plan.cognitive_delta_consumer,undefined);
 const reverted=core.revertCognitiveDelta(s,{deltaId:d.id},P,S).state;
 assert.equal((await turn(reverted,query)).result.plan.cognitive_delta_consumer,undefined);
});
test('Semantic contract: finite scope, no external benefit or permissions claimed',()=>{
 const c=JSON.parse(readFileSync(new URL('../contracts/semantic-generalization.json',import.meta.url),'utf8'));
 assert.equal(c.base,'4c0ff5061da2d734be3dde8fde38f24a9defb218');assert.equal(c.external,'BLOCKED_EXTERNAL');
 assert.equal(c.open_generalization,'NOT_ATTESTED');assert.equal(c.new_writers,0);
 assert.equal(c.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');
 assert.equal(c.checklist.length,10);
 assert.ok(c.checklist.every(x=>x.oracle&&x.falsifier));
});
