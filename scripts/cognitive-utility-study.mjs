// Read-only experimental consumer of existing cognitive primitives.
// Never imported by the production turn, provider or admission adapter.
import {deriveSelfLens,evaluateCausalLesion,evaluateFocusGateHypothesis,verifyLocalTurnReceipt} from '../src/core.mjs';
import {reviewAdaptiveStrategies} from '../src/decision-control-admission.mjs';
import {compareBoundedPropositions} from '../src/faculties.mjs';

export function evaluateCognitiveUtilityStudy(input,{focusClaimId=null}={}){
 const {state,intent}=input;
 const [principal,session]=state.scope.split(':');
 const lens=deriveSelfLens(state,{principal,session,now:input.now,focusClaimId,query:intent.original});
 const prior=evaluateFocusGateHypothesis(input,{focusClaimId,localBinding:lens.focus.local_binding});
 const baseline=evaluateCausalLesion(input);
 const scoped=lens.claims.find(x=>x.claim_id===focusClaimId);
 const statement=state.claims[focusClaimId]?.statement;
 const priorMode=prior.counterfactual_gate_mode??'NOT_ADMITTED';
 let mode=priorMode,reason='LEGACY_STUDY_UNCHANGED';
 // Do not turn a semantic candidate into an authorization binding. Only retain
 // an ANSWER that the full existing core already selects; never override VERIFY,
 // CognitiveDelta, action, media, freshness or other existing hazard gates.
 const eligible=priorMode==='NOT_ADMITTED'&&
  lens.focus.status==='LOCAL_SEMANTIC_CANDIDATE_NOT_AUTHORIZED'&&lens.focus.local_binding===null&&
  typeof statement==='string'&&compareBoundedPropositions(intent.original,statement)==='EQUIVALENT'&&
  scoped?.independent_support_families>0&&scoped.attributed_conflict_families===0&&
  scoped.stale_attributed_sources===0&&baseline.mode==='ANSWER'&&
  !baseline.cognitive_delta_consumer&&baseline.integration.action_requested===false&&
  baseline.integration.needs.length===0;
 if(eligible){
  mode=baseline.mode;
  reason='RETAIN_EXISTING_ANSWER_WITH_BOUNDED_SEMANTIC_SUPPORT';
 }
 return Object.freeze({schema:'ikant-cognitive-utility-study/1',status:'LOCAL_UTILITY_STUDY_ONLY',
  prior_mode:priorMode,baseline_mode:baseline.mode,candidate_mode:mode,reason,
  permission_granted:false,real_turn_mode_changed:false,external_truth_attested:false,
  local_binding:null,writer_count_added:0,independent_benefit:'NOT_MEASURED'});
}

// Consume a real receipt-bound turn, not a fabricated diagnosis. The local
// receipt verifies integrity, not external correctness or independent scoring.
export function reviewCognitiveTurnStrategies(turn,{text,principal='local',session='default',media=null,studies=[]}={}){
 try{
  if(!verifyLocalTurnReceipt({state:turn?.state,result:turn?.result,text,media,principal,session}))return null;
  return reviewAdaptiveStrategies(turn.result.central_coherence,studies,turn.result.receipt);
 }catch{return null;}
}
