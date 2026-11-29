#!/usr/bin/env node
/** Physical Git source lesions, independently expected counterexamples, no
 * finite-mask simulation or permission to claim ChatGPT platform execution. */
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const check=join(root,'scripts/k4-dual-surface-check.mjs');
const file='contracts/k4-dual-surface-dod.json',roadmap='contracts/canonical-roadmap.json';
const mutations=[
 {id:'EDU_DEPENDS_ON_RENDER',file,modify:x=>{x.global_gates[0].requires_k3=true;return x;},oracle:'K4_GATE_COVERAGE_OR_DEPENDENCY'},
 {id:'REAL_IDENTITY_DROPPED_FROM_MCP',file,modify:x=>{x.global_gates[1].requires=x.global_gates[1].requires.filter(i=>i!=='K2_OAUTH_REAL');return x;},oracle:'K4_FALSE_EDU_RENDER_DEPENDENCY'},
 {id:'DUAL_SURFACE_GATE_ERASED',file,modify:x=>{x.global_gates.pop();return x;},oracle:'K4_GATE_COVERAGE_OR_DEPENDENCY'},
 {id:'EDU_PROJECT_FALSE_SUCCESS',file,modify:x=>{x.leaves.find(y=>y.id==='E03').status='PASS_SCOPED';return x;},oracle:'K4_LEAF_FALSE_PASS'},
 {id:'REAL_CHATGPT_WITNESS_OMITTED',file,modify:x=>{x.leaves=x.leaves.filter(y=>y.id!=='E05');return x;},oracle:'K4_LEAF_COVERAGE_DRIFT'},
 {id:'M1_ALL_FEATURES_CLAIMED',file,modify:x=>{x.leaves.find(y=>y.id==='P01').positive='Every user feature is identically available in both products.';return x;},oracle:'K4_RESTART_OR_SCOPE_OVERCLAIM'},
 {id:'EPHEMERAL_RESTART_MISREPRESENTED',file,modify:x=>{x.leaves.find(y=>y.id==='M05').negative='Durable replay is automatic after restart.';return x;},oracle:'K4_RESTART_OR_SCOPE_OVERCLAIM'},
 {id:'M1_K2_BOUNDARY_DELETED',file:'contracts/m1-turn-parity.json',modify:x=>{x.scope.outside_common_parity=x.scope.outside_common_parity.filter(y=>y!=='K2_explicit_command_lane');return x;},oracle:'K4_M1_FULL_PARITY_FORGED'},
 {id:'PROJECT_PROMPT_MODE_OVERCLAIM',file:'project/PROMPT.md',replace:['Two product surfaces; four noninterchangeable Host/adapter routes','Four interchangeable products'],oracle:'K4_EDU_SURFACE_OR_HOOK_DRIFT'},
 {id:'PRIVATE_MCP_TOOL_EXPOSED',file:'src/m2-loopback.mjs',replace:["name:'ikant_turn'","name:'ikant_export'"],oracle:'K4_ADAPTER_BOUNDARY_DRIFT'},
 {id:'K2_INGRESS_REMOVED',file:'src/session-chat.mjs',replace:["raw=await (request?.event==='k2_command'?runtime.command(request):runtime.turn(request));","raw=await (request?.event==='not_k2_command'?runtime.command(request):runtime.turn(request));"],oracle:'K4_ADAPTER_BOUNDARY_DRIFT'},
 {id:'K4_EDU_CROSSWALK_REMOVED',file:roadmap,modify:x=>{x.stages[4].covers=x.stages[4].covers.filter(y=>y!=='EDU_PROJECT_REAL_DELIVERY');return x;},oracle:'K4_CANONICAL_PRODUCT_ERASURE'},
 {id:'PR41_MERGE_FORGED',file:roadmap,modify:x=>{x.k3_release_candidate.merge_commit='f'.repeat(40);return x;},oracle:'K4_PR41_MERGE_OR_GLOBAL_DRIFT'},
 {id:'FIELD_WITNESS_DOC_ERASED',file:'docs/EDU_PROJECT_ACCEPTANCE.md',replace:['K4.EDU_PROJECT_FIELD_ACCEPTANCE','K4.UNKNOWN'],oracle:'K4_NEXT_SLICE_RUNBOOK_MISSING'},
 {id:'CI_VOTING_GATE_REMOVED',file:'.github/workflows/ci.yml',replace:['run: node scripts/k4-dual-surface-mutants.mjs','run: echo DISABLED'],oracle:'K4_CI_GATE_MISSING'}
];
const run=(cwd,bin,args,timeout=30000)=>spawnSync(bin,args,{cwd,timeout,encoding:'utf8',maxBuffer:1024*1024});
const survivors=[];
for(const m of mutations){
 const dir=mkdtempSync(join(tmpdir(),'ikant-k4-dual-git-'));
 try{
  let v=run(root,'git',['clone','--local','-q',root,dir]);
  if(v.status!==0){survivors.push({mutant:m.id,reason:'CLONE_FAILED',detail:v.stderr.slice(0,200)});continue;}
  const git=(...args)=>run(dir,'git',args);
  git('config','user.email','physical-lesson@invalid.example');git('config','user.name','K4 Physical Counterexample');
  const base=git('rev-parse','HEAD^{tree}').stdout.trim();
  const before=run(dir,process.execPath,[check,'--root='+dir]);
  if(before.status!==0||!before.stdout.includes('PASS_SCOPED_SOURCE_ONLY')){
   survivors.push({mutant:m.id,reason:'BASELINE_NOT_GREEN',detail:(before.stdout+before.stderr).slice(-300)});continue;
  }
  const path=join(dir,m.file);let raw=readFileSync(path,'utf8');
  if(m.modify){raw=JSON.stringify(m.modify(JSON.parse(raw)),null,2)+'\n';}
  else{if(raw.split(m.replace[0]).length!==2){survivors.push({mutant:m.id,reason:'NON_UNIQUE_ANCHOR'});continue;}
   raw=raw.replace(...m.replace);}
  writeFileSync(path,raw);
  if(m.file.endsWith('.mjs')&&run(dir,process.execPath,['--check',path]).status!==0){
   survivors.push({mutant:m.id,reason:'SYNTAX_INVALID'});continue;}
  git('add','-A');const commit=git('commit','-qm','mutant: '+m.id);
  if(commit.status!==0||git('rev-parse','HEAD^{tree}').stdout.trim()===base){
   survivors.push({mutant:m.id,reason:'PHYSICAL_COMMIT_NOT_CREATED'});continue;}
  const after=run(dir,process.execPath,[check,'--root='+dir]);
  if(after.status===0||!after.stderr.includes(m.oracle))
   survivors.push({mutant:m.id,reason:'SURVIVED_OR_WRONG_ORACLE',detail:(after.stdout+after.stderr).slice(-360)});
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const result={schema:'ikant-k4-dual-physical-mutations/1',total:mutations.length,killed:mutations.length-survivors.length,survivors};
console.log(JSON.stringify(result));
if(survivors.length)process.exitCode=1;
