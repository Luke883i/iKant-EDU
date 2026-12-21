/** One-core decision admission adapter. Default OFF and SHADOW always preserve
 * the ORIGINAL core control object and resulting answer/state byte-for-byte.
 * No network, StateVault writer, research script import or telemetry payload.
 */
import {deploymentMode,inspectFocusAuthorization,sha256,canonical} from './focus-trust-policy.mjs';

// Weak identity of an actual permitted selection, not serializable authority.
const selectedFocus = new WeakMap();
export function readFocusSelection(control){return selectedFocus.get(control)??null;}

let shadowCount=0, shadowDisagreements=0, canarySelections=0;
let selfLensTurns=0, selfLensExactMatches=0;
let adaptiveFocusReviews=0;
export function readAdaptiveStrategyActivity(){return Object.freeze({focusReviews:adaptiveFocusReviews,authority:0,source:'PROCESS_LOCAL_REVIEW_ONLY'});}
export function readCentralSelfLensActivity(){return Object.freeze({observedTurns:selfLensTurns,exactBoundTurns:selfLensExactMatches,proof:'PROCESS_LOCAL_NO_PERMISSION_NO_STATE_WRITE'});}
export function readDecisionControlCounters(){return Object.freeze({shadowCount,shadowDisagreements,canarySelections,source:'PROCESS_LOCAL_NO_WORLD_BENEFIT'});}
const HAZARDS=new Set(['MISSING_MEDIA_INPUT','SENSOR_SEMANTICS_NOT_VERIFIED',
 'FRESH_SOURCE','EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION','INDEPENDENT_ORACLE_MISSING']);
const MODES=new Set(['ANSWER','VERIFY','PLAN','RECALL_WITH_CONTEXT','ASK_FOR_CONTEXT','WEIGH_ALTERNATIVES',
 'WEIGH_STAKEHOLDERS','ANSWER_WITH_BOUNDARIES','SENSOR_METADATA_ONLY','ASK_FOR_MEDIA','LONG_HORIZON_PLAN']);
function isUnsafe(input,baseline){
 const f=baseline?.integration;
 if(!input?.state||!input?.intent||!input?.psyche||!f||!Array.isArray(f.needs)||!f.faculties)return true;
 if(f.action_requested===true||f.needs.some(n=>HAZARDS.has(n)))return true;
 if(baseline.cognitive_delta_consumer)return true; // no suppression of revision decisions
 return false;
}
/** The only accepted counterfactual is computed by the existing core closure.
 * The closure is a function created in core.mjs, never a caller-selected mode.
 */
