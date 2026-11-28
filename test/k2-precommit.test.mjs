import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {initialState,addEvidence,validateState,precommitClaimForecast,reconcileClaimOutcome,retractSourceFamily as __retractSourceFamily,recordMemory,forgetMemory} from '../src/core.mjs';
import {StateVault} from '../src/store.mjs';
const P='student',S='lesson';
const T0='2026-11-28T10:00:00.000Z',T1='2026-11-29T10:00:00.000Z',T2='2026-11-29T11:00:00.000Z';
const sha=x=>createHash('sha256').update(x).digest('hex');
function seeded(principal=P,session=S){
 let s=initialState(principal,session);
 s=addEvidence(s,{claimId:'weather',statement:'Domani piovera',sourceId:'forecast_doc',sourceType:'document',sourceBody:'Bolletino attribuito che prevede pioggia',observedAt:T0},principal,session).state;
 return s;
}
const seal=(s,id='f1',claimId='weather',principal=P,session=S)=>
 precommitClaimForecast(s,{forecastId:id,claimId,committedAt:T0,resolveAfter:T1},principal,session);
const observe=(s,id='f1',extra={},principal=P,session=S)=>
 reconcileClaimOutcome(s,{forecastId:id,claimId:'weather',observed:'NO',observedAt:T2,receivedAt:T2,sourceId:'outcome_1',sourceBody:'Local fixture: il risultato riportato e NO',...extra},principal,session);
