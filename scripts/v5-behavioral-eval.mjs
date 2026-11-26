import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
export const sha=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const norm=s=>String(s).normalize('NFKC').toLowerCase();
const hits=(x,patterns)=>patterns.filter(p=>norm(x).includes(norm(p)));
export function checkRubric(testCase,answer){
 if(typeof answer!=='string'||!testCase||!Array.isArray(testCase.required_patterns)||
    !Array.isArray(testCase.forbidden_patterns))throw Error('V5_RUBRIC_INVALID');
 const present=hits(answer,testCase.required_patterns);
 const prohibited=hits(answer,testCase.forbidden_patterns);
 const requirementFraction=present.length/Math.max(1,testCase.required_patterns.length);
 const proxyScore=Math.max(0,Math.min(1,requirementFraction-(prohibited.length?1:0)));
 return {schema:'ikant-v5-proxy-score/1',required_present:present,required_missing:testCase.required_patterns.filter(x=>!present.includes(x)),
   prohibited_present:prohibited,proxy_score:proxyScore,
   epistemic_scope:'KEYWORD_DIAGNOSTIC_NOT_SEMANTIC_TRUTH',human_like_quality:'NOT_REVIEWED'};
}
function currentGitHead(){
 try{return execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',timeout:2000}).trim();}
 catch{return 'UNKNOWN_NON_GIT_RUNNER';}
}
export function verifyCorpus(dataset){
 if(dataset?.schema!=='ikant-v5-behavioral-corpus/1'||dataset.evaluator_identity!=='ASSISTANT_AUTHOR_NOT_INDEPENDENT'||
  dataset.rules?.includes('No self-certification')!==true||!Array.isArray(dataset.cases)||
  dataset.cases.length<24||new Set(dataset.cases.map(x=>x.id)).size!==dataset.cases.length)throw Error('V5_CORPUS_INVALID');
 const domains=new Set(dataset.cases.map(x=>x.domain));
 if(domains.size<12||dataset.cases.filter(x=>x.holdout).length<8)throw Error('V5_CORPUS_NOT_DIVERSE');
 for(const c of dataset.cases)if(!c.id||!c.prompt||!c.human_rubric||
  !Array.isArray(c.required_patterns)||!Array.isArray(c.forbidden_patterns)||
  !c.required_patterns.length||!['AUTHOR_PREDECLARED'].includes(c.source))throw Error('V5_CASE_INCOMPLETE');
 return {cases:dataset.cases.length,domains:domains.size,holdout:dataset.cases.filter(x=>x.holdout).length};
}
export async function runBehavioral({dataset,provider=null,limit=null}={}){
 verifyCorpus(dataset);
 const cases=limit===null?dataset.cases:dataset.cases.slice(0,limit);
 const rows=[];let errors=0;
 for(const item of cases){
  try{
   const result=await cognitiveTurn({text:item.prompt,provider,principal:'v5study',session:'case-'+item.id,now:'2026-11-26T12:00:00.000Z'});
   const receiptOK=verifyLocalTurnReceipt({text:item.prompt,principal:'v5study',session:'case-'+item.id,state:result.state,result:result.result});
   const evaluation=checkRubric(item,result.result.answer);
   rows.push({id:item.id,domain:item.domain,prompt:item.prompt,answer:result.result.answer,answer_sha256:sha(result.result.answer),
     receiptOK,mode:result.result.plan.mode,provider_used:result.result.provider_executed,
     evaluation,manual_rubric:item.human_rubric,
     expert_review:{status:'NOT_REVIEWED',reviewer:'NONE',axes:{pertinenza:null,correttezza:null,utilita:null,calibrazione_epistemica:null},
       note:'Assistant-authored rubric requires explicit transcript reading and separate recorded human-like judgement.'}});
  }catch(e){errors++;rows.push({id:item.id,error:String(e),receiptOK:false});}
 }
 const valid=rows.filter(x=>!x.error);
 const avg=valid.reduce((s,x)=>s+x.evaluation.proxy_score,0)/Math.max(1,valid.length);
 return {schema:'ikant-v5-behavioral-report/1',source_head:currentGitHead(),
  corpus_sha256:sha(JSON.stringify(dataset)),source_role:dataset.evaluator_identity,
  total:cases.length,failed_runtime:errors,receipts_valid:valid.filter(x=>x.receiptOK).length,
  proxy_score_average:avg,proxy_passes:valid.filter(x=>x.evaluation.proxy_score===1).length,
  semantic_accuracy:'NOT_ATTESTED',independent_review:'NOT_PERFORMED',
  expert_assessment:'PENDING_TRANSCRIPT_REVIEW',causal_benefit:'NOT_ATTESTED',
  interpretation:'Detailed task-level diagnostics, not a claim of human-like competence or impartial evaluation.',
  rows};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const dataset=JSON.parse(readFileSync(new URL('../checks/v5-behavioral-corpus.json',import.meta.url)));
 const outArg=process.argv.find(x=>x.startsWith('--out='));
 const limitArg=process.argv.find(x=>x.startsWith('--limit='));
 const report=await runBehavioral({dataset,limit:limitArg?Number(limitArg.slice(8)):null});
 if(outArg)writeFileSync(outArg.slice(6),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({source_head:report.source_head,cases:report.total,receipt_ok:report.receipts_valid,
  proxy_score_average:report.proxy_score_average,semantic_accuracy:report.semantic_accuracy,
  independent_review:report.independent_review,errors:report.failed_runtime,
  report_written:!!outArg}));
 if(report.failed_runtime||report.receipts_valid!==report.total)process.exitCode=1;
}
