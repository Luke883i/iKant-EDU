import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as core from '../src/core.mjs';
const fingerprint=s=>createHash('sha256').update(s).digest('hex');
const norm=()=>core.initialState('student','lesson');
const add=(state,sourceId,sourceFingerprint,claimId='claimA',statement='La fonte dice A',extra={})=>
 core.addEvidence(state,{claimId,statement,sourceType:'document',sourceId,sourceFingerprint,...extra},'student','lesson').state;
const f1=fingerprint('same original document bytes'),f2=fingerprint('different independently supplied document');
test('K21 RED 01: exact core surface exists without a second writer/Gold',()=>{
 assert.equal(typeof core.retractSourceFamily,'function','K21_RETRACTION_CONSUMER_MISSING');
 assert.equal(typeof core.sourceFamilySummary,'function','K21_FAMILY_SUMMARY_CONSUMER_MISSING');
});
test('K21 02 SOURCE FAMILY: copied aliases count as one family without rewriting source IDs',async()=>{
 let s=add(norm(),'aliasA',f1);
 s=add(s,'aliasB',f1);
 assert.equal(s.claims.claimA.supports.length,2);
 assert.equal(s.claims.claimA.supports[0].sourceId,'aliasA');
 assert.equal(s.claims.claimA.supports[1].sourceId,'aliasB');
 assert.equal(new Set(s.claims.claimA.supports.map(x=>x.familyKey)).size,1);
 const total=core.sourceFamilySummary(s,{now:'2026-11-28T00:00:00.000Z'});
 assert.equal(total.source_alias_count,2);
 assert.equal(total.source_family_count,1);
 assert.equal(total.verified_external,0);
 const turn=await core.cognitiveTurn({text:'Valuta la documentazione',state:s,principal:'student',session:'lesson',now:'2026-11-28T00:00:00.000Z'});
 assert.equal(turn.result.evidence.source_distinct_total,1);
});
test('K21 03 FAMILY IDENTITY: rebinding same alias to different family is rejected across claims',()=>{
 let s=add(norm(),'same_id',f1);
 assert.throws(()=>add(s,'same_id',f2,'claimB','Altra affermazione'),/SOURCE_FAMILY_REBIND_FORBIDDEN/);
 assert.throws(()=>add(s,'bad', 'not-a-sha'),/invalid source fingerprint/i);
});
test('K21 04 selective retract: aliases gone from all dependent claims, unrelated sibling remains',()=>{
 let s=add(norm(),'a',f1);
 s=add(s,'b',f1);
 s=add(s,'c',f2,'claimA','La fonte dice A');
 s=add(s,'d',f1,'claimB','La fonte dice B');
 s=add(s,'e',f2,'claimC','La fonte dice C');
 const out=core.retractSourceFamily(s,{sourceFingerprint:f1},'student','lesson');
 assert.deepEqual(out.affectedClaims.sort(),['claimA','claimB']);
 assert.equal(out.state.claims.claimA.supports.length,1);
 assert.equal(out.state.claims.claimA.supports[0].sourceId,'c');
 assert.equal(out.state.claims.claimB,undefined);
 assert.equal(out.state.claims.claimC.supports.length,1);
 assert.ok(out.state.revokedSourceFingerprints.includes(f1));
 assert.equal(out.physical_backup_erasure,'NOT_ATTESTED');
 assert.throws(()=>add(out.state,'newAlias',f1),/SOURCE_FAMILY_REVOKED/);
 assert.equal(core.retractSourceFamily(out.state,{sourceFingerprint:f1},'student','lesson').status,'ALREADY_REVOKED');
});
test('K21 05 freshness: expired evidence cannot count; source-dependent decision needs recheck',async()=>{
 let s=add(norm(),'liveA',f1,'claimA','La fonte dice A',{sourceType:'live',observedAt:'2026-11-27T00:00:00.000Z',expiresAt:'2026-11-27T01:00:00.000Z'});
 const stale=core.assessFreshness(s,'2026-11-28T00:00:00.000Z');
 assert.equal(stale.length,1);
 assert.equal(stale[0].status,'EXPIRED_CALLER_ATTRIBUTED_SOURCE');
 assert.equal(core.sourceFamilySummary(s,{now:'2026-11-28T00:00:00.000Z'}).source_family_count,0);
 const turn=await core.cognitiveTurn({text:'Controlla questa affermazione',state:s,principal:'student',session:'lesson',now:'2026-11-28T00:00:00.000Z'});
 assert.ok(turn.result.integration.needs.includes('FRESH_SOURCE'));
 assert.equal(turn.result.evidence.source_distinct_total,0);
 assert.equal(turn.result.world.phenomenology,'UNKNOWN');
});
test('K21 06 fail closed: invalid clocks and forged families never promote a state',()=>{
 let s=add(norm(),'a',f1,'claimA','La fonte dice A',{observedAt:'2026-11-27T00:00:00Z'});
 assert.throws(()=>add(s,'b',f2,'claimB','La fonte dice B',{observedAt:'2026-11-28T00:00:00Z',expiresAt:'2026-11-27T00:00:00Z'}),/expiry before observation/i);
 const broken=structuredClone(s);broken.claims.claimA.supports[0].familyKey='sha256:'+f2;
 assert.throws(()=>core.validateState(broken,'student','lesson'),/family/i);
});
test('K21 07 scope and replay: revocation is scoped, has no provider, no signed truth and preserves backups disclaimer',()=>{
 let alice=add(norm(),'a',f1),bob=core.initialState('other','lesson');
 bob=core.addEvidence(bob,{claimId:'claimA',statement:'La fonte dice A',sourceId:'a',sourceType:'document',sourceFingerprint:f1},'other','lesson').state;
 const result=core.retractSourceFamily(alice,{sourceFingerprint:f1},'student','lesson');
 assert.equal(result.evidence_class,'CALLER_ATTRIBUTED_NOT_WORLD_VERIFIED');
 assert.equal(result.state.scope,'student:lesson');
 assert.equal(bob.claims.claimA.supports.length,1);
 assert.throws(()=>core.retractSourceFamily(bob,{sourceFingerprint:f1},'student','lesson'),/scope mismatch/);
});
test('K21 08 no forged external identity: same hash is not independent source verification',()=>{
 let s=add(norm(),'one',f1),t=core.sourceFamilySummary(s,{now:'2026-11-28T00:00:00.000Z'});
 assert.equal(t.verified_external,0);
 assert.equal(t.evidence_class,'CALLER_ATTRIBUTED_NOT_WORLD_VERIFIED');
 assert.equal(s.claims.claimA.supports[0].verified_external,false);
});

