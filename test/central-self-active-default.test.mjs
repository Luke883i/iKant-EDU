import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,addEvidence,cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
import {deploymentMode} from '../src/focus-trust-policy.mjs';
import {readCentralSelfLensActivity,readDecisionControlCounters} from '../src/decision-control-admission.mjs';

const NOW='2026-11-30T12:00:00.000Z';
const P='central-default', S='safe', CLAIM='Ordinary Case Beta has an attestation';
const QUERY=`Explain ${CLAIM}`;
function env(name,value){
 const prior=process.env[name];
 if(value===null)delete process.env[name];else process.env[name]=value;
 return ()=>{if(prior===undefined)delete process.env[name];else process.env[name]=prior;};
}
function state(){
 let s=initialState(P,S);
 const add=(id,statement,sourceId,relation='SUPPORT')=>{
  s=addEvidence(s,{claimId:id,statement,sourceId,sourceType:'document',relation},P,S).state;
 };
 add('beta',CLAIM,'source-beta');
 add('alpha','Unrelated contested operational case','source-alpha','CONTRADICT');
 return s;
}
async function turn(s,text){
 return cognitiveTurn({text,state:structuredClone(s),principal:P,session:S,now:NOW,requestId:'same-request'});
}

test('default: central SelfLens ON, adapter ON, baseline output unchanged even without focus',async()=>{
 const restoreMode=env('IKANT_FOCUS_MODE',null);
 try{
  assert.equal(deploymentMode(),'SHADOW');
  const s=state(),before=readCentralSelfLensActivity(),prior=readDecisionControlCounters();
  const off=env('IKANT_FOCUS_MODE','OFF');
  const baseline=await turn(s,'Explain a general issue with no matching claim statement');
  off();
  assert.equal(deploymentMode(),'SHADOW');
  const projected=await turn(s,'Explain a general issue with no matching claim statement');
  assert.deepEqual(projected,baseline,'READ_ONLY_DEFAULT_CHANGED_REAL_TURN');
  assert.equal(verifyLocalTurnReceipt({...projected,text:'Explain a general issue with no matching claim statement',principal:P,session:S}),true);
  const after=readCentralSelfLensActivity();
  assert.equal(after.observedTurns,before.observedTurns+1,'SELF_LENS_NOT_EXECUTED_ON_UNMATCHED_TURN');
  assert.equal(after.exactBoundTurns,before.exactBoundTurns,'UNMATCHED_TURN_FALSE_FOCUS');
  assert.equal(readDecisionControlCounters().shadowCount,prior.shadowCount,'UNMATCHED_TURN_FALSE_HYPOTHESIS');
 }finally{restoreMode();}
});

test('default: exact contextual claim invokes active adapter but cannot silently change decision',async()=>{
 const restore=env('IKANT_FOCUS_MODE',null);
 try{
  const s=state(),before=readCentralSelfLensActivity(),prior=readDecisionControlCounters();
  const off=env('IKANT_FOCUS_MODE','OFF');
  const baseline=await turn(s,QUERY);
  off();
  const observed=await turn(s,QUERY);
  assert.deepEqual(observed,baseline,'UNAUTHORIZED_DEFAULT_CHANGE');
  assert.equal(observed.result.plan.mode,'VERIFY');
  assert.equal(readCentralSelfLensActivity().observedTurns,before.observedTurns+1);
  assert.equal(readCentralSelfLensActivity().exactBoundTurns,before.exactBoundTurns+1);
  assert.equal(readDecisionControlCounters().shadowCount,prior.shadowCount+1,'COUNTERFACTUAL_NOT_CONSIDERED');
  assert.equal(readDecisionControlCounters().canarySelections,prior.canarySelections,'SHADOW_PROMOTED_CANARY');
 }finally{restore();}
});

test('OFF is an explicit rollback and invalid mode safely falls back to observation',async()=>{
 const restore=env('IKANT_FOCUS_MODE',null);
 try{
  const s=state(),before=readCentralSelfLensActivity();
  const off=env('IKANT_FOCUS_MODE','OFF');
  assert.equal(deploymentMode(),'OFF');
  await turn(s,QUERY);
  assert.equal(readCentralSelfLensActivity().observedTurns,before.observedTurns);
  off();
  const bad=env('IKANT_FOCUS_MODE','USER_TRIED_TO_FORCE_PROMOTION');
  assert.equal(deploymentMode(),'SHADOW');
  const prior=readDecisionControlCounters();
  const fallback=await turn(s,QUERY);
  assert.equal(fallback.result.plan.mode,'VERIFY');
  assert.equal(readDecisionControlCounters().canarySelections,prior.canarySelections);
  bad();
 }finally{restore();}
});

test('CANARY setting alone cannot change a real decision without signed operator material',async()=>{
 const restore=env('IKANT_FOCUS_MODE','CANARY');
 const noAck=env('IKANT_FOCUS_CANARY_OPERATOR_ACK',null);
 const noEnable=env('IKANT_FOCUS_CANARY_ENABLED',null);
 try{
  const s=state(),prior=readDecisionControlCounters();
  const candidate=await turn(s,QUERY);
  assert.equal(candidate.result.plan.mode,'VERIFY','UNSIGNED_CANARY_PROMOTION');
  assert.equal(readDecisionControlCounters().canarySelections,prior.canarySelections);
 }finally{noEnable();noAck();restore();}
});
