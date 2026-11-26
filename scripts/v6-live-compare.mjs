import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {openAIProviderFromEnvironment} from '../src/openai-responses.mjs';
import {runPairedComparison} from '../src/paired-llm.mjs';
export function authorizeLiveEvaluation(env=process.env,{limit}={}){
 if(env.IKANT_EVAL_REMOTE_APPROVED!=='1')throw Error('REMOTE_EVALUATION_REQUIRES_EXPLICIT_OPERATOR_APPROVAL');
 if(env.IKANT_PROVIDER_KIND!=='openai-responses')throw Error('REMOTE_EVALUATION_REQUIRES_OPENAI_RESPONSES');
 if(!Number.isSafeInteger(limit)||limit<1||limit>10)throw Error('REMOTE_EVALUATION_LIMIT_1_TO_10');
 if(!env.OPENAI_API_KEY||!env.IKANT_OPENAI_MODEL)throw Error('REMOTE_EVALUATION_CREDENTIALS_OR_MODEL_MISSING');
 return {status:'OPERATOR_CONFIG_PRESENT_NOT_CONSENT_OR_HOST_APPROVAL',
  max_requests:limit*5,unit:'PUBLIC_PREDECLARED_QUESTION',requires_blind_reviewer:true};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const flag=process.argv.find(x=>x.startsWith('--limit='));
 const out=process.argv.find(x=>x.startsWith('--out='));
 const limit=flag?Number(flag.slice(8)):null;
 try{
  const admission=authorizeLiveEvaluation(process.env,{limit});
  const dataset=JSON.parse(readFileSync(new URL('../checks/v5-behavioral-corpus.json',import.meta.url),'utf8'));
  const provider=openAIProviderFromEnvironment(process.env);
  const report=await runPairedComparison({cases:dataset.cases.slice(0,limit),provider});
  const data={...report,admission,quality_goal_3_4:'NOT_ATTESTED',
   blinded_review:'NOT_PERFORMED',provider_snapshot_identity:'MODEL_ALIAS_NOT_VERIFIED',
   note:'Remote LLM outputs, if collected, do not attest an independent 3.4/4 quality score.'};
  if(out)writeFileSync(out.slice(6),JSON.stringify(data,null,2)+'\n');
  console.log(JSON.stringify({model:report.model,questions:report.questions,
   remote_calls:report.remote_calls_declared,report_saved:!!out,
   quality:'NOT_ATTESTED',causal_gain:'NOT_ATTESTED'}));
 }catch(e){
  console.error(String(e?.message??'REMOTE_EVALUATION_FAILED').replace(/sk-[a-zA-Z0-9_-]+/g,'[REDACTED]'));
  process.exitCode=2;
 }
}
