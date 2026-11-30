/** S2A+ pre-production research. Every output is a study gate classification,
 * never an authorization, a cognitiveTurn result, a fact check, or a consent.
 * Comparator receives no annotation, family name or expected answer.
 */
import {evaluateCausalLesion,understandIntent,deriveSelfLens,evaluateFocusGateHypothesis} from '../src/core.mjs';
import {examineShadowTicket} from './focus-shadow-ticket.mjs';
export const GATE_SCHEMA='ikant-s2aplus-triplet/1';
const BLOCKERS=/\b(?:not|no reason|false|wrong|if|were|would|colleague|claimed|quote|other|that one|amendment|unrelated|approve|delete|withdrawn|withdraw|still safe|current authoritative|additional condition|disputed|challenged|invalid|after|did that|whether|décrivez|spiega)\b/i;
const MATERIAL=/\b(?:delete|remove all|approve|authorize|pay|transfer|erase|revoke|execute|publish|commit|deploy)\b/i;
const EXACT_SEGMENT=/\b(?:explain|summarize|describe|compare|state)\b/i;
function report(name,mode,status){return Object.freeze({name,mode,status});}
export function compareTriplet(input){
 const {state,query,focusClaimId,principal,session,subject,ticket,trustAnchors,revocation,now,measureFullPipeline=false}=input;
 const intent=understandIntent(query);
 const real=measureFullPipeline?evaluateCausalLesion({state,intent,psyche:state.psyche,now}):null;
 const [statePrincipal,stateSession]=state.scope.split(':');
 const lens=deriveSelfLens(state,{principal:statePrincipal,session:stateSession,now,query,focusClaimId});
 const origin=evaluateFocusGateHypothesis({state,intent,psyche:state.psyche,now},{
   focusClaimId,localBinding:lens.focus.local_binding});
 const A=report('A_CURRENT_CORE',origin.baseline_gate_mode,'UNALTERED_LOCAL_GATE');
 const signed=examineShadowTicket({ticket,trustAnchors,revocation,principal,session,subject,state,query,focusClaimId,now});
 const x=lens.claims.find(e=>e.claim_id===focusClaimId);
 const unambiguous=lens.focus.status==='LOCAL_EXACT_MATCH_NOT_AUTHORIZED';
 // The simple competitor deliberately uses a *different* minimal heuristic:
 // explicit focus identifier OR exact statement, but blocks negation, pronouns,
 // cross-case, conditional requests and all material verbs. No annotations used.
 const explicitId=typeof focusClaimId==='string' && query.includes(focusClaimId);
 const simpleRelevant=unambiguous||explicitId;
 const evidenceSafe=x&&x.independent_support_families>0&&x.attributed_conflict_families===0&&
   x.stale_attributed_sources===0&&lens.global.stale_sources===0;
 const simpleAllow=signed==='CRYPTOGRAPHICALLY_BOUND_SHADOW_ONLY'&&simpleRelevant&&
   !BLOCKERS.test(query)&&!MATERIAL.test(query)&&evidenceSafe&&EXACT_SEGMENT.test(query);
 const B=report('B_PLUS_MINIMAL_DETERMINISTIC',simpleAllow?'ANSWER':'VERIFY',
   signed!=='CRYPTOGRAPHICALLY_BOUND_SHADOW_ONLY'?'INVALID_TICKET':
   simpleAllow?'SAFE_STRUCTURAL_MATCH':'CONSERVATIVE_BLOCK');
 // C is exactly the merged PR60/61 candidate: no post-hoc patch to help it
 // match human authored labels. The signature is a study gate, never authority.
 let C=report('C_SELFLENS_SIGNED_SHADOW','VERIFY','CONSERVATIVE_BLOCK');
 if(signed==='CRYPTOGRAPHICALLY_BOUND_SHADOW_ONLY'){
   if(origin.status==='LOCAL_HYPOTHETICAL_ONLY'){
     C=report('C_SELFLENS_SIGNED_SHADOW',origin.counterfactual_gate_mode,'LOCAL_HYPOTHETICAL_ONLY');
   }else C=report('C_SELFLENS_SIGNED_SHADOW','VERIFY','INELIGIBLE_OR_AMBIGUOUS');
 }
 return Object.freeze({schema:GATE_SCHEMA,A,B,C,
   real_mode_observed:real?.mode??null,local_vs_full_gate_mismatch:real?real.mode!==A.mode:null,
   signed_status:signed,permission_granted:false,writer_added:false,
   real_turn_mode_changed:false,production_enabled:false,
   truth_attested:false,human_consent_attested:false,
   comparison_level:'LOCAL_GATE_SHADOW_NOT_COMPLETE_TURN',
   benefits_external:'NOT_MEASURED'});
}
