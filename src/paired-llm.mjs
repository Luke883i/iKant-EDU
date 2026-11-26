// One-model A/B and faculty ablation protocol. No hidden new provider.
import {createHash} from 'node:crypto';
import {cognitiveTurn,initialState,verifyLocalTurnReceipt} from './core.mjs';
const hash=x=>createHash('sha256').update(String(x)).digest('hex');
const ARMS=Object.freeze(['LLM_ONLY','IKANT_ALL','IKANT_NO_SOCIAL','IKANT_NO_PLANNING','IKANT_NO_BOTH']);
export function pairedProtocol(){
 return {schema:'ikant-paired-model-protocol/1',arms:[...ARMS],
  unit:'QUESTION',model:'SAME_PROVIDER_OBJECT_AND_MODEL',
  state:'FRESH_IDENTICAL_PRE_TURN_STATE_FOR_FOUR_IKANT_ARMS',
  consent:'EXTERNAL_REMOTE_CALLS_REQUIRE_EXPLICIT_OPERATOR_OPT_IN',
  assessors:'BLIND_MANUAL_REASONED_SCORE_SEPARATE_FROM_GENERATION',
  acceptance:'NOT_INFERRED_FROM_PROVIDER_STUB_OR_OUTPUT_DIFFERENCE'};
}
export async function runPairedComparison({cases,provider,now='2026-11-26T12:00:00.000Z',principal='cora-eval'}={}){
 if(!Array.isArray(cases)||!cases.length||cases.length>100||
  new Set(cases.map(x=>x.id)).size!==cases.length||
  cases.some(x=>typeof x.id!=='string'||!/^[a-z0-9-]{2,80}$/.test(x.id)||
    typeof x.prompt!=='string'||!x.prompt.trim()||x.prompt.length>16384))
    throw Error('PAIRED_CASES_INVALID');
 if(typeof provider!=='function'||typeof provider.direct!=='function'||
   !provider.meta||typeof provider.meta.model!=='string'||!provider.meta.model.trim())
    throw Error('PAIRED_SAME_PROVIDER_REQUIRED');
 const rows=[];
 for(const item of cases){
  const principalSession='paired-'+item.id;
  const reference=initialState(principal,principalSession);
  const arms={};
  const actions=Number.parseInt(hash(item.id).slice(0,2),16)%2===0 ?
   [...ARMS] : [ARMS[1],ARMS[2],ARMS[3],ARMS[4],ARMS[0]];
  for(const arm of actions){
   if(arm==='LLM_ONLY'){
    const answer=await provider.direct(item.prompt);
    if(typeof answer!=='string'||!answer.trim())throw Error('PAIRED_BASELINE_INVALID');
    arms[arm]={answer,answer_sha256:hash(answer),provider_executed:true,
      receipt:'NOT_APPLICABLE_TO_UNCOORDINATED_LLM',calls:1};
    continue;
   }
   const noSocial=arm==='IKANT_NO_SOCIAL'||arm==='IKANT_NO_BOTH';
   const noPlanning=arm==='IKANT_NO_PLANNING'||arm==='IKANT_NO_BOTH';
   const result=await cognitiveTurn({text:item.prompt,provider,principal,session:principalSession,state:reference,
    now,remember:false,shareMemoryWithProvider:false,shareMediaWithProvider:false,
    allowReflectiveRepair:false,ablateFaculties:{social:noSocial,planning:noPlanning}});
   if(!result.result.provider_executed||
     !verifyLocalTurnReceipt({text:item.prompt,principal,session:principalSession,
       state:result.state,result:result.result}))
     throw Error('PAIRED_INVALID_IKANT_CONSUMER_RECEIPT');
   arms[arm]={answer:result.result.answer,answer_sha256:hash(result.result.answer),
     provider_executed:result.result.provider_executed,receipt:'LOCAL_VALID',calls:1,
     priority:result.result.integration.priority,
     mode:result.result.plan.mode,origin_state:'SHARED_REFERENCE_CLONED_BY_CORE'};
  }
  rows.push({id:item.id,prompt:item.prompt,order:actions,arms,
   answer_variants:new Set(ARMS.map(a=>arms[a].answer_sha256)).size,
   interpretation:'OBSERVED_OUTPUT_DIFFERENCE_NOT_SEMANTIC_BENEFIT'});
 }
 return {schema:'ikant-one-llm-paired-evidence/1',provider_kind:provider.meta.kind,
  model:provider.meta.model,questions:rows.length,
  same_provider:true,arms:ARMS.length,remote_calls_declared:rows.length*ARMS.length,
  source:'OBSERVED_PROVIDER_OBJECT',review_status:'NOT_REVIEWED',
  mean_utility_baseline:null,mean_utility_ikant:null,paired_gain:null,
  causal_benefit:'NOT_ATTESTED',quality_3_4:'NOT_ATTESTED',
  confounders:['PROVIDER_STOCHASTICITY','ORDER_EFFECT','TOKEN_COST_UNKNOWN','NO_BLIND_SCORES'],
  rows};
}
