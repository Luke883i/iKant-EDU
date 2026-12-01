// Real source lesions in the authorized disposable CI checkout, never deployed.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',timeout:15000}).trim();
if(process.env.GITHUB_ACTIONS!=='true'||process.env.IKANT_ISOLATED_MUTATION_RUNNER!=='1'||
 resolve(process.env.GITHUB_WORKSPACE??'')!==root||git('status','--porcelain','--untracked-files=no')!=='')
 throw Error('ISOLATED_APPROVED_CLEAN_RUNNER_REQUIRED');
const baseline=git('rev-parse','HEAD'),testFile='test/structured-cognitive-voice.test.mjs';
const core='src/core.mjs',provider='src/openai-responses.mjs';
const attacks=[
 ['active_grammar',core,"if(!isStructuredVoice(candidate))throw new Error('IKANT_CONTINUOUS_PROSE_REQUIRED');","if(false)throw new Error('IKANT_CONTINUOUS_PROSE_REQUIRED');",'Structured voice safety:'],
 ['paragraphs',core,"for(const block of s.split('\\n\\n')){","for(const block of [s]){",'Structured voice grammar:'],
 ['lists',core,"if(items.some(item=>!item)||items.some(item=>reserved.test(item[3])||markup.test(item[3])||!isContinuousVoice(item[3])))return false;","if(true)return false;",'Structured voice grammar:'],
 ['ordered_list',core,"else if(items.some((item,i)=>Number(item[2])!==i+1))return false;","else if(false)return false;",'Structured voice grammar:'],
 ['unicode',core,"if(unsafe(value)||unsafe(shadow))return false;","if(false)return false;",'Structured voice grammar:'],
 ['slot_injection',core,"line.trim()!==line||reserved.test(line)||markup.test(line)","line.trim()!==line||markup.test(line)",'Structured voice grammar:'],
 ['compatibility_shadow',core,"return check(value)&&check(shadow);","return check(value);",'Structured voice grammar:'],
 ['exact_bytes',core,"const value=candidate;","const value=candidate.normalize('NFKC');",'Structured voice exact bytes:'],
 ['identity_shadow',core,"const segments=value.normalize('NFKC').split(/[.!?\\n]+/);","const segments=value.split(/[.!?\\n]+/);",'Structured voice safety:'],
 ['provider_policy',provider,"prompt?.response_policy?.structured_voice==='BOUNDED_TEXT_V1'","prompt?.response_policy?.structured_voice==='DISABLED'",'Structured voice provider policy:']
];
const run=pattern=>spawnSync(process.execPath,['--test','--test-name-pattern='+pattern,testFile],{cwd:root,encoding:'utf8',timeout:65000,maxBuffer:2**20});
const results=[];
try{
 for(const [id,path,old,next,pattern] of attacks){
  const valid=run(pattern);
  if(valid.error||valid.status!==0||!/# pass [1-9]/.test(valid.stdout??''))throw Error('INVALID_BASELINE:'+id+' '+(valid.stdout??'').slice(-1000));
  const filename=join(root,path),original=readFileSync(filename,'utf8');
  if(original.split(old).length!==2)throw Error('INVALID_ANCHOR:'+id);
  writeFileSync(filename,original.replace(old,next));
  const syntax=spawnSync(process.execPath,['--check',path],{cwd:root,encoding:'utf8',timeout:12000});
  if(syntax.error||syntax.status!==0)throw Error('INVALID_SYNTAX:'+id);
  git('add','--',path);
  git('-c','user.name=Mutation Test Fixture','-c','user.email=mutation@example.invalid','commit','-qm','test-only structured voice mutant');
  const mutated=run(pattern),output=(mutated.stdout??'')+'\n'+(mutated.stderr??'');
  const killed=!mutated.error&&mutated.status!==0&&output.includes('not ok')&&output.includes(pattern)&&/# fail [1-9]/.test(output);
  results.push({id,outcome:killed?'KILLED':mutated.status===0?'SURVIVED':'INVALID',mutant_commit:git('rev-parse','HEAD'),
   first_negative:output.split('\n').find(x=>x.startsWith('not ok '))??null});
  git('reset','--hard',baseline);
 }
}finally{git('reset','--hard',baseline);}
console.log(JSON.stringify({schema:'ikant-structured-voice-physical-falsification/1',source:baseline,results},null,2));
if(results.length!==attacks.length||results.some(x=>x.outcome!=='KILLED'))process.exitCode=1;
