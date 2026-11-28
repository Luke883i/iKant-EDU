import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../src/core.mjs';
import {StateVault} from '../src/store.mjs';
const P='student',S='lesson',T0='2026-11-28T10:00:00.000Z',T1='2026-11-29T10:00:00.000Z',T2='2026-11-29T11:00:00.000Z';
const claim='Domani piovera';
const ftext='Bolletino attribuito che prevede pioggia',otext='Fixture locale: nessuna pioggia riportata';
const fingerprint=x=>requireHash(x);
import {createHash} from 'node:crypto';
function requireHash(x){return createHash('sha256').update(x).digest('hex');}
function seed(principal=P,session=S){
 return core.addEvidence(core.initialState(principal,session),{claimId:'weather',statement:claim,sourceId:'prior_doc',sourceType:'document',sourceBody:ftext,observedAt:T0},principal,session).state;
}
function ready({observed='NO',principal=P,session=S,sourceId='later_doc',sourceBody=otext}={}){
 let s=seed(principal,session);
 s=core.precommitClaimForecast(s,{forecastId:'f1',claimId:'weather',committedAt:T0,resolveAfter:T1},principal,session).state;
 s=core.reconcileClaimOutcome(s,{forecastId:'f1',claimId:'weather',observed,observedAt:T2,receivedAt:T2,sourceId,sourceBody},principal,session).state;
 return s;
}
function proposal(s,principal=P,session=S){return core.deriveCognitiveDelta(s,{forecastId:'f1'},principal,session);}
function apply(s,delta,principal=P,session=S){return core.applyCognitiveDelta(s,{delta},principal,session);}
function undo(s,deltaId,principal=P,session=S){return core.revertCognitiveDelta(s,{deltaId},principal,session);}
test('K23 RED 01: existing core provides derived, apply and reversible delta consumers',()=>{
 for(const name of ['deriveCognitiveDelta','applyCognitiveDelta','revertCognitiveDelta'])
  assert.equal(typeof core[name],'function','MISSING_K23_EXISTING_CORE_OWNER:'+name);
});
test('K23 02: pure delta derived from sealed mismatch is claim-specific, versioned, and does not mutate state',()=>{
 const s=ready(),copy=structuredClone(s);
 const d=proposal(s);
 assert.equal(d.schema,'ikant-edu-cognitive-delta/1');
 assert.equal(d.claimId,'weather');assert.equal(d.forecastId,'f1');
 assert.equal(d.scope,'student:lesson');assert.equal(d.previous,'UNREVIEWED');
 assert.equal(d.next,'RECHECK_REPORTED_DISAGREEMENT');assert.equal(d.evidence_class,'CALLER_FIXTURE_NOT_WORLD_VERIFIED');
 assert.equal(d.external_truth,false);
 assert.equal(d.forecastSha256,s.forecasts[0].commitSha256);
 assert.equal(d.outcomeReceiptSha256,s.forecasts[0].outcome.receiptSha256);
 assert.deepEqual(d.basisFamilies,s.forecasts[0].basisFamilies);
 assert.match(d.deltaSha256,/^[a-f0-9]{64}$/);
 assert.equal(d.basedOnSeq,s.seq);
 assert.deepEqual(s,copy);
 assert.equal(s.cognitiveDeltas,undefined);
});
test('K23 03: StateVault applies explicit versioned delta, not claim truth, calibration or next-turn policy',async()=>{
 const vault=new StateVault({dbPath:':memory:'});
 await vault.transact(P,S,s=>core.addEvidence(s,{claimId:'weather',statement:claim,sourceId:'prior_doc',sourceType:'document',sourceBody:ftext,observedAt:T0},P,S),{durable:true,eventType:'EVIDENCE'});
 await vault.transact(P,S,s=>core.precommitClaimForecast(s,{forecastId:'f1',claimId:'weather',committedAt:T0,resolveAfter:T1},P,S),{durable:true,eventType:'FORECAST_PRECOMMIT'});
 await vault.transact(P,S,s=>core.reconcileClaimOutcome(s,{forecastId:'f1',claimId:'weather',observed:'NO',observedAt:T2,receivedAt:T2,sourceId:'later_doc',sourceBody:otext},P,S),{durable:true,eventType:'OUTCOME_FIXTURE'});
 const previous=vault.load(P,S),d=proposal(previous);
 const result=await vault.transact(P,S,s=>apply(s,d),{durable:true,eventType:'COGNITIVE_DELTA_LOCAL'});
 assert.equal(result.persistence.status,'SQLITE_READBACK');
 const after=vault.load(P,S);
 assert.equal(after.seq,previous.seq+1);
 assert.equal(after.cognitiveDeltas.length,1);
 assert.equal(after.cognitiveDeltas[0].status,'APPLIED');
 assert.equal(after.cognitiveDeltas[0].next,'RECHECK_REPORTED_DISAGREEMENT');
 assert.deepEqual(after.claims,previous.claims);
 assert.deepEqual(after.calibration,previous.calibration);
 assert.equal(after.self.uncertainty,previous.self.uncertainty);
 assert.equal(vault.load('other','lesson').cognitiveDeltas,undefined);
 vault.db.close();
});
test('K23 04: inversion reverts only local working representation with full audit history',()=>{
 const s=ready(),d=proposal(s),a=apply(s,d);
 const r=undo(a.state,d.id);
 assert.equal(r.state.cognitiveDeltas[0].status,'REVERTED');
 assert.equal(r.state.cognitiveDeltas[0].revertedSeq,a.state.seq+1);
 assert.equal(r.state.cognitiveDeltas[0].next,d.next);
 assert.equal(r.state.claims.weather.status,'SUPPORTED_SOURCE_ATTRIBUTED');
 assert.equal(r.state.seq,a.state.seq+1);
 assert.equal(undo(r.state,d.id).noWrite,true);
});
test('K23 05: a partial source-family retraction invalidates an applied delta and preserves unaffected claims',()=>{
 let s=seed();
 s=core.addEvidence(s,{claimId:'weather',statement:claim,sourceId:'other',sourceType:'document',sourceBody:'second independent doc',observedAt:T0},P,S).state;
 s=core.precommitClaimForecast(s,{forecastId:'f1',claimId:'weather',committedAt:T0,resolveAfter:T1},P,S).state;
 s=core.reconcileClaimOutcome(s,{forecastId:'f1',claimId:'weather',observed:'NO',observedAt:T2,receivedAt:T2,sourceId:'later_doc',sourceBody:otext},P,S).state;
 const d=proposal(s),a=apply(s,d);
 const revoked=core.retractSourceFamily(a.state,{sourceFingerprint:fingerprint(ftext)},P,S);
 assert.equal(revoked.state.claims.weather.supports.length,1);
 assert.equal(revoked.state.cognitiveDeltas[0].status,'REVERTED');
 assert.throws(()=>proposal(revoked.state),/DELTA_BASIS_WITHDRAWN|DELTA_FORECAST_ALREADY_USED/);
});
test('K23 06: memory-dependent revision is withdrawn on explicit forget without orphan state',()=>{
 let s=core.initialState(P,S);
 s=core.recordMemory(s,{id:'private',text:'ricordo revocabile'},P,S).state;
 s=core.addEvidence(s,{claimId:'weather',statement:claim,sourceId:'private',sourceType:'memory',observedAt:T0},P,S).state;
 s=core.precommitClaimForecast(s,{forecastId:'f1',claimId:'weather',committedAt:T0,resolveAfter:T1},P,S).state;
 s=core.reconcileClaimOutcome(s,{forecastId:'f1',claimId:'weather',observed:'NO',observedAt:T2,receivedAt:T2,sourceId:'later_doc',sourceBody:otext},P,S).state;
 const d=proposal(s),a=apply(s,d);
 const forgotten=core.forgetMemory(a.state,'private',P,S);
 assert.equal(forgotten.state.claims.weather,undefined);
 assert.equal(forgotten.state.cognitiveDeltas[0].status,'REVERTED');
 assert.equal(forgotten.physical_backup_erasure,'NOT_ATTESTED');
});
test('K23 07: forged or stale delta cannot be applied and is never persisted',()=>{
 const s=ready(),d=proposal(s);
 const forged={...d,next:'REPORTED_ALIGNMENT_NOT_TRUTH'};
 assert.throws(()=>apply(s,forged),/DELTA_PROPOSAL_MISMATCH/);
 const mutated=core.addEvidence(s,{claimId:'other',statement:'Unrelated',sourceId:'new',sourceType:'document',sourceBody:'new unrelated evidence'},P,S).state;
 assert.throws(()=>apply(mutated,d),/DELTA_PROPOSAL_MISMATCH/);
 assert.equal(mutated.cognitiveDeltas,undefined);
});
test('K23 08: duplicate apply, cross scope and missing/outstanding outcome fail closed',()=>{
 const s=ready(),d=proposal(s),a=apply(s,d);
 assert.throws(()=>apply(a.state,d),/DELTA_FORECAST_ALREADY_USED/);
 assert.throws(()=>proposal(s,'another','lesson'),/scope mismatch/);
 assert.throws(()=>apply(s,d,'another','lesson'),/scope mismatch/);
 const pending=core.precommitClaimForecast(seed(),{forecastId:'f1',claimId:'weather',committedAt:T0,resolveAfter:T1},P,S).state;
 assert.throws(()=>proposal(pending),/DELTA_OUTCOME_NOT_RECONCILED/);
});
test('K23 09: source-body SHA and outcome receipt tampering do not make a new delta',()=>{
 const s=ready(),forged=structuredClone(s);
 forged.forecasts[0].outcome.sourceFingerprint='0'.repeat(64);
 assert.throws(()=>proposal(forged),/forecast outcome receipt invalid/);
 const forged2=structuredClone(s);
 forged2.forecasts[0].predicted='NO';
 assert.throws(()=>proposal(forged2),/forecast commit seal invalid/);
});
test('K23 10: agreement and uncertainty produce three distinct cautious local representations',()=>{
 const agreement=ready({observed:'YES'}),a=proposal(agreement);
 assert.equal(a.next,'REPORTED_ALIGNMENT_NOT_TRUTH');
 let s=seed();
 s=core.addEvidence(s,{claimId:'weather',statement:claim,sourceId:'contra',sourceType:'document',sourceBody:'opposite source',relation:'CONTRADICT',observedAt:T0},P,S).state;
 s=core.precommitClaimForecast(s,{forecastId:'f1',claimId:'weather',committedAt:T0,resolveAfter:T1},P,S).state;
 s=core.reconcileClaimOutcome(s,{forecastId:'f1',claimId:'weather',observed:'NO',observedAt:T2,receivedAt:T2,sourceId:'later_doc',sourceBody:otext},P,S).state;
 assert.equal(proposal(s).next,'AWAIT_BETTER_EVIDENCE');
});
test('K23 11: validation detects forged APPLIED delta and undo cannot erase evidence history',()=>{
 const s=ready(),d=proposal(s),a=apply(s,d),tampered=structuredClone(a.state);
 tampered.cognitiveDeltas[0].next='REPORTED_ALIGNMENT_NOT_TRUTH';
 assert.throws(()=>core.validateState(tampered,P,S),/cognitive delta/i);
 assert.throws(()=>undo(a.state,'does-not-exist'),/DELTA_NOT_FOUND/);
 assert.equal(s.forecasts[0].status,'RECONCILED');
});
test('K23 12: a new claim-specific evidence mutation invalidates stale active revision',()=>{
 const s=ready(),d=proposal(s),a=apply(s,d);
 const changed=core.addEvidence(a.state,{claimId:'weather',statement:claim,sourceId:'new_contra',sourceType:'document',relation:'CONTRADICT',sourceBody:'a distinct contradicting attribution',observedAt:T2},P,S).state;
 assert.equal(changed.cognitiveDeltas[0].status,'REVERTED');
 assert.equal(changed.claims.weather.status,'CONTESTED');
});
test('K23 13: no cognitiveTurn policy change or new Gold is implied by a stored local review',async()=>{
 const s=ready(),d=proposal(s),a=apply(s,d);
 const turn=await core.cognitiveTurn({text:'Verifica la previsione',state:a.state,principal:P,session:S,now:T2});
 assert.equal(turn.result.world.phenomenology,'UNKNOWN');
 assert.equal(turn.result.evidence.verified_external,0);
 assert.equal(turn.result.native_chat_actor,'NOT_ATTESTED');
 assert.equal(turn.result.external_benefit,'NOT_MEASURED');
});

