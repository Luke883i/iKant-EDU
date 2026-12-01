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
const baseline=git('rev-parse','HEAD'),testFile='test/scientific-validation.test.mjs';
const core='src/core.mjs',provider='src/openai-responses.mjs';
const attacks=[
  [
    "referent",
    "src/faculties.mjs",
    "if(q.entity!==s.entity)return 'DISTINCT_ENTITY';",
    "if(false)return 'DISTINCT_ENTITY';",
    "Research proposition:"
  ],
  [
    "memory_scope",
    "src/core.mjs",
    "if(relation==='DISTINCT_ENTITY'||relation==='DISTINCT_RELATION')return {...h,score:0};",
    "if(false)return {...h,score:0};",
    "Research retrieval:"
  ],
  [
    "focus_binding",
    "src/core.mjs",
    "local_binding:status==='LOCAL_EXACT_MATCH_NOT_AUTHORIZED'?",
    "local_binding:status==='LOCAL_EXACT_MATCH_NOT_AUTHORIZED'||status==='LOCAL_SEMANTIC_CANDIDATE_NOT_AUTHORIZED'?",
    "Research focus:"
  ],
  [
    "revision_consumer",
    "src/core.mjs",
    "control.mode=proposedMode;",
    "control.mode=mode;",
    "Research revision:"
  ],
  [
    "focus_admission",
    "src/core.mjs",
    "const valid=matched&&scoped&&scoped.independent_support_families>0&&",
    "const valid=scoped&&scoped.independent_support_families>0&&",
    "Research decision:"
  ],
  [
    "shard_overlap",
    "scripts/scientific-validation-check.mjs",
    "assert.equal(r.rootStart,i*size,'SHARD_GAP_OR_OVERLAP');",
    "void r.rootStart;",
    "Research aggregation:"
  ]
];
const run=pattern=>spawnSync(process.execPath,['--test','--test-name-pattern='+pattern,testFile],{cwd:root,encoding:'utf8',timeout:135000,maxBuffer:2**20});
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
  git('-c','user.name=Mutation Test Fixture','-c','user.email=mutation@example.invalid','commit','-qm','test-only scientific validation mutant');
  const mutated=run(pattern),output=(mutated.stdout??'')+'\n'+(mutated.stderr??'');
  const killed=!mutated.error&&mutated.status!==0&&output.includes('not ok')&&output.includes(pattern)&&/# fail [1-9]/.test(output);
  results.push({id,outcome:killed?'KILLED':mutated.status===0?'SURVIVED':'INVALID',mutant_commit:git('rev-parse','HEAD'),
   first_negative:output.split('\n').find(x=>x.startsWith('not ok '))??null});
  git('reset','--hard',baseline);
 }
}finally{git('reset','--hard',baseline);}
console.log(JSON.stringify({schema:'ikant-scientific-validation-physical-falsification/1',source:baseline,results},null,2));
if(results.length!==attacks.length||results.some(x=>x.outcome!=='KILLED'))process.exitCode=1;
