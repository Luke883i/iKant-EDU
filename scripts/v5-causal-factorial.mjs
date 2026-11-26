import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {cognitiveTurn,initialState,verifyLocalTurnReceipt} from '../src/core.mjs';
import {checkRubric,verifyCorpus,sha} from './v5-behavioral-eval.mjs';
export const FACTOR_NAMES=Object.freeze(['social','planning','semantic','relations','learning']);
const profiles=Object.freeze([
  {id:'ALL_ON',a:false,b:false},
  {id:'A_OFF',a:true,b:false},
  {id:'B_OFF',a:false,b:true},
  {id:'BOTH_OFF',a:true,b:true}
]);
export function interactionOf(scores){
 for(const name of profiles.map(x=>x.id))if(typeof scores[name]!=='number'||!Number.isFinite(scores[name]))throw Error('V5_INVALID_FACTORIAL_SCORE');
 return scores.ALL_ON-scores.A_OFF-scores.B_OFF+scores.BOTH_OFF;
}
export async function runFactorial({cases,axes=['social','planning'],provider=null}={}){
 if(!Array.isArray(cases)||cases.length===0||!Array.isArray(axes)||axes.length!==2||axes[0]===axes[1]||
   axes.some(x=>!FACTOR_NAMES.includes(x)))throw Error('V5_FACTORIAL_DESIGN_INVALID');
 const rows=[];
 for(const [i,item] of cases.entries()){
  const state=initialState('v5-factor','case'+i),conditions={};
  for(const profile of profiles){
   const ablateFaculties={[axes[0]]:profile.a,[axes[1]]:profile.b};
   let providerCalls=0;
   const wrappedProvider=provider===null?null:async prompt=>{providerCalls++;return provider(prompt)};
   const out=await cognitiveTurn({text:item.prompt,state,principal:'v5-factor',session:'case'+i,provider:wrappedProvider,
     now:'2026-11-26T12:00:00.000Z',ablateFaculties});
   const valid=verifyLocalTurnReceipt({state:out.state,result:out.result,text:item.prompt,principal:'v5-factor',session:'case'+i});
   const proxy=checkRubric(item,out.result.answer);
   conditions[profile.id]={valid,answer_sha256:out.result.receipt.answer_sha256,
     mode:out.result.plan.mode,priority:out.result.integration.priority,
     proxy:proxy.proxy_score,answer:out.result.answer,
     observed_links:out.result.integration.observed_predecision_links.length,
     provider_calls:providerCalls,answer_chars:out.result.answer.length,
     input_state_sha256:sha(JSON.stringify(state))};
  }
  const score=Object.fromEntries(profiles.map(p=>[p.id,conditions[p.id].proxy]));
  const diff=interactionOf(score);
  rows.push({id:item.id,domain:item.domain,axes,conditions,interaction:diff,
    answers_changed:new Set(profiles.map(p=>conditions[p.id].answer_sha256)).size>1,
    decisions_changed:new Set(profiles.map(p=>conditions[p.id].mode)).size>1,
    receipt_valid:profiles.every(p=>conditions[p.id].valid),
    interpretation:'FACTUAL_WORLD_BENEFIT_NOT_INFERABLE_FROM_LEXICAL_DIFFERENCE'});
 }
 const mean=rows.reduce((s,r)=>s+r.interaction,0)/rows.length;
 return {schema:'ikant-v5-factorial-evidence/1',axes,case_count:cases.length,conditions:4,
   evaluation:'SAME_STATE_SAME_PROVIDER_2X2',observed_mean_interaction:mean,
   observed_positive:rows.filter(x=>x.interaction>0).length,observed_negative:rows.filter(x=>x.interaction<0).length,
   observed_zero:rows.filter(x=>x.interaction===0).length,
   all_receipts_valid:rows.every(x=>x.receipt_valid),
   output_changes:rows.filter(x=>x.answers_changed).length,decision_changes:rows.filter(x=>x.decisions_changed).length,
   preregistered_test:'DIAGNOSTIC_TEMPLATES_NOT_RANDOMIZED_HUMAN_HELDOUT',
   assistant_authored_proxy:true,provider_comparability:'CALLER_ASSUMED_NOT_EXTERNALLY_PINNED',
   experimental_unit:'CASE_NOT_REPHRASING',
   model_cost_status:'PROVIDER_CALLS_AND_OUTPUT_LENGTH_ONLY',
   independent_semantic_benefit:'NOT_ATTESTED',
   emergent_function:'NOT_ATTESTED',phenomenology:'UNKNOWN',
   why:'Programmed precedence, proxy gaming and correlated questions can create interaction without useful emergence.',
   rows};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const d=JSON.parse(readFileSync(new URL('../checks/v5-behavioral-corpus.json',import.meta.url)));
 verifyCorpus(d);
 const cases=d.cases; // all 30 predefined cases; no false holdout claim
 const out=await runFactorial({cases});
 const dest=process.argv.find(x=>x.startsWith('--out='));
 if(dest)writeFileSync(dest.slice(6),JSON.stringify(out,null,2)+'\n');
 console.log(JSON.stringify({cases:out.case_count,all_receipts_valid:out.all_receipts_valid,
  mean_interaction:out.observed_mean_interaction,positive:out.observed_positive,
  negative:out.observed_negative,zero:out.observed_zero,
  emergent_function:out.emergent_function}));
 if(!out.all_receipts_valid)process.exitCode=1;
}
