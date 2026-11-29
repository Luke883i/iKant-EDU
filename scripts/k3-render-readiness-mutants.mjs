#!/usr/bin/env node
/** Real, isolated Git source mutations for Render ingress and release contracts.
 * Static source gates have bounded authority: not deployment or OAuth proof. */
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const baseRunner=join(root,'scripts/k3-render-readiness-check.mjs');
const mutations=[
 {id:'DEFAULT_SEAL_REMOVED',file:'src/render-ingress.mjs',from:"env.IKANT_RENDER_MCP_MODE??'sealed'",to:"env.IKANT_RENDER_MCP_MODE??'gated'",expected:'RENDER_SEAL_DEFAULT_MISSING'},
 {id:'SEALED_MCP_503_REMOVED',file:'src/render-ingress.mjs',from:"if(policy.mode==='sealed'){respond(res,503",to:"if(policy.mode==='gated'){respond(res,503",expected:'RENDER_SEALED_MCP_GUARD_REMOVED'},
 {id:'PINNED_SOURCE_COMPARISON_INVERTED',file:'src/render-ingress.mjs',from:'expectedHead!==sourceHead',to:'expectedHead===sourceHead',expected:'RENDER_SOURCE_PIN_GUARD_REMOVED'},
 {id:'OPERATOR_GATE_INVERTED',file:'src/render-ingress.mjs',from:"env.IKANT_RENDER_OPERATOR_ACK!=='EXTERNAL_REVIEW_REQUIRED_AND_ACCEPTED_BY_OPERATOR'",to:"env.IKANT_RENDER_OPERATOR_ACK==='EXTERNAL_REVIEW_REQUIRED_AND_ACCEPTED_BY_OPERATOR'",expected:'RENDER_OPERATOR_GATE_REMOVED'},
 {id:'HOST_GATE_INVERTED',file:'src/render-ingress.mjs',from:'if(req.headers.host?.toLowerCase()!==policy.publicHostname)',to:'if(req.headers.host?.toLowerCase()===policy.publicHostname)',expected:'RENDER_HOST_GUARD_REMOVED'},
 {id:'ORIGIN_GATE_INVERTED',file:'src/render-ingress.mjs',from:'if(req.headers.origin&&!policy.allowedOrigins.includes(req.headers.origin))',to:'if(req.headers.origin&&policy.allowedOrigins.includes(req.headers.origin))',expected:'RENDER_ORIGIN_GUARD_REMOVED'},
 {id:'UNTRUSTED_HEADERS_FORWARDABLE',file:'src/render-ingress.mjs',from:'allowed.has(key)',to:'true',expected:'RENDER_PROXY_HEADER_ALLOWLIST_REMOVED'},
 {id:'BOUNDED_BODY_DISABLED',file:'src/render-ingress.mjs',from:"if(size>MAX_BODY)throw ERR('BODY_LIMIT')",to:"if(false)throw ERR('BODY_LIMIT')",expected:'RENDER_BODY_CAP_REMOVED'},
 {id:'AUTODEPLOY_ENABLED',file:'render.yaml',from:'autoDeployTrigger: off',to:'autoDeployTrigger: commit',expected:'RENDER_BLUEPRINT_UNSAFE_OR_INCOMPLETE'},
 {id:'TWO_INSTANCES_FORK_STATE',file:'render.yaml',from:'numInstances: 1',to:'numInstances: 2',expected:'RENDER_BLUEPRINT_UNSAFE_OR_INCOMPLETE'},
 {id:'NODE_MAJOR_DRIFT',file:'.node-version',from:'22.22.0',to:'24.22.1',expected:'RENDER_NODE_PIN_DRIFT'},
 {id:'FALSE_GLOBAL_DEPLOYMENT',file:'contracts/k3-render-deployment-readiness-dod.json',transform:x=>{x.global_k3='DEPLOYED';return x;},expected:'RENDER_FALSE_EXTERNAL_PASS'},
 {id:'FALSE_CANONICAL_REVIEW',file:'contracts/canonical-roadmap.json',transform:x=>{x.k3_render_readiness.external_oauth='PASS';return x;},expected:'RENDER_CANONICAL_OVERLAY_DRIFT'},
 {id:'DROPPED_EXTERNAL_WITNESS',file:'contracts/k3-render-deployment-readiness-dod.json',transform:x=>{x.leaves=x.leaves.filter(y=>y.id!=='X04');return x;},expected:'RENDER_LEAF_GRAPH_DRIFT'},
 {id:'RUNBOOK_FAKE_DEPLOY',file:'docs/MCP_RENDER_GATES.md',from:'DEFAULT_SEALED_NOT_DEPLOYED',to:'DEPLOYED_AND_ACCEPTED',expected:'RENDER_BOUNDARY_DOC_DRIFT'},
 {id:'CI_RENDER_ORACLE_REMOVED',file:'.github/workflows/ci.yml',from:'run: node scripts/k3-render-readiness-check.mjs',to:'run: echo NO_RENDER_CHECK',expected:'RENDER_CI_GATE_MISSING'}
];
const call=(dir,cmd,args,timeout=30000)=>spawnSync(cmd,args,{cwd:dir,encoding:'utf8',timeout,maxBuffer:1024*1024});
const survivors=[];const details=[];
for(const m of mutations){
 const dir=mkdtempSync(join(tmpdir(),'ikant-render-git-mutation-'));
 try{
  const copied=call(root,'git',['clone','--local','-q',root,dir]);
  if(copied.status!==0){survivors.push({id:m.id,reason:'CLONE_FAILED'});continue;}
  call(dir,'git',['config','user.email','render-falsifier@invalid.example']);
  call(dir,'git',['config','user.name','Render Falsification']);
  const beforeTree=call(dir,'git',['rev-parse','HEAD^{tree}']).stdout.trim();
  const positive=call(dir,process.execPath,[baseRunner,'--root='+dir]);
  if(positive.status!==0||!positive.stdout.includes('PASS_SCOPED_SOURCE_ONLY')){
   survivors.push({id:m.id,reason:'POSITIVE_PREIMAGE_NOT_GREEN',details:(positive.stdout+positive.stderr).slice(-250)});continue;
  }
  const file=join(dir,m.file);const original=readFileSync(file,'utf8');let changed;
  if(m.transform)changed=JSON.stringify(m.transform(JSON.parse(original)),null,2)+'\n';
  else{
   if(original.split(m.from).length!==2){survivors.push({id:m.id,reason:'AMBIGUOUS_SOURCE_ANCHOR'});continue;}
   changed=original.replace(m.from,m.to);
  }
  writeFileSync(file,changed);
  if(file.endsWith('.mjs')&&call(dir,process.execPath,['--check',file]).status!==0){
   survivors.push({id:m.id,reason:'SYNTAX_INVALID'});continue;
  }
  call(dir,'git',['add','-A']);const commit=call(dir,'git',['commit','-qm','counterexample: '+m.id]);
  const mutatedTree=call(dir,'git',['rev-parse','HEAD^{tree}']).stdout.trim();
  if(commit.status!==0||mutatedTree===beforeTree){survivors.push({id:m.id,reason:'NO_PHYSICAL_GIT_CHANGE'});continue;}
  const negative=call(dir,process.execPath,[baseRunner,'--root='+dir]);
  const stderr=negative.stderr??'';
  if(negative.status!==1||!stderr.includes(m.expected))
   survivors.push({id:m.id,reason:'SURVIVED_OR_WRONG_ORACLE',observed:stderr.slice(-180)});
  else details.push({id:m.id,expected:m.expected,outcome:'KILLED'});
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const report={schema:'ikant-render-physical-git-mutations/1',total:mutations.length,
 killed:details.length,survivors,scope:'SOURCE_CONTRACT_NOT_LIVE_RENDER',results:details};
console.log(JSON.stringify(report));
if(survivors.length)process.exitCode=1;
