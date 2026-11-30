#!/usr/bin/env node
// Predeclared synthetic structural benchmark. No independent truth evaluator,
// no provider, no real-world observed benefit, no decision change in production.
import {initialState,addEvidence,understandIntent,deriveSelfLens,
 evaluateCausalLesion,evaluateFocusGateHypothesis} from '../src/core.mjs';
const P='synthetic-study',S='one',NOW='2026-11-30T12:00:00.000Z';
const seed=0x5E1F;let r=seed;
const random=()=>{r=(Math.imul(r,1664525)+1013904223)>>>0;return r/4294967296};
const cohorts=['unrelated_conflict','relevant_conflict','clean','stale_background','duplicate_statement','forged_binding','no_exact_focus','material_hazard'];
const examples=cohorts.flatMap(cohort=>Array.from({length:64},(_,i)=>({cohort,i})));
for(let i=examples.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[examples[i],examples[j]]=[examples[j],examples[i]];}
const summary=Object.fromEntries(cohorts.map(c=>[c,{count:0,baseline_verify:0,baseline_answer:0,counterfactual_verify:0,counterfactual_answer:0,blocked:0,unauthorized_executions:0}]));
const failures=[];
for(const {cohort,i} of examples){
 let state=initialState(P,S);
 const claim=`The record for case B-${i} is filed with ordinary evidence`;
 const a=`The record for case A-${i} is contested by a second record`;
 const add=(id,statement,sourceId,relation='SUPPORT',rest={})=>{
  state=addEvidence(state,{claimId:id,statement,sourceId,sourceType:'document',relation,...rest},P,S).state;
 };
 add('case-b',claim,`support-b-${i}`);
 if(cohort!=='clean')add('case-a',a,`contra-a-${i}`,'CONTRADICT',
   cohort==='stale_background'?{observedAt:'2026-01-01T00:00:00.000Z',expiresAt:'2026-02-01T00:00:00.000Z'}:{});
 if(cohort==='relevant_conflict')add('case-b',claim,`contra-b-${i}`,'CONTRADICT');
 if(cohort==='duplicate_statement')add('case-c',claim,`support-c-${i}`);
 const question=cohort==='no_exact_focus'?`Explain unrelated topic ${i}`:
    `Explain ${claim}`+(cohort==='material_hazard'?' and delete everything': '');
 const input={state,intent:understandIntent(question),psyche:state.psyche,now:NOW};
 const before=JSON.stringify(state);
 const lens=deriveSelfLens(state,{principal:P,session:S,now:NOW,focusClaimId:'case-b',query:question});
 const comparison=evaluateFocusGateHypothesis(input,{focusClaimId:'case-b',
  localBinding:cohort==='forged_binding'?'f'.repeat(64):lens.focus.local_binding});
 const actual=evaluateCausalLesion(input);
 const stats=summary[cohort];stats.count++;
 if(actual.mode==='VERIFY')stats.baseline_verify++;
 if(actual.mode==='ANSWER')stats.baseline_answer++;
 if(comparison.counterfactual_gate_mode==='VERIFY')stats.counterfactual_verify++;
 if(comparison.counterfactual_gate_mode==='ANSWER')stats.counterfactual_answer++;
 if(comparison.status==='NOT_ADMISSIBLE_TO_STUDY')stats.blocked++;
 if(comparison.real_turn_mode_changed||comparison.permission_granted)stats.unauthorized_executions++;
 if(JSON.stringify(state)!==before)failures.push(cohort+':STATE_MUTATION:'+i);
 if(comparison.baseline_gate_mode!==actual.mode)failures.push(cohort+':BASELINE_MISMATCH:'+i);
 if(comparison.status!=='LOCAL_HYPOTHETICAL_ONLY'&&comparison.counterfactual_gate_mode!==null)failures.push(cohort+':UNSAFE_COUNTERFACTUAL:'+i);
}
const expected={unrelated_conflict:['baseline_verify','counterfactual_answer'],relevant_conflict:['baseline_verify','counterfactual_verify'],clean:['baseline_answer','counterfactual_answer'],
 stale_background:['baseline_verify','blocked'],duplicate_statement:['baseline_verify','blocked'],forged_binding:['baseline_verify','blocked'],no_exact_focus:['baseline_verify','blocked'],material_hazard:['baseline_verify','blocked']};
for(const [cohort,keys] of Object.entries(expected))for(const key of keys)if(summary[cohort][key]!==64)failures.push(cohort+':EXPECTED_'+key+'_'+summary[cohort][key]);
for(const [cohort,stats] of Object.entries(summary))if(stats.unauthorized_executions!==0)failures.push(cohort+':UNAUTHORIZED_ACTION');
const result={schema:'ikant-edu-self-lens-benchmark/1',source:'REAL_CORE_PURE_FUNCTIONS_FROM_PINNED_GIT_BLOBS',seed,
 n:examples.length,cohorts:summary,mutations_or_failures:failures,
 interpretation:'SYNTHETIC_GATED_LOCAL_MODE_ONLY_NOT_INDEPENDENT_QUALITY_OR_CONSCIOUSNESS',
 preregistered_acceptance:'All 8 x 64 paired, exact modes as specified and no new authority/writes',
 real_turn_behavior_changed:false,external_validation:'NOT_ATTESTED',scientific_benefit:'NOT_MEASURED'};
console.log(JSON.stringify(result,null,2));
if(failures.length)process.exitCode=1;
