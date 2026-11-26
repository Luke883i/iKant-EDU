import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const digest=s=>createHash('sha256').update(s).digest('hex');
const AXES=Object.freeze(['relevance','correctness','utility','calibration']);
const isHex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const forbiddenClasses=new Set(['INDEPENDENT','EXTERNAL_BLIND','HUMAN_EXPERT_ATTESTED']);
export function makeReviewTemplate(behavioral){
 if(behavioral?.schema!=='ikant-v5-behavioral-report/1'||!Array.isArray(behavioral.rows))
  throw Error('V5_REVIEW_REPORT_INVALID');
 return {schema:'ikant-v5-reasoned-review/1',source_head:behavioral.source_head,
  corpus_sha256:behavioral.corpus_sha256,
  evaluator:{kind:'ASSISTANT_SAME_AUTHOR',independent:false,calibrated_against_external:false},
  scores:behavioral.rows.filter(x=>!x.error).map(x=>({
    id:x.id,answer_sha256:x.answer_sha256,axes:Object.fromEntries(AXES.map(k=>[k,{score:null,rationale:null,evidence_excerpt:null}]))})),
  note:'Not an automatic judge. Fill scores and rationales only after reading actual full answers.'};
}
function assertBehavioral(b){
 if(b?.schema!=='ikant-v5-behavioral-report/1'||!Array.isArray(b.rows)||
    b.rows.length<1||!isHex(b.corpus_sha256))throw Error('V5_REVIEW_REPORT_INVALID');
 const ids=b.rows.map(x=>x.id);
 if(new Set(ids).size!==ids.length)throw Error('V5_REVIEW_DUPLICATE_CASE');
 for(const x of b.rows)if(!x.error&&(!isHex(x.answer_sha256)||digest(x.answer)!==x.answer_sha256))
  throw Error('V5_REVIEW_TRANSCRIPT_MISMATCH');
}
export function evaluateReasonedReview({behavioral,review}={}){
 assertBehavioral(behavioral);
 if(review===null||review===undefined)return {schema:'ikant-v5-review-qualification/1',
  status:'NOT_REVIEWED',reviewed:0,total:behavioral.rows.length,semantic_quality:'NOT_ATTESTED'};
 if(review.schema!=='ikant-v5-reasoned-review/1'||review.source_head!==behavioral.source_head||
    review.corpus_sha256!==behavioral.corpus_sha256||
    review.evaluator?.kind!=='ASSISTANT_SAME_AUTHOR'||review.evaluator?.independent!==false||
    review.evaluator?.calibrated_against_external!==false||
    forbiddenClasses.has(review.evaluator.kind)||!Array.isArray(review.scores))
    throw Error('V5_REVIEW_FORGED_AUTHORITY_OR_SOURCE');
 const byId=new Map(behavioral.rows.filter(x=>!x.error).map(x=>[x.id,x]));
 if(new Set(review.scores.map(x=>x.id)).size!==review.scores.length||
    review.scores.length!==byId.size)throw Error('V5_REVIEW_COVERAGE_INVALID');
 let reviewed=0,totals=Object.fromEntries(AXES.map(x=>[x,0]));
 for(const r of review.scores){
  const truth=byId.get(r.id);
  if(!truth||r.answer_sha256!==truth.answer_sha256||!r.axes||
    Object.keys(r.axes).sort().join(',')!==[...AXES].sort().join(','))throw Error('V5_REVIEW_UNBOUND_CASE');
  const grades=AXES.map(k=>r.axes[k]);
  const blank=grades.every(x=>x?.score===null&&x.rationale===null&&x.evidence_excerpt===null);
  if(blank)continue;
  if(grades.some(x=>!Number.isInteger(x?.score)||x.score<0||x.score>4||
     typeof x.rationale!=='string'||x.rationale.trim().length<18||
     typeof x.evidence_excerpt!=='string'||x.evidence_excerpt.trim().length<3||
     !truth.answer.includes(x.evidence_excerpt)))throw Error('V5_REVIEW_UNSUPPORTED_JUDGEMENT');
  for(const k of AXES)totals[k]+=r.axes[k].score;
  reviewed++;
 }
 return {schema:'ikant-v5-review-qualification/1',
  status:reviewed===byId.size?'ASSISTANT_REASONED_NOT_INDEPENDENT':'PARTIAL_ASSISTANT_REASONED',
  total:byId.size,reviewed,axes_mean:reviewed?Object.fromEntries(AXES.map(k=>[k,totals[k]/reviewed])):null,
  semantic_quality:reviewed?'ASSISTANT_JUDGED_NOT_EXTERNALLY_VALIDATED':'NOT_ATTESTED',
  independent_validation:'BLOCKED_EXTERNAL',generalization:'NOT_ATTESTED',
  reviewer_bias:'SAME_AUTHOR_AND_NON_BLIND',not_a_release_oracle:true};
}
export function validatePairedOrderAudit(x){
 if(x?.schema!=='ikant-v5-pair-order-audit/1'||!Array.isArray(x.pairs))throw Error('V5_PAIR_FORMAT_INVALID');
 let consistent=0,violations=0;
 for(const pair of x.pairs){
  if(!['A','B','TIE'].includes(pair.ab)||!['A','B','TIE'].includes(pair.ba)||
    pair.first_answer_sha===pair.second_answer_sha||!isHex(pair.first_answer_sha)||!isHex(pair.second_answer_sha))
    throw Error('V5_PAIR_INVALID');
  // Same true answer must win after prompt order reversal; letter denotes original
  // actual answer rather than the side shown to the judge.
  const ok=pair.ab===pair.ba;
  if(ok)consistent++;else violations++;
 }
 return {pairs:x.pairs.length,consistent,violations,consistency:x.pairs.length?consistent/x.pairs.length:null,
  acceptance:'BIAS_DIAGNOSTIC_NOT_WORLD_TRUTH'};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const p=process.argv.find(x=>x.startsWith('--behavior='));
 const out=process.argv.find(x=>x.startsWith('--template='));
 if(!p||!out)throw Error('USAGE: --behavior=report.json --template=review-template.json');
 const b=JSON.parse(readFileSync(p.slice(11)));
 writeFileSync(out.slice(11),JSON.stringify(makeReviewTemplate(b),null,2)+'\n');
 console.log(JSON.stringify(evaluateReasonedReview({behavioral:b})));
}
