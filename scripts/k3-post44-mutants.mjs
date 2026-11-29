#!/usr/bin/env node
/** K3 post-PR44 independent counterexamples: mutate real isolated Git trees.
 * These are finite source tests, not simulated or actual OAuth/Render acceptance. */
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const oracle=join(root,'scripts/k3-post44-gate.mjs');
const changes=[
 {id:'REGION_DEFAULT_WRONG',file:'render.yaml',from:'region: frankfurt',to:'region: oregon',expected:'POST44_BLUEPRINT_DRIFT'},
 {id:'PAID_PLAN_SILENT',file:'render.yaml',from:'plan: free',to:'plan: 0.5c-512mb',expected:'POST44_BLUEPRINT_DRIFT'},
 {id:'DISCOVERY_REDIRECTED',file:'src/render-ingress.mjs',from:"const METADATA_PATH='/.well-known/oauth-protected-resource';",to:"const METADATA_PATH='/.well-known/redirected';",expected:'POST44_DISCOVERY_DRIFT'},
 {id:'SEALED_METADATA_EXPOSED',file:'src/render-ingress.mjs',from:"if(resourceDiscovery&&policy.mode==='sealed'){respond(res,404);return;}",to:"if(false&&policy.mode==='sealed'){respond(res,404);return;}",expected:'POST44_SEAL_DRIFT'},
 {id:'WRONG_RESOURCE_ACCEPTED',file:'src/render-ingress.mjs',from:'audience!==`https://${publicHostname}/mcp`',to:'audience===`https://${publicHostname}/mcp`',expected:'POST44_AUDIENCE_DRIFT'},
 {id:'CHALLENGE_SUPPRESSED',file:'src/render-ingress.mjs',from:"if(upstream.statusCode===401)passthrough['www-authenticate']=challenge;",to:"if(false)passthrough['www-authenticate']=challenge;",expected:'POST44_CHALLENGE_DRIFT'},
 {id:'FORGED_EXTERNAL_OAUTH',file:'contracts/k3-post44-minimal-deploy-dod.json',
  transform:x=>{x.leaves.find(l=>l.id==='A02').status='PASS';return x;},expected:'POST44_EXTERNAL_FORGED'},
 {id:'REQUIRED_LEAF_DROPPED',file:'contracts/k3-post44-minimal-deploy-dod.json',
  transform:x=>{x.leaves=x.leaves.filter(l=>l.id!=='E04');return x;},expected:'POST44_LATTICE_DRIFT'},
 {id:'CI_ORACLE_SILENCED',file:'.github/workflows/ci.yml',
  from:'run: node scripts/k3-post44-gate.mjs',to:'run: echo post44-gate-skipped',
  expected:'POST44_CI_ORACLE_REMOVED'}
];
const run=(cwd,cmd,args)=>spawnSync(cmd,args,{cwd,encoding:'utf8',timeout:45000,maxBuffer:1024*1024});
const survivors=[],killed=[];
for(const m of changes){
 const dir=mkdtempSync(join(tmpdir(),'ikant-post44-mutant-'));
 try{
  const clone=run(root,'git',['clone','--local','-q',root,dir]);
  if(clone.status!==0){survivors.push({id:m.id,reason:'CLONE_FAILED',details:clone.stderr?.slice(-150)});continue;}
  const pos=run(dir,process.execPath,[oracle,'--root='+dir]);
  if(pos.status!==0||!pos.stdout.includes('PASS_SCOPED_SOURCE_ONLY')){
   survivors.push({id:m.id,reason:'PREIMAGE_NOT_GREEN',details:(pos.stderr??'').slice(-200)});continue;
  }
  const originalTree=run(dir,'git',['rev-parse','HEAD^{tree}']).stdout.trim();
  const file=join(dir,m.file),original=readFileSync(file,'utf8');
  let changed;
  if(m.transform)changed=JSON.stringify(m.transform(JSON.parse(original)),null,2)+'\n';
  else{
   if(original.split(m.from).length!==2){survivors.push({id:m.id,reason:'SOURCE_ANCHOR_MISSING'});continue;}
   changed=original.replace(m.from,m.to);
  }
  writeFileSync(file,changed);
  if(file.endsWith('.mjs')&&run(dir,process.execPath,['--check',file]).status!==0){
   survivors.push({id:m.id,reason:'SYNTAX_INVALID'});continue;
  }
  run(dir,'git',['config','user.email','post44-mutant@invalid.example']);
  run(dir,'git',['config','user.name','Post44 physical mutation']);
  run(dir,'git',['add','--',m.file]);
  const commit=run(dir,'git',['commit','-qm','counterexample '+m.id]);
  const changedTree=run(dir,'git',['rev-parse','HEAD^{tree}']).stdout.trim();
  if(commit.status!==0||changedTree===originalTree){
   survivors.push({id:m.id,reason:'TREE_DID_NOT_CHANGE'});continue;
  }
  const neg=run(dir,process.execPath,[oracle,'--root='+dir]);
  if(neg.status!==1||!(neg.stderr??'').includes(m.expected))
   survivors.push({id:m.id,reason:'SURVIVED_OR_WRONG_REASON',observed:(neg.stderr??'').slice(-200)});
  else killed.push({id:m.id,expected:m.expected,original_tree:originalTree,mutant_tree:changedTree});
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const result={schema:'ikant-k3-post44-physical-git-mutants/1',total:changes.length,
 killed:killed.length,survivors,scope:'SOURCE_ONLY_NOT_EXTERNAL',cases:killed};
console.log(JSON.stringify(result));
if(survivors.length)process.exitCode=1;
