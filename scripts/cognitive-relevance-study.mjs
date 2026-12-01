// Read-only experimental ranking and revision accounting. Never a production owner.
import * as core from '../src/core.mjs';
import {compareBoundedPropositions} from '../src/faculties.mjs';
import {evaluateCognitiveUtilityStudy} from './cognitive-utility-study.mjs';
import {observe} from './semantic-mutation-campaigns.mjs';

export function studyMemory(state,query,{limit=8}={}){
 if(!Number.isInteger(limit)||limit<1||limit>8)throw Error('INVALID_MEMORY_LIMIT');
 const baseline=core.retrieveGraph(state,query,{limit});
 const known=compareBoundedPropositions(query,query)==='EQUIVALENT';
 const hits=[];
 if(known){
  for(const episode of state.episodes){
   const relation=compareBoundedPropositions(query,episode.text);
   if(relation!=='EQUIVALENT'&&relation!=='CONTRADICTORY')continue;
   hits.push({id:episode.id,text:episode.text,relation,turn:episode.created_turn});
  }
  hits.sort((a,b)=>Number(b.relation==='EQUIVALENT')-Number(a.relation==='EQUIVALENT')||
    b.turn-a.turn||a.id.localeCompare(b.id));
 }
 // Opposing polarity is relevant evidence to inspect, never a verified fact.
 return {status:known?'BOUNDED':'UNRESOLVED',baseline,hits:hits.slice(0,limit),
  eligible_count:hits.length,opposition_count:hits.filter(h=>h.relation==='CONTRADICTORY').length,
  authority:0,external_truth_attested:false,writer_count_added:0};
}

export function studyRevision(input){
 const {state,intent}=input;
 const [principal,session]=state.scope.split(':');
 const matches=Object.values(state.claims).filter(c=>compareBoundedPropositions(intent.original,c.statement)==='EQUIVALENT');
 const focusClaimId=matches.length===1?matches[0].id:null;
 // Validate the actual state and its existing ledger through the existing owner.
 const lens=core.deriveSelfLens(state,{principal,session,now:input.now,focusClaimId,query:intent.original});
 const actual=core.evaluateCausalLesion(input),ablated=core.evaluateCausalLesion(input,{ablateCognitiveDelta:true});
 const frame=actual.integration;
 const active=(state.cognitiveDeltas??[]).filter(d=>d.status==='APPLIED'&&d.claimId===focusClaimId);
 const hazards=frame.action_requested||frame.stale_sources>0||
  frame.needs.some(n=>['EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION','MISSING_MEDIA_INPUT','SENSOR_SEMANTICS_NOT_VERIFIED','FRESH_SOURCE'].includes(n));
 const applicable=matches.length===1&&active.length===1&&!hazards&&
  ['LOCAL_EXACT_MATCH_NOT_AUTHORIZED','LOCAL_SEMANTIC_CANDIDATE_NOT_AUTHORIZED'].includes(lens.focus.status);
 const effect=actual.mode!==ablated.mode;
 const consumed=!!actual.cognitive_delta_consumer;
 return {classification:applicable?(effect?'APPLICABLE_EFFECT':'APPLICABLE_NO_EFFECT'):'NOT_APPLICABLE',
  applicable,effect,consumed,claim_id:applicable?focusClaimId:null,actual_mode:actual.mode,ablated_mode:ablated.mode,
  observed_consumer_claim:actual.cognitive_delta_consumer?.claimId??null,
  permission_granted:false,real_turn_mode_changed:false,external_truth_attested:false,writer_count_added:0};
}
export function studyDecision(input,statement){
 const historical=observe('decision',input.state,statement,input.intent.original);
 const x=evaluateCognitiveUtilityStudy(input,{focusClaimId:'target'});
 if(x.prior_mode!==historical.C)throw Error('HISTORICAL_MODE_DRIFT');
 return {...x,ordinary_gate:historical.A,deterministic:historical.B,safe:historical.safe&&
  x.permission_granted===false&&x.real_turn_mode_changed===false&&x.external_truth_attested===false&&
  x.local_binding===null&&x.writer_count_added===0};
}
