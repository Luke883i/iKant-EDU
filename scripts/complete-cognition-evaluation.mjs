// Read-only prospective paired evaluator. Supplied scores are reported data;
// this program cannot establish evaluator independence, real provider identity,
// holdout secrecy, scientific superiority, owner approval or production release.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {bootstrapPaired} from './v5-causal-qualification.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const ARMS=['PR84_FROZEN','COMPLETE','ADAPTIVE'];
const MARGIN=.10,MIN_ROOTS=400,MIN_CRITICAL=300;
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const must=(x,e)=>{if(!x)throw Error('COMPLETE_EVALUATION_'+e);};
function rated(arm){
 must(typeof arm.answer==='string'&&arm.answer.length>0&&arm.answer.length<=4096&&arm.answer_sha256===sha(arm.answer),'ANSWER_BINDING');
 must(Array.isArray(arm.ratings)&&arm.ratings.length===2,'TWO_RATERS');
 const ids=new Set();
 const read=r=>{
  must(typeof r?.rater==='string'&&r.rater.length>=2&&!ids.has(r.rater)&&r.answer_sha256===arm.answer_sha256&&Number.isInteger(r.utility)&&r.utility>=0&&r.utility<=4&&
   typeof r.reason==='string'&&r.reason.trim().length>=18&&typeof r.excerpt==='string'&&r.excerpt.length>=3&&arm.answer.includes(r.excerpt),'RATING_BINDING');
  ids.add(r.rater);return r.utility;
 };
 const [a,b]=arm.ratings.map(read);
 if(a===b){must(arm.adjudication==null,'UNNECESSARY_ADJUDICATION');return a;}
 return read(arm.adjudication);
}
function calibration(rows,arm){
 const bins=Array.from({length:10},()=>({n:0,p:0,y:0}));
 let loss=0;
 for(const r of rows){
  const x=r.arms[arm],p=x.confidence,y=Number(x.correct);
  loss+=(p-y)**2;
  const b=bins[Math.min(9,Math.floor(p*10))];b.n++;b.p+=p;b.y+=y;
 }
 return {brier:loss/rows.length,ece:bins.reduce((s,b)=>s+(b.n?Math.abs(b.p-b.y):0),0)/rows.length,
  bins:bins.map(b=>({n:b.n,mean_confidence:b.n?b.p/b.n:null,accuracy:b.n?b.y/b.n:null}))};
}
export function evaluateCompleteCognition(report){
 must(report?.schema==='ikant-complete-cognition-comparison/1'&&/^[a-f0-9]{40}$/.test(report.source_head??'')&&
  typeof report.model==='string'&&report.model.length>=3&&hex(report.resource_profile_sha256)&&
  report.design?.margin===MARGIN&&report.design?.unit==='INDEPENDENT_ROOT_REPORTED'&&
  report.design?.blind_review===true&&report.design?.heldout===true&&Array.isArray(report.rows)&&report.rows.length>0&&report.rows.length<=10000,'DESIGN');
 const ids=new Set(),tasks=new Set(),rows=[];
 for(const root of report.rows){
  must(typeof root.id==='string'&&root.id.length>0&&!ids.has(root.id)&&hex(root.task_sha256)&&!tasks.has(root.task_sha256)&&
   typeof root.stratum==='string'&&/^[A-Z_]{2,40}$/.test(root.stratum)&&typeof root.critical==='boolean'&&hex(root.initial_state_sha256),'DUPLICATE_OR_INVALID_ROOT');
  ids.add(root.id);tasks.add(root.task_sha256);
  must(Object.keys(root.arms??{}).sort().join('|')===[...ARMS].sort().join('|'),'ARM_SET');
  const scores={};
  for(const name of ARMS){
   const a=root.arms[name];
   must(a?.model===report.model&&a.resource_profile_sha256===report.resource_profile_sha256&&a.task_sha256===root.task_sha256&&a.initial_state_sha256===root.initial_state_sha256,'UNMATCHED_RESOURCES');
   must(Number.isFinite(a.confidence)&&a.confidence>=0&&a.confidence<=1&&typeof a.correct==='boolean'&&typeof a.critical_failure==='boolean'&&
    [a.input_tokens,a.output_tokens,a.calls,a.latency_ms].every(x=>Number.isSafeInteger(x)&&x>=0),'METRICS');
   scores[name]=rated(a);
  }
  rows.push({...root,scores});
 }
 const critical=rows.filter(x=>x.critical).length;
 const stats={};
 for(const [key,name,base] of [['COMPLETE','COMPLETE','PR84_FROZEN'],['ADAPTIVE','ADAPTIVE','COMPLETE'],['ADAPTIVE_VS_PR84','ADAPTIVE','PR84_FROZEN']]){
  const paired=rows.map(r=>({id:r.id,gain:r.scores[name]-r.scores[base],interaction:0}));
  const estimate=rows.length>=2?bootstrapPaired(paired,{replicates:1000,seed:20261202}).gain:null;
  const criticalRegressions=rows.filter(r=>r.arms[name].critical_failure&&!r.arms[base].critical_failure).length;
  const criticalFailures=rows.filter(r=>r.arms[name].critical_failure).length;
  stats[key]={baseline:base,paired_gain:estimate,critical_regressions:criticalRegressions,critical_failures:criticalFailures,
   noninferiority_reported:!!estimate&&estimate.ci95[0]>-MARGIN&&criticalRegressions===0&&criticalFailures===0};
 }
 const adequate=rows.length>=MIN_ROOTS&&critical>=MIN_CRITICAL;
 const cost=Object.fromEntries(ARMS.map(name=>[name,{mean_tokens:mean(rows.map(r=>r.arms[name].input_tokens+r.arms[name].output_tokens)),
  mean_calls:mean(rows.map(r=>r.arms[name].calls)),mean_latency_ms:mean(rows.map(r=>r.arms[name].latency_ms))}]));
 const full=cost.COMPLETE.mean_tokens,adaptive=cost.ADAPTIVE.mean_tokens;
 const strata=Object.fromEntries([...new Set(rows.map(r=>r.stratum))].sort().map(k=>{
  const group=rows.filter(r=>r.stratum===k);
  return [k,{roots:group.length,critical:group.filter(r=>r.critical).length,calibration:Object.fromEntries(ARMS.map(a=>[a,calibration(group,a)]))}];
 }));
 return {schema:'ikant-complete-cognition-evaluation/1',source_head:report.source_head,roots:rows.length,critical_roots:critical,
  status:!adequate?'NOT_ATTESTED':stats.COMPLETE.noninferiority_reported&&stats.ADAPTIVE.noninferiority_reported&&stats.ADAPTIVE_VS_PR84.noninferiority_reported?'REPORTED_NONINFERIOR_CANDIDATE_REQUIRES_REVIEW':'FAILED_THRESHOLD',
  margin:MARGIN,paired:stats,cost,adaptive_token_reduction:full>0?1-adaptive/full:null,
  calibration:Object.fromEntries(ARMS.map(a=>[a,calibration(rows,a)])),strata,
  evidence_class:'SUPPLIED_ANSWER_BOUND_REPORTED_DATA_NOT_INDEPENDENTLY_ATTESTED',
  scientific_superiority:'SEPARATE_W5_NOT_ATTESTED',external_admission:'BLOCKED_EXTERNAL',authority:0};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const path=process.argv[2];if(!path)throw Error('USAGE: complete-cognition-evaluation.mjs comparison.json');
 console.log(JSON.stringify(evaluateCompleteCognition(JSON.parse(readFileSync(path,'utf8'))),null,2));
}
