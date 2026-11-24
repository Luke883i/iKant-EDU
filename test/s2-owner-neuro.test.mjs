import test from 'node:test';
import assert from 'node:assert/strict';
import {StateVault} from '../src/store.mjs';
import {cognitiveTurn,evaluateCentralCoherence,evaluateCausalLesion,understandIntent,
 initialState,verifyLocalTurnReceipt,validateCentralCoherence} from '../src/core.mjs';
import {performance} from 'node:perf_hooks';

const t=(text,opts={})=>cognitiveTurn({text,...opts});
const baseText='Scegli una strategia per 12 mesi per il team e i clienti';

test('S2 runtime single-writer: serialized transactions, no phantom commit on error',async()=>{
 const v=new StateVault({dbPath:':memory:'});
 try {
  const jobs=Array.from({length:10},(_,i)=>v.transact('alpha','shared',async state=>{
   const x=await t(`Spiega opzione ${i}`,{state,principal:'alpha',session:'shared',requestId:`req-${i}`});
   if(i===5)throw Error('INJECTED_PRECOMMIT_FAILURE');
   return x;
  },{durable:true}));
  const outcomes=await Promise.allSettled(jobs);
  assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,9);
  assert.match(String(outcomes[5].reason),/INJECTED_PRECOMMIT_FAILURE/);
  const state=v.load('alpha','shared');
  assert.equal(state.seq,9);assert.equal(state.turns,9);
  assert.equal(v.audit('alpha','shared').events,9);
  assert.equal(v.load('beta','shared').seq,0);
  assert.equal(v.load('alpha','other').seq,0);
  await assert.rejects(()=>v.transact('alpha','shared',async()=>{throw Error('NO_WRITE');},{durable:true}),/NO_WRITE/);
  assert.equal(v.audit('alpha','shared').events,9);
  assert.equal(v.load('alpha','shared').seq,9);
 }finally{v.close()}
});

test('S2 runtime single-writer: MCP duplicate request id cannot create two commits',async()=>{
 const {createMcpRuntime}=await import('../src/server.mjs');
 const vault=new StateVault({dbPath:':memory:'});
 const m=createMcpRuntime({vault,principal:'same'});
 try{
  const results=await Promise.all([m.callTool('ikant_turn',{text:'ciao',requestId:'once'}),m.callTool('ikant_turn',{text:'ciao',requestId:'once'})]);
  assert.equal(results.filter(x=>x.status==='ALREADY_APPLIED').length,1);
  assert.equal(results.filter(x=>x.identity==='iKant').length,1);
  assert.equal(vault.load('same','default').seq,1);
  assert.equal(vault.audit('same','default').events,0); // no durable write without operator opt-in
 }finally{vault.close()}
});

test('S2 metacognitive monitor: caller score never becomes independently verified accuracy',async()=>{
 const a=await t('Spiega un concetto',{requestId:'m1'});
 const b=await t('Spiega un altro concetto',{state:a.state,feedback:{correct:false,turn:1,requestId:'m1'}});
 const c=b.result.central_coherence;
 assert.equal(validateCentralCoherence(c),true);
 assert.equal(c.metacognitive_monitor.caller_feedback_count,1);
 assert.equal(c.metacognitive_monitor.feedback_evidence_class,'CALLER_ATTRIBUTED_ONLY');
 assert.equal(c.metacognitive_monitor.world_accuracy_attested,false);
 assert.equal(b.result.evidence.verified_external,0);
 assert.equal(verifyLocalTurnReceipt({state:b.state,result:b.result,text:'Spiega un altro concetto'}),true);
 const forged=structuredClone(b.result);
 forged.central_coherence.metacognitive_monitor.world_accuracy_attested=true;
 assert.equal(verifyLocalTurnReceipt({state:b.state,result:forged,text:'Spiega un altro concetto'}),false);
});

test('S2 causal diagnostic budget: no state mutation; at most eight selected lesions',()=>{
 const state=initialState();const before=JSON.stringify(state);
 const intent=understandIntent(baseText),input={state,intent,psyche:state.psyche,now:'2026-11-25T00:00:00Z'};
 const actual=evaluateCausalLesion(input);
 const c=evaluateCentralCoherence(input,actual);
 assert.equal(c.bounded_computation.max_lesion_evaluations,8);
 assert.equal(c.bounded_computation.observed_lesion_evaluations,8);
 assert.equal(validateCentralCoherence(c),true);
 const pre=evaluateCausalLesion(input,{ablateFaculties:{planning:true}});
 const p=evaluateCentralCoherence(input,pre,{ablateFaculties:{planning:true}});
 assert.equal(p.bounded_computation.observed_lesion_evaluations,6);
 assert.equal(p.two_by_two_social_planning.status,'NOT_TESTED_PREABLATED');
 assert.equal(JSON.stringify(state),before);
 assert.equal(state.seq,0);
});

test('S2 performance profiling is observation, not consciousness or world evidence',()=>{
 const state=initialState(),intent=understandIntent(baseText),input={state,intent,psyche:state.psyche,now:'2026-11-25T00:00:00Z'};
 const actual=evaluateCausalLesion(input);
 for(let i=0;i<100;i++)evaluateCentralCoherence(input,actual);
 const timings=[];
 for(let i=0;i<250;i++){
  const begin=performance.now();evaluateCentralCoherence(input,actual);timings.push(performance.now()-begin);
 }
 timings.sort((a,b)=>a-b);const p95=timings[Math.floor(timings.length*.95)];
 assert.ok(Number.isFinite(p95));
 // Environment-dependent timing is logged, never used to manufacture an E2E benefit.
 console.log('S2_P95_SELECTED_DIAGNOSTIC_MS='+p95.toFixed(4));
 assert.equal(state.seq,0);
});
