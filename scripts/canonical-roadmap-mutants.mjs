#!/usr/bin/env node
// Physically alter isolated JSON/Markdown source copies, not logical in-memory masks.
// A green original file is required before each mutation; mutated runtime must fail its named gate.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const script=join(root,'scripts/canonical-roadmap-check.mjs');
const contract='contracts/canonical-roadmap.json';
const archive='contracts/mcp-r10-release-gate.json';
const files=[contract,archive,'contracts/mcp-release-roadmap-r10.json',
  'contracts/m1-linear-roadmap.json','contracts/m2-linear-roadmap.json',
  'README.md','docs/INDEX.md','docs/ROADMAP.md'];
const changes=[
 ['stage_removed',contract,c=>{c.stages.pop();return c;},'STAGE_COUNT_DRIFT'],
 ['forward_cycle',contract,c=>{c.stages[3].needs=['K3'];return c;},'NOT_LINEAR'],
 ['fake_authorization_pass',contract,c=>{c.stages[2].status='PASS_SCOPED';return c;},'UNATTESTED_PASS'],
 ['fake_chatgpt_pass',contract,c=>{c.stages[4].status='PASS_SCOPED';return c;},'UNATTESTED_PASS'],
 ['forged_git_source',contract,c=>{c.baseline.main_head='0'.repeat(40);return c;},'UNPINNED_SOURCE'],
 ['global_m2_before_staging',contract,c=>{c.stages[4].covers=c.stages[4].covers.filter(x=>x!=='M2_GLOBAL');c.stages[3].covers.push('M2_GLOBAL');return c;},'M2_GLOBAL_BEFORE_STAGING'],
 ['w5_false_render_dependency',contract,c=>{c.stages[5].scientific_note='W5 requires Render';return c;},'W5_FALSE_RENDER_DEPENDENCY'],
 ['obsolete_roadmap_reactivated',archive,c=>{c.roadmap_authority='LIVE';return c;},'COMPETING_ACTIVE_ROADMAP'],
 ['generated_doc_drift','docs/ROADMAP.md',x=>x+'\nWRONG_STALE_OUTPUT\n','GENERATED_DOC_DRIFT'],
 ['readme_link_removed','README.md',x=>x.replace('docs/ROADMAP.md','docs/DEPRECATED.md'),'CANONICAL_LINK_MISSING'],
 ['first_open_forged',contract,c=>{c.plan_semantics.first_open='K3';return c;},'FIRST_UNRESOLVED_DRIFT'],
 ['rollback_removed',contract,c=>{c.stages[1].rollback='';return c;},'MISSING_GATE'],
 ['w5_missing',contract,c=>{c.stages[5].covers=c.stages[5].covers.filter(x=>x!=='W5_SAME_LLM');return c;},'MISSING_CROSSWALK']
];
function run(directory){
 const p=spawnSync(process.execPath,[script,'--check','--root='+directory],{cwd:root,timeout:10000,encoding:'utf8',maxBuffer:600000});
 return {exit:p.status,error:p.error?.message,output:(p.stdout??'')+(p.stderr??'')};
}
const outcomes=[];
for(const [name,path,mutate,expected] of changes){
 const dir=mkdtempSync(join(tmpdir(),'ikant-roadmap-physical-'));
 try{
  for(const file of files){const to=join(dir,file);mkdirSync(dirname(to),{recursive:true});copyFileSync(join(root,file),to);}
  const pre=run(dir);
  if(pre.exit!==0||!pre.output.includes('"six_stages":6')){outcomes.push({name,status:'BROKEN_GREEN_PREIMAGE'});continue;}
  const full=join(dir,path);
  let raw=readFileSync(full,'utf8');
  if(path.endsWith('.json'))raw=JSON.stringify(mutate(JSON.parse(raw)),null,2)+'\n';
  else raw=mutate(raw);
  writeFileSync(full,raw);
  const after=run(dir);
  outcomes.push({name,status:after.exit!==0&&after.output.includes(expected)?'KILLED':'SURVIVED',expected,actual:after.output.slice(0,180)});
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const killed=outcomes.filter(x=>x.status==='KILLED').length;
console.log('ROADMAP_PHYSICAL_RESULTS='+JSON.stringify({schema:'ikant-roadmap-physical-falsification/1',total:changes.length,killed,outcomes}));
if(killed!==changes.length)process.exitCode=1;