test('K23 14: withdrawn source before first proposal cannot become a new cognitive revision',()=>{
 const s=ready();
 const withdrawn=core.retractSourceFamily(s,{sourceFingerprint:fingerprint(ftext)},P,S).state;
 assert.throws(()=>proposal(withdrawn),/DELTA_BASIS_WITHDRAWN/);
 assert.equal(withdrawn.cognitiveDeltas,undefined);
});
test('K23 15: tampering only with delta self-seal is detected independently of semantic status',()=>{
 const s=ready(),d=proposal(s),a=apply(s,d),forged=structuredClone(a.state);
 forged.cognitiveDeltas[0].deltaSha256='0'.repeat(64);
 assert.throws(()=>core.validateState(forged,P,S),/cognitive delta provenance or seal invalid/);
});
test('K23 16: repeated forecast for same claim cannot supersede an active pending revision',()=>{
 const s=ready(),d=proposal(s),a=apply(s,d);
 let second=core.precommitClaimForecast(a.state,{forecastId:'f2',claimId:'weather',committedAt:T2,resolveAfter:'2026-11-30T10:00:00.000Z'},P,S).state;
 second=core.reconcileClaimOutcome(second,{forecastId:'f2',claimId:'weather',observed:'NO',observedAt:'2026-11-30T11:00:00.000Z',receivedAt:'2026-11-30T11:00:00.000Z',sourceId:'new_outcome',sourceBody:'second local fixture'},P,S).state;
 assert.throws(()=>core.deriveCognitiveDelta(second,{forecastId:'f2'},P,S),/DELTA_ACTIVE_CLAIM_EXISTS/);
 assert.equal(second.cognitiveDeltas[0].status,'APPLIED');
});

