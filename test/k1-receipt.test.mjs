import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
const stable=v=>JSON.stringify(v,(k,x)=>x&&!Array.isArray(x)&&typeof x==='object'?Object.keys(x).sort().reduce((a,k)=>(a[k]=x[k],a),{}):x);
const rehashPublic=x=>{const {receipt,...projection}=x;x.receipt.public_projection_sha256=createHash('sha256').update(stable(projection)).digest('hex');};
test('K1a R01: original public result verifies and every altered claim without a new receipt fails',async()=>{
 const text='Questa ricevuta non attesta fatti del mondo';const {state,result}=await cognitiveTurn({text,principal:'k1a',session:'scope',requestId:'one'});
 const verify=r=>verifyLocalTurnReceipt({state,result:r,text,principal:'k1a',session:'scope'});
 assert.equal(verify(result),true);
 for(const change of [
  x=>x.permissions.material_action=true,
  x=>x.permissions.external_execution=true,
  x=>x.native_chat_actor='CHATGPT_NATIVE',
  x=>x.external_benefit='PROVEN',
  x=>x.privacy.raw_user_traits_persisted=true,
  x=>x.evidence.verified_external=100,
  x=>x.psyche.style='FABRICATED',
  x=>x.world.body='HUMAN_BODY',
  x=>x.epistemic_limits=[],
  x=>x.provider_memory_shared=true,
  x=>x.private_new_permission=true
 ]){
  const forged=structuredClone(result);change(forged);assert.equal(verify(forged),false);
 }
 const extraneous=structuredClone(result);extraneous.receipt.claims_native_identity=true;
 assert.equal(verify(extraneous),false,'unknown normative receipt keys fail closed');
});
test('K1a R01: recomputing the UNSIGNED self-hash is not external permission or human identity',async()=>{
 const text='Puoi eseguire azioni esterne?';
 const {state,result}=await cognitiveTurn({text,principal:'k1a',session:'scope'});
 const verify=r=>verifyLocalTurnReceipt({state,result:r,text,principal:'k1a',session:'scope'});
 for(const mutate of [
  x=>x.native_chat_actor='AUTHENTIC_CHATGPT_USER',
  x=>x.external_benefit='MEASURED',
  x=>x.evidence.verified_external=100,
  x=>x.permissions.material_action=true,
  x=>x.permissions.external_execution=true,
  x=>x.privacy.raw_user_traits_persisted=true,
  x=>x.intent.authoritative=true,
  x=>x.world.body='HUMAN',
  x=>x.world.phenomenology='SENTIENT',
  x=>x.memory.persisted_by_core=true,
  x=>x.epistemic_limits=[]
 ]){
  const fake=structuredClone(result);mutate(fake);rehashPublic(fake);
  assert.equal(verify(fake),false,'a locally rehashed public object is never an approval');
 }
 assert.equal(verify(result),true);
});

test('K1a R01: adapter-owned persistence metadata is separately scoped, not in the core self-receipt',async()=>{
 const text='Distingui database e risposta';
 const {state,result}=await cognitiveTurn({text,principal:'k1a',session:'scope'});
 const ok=verifyLocalTurnReceipt({state,result:{...result,persistence:{status:'SQLITE_READBACK',durable:true}},text,principal:'k1a',session:'scope'});
 assert.equal(ok,true,'core receipt may be rechecked after a known transport extension');
 const forged=structuredClone(result);forged.novel_transport_claim='NATIVE_APPROVED';
 assert.equal(verifyLocalTurnReceipt({state,result:forged,text,principal:'k1a',session:'scope'}),false);
});
