/** One-core decision admission adapter. Default OFF and SHADOW always preserve
 * the ORIGINAL core control object and resulting answer/state byte-for-byte.
 * No network, StateVault writer, research script import or telemetry payload.
 */
import {deploymentMode,inspectFocusAuthorization,sha256} from './focus-trust-policy.mjs';

let shadowCount=0, shadowDisagreements=0, canarySelections=0;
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
 revocations=null,reservation=null,observer=null,authorizationStateSha256=null,authorizationStateSeq=null}={}){
 if(!baseline||typeof baseline.mode!=='string')throw Error('INVALID_EXISTING_CONTROL');
 const mode=deploymentMode();
 // A newly introduced or legacy core mode can NEVER break the default path.
 if(mode==='OFF'||!MODES.has(baseline.mode)||!focus||typeof focus!=='object'||Array.isArray(focus)||typeof measureFocus!=='function')return baseline;
 let study=null;
 try{study=measureFocus();}catch{return baseline;}
 if(!study||study.status!=='LOCAL_HYPOTHETICAL_ONLY'||study.permission_granted!==false||
   study.real_turn_mode_changed!==false||typeof study.counterfactual_gate_mode!=='string')return baseline;
 if(mode==='SHADOW'){
   shadowCount++;if(study.counterfactual_gate_mode!==baseline.mode)shadowDisagreements++;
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
 if(mode!=='CANARY'||isUnsafe(input,baseline)||!focus?.ticket||!focus?.consent||!focus?.release||
   study.counterfactual_gate_mode==='ANSWER'&&baseline.mode!=='VERIFY'||
   !MODES.has(study.counterfactual_gate_mode)||study.counterfactual_gate_mode===baseline.mode)return baseline;
 const [principal,session]=String(input.state.scope??'').split(':');
 if(!principal||!session||principal!==focus.principal||session!==focus.session)return baseline;
 let permitted;
 try{permitted=inspectFocusAuthorization({ticket:focus.ticket,consent:focus.consent,release:focus.release,
   principal,session,subject:focus.subject,claimId:focus.claimId,
   audience:focus.audience,requestSha256:sha256(input.intent.original),
   stateSha256:authorizationStateSha256??study.state_sha256,
   stateSeq:authorizationStateSeq??input.state.seq,now:now??input.now,revocations,reservation,sourceHead});}
 catch{return baseline;}
 if(!permitted.allowed)return baseline;
 canarySelections++;
 // Do not change core result/receipt ABI with additional decision fields.
 // Effect/approval telemetry belongs to the operator-owned control plane.
 return Object.freeze({...baseline,mode:study.counterfactual_gate_mode});
}