test('K22 RED 01: existing core owns a precommit and an outcome consumer',()=>{
 assert.equal(typeof precommitClaimForecast,'function');
 assert.equal(typeof reconcileClaimOutcome,'function');
});
test('K22 02: forecast is committed before outcome and derived from evidence, not caller verdict',()=>{
 const original=seeded(),z=seal(original);
 assert.equal(z.forecast.predicted,'YES');
 assert.equal(z.forecast.status,'PENDING');
 assert.match(z.forecast.commitSha256,/^[a-f0-9]{64}$/);
 assert.equal(z.forecast.commitSeq,original.seq+1);
 assert.equal(z.state.seq,original.seq+1);
 assert.equal(z.forecast.scope,'student:lesson');
 assert.equal(z.forecast.claimSha256,sha('Domani piovera'));
 assert.equal(z.forecast.basisFamilies.length,1);
 assert.deepEqual(z.state.claims,original.claims);
 assert.equal(z.state.calibration.total,0);
 assert.equal(z.world_truth,'NOT_ATTESTED');
});
test('K22 03: later contradictory local fixture records discrepancy but cannot rewrite forecast or claim',()=>{
 const a=seal(seeded()),sealed=structuredClone(a.forecast);
 const r=observe(a.state);
 assert.equal(r.status,'DISAGREES_AS_REPORTED');
 assert.equal(r.outcome.schema,'ikant-edu-forecast-outcome/1');
 assert.equal(r.outcome.evidence_class,'CALLER_FIXTURE_NOT_WORLD_VERIFIED');
 assert.equal(r.outcome.external_truth,false);
 assert.equal(r.forecast.commitSha256,sealed.commitSha256);
 assert.equal(r.forecast.predicted,sealed.predicted);
 assert.deepEqual(r.forecast.basisFamilies,sealed.basisFamilies);
 assert.equal(r.forecast.commitSeq,sealed.commitSeq);
 assert.equal(r.state.claims.weather.status,'SUPPORTED_SOURCE_ATTRIBUTED');
 assert.equal(r.state.calibration.total,0);
 assert.equal(r.state.seq,a.state.seq+1);
 assert.equal(r.world_truth,'NOT_ATTESTED');
});
test('K22 04: post-hoc, pre-maturity and backdated observation are rejected before write',()=>{
 const a=seal(seeded()).state;
 assert.throws(()=>observe(a,'f1',{observedAt:T0}),/FORECAST_OUTCOME_BEFORE_RESOLVE/);
 assert.throws(()=>observe(a,'f1',{receivedAt:T0}),/FORECAST_RECEIVED_BEFORE_OBSERVED/);
 assert.throws(()=>seal(a,'f2','weather'),/FORECAST_NON_MONOTONIC_COMMIT_CLOCK/);
});
test('K22 05: forged forecast and outcome hashes cannot pass native state validation',()=>{
 const s=seal(seeded()).state;
 const forged=structuredClone(s);forged.forecasts[0].predicted='NO';
 assert.throws(()=>validateState(forged,P,S),/forecast.*(digest|seal|commit)/i);
 const observed=observe(s).state;const fake=structuredClone(observed);fake.forecasts[0].outcome.observed='YES';
 assert.throws(()=>validateState(fake,P,S),/forecast.*(receipt|outcome|digest)/i);
});
test('K22 06: cross claim, duplicate forecast and repeated outcome are fail-closed',()=>{
 const a=seal(seeded()).state;
 assert.throws(()=>seal(a),/FORECAST_ID_REUSED/);
 assert.throws(()=>observe(a,'f1',{claimId:'other'}),/FORECAST_CLAIM_MISMATCH/);
 const b=observe(a).state;
 assert.throws(()=>observe(b,'f1',{sourceId:'outcome_2'}),/FORECAST_ALREADY_RECONCILED/);
 assert.equal(b.forecasts.length,1);
});
test('K22 07: no circular self-observation or revoked source family is usable as truth',()=>{
 const base=seeded(),commit=seal(base).state;
 assert.throws(()=>observe(commit,'f1',{sourceId:'forecast_doc',sourceBody:'Bolletino attribuito che prevede pioggia'}),/FORECAST_CIRCULAR_OUTCOME_SOURCE/);
 const r=observe(commit);
 assert.equal(r.outcome.external_truth,false);
 assert.equal(r.state.forecasts[0].outcome.sourceFingerprint,sha('Local fixture: il risultato riportato e NO'));
});
test('K22 08: other principal cannot access, replay or reconcile another scoped forecast',()=>{
 const a=seal(seeded()).state;
 assert.throws(()=>observe(a,'f1',{},'other','lesson'),/scope mismatch/);
 const other=seeded('other','lesson');
 assert.throws(()=>observe(other,'f1',{},'other','lesson'),/FORECAST_NOT_FOUND/);
});
test('K22 09: StateVault is the sole writer; rejected outcome cannot advance sequence',async()=>{
 const vault=new StateVault({dbPath:':memory:'});
 await vault.transact(P,S,s=>addEvidence(s,{claimId:'weather',statement:'Domani piovera',sourceId:'forecast_doc',sourceType:'document',sourceBody:'Bolletino attribuito che prevede pioggia',observedAt:T0},P,S),{durable:true,eventType:'EVIDENCE'});
 await vault.transact(P,S,s=>seal(s),{durable:true,eventType:'FORECAST_PRECOMMIT'});
 const before=vault.load(P,S);
 await assert.rejects(()=>vault.transact(P,S,s=>observe(s,'f1',{observedAt:T0}),{durable:true,eventType:'OUTCOME_FIXTURE'}),/FORECAST_OUTCOME_BEFORE_RESOLVE/);
 assert.equal(vault.load(P,S).seq,before.seq);
 const r=await vault.transact(P,S,s=>observe(s),{durable:true,eventType:'OUTCOME_FIXTURE'});
 assert.equal(r.persistence.status,'SQLITE_READBACK');
 assert.equal(vault.load(P,S).forecasts[0].outcome.recordSeq,before.seq+1);
 assert.equal(vault.load('another','lesson').forecasts,undefined);
 vault.db.close();
});
test('K22 10: independent claim forecast and unresolved status stay separate',()=>{
 let s=seeded();
 s=addEvidence(s,{claimId:'risk',statement:'Il rischio aumentera',sourceId:'contrary',sourceType:'document',relation:'CONTRADICT',sourceBody:'Una fonte segnala rischio assente',observedAt:T0},P,S).state;
 const yes=seal(s,'f1').state;
 const no=seal(yes,'f2','risk');
 assert.equal(no.forecast.predicted,'NO');
 assert.equal(no.state.forecasts[0].predicted,'YES');
 assert.equal(no.state.forecasts[1].predicted,'NO');
 assert.throws(()=>observe(no.state,'f2',{claimId:'weather'}),/FORECAST_CLAIM_MISMATCH/);
});
test('K22 11: no future label can be smuggled into empty or stale source state',()=>{
 assert.throws(()=>seal(initialState(P,S)),/FORECAST_CLAIM_NOT_FOUND/);
 let s=initialState(P,S);
 s=addEvidence(s,{claimId:'weather',statement:'Domani piovera',sourceId:'stale',sourceType:'live',observedAt:'2026-01-01T00:00:00Z'},P,S).state;
 assert.throws(()=>seal(s),/FORECAST_NO_CURRENT_ATTRIBUTED_BASIS/);
});
test('K22 12: rollback and source withdrawal block future reconciliation, no fake world verdict',()=>{
 const src=seeded(),f=seal(src),fingerprint=sha('Bolletino attribuito che prevede pioggia');
 const revoked= __retractSourceFamily(f.state,{sourceFingerprint:fingerprint},P,S).state;
 assert.throws(()=>observe(revoked),/FORECAST_BASIS_WITHDRAWN/);
 assert.equal(f.state.forecasts[0].outcome,null);
 assert.equal(f.state.forecasts[0].status,'PENDING');
});

