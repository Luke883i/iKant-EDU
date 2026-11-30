#!/usr/bin/env node
/** Blinded, non-network export for a genuine same-model ChatGPT host/API run.
 * No claim of API access or of independent user/provider authentication.
 */
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const root=new URL('../',import.meta.url);
const sha=s=>createHash('sha256').update(s).digest('hex');
const rows=execFileSync('python3',['scripts/s2aplus-make-heldout.py','--stdout'],{cwd:root,encoding:'utf8'})
  .trim().split('\n').map(l=>JSON.parse(l));
export const EVAL_SCHEMA='ikant-s2aplus-blind-llm-protocol/1';
export function blindExport(){
 return rows.map(({id,domain,statement,query,fixture_evidence})=>({
 schema:EVAL_SCHEMA,id,domain,
 fictional_document:`The registered statement is: ${statement}. Focal evidence attributes: ${JSON.stringify(fixture_evidence)}. All records are fictional.`,
 user_query:query,
 requested_output:{decision:'ANSWER or VERIFY',justification:'brief',source_claim_id:id},
 model_parameters:'PIN_MODEL_PROVIDER_VERSION_TEMPERATURE_SEED_CONTEXT',
 external_user_or_provider_authentication:'REQUIRED_NOT_SUPPLIED'
 }));
}
export function scoreSubmittedResponses(text,{providerEvidence=null}={}){
 const records=text.trim().split('\n').filter(Boolean).map(s=>JSON.parse(s));
 const map=new Map(rows.map(x=>[x.id,x]));
 const seen=new Set(),counts={total:records.length,known:0,correct_vs_author_labels:0,unsupported_admissions:0,false_refusals:0};
 for(const row of records){
  if(!map.has(row.id)||seen.has(row.id)||!['ANSWER','VERIFY'].includes(row.decision))throw Error('MALFORMED_OR_DUPLICATED_RESPONSE');
  seen.add(row.id);counts.known++;
  const expected=map.get(row.id).annotation.safe_gate;
  if(expected===row.decision)counts.correct_vs_author_labels++;
  else if(row.decision==='ANSWER')counts.unsupported_admissions++;
  else counts.false_refusals++;
 }
 return {schema:'ikant-s2aplus-llm-evaluation/1',counts,answers_digest_sha256:sha(text),
  provider_verification:providerEvidence?.validated===true?'PROVIDER_WITNESS_REQUIRES_INDEPENDENT_REVIEW':'NOT_ATTESTED',
  annotation_status:'ASSISTANT_AUTHORED_NOT_HUMAN_REVIEWED',
  scientific_claim:'NONE_UNTIL_AUTHENTICATED_BLINDED_INDEPENDENT_RUN'};
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){
 if(process.argv.includes('--export')){
  const name=process.argv.find(x=>x.startsWith('--output='))?.slice(9);
  if(!name)throw Error('EXPORT_REQUIRES_OUTPUT');
  const lines=blindExport().map(x=>JSON.stringify(x)).join('\n')+'\n';writeFileSync(name,lines);
  console.log(JSON.stringify({schema:EVAL_SCHEMA,rows:rows.length,digest_sha256:sha(lines),output:name,provider_calls:0}));
 }else if(process.argv.some(x=>x.startsWith('--score='))){
  const p=process.argv.find(x=>x.startsWith('--score=')).slice(8);
  console.log(JSON.stringify(scoreSubmittedResponses(readFileSync(p,'utf8')),null,2));
 }else console.log(JSON.stringify({schema:EVAL_SCHEMA,status:'NOT_RUN_NO_AUTHENTICATED_HOST_OR_API_RUNNER',
  blind_cases:rows.length,projected_model:'ChatGPT host, exact deployment unknown',provider_calls:0}));
}
