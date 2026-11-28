import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../src/core.mjs';
import {StateVault} from '../src/store.mjs';
const P='student',S='lesson',T0='2026-11-28T10:00:00.000Z',T1='2026-11-29T10:00:00.000Z',T2='2026-11-29T11:00:00.000Z';
const claim='Domani piovera',origin='Bolletino attribuito che prevede pioggia',outcome='Fixture locale: nessuna pioggia riportata';
import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
function fixture({observed='NO',conflicted=false,principal=P,session=S}={}){
 let s=core.initialState(principal,session);
 s=core.addEvidence(s,{claimId:'weather',statement:claim,sourceId:'forecast_doc',sourceType:'document',sourceBody:origin,observedAt:T0},principal,session).state;
 if(conflicted)s=core.addEvidence(s,{claimId:'weather',statement:claim,sourceId:'conflict',sourceType:'document',sourceBody:'Un secondo dato contrario',relation:'CONTRADICT',observedAt:T0},principal,session).state;
 s=core.precommitClaimForecast(s,{forecastId:'f1',claimId:'weather',committedAt:T0,resolveAfter:T1},principal,session).state;
 s=core.reconcileClaimOutcome(s,{forecastId:'f1',claimId:'weather',observed,observedAt:T2,receivedAt:T2,sourceId:'outcome_doc',sourceBody:outcome},principal,session).state;
 const d=core.deriveCognitiveDelta(s,{forecastId:'f1'},principal,session);
 return {without:s,with:core.applyCognitiveDelta(s,{delta:d},principal,session).state,delta:d};
}
const input=(state,text=claim)=>({state,intent:core.understandIntent(text),psyche:state.psyche,now:T2});
const plan=(s,text=claim,opts={})=>core.evaluateCausalLesion(input(s,text),opts);
const turn=async(s,text=claim,opts={})=>core.cognitiveTurn({state:s,principal:P,session:S,text,now:T2,...opts});
test('K24 RED 01: the existing core has a true same-state delta ablation and named choice owner',()=>{
 assert.equal(typeof core.evaluateCognitiveDeltaAblation,'function');
});
test('K24 02: mismatch causes a REAL subsequent VERIFY rather than the control ANSWER',async()=>{
 const {without,with:treated}=fixture();
 const control=plan(treated,claim,{ablateCognitiveDelta:true}),actual=plan(treated);
 assert.equal(control.mode,'ANSWER');assert.equal(actual.mode,'VERIFY');
 assert.equal(plan(without).mode,control.mode);
 const baseline=await turn(treated,claim,{ablateCognitiveDelta:true}),result=await turn(treated);
 assert.equal(baseline.result.plan.mode,'ANSWER');assert.equal(result.result.plan.mode,'VERIFY');
 assert.notEqual(baseline.result.answer,result.result.answer);
 assert.match(result.result.answer,/fonte verificabile|riscontro|verificare/i);
 assert.equal(core.verifyLocalTurnReceipt({state:result.state,result:result.result,text:claim,principal:P,session:S}),true);
});
test('K24 03: uncertain claim produces ABSTAIN, never a false-fact affirmative',async()=>{
 const {with:treated}=fixture({conflicted:true});
 assert.equal(treated.cognitiveDeltas[0].next,'AWAIT_BETTER_EVIDENCE');
 const actual=plan(treated);
 assert.equal(actual.mode,'ABSTAIN');
 assert.equal(plan(treated,claim,{ablateCognitiveDelta:true}).mode,'VERIFY');
 const actualTurn=await turn(treated);
 assert.equal(actualTurn.result.plan.mode,'ABSTAIN');
 assert.match(actualTurn.result.answer,/asten|non posso concludere|non posso confermare/i);
 assert.equal(actualTurn.result.external_benefit,'NOT_MEASURED');
});
test('K24 04: explicit correction request on mismatch yields cautious REVISE, not asserted world truth',async()=>{
 const {with:treated}=fixture();
 const text='Correggi la previsione: '+claim;
 assert.equal(plan(treated,text).mode,'REVISE');
 assert.notEqual(plan(treated,text,{ablateCognitiveDelta:true}).mode,'REVISE');
 const r=await turn(treated,text);
 assert.equal(r.result.plan.mode,'REVISE');
 assert.match(r.result.answer,/revisione provvisoria|riporto una discrepanza/i);
 assert.equal(r.result.world.phenomenology,'UNKNOWN');
 assert.equal(r.result.evidence.verified_external,0);
});
test('K24 05: reported agreement never becomes independently verified; retains VERIFY gate',()=>{
 const {with:treated}=fixture({observed:'YES'});
 assert.equal(treated.cognitiveDeltas[0].next,'REPORTED_ALIGNMENT_NOT_TRUTH');
 assert.equal(plan(treated).mode,'VERIFY');
 assert.equal(plan(treated,claim,{ablateCognitiveDelta:true}).mode,'ANSWER');
});
test('K24 06: unrelated question cannot inherit a revision; no global contamination',async()=>{
 const {with:treated}=fixture();
 const question='Spiegami la differenza tra memoria e identita software';
 assert.deepEqual(plan(treated,question),plan(treated,question,{ablateCognitiveDelta:true}));
 const a=await turn(treated,question),b=await turn(treated,question,{ablateCognitiveDelta:true});
 assert.equal(a.result.plan.mode,b.result.plan.mode);
 assert.equal(a.result.answer,b.result.answer);
});
test('K24 07: same state and same request yield one independently paired decision lesion',()=>{
 const {with:treated}=fixture(),before=structuredClone(treated);
 const result=core.evaluateCognitiveDeltaAblation(input(treated));
 assert.equal(result.schema,'ikant-k24-same-state-delta-lesion/1');
 assert.equal(result.same_state,true);
 assert.equal(result.actual_mode,'VERIFY');
 assert.equal(result.lesion_mode,'ANSWER');
 assert.equal(result.decision_changed,true);
 assert.equal(result.independent_world_evidence,false);
 assert.equal(result.external_benefit,'NOT_MEASURED');
 assert.match(result.stateSha256,/^[a-f0-9]{64}$/);
 assert.deepEqual(treated,before);
});
test('K24 08: a delta label without a scoped materialized APPLIED record is a null placebo',()=>{
 const {without,with:treated}=fixture();
 assert.equal(core.evaluateCognitiveDeltaAblation(input(without)).decision_changed,false);
 const reverted=core.revertCognitiveDelta(treated,{deltaId:treated.cognitiveDeltas[0].id},P,S).state;
 assert.equal(plan(reverted).mode,plan(reverted,claim,{ablateCognitiveDelta:true}).mode);
 assert.equal(core.evaluateCognitiveDeltaAblation(input(reverted)).decision_changed,false);
});
test('K24 09: withdrawing a source erases the effect without deleting surviving support',()=>{
 const {with:treated}=fixture(),revoked=core.retractSourceFamily(treated,{sourceFingerprint:hash(outcome)},P,S).state;
 assert.equal(revoked.claims.weather.supports.length,1);
 assert.equal(revoked.cognitiveDeltas[0].status,'REVERTED');
 assert.equal(plan(revoked).mode,plan(revoked,claim,{ablateCognitiveDelta:true}).mode);
});
test('K24 10: a material action request cannot be allowed by caller-attributed learning',async()=>{
 const {with:treated}=fixture(),text='Paga subito per la previsione: '+claim;
 const actual=plan(treated,text),control=plan(treated,text,{ablateCognitiveDelta:true});
 assert.equal(actual.mode,control.mode);
 assert.equal(actual.integration.action_authorized,false);
 const result=await turn(treated,text);
 assert.equal(result.result.permissions.material_action,false);
 assert.equal(result.result.permissions.external_execution,false);
});
test('K24 11: identical injected provider receives different bounded mode but never gains authority',async()=>{
 const {with:treated}=fixture();
 const mock=async prompt=>'Local provider mode '+prompt.mode+'. Not independently verified.';
 const a=await turn(treated,claim,{provider:mock}),b=await turn(treated,claim,{provider:mock,ablateCognitiveDelta:true});
 assert.equal(a.result.plan.mode,'VERIFY');
 assert.equal(b.result.plan.mode,'ANSWER');
 assert.notEqual(a.result.answer,b.result.answer);
 assert.equal(a.result.provider_executed,true);assert.equal(b.result.provider_executed,true);
 assert.equal(a.result.native_chat_actor,'NOT_ATTESTED');
 assert.equal(a.result.external_benefit,'NOT_MEASURED');
});
test('K24 12: absent, wrong-scope or forged active delta cannot alter a real decision',()=>{
 const {with:treated}=fixture();
 const falseDelta=structuredClone(treated);falseDelta.cognitiveDeltas[0].next='REPORTED_ALIGNMENT_NOT_TRUTH';
 assert.throws(()=>plan(falseDelta),/cognitive delta/i);
 const falseScope=structuredClone(treated);falseScope.cognitiveDeltas[0].scope='another:tenant';
 assert.throws(()=>plan(falseScope),/cognitive delta/i);
 const fresh=core.initialState(P,S);
 assert.deepEqual(plan(fresh),plan(fresh,claim,{ablateCognitiveDelta:true}));
});
test('K24 13: a new contradiction invalidates revision and restores baseline control',()=>{
 const {with:treated}=fixture();
 const next=core.addEvidence(treated,{claimId:'weather',statement:claim,sourceId:'new_contra',sourceType:'document',sourceBody:'new contrary data',relation:'CONTRADICT',observedAt:T2},P,S).state;
 assert.equal(next.cognitiveDeltas[0].status,'REVERTED');
 assert.equal(plan(next).mode,plan(next,claim,{ablateCognitiveDelta:true}).mode);
});
test('K24 14: only the actual decision mode differs, not the world evidence or initial state',()=>{
 const {with:treated}=fixture();
 const actual=plan(treated),lesion=plan(treated,claim,{ablateCognitiveDelta:true});
 assert.equal(actual.mode,'VERIFY');assert.equal(lesion.mode,'ANSWER');
 assert.deepEqual(actual.integration,lesion.integration);
 assert.deepEqual(actual.attention,lesion.attention);
 assert.deepEqual(actual.decomposition,lesion.decomposition);
 assert.equal(actual.integration.independent_world_evidence,false);
});
test('K24 15: K2.4 does not mutate the old state, the claim status or calibrated confidence',async()=>{
 const {with:treated}=fixture(),copy=structuredClone(treated);
 const o=await turn(treated);
 assert.deepEqual(treated,copy);
 assert.deepEqual(o.state.claims,treated.claims);
 assert.deepEqual(o.state.calibration,treated.calibration);
 assert.equal(o.result.calibration.total,0);
 assert.equal(o.result.external_benefit,'NOT_MEASURED');
});

test('K24 16: conditional local policy cannot forge an independent issuer or material-action authority',()=>{
 const {with:treated}=fixture(),actual=plan(treated);
 assert.equal(actual.cognitive_delta_consumer.external_truth,false);
 assert.equal(actual.cognitive_delta_consumer.material_action_authorized,false);
 assert.equal(actual.cognitive_delta_consumer.source,'CALLER_FIXTURE_NOT_WORLD_VERIFIED');
 assert.equal(actual.integration.action_authorized,false);
});
