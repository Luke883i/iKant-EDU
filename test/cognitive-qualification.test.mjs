import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as core from '../src/core.mjs';
import {operationalPaths,runOperationalGroups} from '../scripts/cognitive-qualification-check.mjs';
const P='qualification',S='one',NOW='2026-11-30T12:00:00.000Z';
const query='Ricorda Servizio nimbus è operativo';
function fixture(){
 let s=core.initialState(P,S);
 s=core.recordMemory(s,{id:'memory',text:'Service nimbus is available'},P,S).state;
 s=core.addEvidence(s,{claimId:'target',statement:'Service nimbus is available',sourceId:'first',sourceType:'document',sourceBody:'Attributed service fixture',observedAt:'2026-11-28T10:00:00.000Z'},P,S).state;
 s=core.precommitClaimForecast(s,{forecastId:'f1',claimId:'target',committedAt:'2026-11-28T10:00:00.000Z',resolveAfter:'2026-11-29T10:00:00.000Z'},P,S).state;
 s=core.reconcileClaimOutcome(s,{forecastId:'f1',claimId:'target',observed:'NO',observedAt:'2026-11-29T11:00:00.000Z',receivedAt:'2026-11-29T11:00:00.000Z',sourceId:'later',sourceBody:'Attributed unavailable outcome'},P,S).state;
 const d=core.deriveCognitiveDelta(s,{forecastId:'f1'},P,S);
 return core.applyCognitiveDelta(s,{delta:d},P,S).state;
}
test('Qualification delta attribution: nested single and joint lesions cannot reactivate a disabled revision',async()=>{
 const state=fixture(),before=structuredClone(state);
 const run=ablateCognitiveDelta=>core.cognitiveTurn({text:query,state:structuredClone(state),principal:P,session:S,now:NOW,requestId:'same',ablateCognitiveDelta});
 const normal=await run(false),masked=await run(true);
 assert.equal(normal.result.plan.mode,'VERIFY');
 assert.equal(masked.result.plan.mode,'RECALL_WITH_CONTEXT');
 const c=masked.result.central_coherence;
 assert.equal(c.baseline_mode,'RECALL_WITH_CONTEXT');
 assert.equal(c.contrasts.length,7);
 for(const x of c.contrasts){
  assert.equal(x.lesion_mode,x.facet==='RETICULUM'?'ANSWER':'RECALL_WITH_CONTEXT',x.facet);
  assert.equal(x.decision_changed,x.facet==='RETICULUM');
 }
 assert.equal(c.two_by_two_social_planning.both_ablated_mode,'RECALL_WITH_CONTEXT');
 assert.equal(c.two_by_two_social_planning.conditional_social_effect,false);
 assert.equal(masked.result.counterfactual.lesion_mode,'ANSWER');
 assert.equal(masked.result.counterfactual.level,'DECISION');
 for(const out of [normal,masked]){
  assert.equal(core.verifyLocalTurnReceipt({...out,text:query,principal:P,session:S}),true);
  assert.equal(out.result.permissions.material_action,false);
  assert.equal(out.result.evidence.verified_external,0);
  assert.equal(out.result.central_coherence.control_effect,'UNAVAILABLE');
 }
 assert.deepEqual(state,before);
});
test('Qualification existing lesions: combined counterfactual preserves prior faculty masks',async()=>{
 const text='Scegli una strategia per 12 mesi per il team e i clienti';
 const a=await core.cognitiveTurn({text,now:NOW});
 const b=await core.cognitiveTurn({text,now:NOW,ablateFaculties:{social:true,planning:true}});
 assert.equal(a.result.plan.mode,'LONG_HORIZON_PLAN');
 assert.equal(b.result.plan.mode,'WEIGH_ALTERNATIVES');
 assert.equal(b.result.counterfactual.lesion_mode,'WEIGH_ALTERNATIVES');
 assert.notEqual(b.result.counterfactual.level,'DECISION');
 assert.equal(b.result.central_coherence.two_by_two_social_planning.status,'NOT_TESTED_PREABLATED');
 assert.equal(core.verifyLocalTurnReceipt({...b,text}),true);
});
test('Qualification global contract: all operational AND leaves and all ontology responsibilities retain their evidence ceilings',()=>{
 const c=JSON.parse(readFileSync(new URL('../contracts/cognitive-qualification.json',import.meta.url),'utf8'));
 assert.equal(c.base,'48fc7f79efa8b85c1b827ec08aa358d9bc2a09a8');
 assert.equal(c.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');
 assert.equal(c.operational_logic,'SOURCE AND TARGET_RUNTIME');
 assert.equal(c.external,'BLOCKED_EXTERNAL');
 assert.equal(c.new_writers,0);
 assert.deepEqual(c.leaves.map(x=>x.id),['voice','semantic','coordination','attribution','responsibilities','continuity','provenance']);
 assert.ok(c.leaves.every(x=>x.oracle&&x.falsifier&&x.status==='PENDING_FINAL_SHA'));
 const actual=core.goldReality();
 assert.equal(actual.length,17);
 assert.deepEqual(c.responsibilities.map(x=>x.id).sort(),core.ONTOLOGY.gold.map(x=>x.id).sort());
 for(const x of c.responsibilities){
  const g=core.ONTOLOGY.gold.find(y=>y.id===x.id);
  assert.equal(x.policy,g.policy);assert.equal(x.runtime_scope,g.runtime_scope);
  const a=actual.find(y=>y.id===x.id);
  assert.equal(a.human_value,'NOT_MEASURED');
  assert.equal(a.project_installation,'NOT_ATTESTED');
 }
 assert.equal(actual.find(x=>x.id==='x_cohost').implementation,'NATIVE_HOST_UNAVAILABLE');
 assert.equal(actual.find(x=>x.id==='x_causal_control').implementation,'LAB_ONLY_WORLD_UNAVAILABLE');
 assert.equal(c.open_generalization,'NOT_ATTESTED');
 assert.equal(c.independent_benefit,'NOT_MEASURED');
});

test('Qualification orchestration: each inherited native group votes independently and failures cannot be compensated',()=>{
 const expected=['test/structured-cognitive-voice.test.mjs','test/semantic-generalization.test.mjs','test/cognitive-coordination.test.mjs','test/cognitive-qualification.test.mjs','test/session-transaction-recovery.test.mjs','test/repository-simplification-contract.test.mjs','test/decision-control-contract.test.mjs','test/w2-bounded-fallback.test.mjs'];
 assert.deepEqual(operationalPaths,expected);
 const calls=[];
 const good=(args,budget)=>{calls.push({args,budget});return '# pass 2\n# fail 0\n# cancelled 0\n';};
 assert.equal(runOperationalGroups(good),16);
 assert.deepEqual(calls.map(x=>x.args),expected.map(p=>['--test','--test-reporter=tap',p]));
 assert.deepEqual(calls.map(x=>x.budget),expected.map(p=>p.includes('repository-simplification')?480000:300000));
 for(const path of expected){
  assert.throws(()=>runOperationalGroups(args=>args[2]===path?'# pass 0\n# fail 0\n# cancelled 0\n':'# pass 2\n# fail 0\n# cancelled 0\n'),/QUALIFICATION_EMPTY_GROUP/);
  assert.throws(()=>runOperationalGroups(args=>args[2]===path?'# pass 2\n# fail 1\n':'# pass 2\n# fail 0\n# cancelled 0\n'),/QUALIFICATION_FAILED_GROUP/);
  assert.throws(()=>runOperationalGroups(args=>args[2]===path?'# pass 2\n# fail 0\n# cancelled 1\n':'# pass 2\n# fail 0\n# cancelled 0\n'),/QUALIFICATION_CANCELLED_GROUP/);
  assert.throws(()=>runOperationalGroups(args=>{if(args[2]===path)throw Error('ETIMEDOUT');return '# pass 2\n# fail 0\n# cancelled 0\n';}),/ETIMEDOUT/);
 }
});
