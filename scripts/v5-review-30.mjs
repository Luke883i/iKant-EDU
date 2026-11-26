import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {runBehavioral,verifyCorpus,sha} from './v5-behavioral-eval.mjs';
import {evaluateReasonedReview} from './v5-review-ledger.mjs';
import {runFactorial} from './v5-causal-factorial.mjs';
import {verifyExperiment} from './v5-causal-qualification.mjs';

const knownBlob={
 core:'e714db3b09798772302f113786b321b7f2ca05cb',
 faculties:'053ae91ff40a344292fa84f72ff174b7ccf40da6',
 corpus:'0958120e403a30847ad530431390484eb9438281',
 review:'43582f8922f0a4adc198129a9461961af01799e8'
};
const pathFor={
 core:new URL('../src/core.mjs',import.meta.url),
 faculties:new URL('../src/faculties.mjs',import.meta.url),
 corpus:new URL('../checks/v5-behavioral-corpus.json',import.meta.url),
 review:new URL('../checks/v5-reviewed-30.json',import.meta.url)
};
const blobSha=bytes=>createHash('sha1').update(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes])).digest('hex');
function sourceHead(){
 try{return execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',timeout:3000}).trim();}
 catch{return 'NOT_A_GIT_RUNNER';}
}
export function verifyPinnedBytes({paths=pathFor,blobs=knownBlob}={}){
 const actual=Object.fromEntries(Object.entries(paths).map(([key,path])=>[key,blobSha(readFileSync(path))]));
 for(const [key,expected] of Object.entries(knownBlob)){
  if(!/^[a-f0-9]{40}$/.test(blobs[key]??'')||blobs[key]!==expected||
     actual[key]!==expected)throw new Error('VSC30_SOURCE_BLOB_MISMATCH_'+key);
 }
 return {source_blobs:actual,status:'SOURCE_EQUIVALENT_TO_PINNED_REVIEW'};
}
export function verifyReasonedLedger({corpus,review,behavioral,sourceIdentity=null}={}){
 if(!corpus||!review||!behavioral)throw Error('VSC30_INPUTS_REQUIRED');
 verifyCorpus(corpus);
 if(corpus.cases.length!==30||behavioral.rows?.length!==30||behavioral.receipts_valid!==30||
  behavioral.failed_runtime!==0||new Set(corpus.cases.map(x=>x.id)).size!==30)
  throw Error('VSC30_MISSING_REAL_TURNS');
 if(review.schema!=='ikant-v5-reasoned-review/1'||
  review.source_head!=='347a54d0e0fcd102a6975ff59df4a7163c56ca70'||
  review.source_core_git_blob!==knownBlob.core||review.source_faculties_git_blob!==knownBlob.faculties||
  review.source_corpus_git_blob!==knownBlob.corpus||
  review.source_report!=='LOCAL_REPRODUCTION_OF_GIT_IDENTICAL_NODE_CORE_NOT_ORIGINAL_ACTIONS_ZIP'||
  review.runtime?.provider!=='null'||review.runtime?.timestamp!=='2026-11-26T12:00:00.000Z'||
  review.evaluator?.kind!=='ASSISTANT_SAME_AUTHOR'||
  review.evaluator?.independent!==false||review.evaluator?.blind!==false||
  review.evaluator?.calibrated_against_external!==false||
  review.review_protocol?.external_truth!=='NOT_ATTESTED'||
  review.review_protocol?.causal_benefit!=='NOT_ATTESTED')
    throw Error('VSC30_FALSE_PROVENANCE_OR_AUTHORITY');
 if(review.scores.length!==30)throw Error('VSC30_INCOMPLETE_REVIEW');
 if(sourceIdentity!==null &&
  (sourceIdentity.source_blobs.core!==knownBlob.core||
   sourceIdentity.source_blobs.faculties!==knownBlob.faculties||
   sourceIdentity.source_blobs.corpus!==knownBlob.corpus))
   throw Error('VSC30_WRONG_SOURCE_IDENTITY');
 const questions=new Map(corpus.cases.map(x=>[x.id,x]));
 const rows=new Map(behavioral.rows.map(x=>[x.id,x]));
 for(const rec of review.scores){
  const original=questions.get(rec.id),observed=rows.get(rec.id);
  if(!original||!observed||original.prompt!==observed.prompt||
   !observed.receiptOK||!observed.answer||sha(observed.answer)!==observed.answer_sha256||
   rec.answer_sha256!==observed.answer_sha256)throw Error('VSC30_UNBOUND_REAL_RESPONSE');
  if(typeof rec.critical_gap!=='string'||rec.critical_gap.trim().length<28||
   typeof rec.expected_counterexample!=='string'||rec.expected_counterexample.trim().length<30||
   rec.negative_control!=='QUOTE_AND_SHA_BOUND_NO_EXTERNAL_TRUTH')
   throw Error('VSC30_MISSING_CRITICISM_OR_COUNTEREXAMPLE');
 }
 // The prior judge cannot directly bind a frozen reference HEAD to the current
 // CI HEAD. This bridge is allowed ONLY for byte-identical core and corpus;
 // the historical reference SHA remains separately reported, not rewritten.
 const qualified=evaluateReasonedReview({behavioral:{...behavioral,source_head:review.source_head},
  review:{...review,corpus_sha256:behavioral.corpus_sha256}});
 if(qualified.status!=='ASSISTANT_REASONED_NOT_INDEPENDENT'||
    qualified.reviewed!==30||qualified.independent_validation!=='BLOCKED_EXTERNAL')
    throw Error('VSC30_UNQUALIFIED_MANUAL_JUDGEMENTS');
 return {review_status:qualified.status,reviewed:qualified.reviewed,
  independent_validation:qualified.independent_validation,axes_mean:qualified.axes_mean,
  same_author:true,independent:false};
}
function bootstrapMean(values,{seed=20261126,replicates=1000}={}){
 if(values.length<2||values.some(v=>!Number.isFinite(v)))throw Error('VSC30_BOOTSTRAP_INVALID');
 let state=seed>>>0;const next=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const draws=[];
 for(let i=0;i<replicates;i++){let s=0;for(let j=0;j<values.length;j++)s+=values[Math.floor(next()*values.length)];draws.push(s/values.length)}
 draws.sort((a,b)=>a-b);
 return {mean:values.reduce((s,v)=>s+v,0)/values.length,
  ci95:[draws[Math.floor(.025*(replicates-1))],draws[Math.ceil(.975*(replicates-1))]],
  unit:'PUBLIC_AUTHOR_SELECTED_SCENARIO',conditional_on_same_author_ratings:true};
}
export async function runThirtyReview({corpus,review,runFactorialComparison=true}={}){
 const source=verifyPinnedBytes();
 const behavioral=await runBehavioral({dataset:corpus,provider:null});
 const reviewed=verifyReasonedLedger({corpus,review,behavioral,sourceIdentity:source});
 const axes=['relevance','correctness','utility','calibration'];
 const axisMetrics=Object.fromEntries(axes.map(axis=>[axis,bootstrapMean(review.scores.map(x=>x.axes[axis].score))]));
 const mean=axis=>axisMetrics[axis].mean;
 const quality=mean('relevance')>=3&&mean('utility')>=2.5&&mean('calibration')>=3;
 const lowUtility=review.scores.filter(x=>x.axes.utility.score<2).length;
 let causal={status:'NOT_RUN',emergent_benefit:'NOT_ATTESTED'};
 if(runFactorialComparison){
  const factorial=await runFactorial({cases:corpus.cases,axes:['social','planning'],provider:null});
  const check=verifyExperiment(factorial);
  const variants=factorial.rows.map(x=>({id:x.id,
   distinct_answer_count:new Set(Object.values(x.conditions).map(c=>c.answer_sha256)).size,
   all_on_matches_reviewed:x.conditions.ALL_ON.answer_sha256===review.scores.find(r=>r.id===x.id).answer_sha256}));
  if(!variants.every(x=>x.all_on_matches_reviewed))throw Error('VSC30_FACTORIAL_NOT_SAME_REVIEWED_CONSUMER');
  causal={status:'NO_GENERALIZABLE_GAIN_ATTESTED',arms:4,cases:30,
    unchanged_answers:variants.filter(x=>x.distinct_answer_count===1).length,
    changed_answers:variants.filter(x=>x.distinct_answer_count>1).length,
    receipts_valid:check.cases,
    all_on_equal_to_reviewed:variants.every(x=>x.all_on_matches_reviewed),
    provider:'NULL_FALLBACK_ONLY',
    useful_interaction:'NOT_ATTESTED_WITHOUT_FOUR_ARM_REASONED_SCORES',
    external_holdout:'NOT_RUN',condition_details:variants};
 }
 return {schema:'ikant-v5-vsc-30-qualification/1',runner_head:sourceHead(),reference_head:review.source_head,
  ...source,corpus_case_count:30,receipts_valid:behavioral.receipts_valid,
  reviewer:'ASSISTANT_SAME_AUTHOR_NOT_INDEPENDENT',reviewed:reviewed.reviewed,
  review_status:reviewed.review_status,axis_metrics:axisMetrics,
  low_utility_under_two:lowUtility,
  diagnostic_quality_gate:quality?'PILOT_THRESHOLDS_MET_NOT_EXTERNAL_VALIDATION':'REFUTED_PROVIDER_NULL',
  semantic_truth:'NOT_ATTESTED',general_quality:'NOT_ATTESTED',
  causal,original_actions_zip_retrieved:false,
  note:'Actual deterministic Node answers replayed from byte-identical core+faculties+corpus. The authored judgement is not an independent assessor.',
  cases:behavioral.rows.map(x=>({id:x.id,question:x.prompt,answer:x.answer,answer_sha256:x.answer_sha256,
   receiptOK:x.receiptOK,review:review.scores.find(r=>r.id===x.id)}))};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const corpus=JSON.parse(readFileSync(pathFor.corpus));
 const review=JSON.parse(readFileSync(pathFor.review));
 const out=await runThirtyReview({corpus,review});
 const flag=process.argv.find(x=>x.startsWith('--out='));
 if(flag)writeFileSync(flag.slice(6),JSON.stringify(out,null,2)+'\n');
 console.log(JSON.stringify({head:out.runner_head,reference:out.reference_head,reviewed:out.reviewed,
  receipts:out.receipts_valid,quality:out.diagnostic_quality_gate,
  axis_means:Object.fromEntries(Object.entries(out.axis_metrics).map(([k,v])=>[k,v.mean])),
  causal_unchanged:out.causal.unchanged_answers,causal_changed:out.causal.changed_answers,
  independent:'NOT_ATTESTED',original_artifact_download:'NOT_PERFORMED'}));
}
