import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const sha=s=>createHash('sha256').update(s).digest('hex');
const ARMS=['ALL_ON','A_OFF','B_OFF','BOTH_OFF'];
function finite(n){return typeof n==='number'&&Number.isFinite(n);}
export function verifyExperiment(report){
 if(report?.schema!=='ikant-v5-factorial-evidence/1'||report.evaluation!=='SAME_STATE_SAME_PROVIDER_2X2'||
   !Array.isArray(report.rows)||report.case_count<1||report.rows.length!==report.case_count||
   !Array.isArray(report.axes)||report.axes.length!==2||report.axes[0]===report.axes[1]||
   report.emergent_function!=='NOT_ATTESTED'||report.independent_semantic_benefit!=='NOT_ATTESTED')
   throw Error('V5H_EXPERIMENT_SCHEMA_OR_AUTHORITY');
 const ids=new Set();
 let sum=0,allValid=true;
 for(const r of report.rows){
  if(!r.id||ids.has(r.id)||!r.conditions||r.axes?.join('|')!==report.axes.join('|'))
   throw Error('V5H_DUPLICATE_OR_UNMATCHED_SCENARIO');
  ids.add(r.id);
  const cond=r.conditions;
  if(Object.keys(cond).sort().join('|')!==[...ARMS].sort().join('|'))
   throw Error('V5H_MISSING_ARM');
  const input=new Set();
  for(const arm of ARMS){
   const c=cond[arm];
   if(c?.valid!==true||typeof c.answer!=='string'||c.answer_sha256!==sha(c.answer)||
     !finite(c.proxy)||c.proxy<0||c.proxy>1||typeof c.mode!=='string'||
     !Number.isSafeInteger(c.provider_calls)||c.provider_calls<0||
     !/^[a-f0-9]{64}$/.test(c.input_state_sha256??''))
     throw Error('V5H_BAD_RECEIPT_OR_UNBOUNDED_ARM');
   if(c.input_state_sha256!==undefined)input.add(c.input_state_sha256);
  }
  if(input.size>1)throw Error('V5H_DIFFERENT_INITIAL_STATES');
  const effect=cond.ALL_ON.proxy-cond.A_OFF.proxy-cond.B_OFF.proxy+cond.BOTH_OFF.proxy;
  if(!finite(r.interaction)||Math.abs(effect-r.interaction)>1e-12)throw Error('V5H_INTERACTION_MISMATCH');
  sum+=effect;allValid&&=r.receipt_valid===true;
 }
 if(!allValid||!report.all_receipts_valid||Math.abs(sum/report.case_count-report.observed_mean_interaction)>1e-12)
  throw Error('V5H_SUMMARY_FORGED');
 return {cases:report.rows.length,mean_proxy_interaction:sum/report.case_count,
   status:'STRUCTURAL_PROOF_ONLY',provider_comparability:report.provider_comparability??'NOT_ATTESTED'};
}
export function bootstrapPaired(scenarios,{replicates=1000,seed=20261126}={}){
 if(!Array.isArray(scenarios)||scenarios.length<2||
   scenarios.some(x=>!finite(x.interaction)||!finite(x.gain))||
   new Set(scenarios.map(x=>x.id)).size!==scenarios.length||
   !Number.isSafeInteger(replicates)||replicates<200||replicates>20000||
   !Number.isSafeInteger(seed))throw Error('V5H_BOOTSTRAP_DESIGN_INVALID');
 let s=seed>>>0;
 const random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
 const samples=[];
 for(let b=0;b<replicates;b++){
  let gain=0,interaction=0;
  for(let j=0;j<scenarios.length;j++){
   const x=scenarios[Math.floor(random()*scenarios.length)];
   gain+=x.gain;interaction+=x.interaction;
  }
  samples.push({gain:gain/scenarios.length,interaction:interaction/scenarios.length});
 }
 const summary=x=>{
  const xs=samples.map(y=>y[x]).sort((a,b)=>a-b);
  return {mean:scenarios.reduce((a,y)=>a+y[x],0)/scenarios.length,
    ci95:[xs[Math.floor(.025*(replicates-1))],xs[Math.ceil(.975*(replicates-1))]]};
 };
 return {n:scenarios.length,unit:'INDEPENDENT_SCENARIO_NOT_REPHRASING',
  gain:summary('gain'),interaction:summary('interaction'),
  uncertainty:'CLUSTER_BOOTSTRAP_CONDITIONAL_ON_SUPPLIED_SCORES',
  caveat:'Does not remove shared authorship, contamination or measurement bias.'};
}
export function qualifyCausalGain({experiment,reviewedArms=null,holdoutEvidence=null,negativeControl=null}={}){
 const checked=verifyExperiment(experiment);
 if(!reviewedArms)return {status:'NOT_ATTESTED',reason:'MISSING_ANSWER_BOUND_REASONED_SCORES',checked};
 // Score array must be separately bound to each real arm's answer; no keyword score promotion.
 const byId=new Map(experiment.rows.map(x=>[x.id,x]));
 if(!Array.isArray(reviewedArms)||new Set(reviewedArms.map(x=>x.id)).size!==reviewedArms.length||
    reviewedArms.some(x=>!byId.has(x.id)))throw Error('V5H_RATED_CASE_MISMATCH');
 const data=[];
 for(const r of reviewedArms){
  const source=byId.get(r.id);
  if(Object.keys(r.scores??{}).sort().join('|')!==[...ARMS].sort().join('|'))throw Error('V5H_RATED_ARMS_MISSING');
  const score={};
  for(const arm of ARMS){
   const rec=r.scores[arm],real=source.conditions[arm];
   if(rec?.answer_sha256!==real.answer_sha256||!Number.isInteger(rec.utility)||rec.utility<0||rec.utility>4||
      typeof rec.reason!=='string'||rec.reason.trim().length<18||
      typeof rec.evidence_excerpt!=='string'||rec.evidence_excerpt.length<3||
      !real.answer.includes(rec.evidence_excerpt))
    throw Error('V5H_RATED_ARM_FORGED_OR_UNSUPPORTED');
   score[arm]=rec.utility/4;
  }
  data.push({id:r.id,gain:score.ALL_ON-score.BOTH_OFF,
   interaction:score.ALL_ON-score.A_OFF-score.B_OFF+score.BOTH_OFF});
 }
 if(data.length<30)return {status:'NOT_ATTESTED',reason:'UNDERPOWERED_OR_UNREVIEWED_CASES',reviewed:data.length,checked};
 const stats=bootstrapPaired(data);
 const placeOk=negativeControl?.status==='PASS'&&negativeControl?.intervention_effect_zero===true;
 const holdoutOk=holdoutEvidence?.independent_case_count>=100&&holdoutEvidence?.hidden_before_evaluation===true&&
   holdoutEvidence?.external_reviewer===true&&holdoutEvidence?.same_provider_pinned===true;
 const evidencePositive=stats.gain.ci95[0]>.05&&stats.interaction.ci95[0]>0;
 // A candidate can be reported, but neither precomputed positives nor assistant
 // opinions can replace a genuine external held-out control.
 return {status:placeOk&&holdoutOk&&evidencePositive?'CANDIDATE_REQUIRES_HUMAN_REVIEW':'NOT_ATTESTED',
  reviewed:data.length,stats,negative_control:placeOk,external_holdout:holdoutOk,
  evidence_positive:evidencePositive,
  semantic_truth:'NOT_SELF_ATTESTED',emergent_consciousness:'NOT_ATTESTED',
  product_acceptance:'BLOCKED_EXTERNAL'};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const p=process.argv.find(x=>x.startsWith('--factorial='));
 if(!p)throw Error('USAGE: --factorial=report.json');
 const report=JSON.parse(readFileSync(p.slice(12)));
 console.log(JSON.stringify(qualifyCausalGain({experiment:report}),null,2));
}
