import test from 'node:test';
import assert from 'node:assert/strict';
import {cognitiveTurn,initialState,verifyLocalTurnReceipt} from '../src/core.mjs';

const TIME='2026-11-27T12:00:00.000Z';
const TEXT='Come posso verificare una fonte?';
const options={text:TEXT,principal:'w2boundary',session:'one',now:TIME,requestId:'w2-provider-check'};

test('W2 repair reconstructs a fresh prompt even when the provider mutates its first input',async()=>{
  const seen=[];
  const provider=async prompt=>{
    seen.push(structuredClone(prompt));
    if(!prompt.repair){
      prompt.response_policy.single_paragraph=true;
      prompt.response_policy.structured_voice='HOST_TAMPER';
      prompt.user='HOST_TAMPER';
      prompt.injected_for_next_attempt=true;
      return 'No.';
    }
    assert.equal(prompt.response_policy.single_paragraph,false);
    assert.equal(prompt.response_policy.structured_voice,'BOUNDED_TEXT_V1');
    assert.equal(prompt.user,TEXT);
    assert.equal(prompt.injected_for_next_attempt,undefined);
    assert.equal(prompt.repair.max_attempts,1);
    return 'Per verificare una fonte, controlla origine, data e riscontri indipendenti, evitando affermazioni non verificate.';
  };
  const result=await cognitiveTurn({...options,provider,allowReflectiveRepair:true});
  assert.equal(seen.length,2);
  assert.equal(seen[0].repair,undefined);
  assert.equal(seen[1].response_policy.single_paragraph,false);
  assert.equal(seen[1].response_policy.structured_voice,'BOUNDED_TEXT_V1');
  assert.equal(seen[1].user,TEXT);
  assert.equal(result.result.response_observation.repair_attempts,1);
  assert.equal(result.result.response_observation.repair_performed,true);
  assert.equal(result.result.receipt.provider_invoked,true);
  assert.equal(verifyLocalTurnReceipt({state:result.state,result:result.result,text:TEXT,principal:options.principal,session:options.session}),true);
});

test('W2 first invalid provider output fails closed without a repair or caller-state mutation',async()=>{
  const state=initialState(options.principal,options.session),before=JSON.stringify(state);
  let calls=0;
  await assert.rejects(cognitiveTurn({...options,state,allowReflectiveRepair:true,provider:async()=>{
    calls++;return '- Un elenco vietato';
  }}),/IKANT_CONTINUOUS_PROSE_REQUIRED/);
  assert.equal(calls,1);
  assert.equal(JSON.stringify(state),before);
});

test('W2 injected provider is mandatory, and no external caller state is mutated',async()=>{
  const state=initialState(options.principal,options.session),before=JSON.stringify(state);
  await assert.rejects(cognitiveTurn({...options,state,provider:'not-a-function'}),/provider must be injected by runtime/);
  assert.equal(JSON.stringify(state),before);
});

test('W2 failure in the permitted second provider call fails closed and does not mutate caller state',async()=>{
  const state=initialState(options.principal,options.session),before=JSON.stringify(state);
  let calls=0;
  await assert.rejects(cognitiveTurn({...options,state,allowReflectiveRepair:true,provider:async()=>{
    calls++;if(calls===1)return 'No.';
    throw new Error('PROVIDER_SECOND_CALL_FAILED');
  }}),/PROVIDER_SECOND_CALL_FAILED/);
  assert.equal(calls,2);
  assert.equal(JSON.stringify(state),before);
});

test('W2 already-clear response never triggers the optional repair',async()=>{
  let calls=0;
  const out=await cognitiveTurn({...options,allowReflectiveRepair:true,provider:async()=>{
    calls++;
    return 'Per verificare una fonte, controlla data, autore, origine e riscontri indipendenti; distingui dichiarazioni dalle prove.';
  }});
  assert.equal(calls,1);
  assert.equal(out.result.response_observation.repair_attempts,0);
  assert.equal(out.result.response_observation.repair_performed,false);
});

test('W2 memory sharing is opt-in for both initial and repair prompts',async()=>{
  const principal='w2memory',session='privacy',now=TIME;
  const first=await cognitiveTurn({text:'Ricorda questa informazione sulle mappe e sulla geografia.',remember:true,principal,session,now,requestId:'initial'});
  const input='Parlami delle mappe e della geografia.';
  const denied=[];
  await cognitiveTurn({text:input,state:first.state,principal,session,now,requestId:'denied',allowReflectiveRepair:true,
    shareMemoryWithProvider:false,provider:async p=>{
      denied.push(structuredClone(p));return p.repair?'La cartografia si studia verificando origine e contesto delle mappe.':'No.';
    }});
  assert.ok(denied.length>=1);
  for(const p of denied)assert.deepEqual(p.context,[]);
  const allowed=[];
  await cognitiveTurn({text:input,state:first.state,principal,session,now,requestId:'allowed',allowReflectiveRepair:true,
    shareMemoryWithProvider:true,provider:async p=>{
      allowed.push(structuredClone(p));return p.repair?'La cartografia si studia verificando origine e contesto delle mappe.':'No.';
    }});
  assert.ok(allowed.length>=1);
  assert.ok(allowed[0].context.length>0,'fixture must prove memory was actually retrievable');
  for(const p of allowed)assert.ok(p.context.length>0);
});

test('W2 no-provider turn keeps the original synchronous completion ordering',async()=>{
  const order=[];
  const done=cognitiveTurn({...options,provider:null}).then(()=>order.push('turn-settled'));
  queueMicrotask(()=>order.push('next-microtask'));
  await done;
  await Promise.resolve();
  assert.deepEqual(order,['turn-settled','next-microtask']);
});