test('K21 09 StateVault single-writer transaction and failed mutation roll back atomically',async()=>{
 const {StateVault}=await import('../src/store.mjs');
 const vault=new StateVault();
 await vault.transact('student','lesson',s=>core.addEvidence(s,
 {claimId:'claimA',statement:'La fonte dice A',sourceId:'a',sourceType:'document',sourceFingerprint:f1},'student','lesson'),{eventType:'EVIDENCE'});
 const seq=vault.load('student','lesson').seq;
 await assert.rejects(()=>vault.transact('student','lesson',s=>core.addEvidence(s,
 {claimId:'claimB',statement:'La fonte dice B',sourceId:'a',sourceType:'document',sourceFingerprint:f2},'student','lesson'),{eventType:'EVIDENCE'}),/SOURCE_FAMILY_REBIND_FORBIDDEN/);
 assert.equal(vault.load('student','lesson').seq,seq);
 const out=await vault.transact('student','lesson',s=>core.retractSourceFamily(s,{sourceFingerprint:f1},'student','lesson'),{eventType:'REVOKE_SOURCE_FAMILY'});
 assert.equal(out.status,'SOURCE_FAMILY_REVOKED');
 assert.ok(vault.load('student','lesson').revokedSourceFingerprints.includes(f1));
 assert.equal((vault.load('other','lesson').revokedSourceFingerprints??[]).length,0);
});

test('K21 10 document bytes fingerprint: two aliases of the same normalized content share a family, mismatch rejected',()=>{
 const body='Same attributable document bytes';
 let s=core.addEvidence(norm(),{claimId:'claimA',statement:'La fonte dice A',sourceId:'mirrorA',sourceType:'document',sourceBody:body},'student','lesson').state;
 s=core.addEvidence(s,{claimId:'claimA',statement:'La fonte dice A',sourceId:'mirrorB',sourceType:'document',sourceBody:body},'student','lesson').state;
 const hashes=new Set(s.claims.claimA.supports.map(x=>x.sourceFingerprint));
 assert.deepEqual([...hashes],[fingerprint(body)]);
 assert.equal(core.sourceFamilySummary(s,{now:'2026-11-28T00:00:00.000Z'}).source_family_count,1);
 assert.throws(()=>core.addEvidence(s,{claimId:'claimB',statement:'Altro',sourceId:'mirrorC',sourceType:'document',
  sourceBody:body,sourceFingerprint:fingerprint('different content')},'student','lesson'),/SOURCE_FINGERPRINT_BODY_MISMATCH/);
 assert.ok(!JSON.stringify(s).includes(body)); // the raw supplied source bytes are not persisted
});

test('K21 11 contradictory family removal: selective withdrawal clears contest but not independent sibling',()=>{
 let s=add(norm(),'only_support',f2);
 s=add(s,'old_contradiction',f1,'claimA','La fonte dice A',{relation:'CONTRADICT'});
 assert.equal(s.claims.claimA.status,'CONTESTED');
 const z=core.retractSourceFamily(s,{sourceFingerprint:f1},'student','lesson');
 assert.equal(z.state.claims.claimA.status,'SUPPORTED_SOURCE_ATTRIBUTED');
 assert.equal(z.state.claims.claimA.contradictions.length,0);
 assert.deepEqual(z.state.claims.claimA.supports.map(x=>x.sourceId),['only_support']);
});

test('K21 12 revoked alias cannot be rebound to a different source family',()=>{
 let s=add(norm(),'historical_alias',f1);
 const r=core.retractSourceFamily(s,{sourceFingerprint:f1},'student','lesson');
 assert.ok(r.state.revokedSourceFingerprints.includes(f1));
 assert.throws(()=>add(r.state,'historical_alias',f2),/SOURCE_ALIAS_REVOKED/);
 assert.equal(r.state.claims.claimA,undefined);
});