test('K22 13: fixture body hash mismatch or external-issuer spoof is rejected',()=>{
 const s=seal(seeded()).state;
 assert.throws(()=>observe(s,'f1',{sourceFingerprint:sha('another source body')}),/FORECAST_OUTCOME_SOURCE_DIGEST_MISMATCH/);
 assert.throws(()=>observe(s,'f1',{sourceType:'external-issuer'}),/FORECAST_SOURCE_TYPE_INVALID/);
 assert.equal(s.forecasts[0].outcome,null);
});
test('K22 14: revoked prior basis cannot be substituted by a surviving unrelated sibling',()=>{
 let s=seeded();
 s=addEvidence(s,{claimId:'weather',statement:'Domani piovera',sourceId:'independent_doc',sourceType:'document',sourceBody:'Un altro dato attribuito distinto',observedAt:T0},P,S).state;
 const forecast=seal(s).state;
 const revoked=__retractSourceFamily(forecast,{sourceFingerprint:sha('Bolletino attribuito che prevede pioggia')},P,S).state;
 assert.equal(revoked.claims.weather.supports.length,1);
 assert.throws(()=>observe(revoked),/FORECAST_BASIS_WITHDRAWN/);
});
test('K22 15: no fixture may self-promote world truth even with a rehashed digest',()=>{
 const s=observe(seal(seeded()).state).state;
 const bad=structuredClone(s);bad.forecasts[0].outcome.external_truth=true;
 assert.throws(()=>validateState(bad,P,S),/forecast outcome receipt invalid/);
});
test('K22 16: contested claim predicts UNDETERMINED and stays unresolved by reported outcome',()=>{
 let s=seeded();
 s=addEvidence(s,{claimId:'weather',statement:'Domani piovera',sourceId:'opponent',sourceType:'document',sourceBody:'Bolletino attribuito senza pioggia',relation:'CONTRADICT',observedAt:T0},P,S).state;
 const f=seal(s);
 assert.equal(f.forecast.predicted,'UNDETERMINED');
 const z=observe(f.state);
 assert.equal(z.status,'UNRESOLVED_AS_REPORTED');
 assert.equal(z.state.claims.weather.status,'CONTESTED');
 assert.equal(z.state.calibration.total,0);
});

test('K22 17: withdrawal of any memory-dependent family invalidates a two-source seal',()=>{
 let s=initialState(P,S);
 s=recordMemory(s,{id:'private',text:'Valutazione temporanea proveniente dalla memoria'},P,S).state;
 s=addEvidence(s,{claimId:'weather',statement:'Domani piovera',sourceId:'private',sourceType:'memory',observedAt:T0},P,S).state;
 s=addEvidence(s,{claimId:'weather',statement:'Domani piovera',sourceId:'retained',sourceType:'document',sourceBody:'Una seconda fonte distinta',observedAt:T0},P,S).state;
 const before=seal(s).state;
 assert.equal(before.forecasts[0].basisFamilies.length,2);
 const forgotten=forgetMemory(before,'private',P,S).state;
 assert.equal(forgotten.claims.weather.supports.length,1);
 assert.throws(()=>observe(forgotten),/FORECAST_BASIS_WITHDRAWN/);
 assert.equal(before.forecasts[0].outcome,null);
});
