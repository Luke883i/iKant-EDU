#!/usr/bin/env node
// Each lesion changes actual isolated JSON/Markdown bytes, not in-memory test masks.
// Named expected oracle must fail, and original bytes must pass before mutation.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const repo=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const checker=join(repo,'scripts/audit4-absorption-check.mjs');
const C='contracts/canonical-roadmap.json',S='contracts/audit4-reflection2-source.json',
 I='contracts/audit4-evidence-index.json',D='docs/AUDIT4_ABSORPTION.md';
const files=[C,S,I,D];
const cases=[
 ['delete_dod_R01',S,s=>{s.dod=s.dod.filter(x=>x.id!=='R01');return s},'DOD_ID_COVERAGE_INCOMPLETE'],
 ['cycle_R01_R07',S,s=>{s.dod.find(x=>x.id==='R01').dependencies.push('R07');return s},'DOD_CYCLE:'],
 ['missing_FND39',S,s=>{s.findings=s.findings.filter(x=>x.id!=='FND39');return s},'FINDING_COVERAGE_INCOMPLETE'],
 ['fabricated_OAuth_pass',C,c=>{c.stages[2].status='PASS_SCOPED';return c},'FALSE_STAGE_PASS'],
 ['drop_public_receipt_negative',S,s=>{s.dod.find(x=>x.id==='R01').negative_oracle='';return s},'MISSING_DOD_ORACLE:R01:negative_oracle'],
 ['unverified_source_relocated_early',S,s=>{s.dod.find(x=>x.id==='R07').canonical_primary_stage='K1';return s},'STAGE_ASSIGNMENT_DRIFT:R07'],
 ['feedback_owner_wrong',S,s=>{s.findings.find(x=>x.id==='FND08').primary_dod='R14';return s},'FINDING_OWNER_STAGE_MISMATCH:FND08'],
 ['multimodal_finding_lost',S,s=>{s.findings=s.findings.filter(x=>x.id!=='FND34');return s},'FINDING_COVERAGE_INCOMPLETE'],
 ['w5_six_arms_removed',C,c=>{c.stages[5].positive='Same LLM but no six-arm requirement';return c},'W5_SIX_ARM_PROTOCOL_DRIFT'],
 ['chatgpt_100_turn_removed',C,c=>{c.stages[4].positive='Only two turns';return c},'K4_STRESS_DISTINCTION_MISSING'],
 ['R01_original_failure_rewritten',S,s=>{s.dod.find(x=>x.id==='R01').original_state='LOCAL_PASS';return s},'ORIGINAL_FAILED_STATUS_REWRITTEN:R01'],
 ['audit4_falsely_marked_pass',C,c=>{c.audit4.exec_status='PASS_GLOBAL';return c},'AUDIT4_FALSE_GLOBAL_PASS'],
 ['source_manifest_entry_removed',I,i=>{i.source_files.pop();return i},'SOURCE_MANIFEST_55_DRIFT'],
 ['synthetic_million_inflated',I,i=>{i.semantic_million.result.count=10000000;return i},'SYNTHETIC_VS_PHYSICAL_BOUNDARY_DRIFT'],
 ['fake_real_world_evidence',I,i=>{i.classification='source proves external physical-world facts';return i},'EVIDENCE_SCOPE_OVERCLAIM'],
 ['falsified_dod_reassignment',S,s=>{s.reassignment_explicit.R07='K1';return s},'SEVEN_REASSIGNMENTS_DRIFT'],
 ['annex_document_drift',D,s=>s+'\nFALSE CLAIM: audit fully closed\n','AUDIT4_GENERATED_DOC_DRIFT'],
 ['receipt_blob_mutated',S,s=>{s.findings[0].statement+=' UNATTESTED CHANGE';return s},'ABSORPTION_SOURCE_BLOB_DRIFT']
];
function run(dir){
 const p=spawnSync(process.execPath,[checker,'--check','--root='+dir],{cwd:repo,encoding:'utf8',timeout:12000,maxBuffer:1000000});
 return {status:p.status,error:p.error?.message??null,output:(p.stdout??'')+(p.stderr??'')};
}
const outcomes=[];
for(const [id,path,mutate,oracle] of cases){
 const dir=mkdtempSync(join(tmpdir(),'ikant-audit4-real-mask-'));
 try{
  for(const file of files){const to=join(dir,file);mkdirSync(dirname(to),{recursive:true});copyFileSync(join(repo,file),to);}
  const pre=run(dir);
  if(pre.status!==0||!pre.output.includes('"dod":42')){outcomes.push({id,status:'BROKEN_GREEN_PREIMAGE',pre:pre.output.slice(0,240)});continue;}
  const file=join(dir,path),old=readFileSync(file,'utf8');
  const changed=path.endsWith('.json')?JSON.stringify(mutate(JSON.parse(old)),null,2)+'\n':mutate(old);
  if(changed===old){outcomes.push({id,status:'NEUTRAL_MUTANT'});continue;}
  writeFileSync(file,changed);
  const after=run(dir);
  outcomes.push({id,status:after.status!==0&&after.output.includes(oracle)?'KILLED':'SURVIVED',expected:oracle,...(after.status!==0&&after.output.includes(oracle)?{}:{actual:after.output.slice(0,250)})});
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const killed=outcomes.filter(x=>x.status==='KILLED').length;
console.log('AUDIT4_PHYSICAL_RESULTS='+JSON.stringify({schema:'ikant-audit4-absorption-physical/1',total:cases.length,killed,survivors:outcomes.filter(x=>x.status!=='KILLED'),outcomes}));
if(killed!==cases.length)process.exitCode=1;
