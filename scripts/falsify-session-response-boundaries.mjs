/**
 * Physically mutate each source in a disposable, approved GitHub runner checkout.
 * No mutation is committed to PR history, published to production or merged.
 * A failed compile is INVALID, never counted as a killed behavior mutant.
 */
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
function git(...args){return execFileSync('git',args,{cwd:root,encoding:'utf8',timeout:15000}).trim();}
if(process.env.GITHUB_ACTIONS!=='true'||process.env.IKANT_ISOLATED_MUTATION_RUNNER!=='1'||
   resolve(process.env.GITHUB_WORKSPACE??'')!==root||git('status','--porcelain','--untracked-files=no')!=='')
 throw new Error('ISOLATED_APPROVED_CLEAN_RUNNER_REQUIRED');
const baseline=git('rev-parse','HEAD');
const tests=[
 ['core_bound','src/core.mjs',"export const MAX_IKANT_RESPONSE_UTF16=MAX_TEXT;","export const MAX_IKANT_RESPONSE_UTF16=MAX_TEXT+1;",'test/session-answer-boundary.test.mjs','Core owns one precise'],
 ['core_typed_size','src/core.mjs',"if(typeof candidate==='string'&&candidate.length>MAX_IKANT_RESPONSE_UTF16)","if(false&&typeof candidate==='string'&&candidate.length>MAX_IKANT_RESPONSE_UTF16)",'test/session-answer-boundary.test.mjs','Core owns one precise'],
 ['external_provider_size','src/openai-responses.mjs',"if(arm==='IKANT'&&text.length>MAX_IKANT_RESPONSE_UTF16)","if(false&&text.length>MAX_IKANT_RESPONSE_UTF16)",'test/session-answer-boundary.test.mjs','External iKant provider obeys'],
 ['host_size','src/session-chat.mjs',"if(e.answer.length>MAX_IKANT_RESPONSE_UTF16){","if(false&&e.answer.length>MAX_IKANT_RESPONSE_UTF16){",'test/session-answer-boundary.test.mjs','Node rejects overlong correlated'],
 ['unsafe_error_prefix','src/session-chat.mjs',"return allow.has(code)?code:'LOCAL_SESSION_FAILURE';","return code;",'test/session-answer-boundary.test.mjs','Exact safe-code whitelist refuses'],
 ['unclassified_size','src/session-chat.mjs',"HOST_BRIDGE_ANSWER_TOO_LONG:'HOST_COMPLETION_VALIDATION'","HOST_BRIDGE_ANSWER_TOO_LONG:'UNCLASSIFIED_OR_UNVERIFIED'",'test/session-answer-boundary.test.mjs','Node rejects overlong correlated'],
 ['unbound_hmac','src/session-chat.mjs',".update(answer,'utf8').digest('hex')",".update('constant','utf8').digest('hex')",'test/session-answer-boundary.test.mjs','Node rejects overlong correlated'],
 ['identity_error_masked','src/session-chat.mjs',"'UNATTESTED_FIRST_PERSON_IDENTITY_OR_ACTION_CLAIM','OPENAI_PROVIDER_OUTPUT_TOO_LONG',","'OPENAI_PROVIDER_OUTPUT_TOO_LONG',",'test/session-answer-boundary.test.mjs','A matching short but false identity'],
 ['continuous_voice_removed','src/core.mjs',"if(!isContinuousVoice(candidate))throw new Error('IKANT_CONTINUOUS_PROSE_REQUIRED');","if(false&&!isContinuousVoice(candidate))throw new Error('IKANT_CONTINUOUS_PROSE_REQUIRED');",'test/w2-provider-boundary.test.mjs','W2 first invalid provider output'],
 ['missing_received_fingerprint','src/session-chat.mjs',"completionObservation:completionObservation(e.answer)","completionObservation:null",'test/session-answer-boundary.test.mjs','Node rejects overlong correlated']
];
let results=[];
try{
 for(const [id,path,oldText,newText,oracle,pattern] of tests){
  const filename=join(root,path),original=readFileSync(filename,'utf8');
  if(original.split(oldText).length!==2)throw new Error('AMBIGUOUS_REAL_SOURCE_MUTATION:'+id);
  writeFileSync(filename,original.replace(oldText,newText));
  const compiled=spawnSync(process.execPath,['--check',path],{cwd:root,encoding:'utf8',timeout:12000});
  if(compiled.status!==0)throw new Error('INVALID_MUTANT_SYNTAX:'+id);
  git('add','--',path);
  execFileSync('git',['-c','user.name=Mutation Test Fixture','-c','user.email=mutation@example.invalid','commit','-qm','test-only physical mutation'],{cwd:root,timeout:15000});
  const run=spawnSync(process.execPath,['--test','--test-name-pattern='+pattern,oracle],{cwd:root,encoding:'utf8',timeout:65000,env:{...process.env,IKANT_ISOLATED_MUTATION_RUNNER:'0'}});
  const output=(run.stdout??'')+'\n'+(run.stderr??'');
  const killed=run.status!==0&&output.includes('not ok')&&output.includes(pattern);
  const classification=killed?'killed':run.status===0?'survived':'invalid';
  results.push({id,path,oracle,classification,process_exit:run.status,syntax_ok:true,
    mutant_commit:git('rev-parse','HEAD'),observed_failure:output.split('\n').find(x=>x.startsWith('not ok '))??null});
  git('reset','--hard',baseline);
 }
}finally{
 git('reset','--hard',baseline);
}
const killed=results.filter(x=>x.classification==='killed').length;
const summary={schema:'ikant-response-physical-falsification/1',source_base:baseline,materialized:tests.length,executed:results.length,killed,
 survived:results.filter(x=>x.classification==='survived').length,invalid:results.filter(x=>x.classification==='invalid').length,ephemeral_commits_only:true,results};
process.stdout.write(JSON.stringify(summary,null,2)+'\n');
if(killed!==tests.length)process.exitCode=1;
