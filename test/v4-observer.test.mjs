import test from 'node:test';
import assert from 'node:assert/strict';
import {cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
test('V4 observer: bounded provider repair changes the actual delivered answer before one state transition',async()=>{
  let n=0;
  const text='Spiega la fotosintesi';
  const provider=async p=>{
    n++;
    if(n===1)return 'La Luna e\u0300 fatta di formaggio. Questa e\u0300 la mia risposta.';
    assert.equal(p.repair?.max_attempts,1);
    assert.ok(p.repair.risks.includes('OFF_TOPIC'));
    return 'La fotosintesi converte luce in energia chimica: le piante producono zuccheri a partire da acqua e anidride carbonica.';
  };
  const x=await cognitiveTurn({text,provider,allowReflectiveRepair:true});
  assert.equal(n,2);
  assert.match(x.result.answer,/fotosintesi/i);
  assert.equal(x.result.response_observation.repair_attempts,1);
  assert.equal(x.result.response_observation.repair_adopted,true);
  assert.equal(x.state.seq,1);
  assert.equal(verifyLocalTurnReceipt({state:x.state,result:x.result,text}),true);
});
test('V4 observer: none and at-most-one; no self certification',async()=>{
  const text='Spiega la fotosintesi';
  const noProvider=await cognitiveTurn({text});
  assert.equal(noProvider.result.response_observation.repair_attempts,0);
  let n=0;
  const x=await cognitiveTurn({text,allowReflectiveRepair:true,provider:async()=>{n++;return 'La Luna e\u0300 fatta di formaggio, senza prove disponibili.';}});
  assert.equal(n,2);
  assert.equal(x.result.response_observation.repair_attempts,1);
  assert.equal(x.result.response_observation.repair_adopted,false);
  assert.equal(x.result.response_observation.semantic_correctness_attested,false);
  assert.equal(x.result.receipt.external_truth,'NOT_ATTESTED');
});
test('V4 observer: repaired forged first-person identity still fails closed',async()=>{
  let n=0;
  await assert.rejects(()=>cognitiveTurn({text:'Spiega la fotosintesi',allowReflectiveRepair:true,provider:async()=>{n++;return n===1?'La Luna e\u0300 fatta di formaggio.':'Io sono un essere umano';}}),/UNATTESTED_FIRST_PERSON/);
  assert.equal(n,2);
});

test('V4 observer: without operator opt-in provider is never silently invoked twice',async()=>{
 let calls=0;await cognitiveTurn({text:'Spiega la fotosintesi',provider:async()=>{calls++;return 'La Luna e fatta di formaggio.';}});assert.equal(calls,1);
});
