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
const baseline=git('rev-parse','HEAD'),testFile='test/cognitive-qualification.test.mjs';
const core='src/core.mjs',provider='src/openai-responses.mjs';
const attacks=[
  [
    "coherence_call",
    "src/core.mjs",
    "evaluateCentralCoherence(input,control,{ablateReticulum,ablateFaculties,ablateCognitiveDelta,baselineControl,utilityDiagnostic:cognitionMode==='COMPLETE'&&process.env.IKANT_COGNITIVE_UTILITY_MODE==='ON'})",
    "evaluateCentralCoherence(input,control,{ablateReticulum,ablateFaculties,baselineControl,utilityDiagnostic:cognitionMode==='COMPLETE'&&process.env.IKANT_COGNITIVE_UTILITY_MODE==='ON'})",
    "Qualification delta attribution:"
  ],
  [
    "single_lesion",
    "src/core.mjs",
    "ablateGraph:opts.ablateGraph===true||flag==='graph',ablateFaculties,\n      ablateCognitiveDelta:opts.ablateCognitiveDelta===true",
    "ablateGraph:opts.ablateGraph===true||flag==='graph',ablateFaculties,\n      ablateCognitiveDelta:false",
    "Qualification delta attribution:"
  ],
  [
    "joint_lesion",
    "src/core.mjs",
    "ablateFaculties:{...flags,social:true,planning:true},\n    ablateCognitiveDelta:opts.ablateCognitiveDelta===true",
    "ablateFaculties:{...flags,social:true,planning:true},\n    ablateCognitiveDelta:false",
    "Qualification delta attribution:"
  ],
  [
    "counterfactual_call",
    "src/core.mjs",
    "counterfactual:counterfactual(input,control,{ablateReticulum,ablateFaculties,ablateCognitiveDelta})",
    "counterfactual:counterfactual(input,control)",
    "Qualification delta attribution:"
  ],
  [
    "counterfactual_masks",
    "src/core.mjs",
    "evaluateCausalLesion(input,{...opts,ablateReticulum:true,ablateGraph:true})",
    "evaluateCausalLesion(input,{ablateReticulum:true,ablateGraph:true})",
    "Qualification existing lesions:"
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
  git('-c','user.name=Mutation Test Fixture','-c','user.email=mutation@example.invalid','commit','-qm','test-only cognitive qualification mutant');
  const mutated=run(pattern),output=(mutated.stdout??'')+'\n'+(mutated.stderr??'');
  const killed=!mutated.error&&mutated.status!==0&&output.includes('not ok')&&output.includes(pattern)&&/# fail [1-9]/.test(output);
  results.push({id,outcome:killed?'KILLED':mutated.status===0?'SURVIVED':'INVALID',mutant_commit:git('rev-parse','HEAD'),
   first_negative:output.split('\n').find(x=>x.startsWith('not ok '))??null});
  git('reset','--hard',baseline);
 }
}finally{git('reset','--hard',baseline);}
console.log(JSON.stringify({schema:'ikant-cognitive-qualification-physical-falsification/1',source:baseline,results},null,2));
if(results.length!==attacks.length||results.some(x=>x.outcome!=='KILLED'))process.exitCode=1;