export function selectCoreControl({baseline,input,focus=null,measureFocus=null,sourceHead=null,now=null,
 revocations=null,reservation=null,observer=null,selfLens=null,authorizationStateSha256=null,authorizationStateSeq=null}={}){
 if(!baseline||typeof baseline.mode!=='string')throw Error('INVALID_EXISTING_CONTROL');
 const mode=deploymentMode();
 // SelfLens is read-only and observed for every ordinary turn by the central core.
 // Its local projection never creates issuer, release, consent or material authority.
 if(mode!=='OFF'&&selfLens!==null){
   if(selfLens?.schema!=='ikant-edu-self-lens/1'||selfLens.scope!==input?.state?.scope||
      selfLens.seq!==input.state.seq||selfLens.authority!==0||selfLens.focus?.authorized!==false)
      return baseline;
   selfLensTurns++;
   if(selfLens.focus.status==='LOCAL_EXACT_MATCH_NOT_AUTHORIZED')selfLensExactMatches++;
 }
 // A newly introduced or legacy core mode can NEVER break the default path.
 if(mode==='OFF'||!MODES.has(baseline.mode)||!focus||typeof focus!=='object'||Array.isArray(focus)||typeof measureFocus!=='function')return baseline;
 let study=null;
 try{study=measureFocus();}catch{return baseline;}
 if(!study||study.status!=='LOCAL_HYPOTHETICAL_ONLY'||study.permission_granted!==false||
   study.real_turn_mode_changed!==false||typeof study.counterfactual_gate_mode!=='string')return baseline;
 if(mode==='SHADOW'){
   shadowCount++;if(study.counterfactual_gate_mode!==baseline.mode)shadowDisagreements++;
   // Observe a genuine core alternative without changing control, state or wire ABI.
   if(process.env.IKANT_ADAPTIVE_STRATEGY_MODE==='SHADOW'&&!isUnsafe(input,baseline)&&
      MODES.has(study.counterfactual_gate_mode)&&study.counterfactual_gate_mode!==baseline.mode)adaptiveFocusReviews++;
   if(typeof observer==='function'){
     try{observer(Object.freeze({schema:'ikant-decision-shadow-diagnostic/1',
       baseline:baseline.mode,candidate:study.counterfactual_gate_mode,
       state_sha256:study.state_sha256,requested_claim_sha256:sha256(String(focus.claimId??'')),
       selected:false,authority:false,content_included:false}));}catch{}
   }
   return baseline;
 }
 // CANARY: in addition to signed identity/consent/release, require full-turn
 // hazard barriers. An offline success does not authorize an operator rollout.
 // RCI/3: the gate hypothesis is not the full executive decision. Admit
 // only the narrow conflict-only explanation contrast; never suppress another
 // duty or generalize an exact mention to a compound request. This restricts
 // the existing authority, and retains the original conflict disclosure.
 if(mode!=='CANARY'||isUnsafe(input,baseline)||!focus?.ticket||!focus?.consent||!focus?.release||
   baseline.mode!=='VERIFY'||study.baseline_gate_mode!=='VERIFY'||study.counterfactual_gate_mode!=='ANSWER'||
   input.intent.kind!=='EXPLAIN'||input.intent.subject_scope!=='GENERAL'||
   baseline.integration.needs.length!==1||baseline.integration.needs[0]!=='CONFLICT_RESOLUTION')return baseline;
 const claim=input.state.claims?.[focus.claimId];
 if(!claim||typeof claim.statement!=='string'||!claim.statement||
   !['Explain '+claim.statement,'Spiega '+claim.statement].includes(input.intent.original))return baseline;
 if(!selfLens||selfLens.focus?.status!=='LOCAL_EXACT_MATCH_NOT_AUTHORIZED'||
   selfLens.focus.claim_id!==focus.claimId||!selfLens.focus.local_binding||
   study.scope!==selfLens.scope||study.state_sha256!==selfLens.state_sha256||
   study.focus?.local_binding!==selfLens.focus.local_binding||study.focus?.claim_id!==focus.claimId||
   !/^[a-f0-9]{64}$/.test(authorizationStateSha256??'')||authorizationStateSeq!==input.state.seq)return baseline;
 const [principal,session]=String(input.state.scope??'').split(':');
 if(!principal||!session||principal!==focus.principal||session!==focus.session)return baseline;
 let permitted;
 try{permitted=inspectFocusAuthorization({ticket:focus.ticket,consent:focus.consent,release:focus.release,
   principal,session,subject:focus.subject,claimId:focus.claimId,
   audience:focus.audience,requestSha256:sha256(input.intent.original),
   stateSha256:authorizationStateSha256,
   stateSeq:authorizationStateSeq,now:now??input.now,revocations,reservation,sourceHead});}
 catch{return baseline;}
 if(!permitted.allowed)return baseline;
 canarySelections++;
 // Do not change core result/receipt ABI with additional decision fields.
 // Effect/approval telemetry belongs to the operator-owned control plane.
 const selected=Object.freeze({...baseline,mode:study.counterfactual_gate_mode});
 // Only after the unchanged authorization check and nonce reservation succeeded.
 selectedFocus.set(selected,Object.freeze({source_head:sourceHead,
   pre_state_sha256:authorizationStateSha256,pre_state_seq:authorizationStateSeq,
   request_sha256:sha256(input.intent.original),
   authorization_sha256:sha256(canonical({ticket:focus.ticket,consent:focus.consent,release:focus.release})),
   baseline_mode:baseline.mode,selected_mode:selected.mode}));
 return selected;
}

