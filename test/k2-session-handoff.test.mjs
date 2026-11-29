import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import * as core from '../src/core.mjs';

const hash=x=>createHash('sha256').update(x).digest('hex');
const ACK='CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY';
const T0='2026-11-28T10:00:00.000Z',T1='2026-11-29T10:00:00.000Z',T2='2026-11-29T11:00:00.000Z';
const claim='Domani piovera',source='Bolletino attribuito che prevede pioggia',outcome='Fixture locale: nessuna pioggia riportata';
const cmd=(action,data,requestId,session='lesson')=>({event:'k2_command',action,data,requestId,session,ack:ACK});
async function cycle(r,session='lesson'){
 const a=await r.command(cmd('ADD_EVIDENCE',{claimId:'weather',statement:claim,sourceId:'prior_doc',sourceType:'document',sourceBody:source,observedAt:T0},'add1',session));
 const b=await r.command(cmd('PRECOMMIT',{forecastId:'f1',claimId:'weather',committedAt:T0,resolveAfter:T1},'pre1',session));
 const c=await r.command(cmd('RECONCILE',{forecastId:'f1',claimId:'weather',observed:'NO',observedAt:T2,receivedAt:T2,sourceId:'later_doc',sourceBody:outcome},'rec1',session));
 const d=await r.command(cmd('APPLY_DELTA',{forecastId:'f1'},'apply1',session));
 return {a,b,c,d};
}
test('K2H 01: same existing StateVault accepts a full K2.1 -> K2.4 cycle, next turn consumes delta',async()=>{
 const r=createSessionChatRuntime();
 try{
  const {a,b,c,d}=await cycle(r);
  for(const x of [a,b,c,d]){
   assert.equal(x.status,'PASS_SCOPED');assert.equal(x.new_turn,false);
   assert.equal(x.answer,null);assert.equal(x.oneshell,null);
   assert.equal(x.external_truth,'NOT_ATTESTED');assert.equal(x.mcp_invoked,false);
  }
  assert.equal(b.projection.predicted,'YES');
  assert.equal(c.projection.status,'DISAGREES_AS_REPORTED');
  assert.equal(d.projection.status,'LOCAL_WORKING_REVISION_APPLIED');
  const s=r.vault.load('session-chat-local','lesson');
  const lesion=core.evaluateCognitiveDeltaAblation({state:s,intent:core.understandIntent(claim),psyche:s.psyche,now:T2});
  assert.equal(lesion.actual_mode,'VERIFY');assert.equal(lesion.lesion_mode,'ANSWER');
  const t=await r.turn({text:claim,requestId:'turn1',session:'lesson'});
  assert.equal(t.status,'PASS_SCOPED');assert.equal(t.oneshell.slots.A,t.answer);
  assert.equal(t.receipt.turn,1);assert.equal(t.native_chat_delivery,'NOT_ATTESTED');
  assert.equal(r.vault.load('session-chat-local','lesson').cognitiveDeltas[0].status,'APPLIED');
  const undo=await r.command(cmd('REVERT_DELTA',{deltaId:d.projection.delta_id},'undo1'));
  assert.equal(undo.status,'PASS_SCOPED');
  assert.equal(r.vault.load('session-chat-local','lesson').cognitiveDeltas[0].status,'REVERTED');
 }finally{r.close();}
});
test('K2H 02: retry never writes twice; reused ID different action is blocked',async()=>{
 const r=createSessionChatRuntime();
 try{
  const a=cmd('ADD_EVIDENCE',{claimId:'weather',statement:claim,sourceId:'prior_doc',sourceBody:source},'add1');
  assert.equal((await r.command(a)).status,'PASS_SCOPED');
  const seq=r.vault.load('session-chat-local','lesson').seq;
  assert.equal((await r.command(a)).status,'ALREADY_APPLIED');
  assert.equal(r.vault.load('session-chat-local','lesson').seq,seq);
  await assert.rejects(()=>r.command({...a,data:{...a.data,sourceId:'different'}}),/K2_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT/);
  assert.equal(r.vault.load('session-chat-local','lesson').seq,seq);
 }finally{r.close();}
});
test('K2H 03: forged fields, missing explicit request, circular outcome and cross-scope denied',async()=>{
 const r=createSessionChatRuntime();
 try{
  await assert.rejects(()=>r.command({...cmd('ADD_EVIDENCE',{claimId:'a'},'u'),ack:'YES'}),/K2_COMMAND_ACK_REQUIRED/);
  await assert.rejects(()=>r.command({...cmd('ADD_EVIDENCE',{claimId:'a'},'u'),extra:true}),/K2_COMMAND_INVALID/);
  await assert.rejects(()=>r.command(cmd('ADD_EVIDENCE',{claimId:'a',statement:'A',sourceId:'s',sourceBody:'x',unknown:true},'u')), /K2_COMMAND_INVALID/);
  await cycle(r);
  const seq=r.vault.load('session-chat-local','lesson').seq;
  await assert.rejects(()=>r.command(cmd('RECONCILE',{forecastId:'f1',claimId:'weather',observed:'YES',observedAt:T2,receivedAt:T2,sourceId:'old',sourceBody:outcome},'rec2')),/FORECAST_ALREADY_RECONCILED/);
  assert.equal(r.vault.load('session-chat-local','lesson').seq,seq);
  await assert.rejects(()=>r.command(cmd('APPLY_DELTA',{forecastId:'f1'},'cross1','other')),/DELTA_OUTCOME_NOT_RECONCILED/);
  assert.equal(r.vault.load('session-chat-local','other').cognitiveDeltas,undefined);
 }finally{r.close();}
});
test('K2H 04: family withdrawal retires causal delta, tombstone blocks reinstatement',async()=>{
 const r=createSessionChatRuntime();
 try{
  await cycle(r);
  const removed=await r.command(cmd('REVOKE_FAMILY',{sourceFingerprint:hash(outcome)},'rev1'));
  assert.equal(removed.status,'PASS_SCOPED');
  const s=r.vault.load('session-chat-local','lesson');
  assert.equal(s.cognitiveDeltas[0].status,'REVERTED');
  assert.equal(core.evaluateCognitiveDeltaAblation({state:s,intent:core.understandIntent(claim),psyche:s.psyche,now:T2}).decision_changed,false);
  await assert.rejects(()=>r.command(cmd('ADD_EVIDENCE',{claimId:'new',statement:'Reintroduced',sourceId:'new',sourceBody:outcome},'add2')),/SOURCE_FAMILY_REVOKED/);
  const read=await r.command({event:'k2_command',action:'FAMILY_SUMMARY',data:{now:T2},session:'lesson',requestId:'summary'});
  assert.equal(read.new_turn,false);assert.equal(read.status,'PASS_SCOPED');
 }finally{r.close();}
});
