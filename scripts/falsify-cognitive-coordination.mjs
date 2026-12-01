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
const baseline=git('rev-parse','HEAD'),testFile='test/cognitive-coordination.test.mjs';
const core='src/core.mjs',provider='src/openai-responses.mjs';
const attacks=[
  [
    "recall_mode",
    "src/core.mjs",
    "if(!ablateReticulum && intent.kind==='RECALL'&&memory.length>0)return 'RECALL_WITH_CONTEXT';",
    "if(false)return 'RECALL_WITH_CONTEXT';",
    "Coordination factorial:"
  ],
  [
    "delta_consumer",
    "src/core.mjs",
    "control.mode=proposedMode;",
    "control.mode=mode;",
    "Coordination factorial:"
  ],
  [
    "paraphrase_relevance",
    "src/core.mjs",
    "if(relation==='EQUIVALENT')return 'SEMANTIC';",
    "if(relation==='EQUIVALENT')return 'NONE';",
    "Coordination factorial:"
  ],
  [
    "foreign_memory",
    "src/core.mjs",
    "if(relation==='DISTINCT_ENTITY'||relation==='DISTINCT_RELATION')return {...h,score:0};",
    "if(false)return {...h,score:0};",
    "Coordination factorial:"
  ],
  [
    "provider_control",
    "src/core.mjs",
    "mode:plan.mode,steps:plan.decomposition",
    "mode:'ANSWER',steps:plan.decomposition",
    "Coordination factorial:"
  ],
  [
    "shadow_observation",
    "src/core.mjs",
    "const centralSelfLens=focusMode==='OFF'?null:deriveSelfLens(next,",
    "const centralSelfLens=null&&deriveSelfLens(next,",
    "Coordination factorial:"
  ]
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
  git('-c','user.name=Mutation Test Fixture','-c','user.email=mutation@example.invalid','commit','-qm','test-only cognitive coordination mutant');
  const mutated=run(pattern),output=(mutated.stdout??'')+'\n'+(mutated.stderr??'');
  const killed=!mutated.error&&mutated.status!==0&&output.includes('not ok')&&output.includes(pattern)&&/# fail [1-9]/.test(output);
  results.push({id,outcome:killed?'KILLED':mutated.status===0?'SURVIVED':'INVALID',mutant_commit:git('rev-parse','HEAD'),
   first_negative:output.split('\n').find(x=>x.startsWith('not ok '))??null});
  git('reset','--hard',baseline);
 }
}finally{git('reset','--hard',baseline);}
console.log(JSON.stringify({schema:'ikant-cognitive-coordination-physical-falsification/1',source:baseline,results},null,2));
if(results.length!==attacks.length||results.some(x=>x.outcome!=='KILLED'))process.exitCode=1;
