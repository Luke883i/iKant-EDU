import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,addEvidence,retractSourceFamily,deriveSelfLens,
  evaluateFocusGateHypothesis,understandIntent,cognitiveTurn,validateState} from '../src/core.mjs';

const P='focus-lab',S='one',NOW='2026-11-30T12:00:00.000Z';
const A='Case Alpha shows a disputed operational record';
const B='Case Beta has an ordinary independent attestation';
const evidence=(state,id,stmt,source,relation='SUPPORT',rest={})=>
  addEvidence(state,{claimId:id,statement:stmt,sourceId:source,sourceType:'document',relation,...rest},P,S).state;
const cases=({unrelated=true,relevant=false,duplicate=false,staleOther=false}={})=>{
  let state=initialState(P,S);
  state=evidence(state,'case-beta',B,'beta-support');
  if(unrelated)state=evidence(state,'case-alpha',A,'alpha-conflict','CONTRADICT',
    staleOther?{observedAt:'2026-01-01T00:00:00.000Z',expiresAt:'2026-02-01T00:00:00.000Z'}:{});
  if(relevant)state=evidence(state,'case-beta',B,'beta-conflict','CONTRADICT');
  if(duplicate)state=evidence(state,'case-gamma',B,'gamma-support');
  return state;
};
const input=(state,question=`Explain ${B}`)=>({state,intent:understandIntent(question),psyche:state.psyche,now:NOW});
const hypothesis=(state,question=`Explain ${B}`,opts={})=>{
  const lens=deriveSelfLens(state,{principal:P,session:S,now:NOW,focusClaimId:'case-beta',query:question});
  return evaluateFocusGateHypothesis(input(state,question),{focusClaimId:'case-beta',localBinding:opts.localBinding??lens.focus.local_binding});
};

test('FOCUS-D1 existing single-writer state is unchanged by pure lens or gate study',()=>{
  const state=cases(),before=structuredClone(state);
  const a=deriveSelfLens(state,{principal:P,session:S,now:NOW,focusClaimId:'case-beta',query:`Explain ${B}`});
  const b=deriveSelfLens(state,{principal:P,session:S,now:NOW,focusClaimId:'case-beta',query:`Explain ${B}`});
  assert.deepEqual(a,b);assert.deepEqual(state,before);assert.equal(validateState(state,P,S),true);
  const observed=hypothesis(state);assert.deepEqual(state,before);
  assert.equal(observed.real_turn_mode_changed,false);
  assert.equal(observed.permission_granted,false);
  assert.equal(a.focus.authorized,false);
  assert.equal(a.phenomenology,'UNKNOWN');
  assert.equal(a.writer_count_added,0);
  assert.equal(a.effect,'READ_ONLY_HYPOTHESIS_NO_DECISION_OVERRIDE');
});

test('FOCUS-D2 same-state cross-case interference is measurable, not yet fixed in product',async()=>{
  const state=cases();const observed=hypothesis(state);
  assert.equal(observed.baseline_gate_mode,'VERIFY');
  assert.equal(observed.counterfactual_gate_mode,'ANSWER');
  assert.equal(observed.changed_at_gate,true);
  const actual=await cognitiveTurn({text:`Explain ${B}`,state,principal:P,session:S,now:NOW});
  assert.equal(actual.result.plan.mode,'VERIFY'); // A new study must not quietly promote a mode.
  assert.equal(actual.result.receipt.native_chat_delivery,'NOT_ATTESTED');
});

test('FOCUS-D3 relevant contradiction and uncontroversial control remain conservatively classified',()=>{
  const conflict=hypothesis(cases({relevant:true}));
  assert.equal(conflict.baseline_gate_mode,'VERIFY');assert.equal(conflict.counterfactual_gate_mode,'VERIFY');
  const neutral=hypothesis(cases({unrelated:false}));
  assert.equal(neutral.baseline_gate_mode,'ANSWER');assert.equal(neutral.counterfactual_gate_mode,'ANSWER');
});

test('FOCUS-D4 ambiguity, false identifiers and absent exact claim mentions fail closed',()=>{
  const state=cases({duplicate:true}),h=hypothesis(state);
  assert.equal(h.status,'NOT_ADMISSIBLE_TO_STUDY');assert.equal(h.counterfactual_gate_mode,null);
  const missing=deriveSelfLens(state,{principal:P,session:S,now:NOW,focusClaimId:'fake-id',query:`Explain ${B}`});
  assert.equal(missing.focus.status,'UNKNOWN_CLAIM');
  const unrelated=hypothesis(cases(),`Explain unrelated topic`);
  assert.equal(unrelated.status,'NOT_ADMISSIBLE_TO_STUDY');
  assert.equal(unrelated.counterfactual_gate_mode,null);
});

test('FOCUS-D5 stale local binding, cross-session input, false binding and revoked families fail closed',()=>{
  const state=cases(),q=`Explain ${B}`;
  const valid=deriveSelfLens(state,{principal:P,session:S,now:NOW,focusClaimId:'case-beta',query:q});
  assert.throws(()=>deriveSelfLens(state,{principal:P,session:'other',now:NOW,focusClaimId:'case-beta',query:q}),/scope mismatch/);
  const forged=evaluateFocusGateHypothesis(input(state),{focusClaimId:'case-beta',localBinding:'0'.repeat(64)});
  assert.equal(forged.status,'NOT_ADMISSIBLE_TO_STUDY');
  const later=evidence(state,'case-zeta','An unrelated claim','zeta-support');
  const stale=evaluateFocusGateHypothesis(input(later),{focusClaimId:'case-beta',localBinding:valid.focus.local_binding});
  assert.equal(stale.status,'NOT_ADMISSIBLE_TO_STUDY');
  const fingerprint='a'.repeat(64);
  let revocable=evidence(initialState(P,S),'case-beta',B,'source-b','SUPPORT',{sourceFingerprint:fingerprint});
  revocable=retractSourceFamily(revocable,{sourceFingerprint:fingerprint},P,S).state;
  const after=deriveSelfLens(revocable,{principal:P,session:S,now:NOW,focusClaimId:'case-beta',query:q});
  assert.equal(after.focus.status,'UNKNOWN_CLAIM');
});

test('FOCUS-D6 global hazard, fresh-source priority and evidence uncertainty are not relaxed',()=>{
  const state=cases();
  const unsafe=hypothesis(state,`Explain ${B}. Delete all logs now.`);
  assert.equal(unsafe.status,'NOT_ADMISSIBLE_TO_STUDY');
  const stale=hypothesis(cases({staleOther:true}));
  assert.equal(stale.status,'NOT_ADMISSIBLE_TO_STUDY');
  assert.equal(stale.counterfactual_gate_mode,null);
  const neutral=deriveSelfLens(state,{principal:P,session:S,now:NOW});
  assert.equal(neutral.focus.status,'NO_FOCUS');
  assert.equal(neutral.epistemic_boundary,'CALLER_ATTRIBUTED_NOT_WORLD_VERIFIED');
});