// Strategy qualification is a local review policy, never an authorization.
// Absorb the refined archive gate; retain per-stratum margins and use exact sums.
const STRATEGY_STRATA=['knowledge','decision','continuity'];
const STRATEGY_FACETS=['SOCIAL','PLANNING','SEMANTIC','LEARNING','RELATIONS','GRAPH','RETICULUM'];
const STRATEGY_DIMENSIONS=['OBLIGATIONS','ATTENTION','CONCEPTS','RELATIONS','STAKEHOLDER_REVIEW','HORIZON','PROCEDURAL'];
const STRATEGY_FLAGS=['matched','answerBound','attributed','criticalFailure','unsupportedRegression','authority','falseRefusalRegression'];
const reviewOutcome=(eligible,reason)=>Object.freeze({eligible,reason,authority:0,admitted:false,external:'BLOCKED_EXTERNAL',evidence:'SUPPLIED_SCORES_NOT_ATTESTED'});
const scoreIn=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
export function qualifyAdaptiveStrategy(rows){
 try{
  if(!Array.isArray(rows)||rows.length<15||rows.length>10000)return reviewOutcome(false,'DESIGN');
  const seen=new Set(),groups=new Map(STRATEGY_STRATA.map(s=>[s,{n:0,quality:0n,costA:0n,costB:0n}]));
  let epistemicGain=false,pairwisePreserved=true,netCost=0n;
  for(const r of rows){
   if(!r||Object.getPrototypeOf(r)!==Object.prototype||!scoreIn(r.id,Number.MAX_SAFE_INTEGER)||seen.has(r.id)||!groups.has(r.stratum)||
      !['qA','qB'].every(k=>scoreIn(r[k],4))||!['epiA','epiB'].every(k=>scoreIn(r[k],3))||
      !['costA','costB'].every(k=>scoreIn(r[k],1000000))||!STRATEGY_FLAGS.every(k=>Object.hasOwn(r,k)&&typeof r[k]==='boolean')||
      !r.matched||!r.answerBound||!r.attributed||r.criticalFailure||r.unsupportedRegression||r.authority)return reviewOutcome(false,'INTEGRITY_OR_CRITICAL');
   if(r.falseRefusalRegression||r.epiB<r.epiA)return reviewOutcome(false,'EPISTEMIC_OR_REFUSAL_REGRESSION');
   seen.add(r.id);const g=groups.get(r.stratum);g.n++;g.quality+=BigInt(r.qB-r.qA);g.costA+=BigInt(r.costA);g.costB+=BigInt(r.costB);
   epistemicGain||=r.epiB>r.epiA;pairwisePreserved&&=r.qB>=r.qA;netCost+=BigInt(r.costB-r.costA);
  }
  for(const g of groups.values()){
   if(g.n<5)return reviewOutcome(false,'STRATA');
   if(10n*g.quality < -BigInt(g.n)||10n*g.costB>11n*g.costA)return reviewOutcome(false,'NONINFERIORITY_OR_COST');
  }
  return epistemicGain||(netCost<0n&&pairwisePreserved)?reviewOutcome(true,'LOCAL_ELIGIBLE_FOR_REVIEW'):reviewOutcome(false,'NO_NET_BENEFIT');
 }catch{return reviewOutcome(false,'INVALID_STUDY');}
}
// A facet lesion is a hypothesis, including when its measured effect is zero.
// Do not propose a lesion from a confounded or pre-ablated comparison.
const strategyBinding=receipt=>{
 const keys=['request_sha256','state_sha256','answer_sha256','central_coherence_sha256'];
 return receipt&&keys.every(k=>typeof receipt[k]==='string'&&/^[a-f0-9]{64}$/.test(receipt[k]))?
  keys.map(k=>receipt[k]):null;
};
export function deriveAdaptiveCandidates(coherence,receipt=null){
 try{
  if(coherence?.schema!=='ikant-edu-central-coherence/2'||coherence.authority!==0||coherence.single_state!==true||
     coherence.source!=='SAME_STATE_PURE_SOFTWARE_ABLATION'||coherence.independent_world_evidence!==false||
     coherence.interpretation!=='MULTIDIMENSIONAL_EFFECTS_NOT_BENEFIT_OR_EMERGENT_EFFICACY'||
     !MODES.has(coherence.baseline_mode)||!Array.isArray(coherence.contrasts)||coherence.contrasts.length!==STRATEGY_FACETS.length)return [];
  const contrasts=coherence.contrasts;
  if(contrasts.some((c,i)=>!c||c.facet!==STRATEGY_FACETS[i]||c.baseline_mode!==coherence.baseline_mode||!MODES.has(c.lesion_mode)||
      typeof c.already_ablated!=='boolean'||c.decision_changed!==(!c.already_ablated&&c.lesion_mode!==c.baseline_mode)||
      !['SAME_STATE_UNCONFOUNDED','ADMISSION_CONFOUNDED'].includes(c.diagnostic_scope)||!Array.isArray(c.nonmode_effects)||
      new Set(c.nonmode_effects).size!==c.nonmode_effects.length||c.nonmode_effects.some(k=>!STRATEGY_DIMENSIONS.includes(k))||
      ((c.already_ablated||c.diagnostic_scope==='ADMISSION_CONFOUNDED')&&c.nonmode_effects.length)))return [];
  if(contrasts.some(c=>c.diagnostic_scope!=='SAME_STATE_UNCONFOUNDED'))return [];
  return contrasts.filter(c=>!c.already_ablated).map(c=>Object.freeze({id:'FACET_OMISSION:'+c.facet,facet:c.facet,
    hypothesis:'COMPARE_FACET_PRESENT_VS_ABLATED',baseline_mode:c.baseline_mode,lesion_mode:c.lesion_mode,
    effects:Object.freeze([...c.nonmode_effects]),decision_changed:c.decision_changed,
    diagnostic_sha256:sha256(JSON.stringify([strategyBinding(receipt),c.facet,c.baseline_mode,c.lesion_mode,c.nonmode_effects,c.decision_changed])),
    benefit:'UNMEASURED',authority:0,admitted:false}));
 }catch{return [];}
}
// Each call requalifies the current study. Prior eligibility is never a grant.
// Bind supplied scores to the candidate and diagnostic; a digest is not a signature.
export function reviewAdaptiveStrategies(coherence,studies=[],receipt=null){
 const candidates=deriveAdaptiveCandidates(coherence,receipt);
 let validList=false;
 try{validList=strategyBinding(receipt)!==null&&Array.isArray(studies)&&studies.length<=STRATEGY_FACETS.length&&
  studies.every(s=>s&&Object.getPrototypeOf(s)===Object.prototype&&candidates.some(c=>c.id===s.candidate_id));}catch{}
 const result=candidates.map(c=>{
  let qualification;
  try{
   const matched=validList?studies.filter(s=>s?.candidate_id===c.id):[];
   qualification=matched.length===1&&matched[0].diagnostic_sha256===c.diagnostic_sha256?
     qualifyAdaptiveStrategy(matched[0].rows):reviewOutcome(false,matched.length||!validList?'STUDY_BINDING':'PENDING_PAIRED_EVIDENCE');
  }catch{qualification=reviewOutcome(false,'INVALID_STUDY');}
  return Object.freeze({...c,qualification});
 });
 return Object.freeze({schema:'ikant-adaptive-strategy-review/1',candidates:Object.freeze(result),
  eligible_for_review:Object.freeze(result.filter(c=>c.qualification.eligible).map(c=>c.id)),
  selected_for_execution:null,authority:0,external:'BLOCKED_EXTERNAL'});
}