test('K23 17: withdrawing only the reported outcome source reverts its active delta',()=>{
 const s=ready(),d=proposal(s),applied=apply(s,d);
 const revoked=core.retractSourceFamily(applied.state,{sourceFingerprint:fingerprint(otext)},P,S);
 assert.equal(revoked.state.claims.weather.supports.length,1);
 assert.equal(revoked.affectedClaims.length,0);
 assert.equal(revoked.state.cognitiveDeltas[0].status,'REVERTED');
 assert.equal(revoked.state.cognitiveDeltas[0].revertedSeq,applied.state.seq+1);
 assert.throws(()=>proposal(revoked.state),/DELTA_FORECAST_ALREADY_USED|DELTA_BASIS_WITHDRAWN/);
});

test('K23 18: active cognitive revision is observable and logical undo restores original view',()=>{
 const s=ready(),before=core.cognitiveRevisionView(s,{claimId:'weather'},P,S);
 assert.equal(before.working_status,'UNREVIEWED');
 assert.equal(before.external_truth,'NOT_ATTESTED');
 const d=proposal(s),a=apply(s,d);
 const active=core.cognitiveRevisionView(a.state,{claimId:'weather'},P,S);
 assert.equal(active.working_status,'RECHECK_REPORTED_DISAGREEMENT');
 assert.equal(active.deltaSha256,d.deltaSha256);
 assert.equal(active.decision_effect,'CONDITIONAL_K2_4_CORE_CONSUMER');
 const reverted=undo(a.state,d.id);
 const after=core.cognitiveRevisionView(reverted.state,{claimId:'weather'},P,S);
 assert.equal(after.working_status,'UNREVIEWED');
 assert.equal(after.deltaSha256,null);
 assert.deepEqual(reverted.state.claims,s.claims);
 assert.deepEqual(reverted.state.calibration,s.calibration);
});

test('K23 19: same-state cognitive integration is unchanged before K2.4 consumer connects delta',()=>{
 const s=ready(),d=proposal(s),a=apply(s,d);
 const intent=core.understandIntent('Verifica la previsione con le fonti');
 const options={intent,psyche:s.psyche,now:T2};
 const control=core.integrateCognitiveFrame({...options,state:s});
 const treated=core.integrateCognitiveFrame({...options,state:a.state});
 assert.deepEqual(treated,control);
 assert.equal(core.cognitiveRevisionView(a.state,{claimId:'weather'},P,S).working_status,
  'RECHECK_REPORTED_DISAGREEMENT');
});
