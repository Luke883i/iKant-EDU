#!/usr/bin/env node
// Physically change existing core bytes in a disposable test tree and run an
// independent red oracle after a green target-native preimage; invalid != killed.
import {readFileSync,writeFileSync,mkdtempSync,cpSync,mkdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('..',import.meta.url));
const mutations=[
 ['false_prediction',"const predicted=supports.length&&!contradictions.length?'YES':","const predicted=supports.length&&!contradictions.length?'NO':",'K22 02'],
 ['duplicate_forecast_accepted',"if(next.forecasts.some(f=>f.id===forecastId))throw new Error('FORECAST_ID_REUSED');","if(false)throw new Error('FORECAST_ID_REUSED');",'K22 06'],
 ['posthoc_clock_accepted',"if(next.forecasts.some(f=>f.claimId===claimId&&forecastTime(f.committedAt)>=t))","if(false&&next.forecasts.some(f=>f.claimId===claimId&&forecastTime(f.committedAt)>=t))",'K22 04'],
 ['forecast_seal_corrupt',"data.commitSha256=sha(stable(forecastBase(data)));","data.commitSha256='0'.repeat(64);",'K22 02'],
 ['claim_swap',"if(f.claimId!==claimId)throw new Error('FORECAST_CLAIM_MISMATCH');","if(false)throw new Error('FORECAST_CLAIM_MISMATCH');",'K22 06'],
 ['duplicate_outcome',"if(f.outcome!==null)throw new Error('FORECAST_ALREADY_RECONCILED');","if(false)throw new Error('FORECAST_ALREADY_RECONCILED');",'K22 06'],
 ['pre_maturity_outcome',"if(forecastTime(observedAt)<forecastTime(f.resolveAfter)||forecastTime(observedAt)<=forecastTime(f.committedAt))","if(false)",'K22 04'],
 ['circular_outcome',"if(f.basisFamilies.includes('sha256:'+observedFingerprint)||\n   f.basisFamilies.includes(sourceType+':'+sourceId))","if(false)",'K22 07'],
 ['false_external_truth',"recordSeq:next.seq+1,evidence_class:'CALLER_FIXTURE_NOT_WORLD_VERIFIED',external_truth:false};","recordSeq:next.seq+1,evidence_class:'CALLER_FIXTURE_NOT_WORLD_VERIFIED',external_truth:true};",'K22 03'],
 ['outcome_hash_mismatch_ignored',"if(sourceFingerprint!==null&&assertSourceFingerprint(sourceFingerprint)!==observedFingerprint)","if(false)",'K22 13'],
 ['disagreement_suppressed',"f.predicted===observed?'AGREES_AS_REPORTED':'DISAGREES_AS_REPORTED'","f.predicted===observed?'AGREES_AS_REPORTED':'AGREES_AS_REPORTED'",'K22 03'],
 ['partial_memory_basis_withdrawal',"f.basisFamilies.some(key=>![...oldClaim.supports,...oldClaim.contradictions].some(e=>familyKey(e)===key))","false&&f.basisFamilies.some(key=>![...oldClaim.supports,...oldClaim.contradictions].some(e=>familyKey(e)===key))",'K22 17']
];
const run=(dir,name)=>spawnSync(process.execPath,['--test','--test-name-pattern',name,'test/k2-precommit.test.mjs'],
 {cwd:dir,encoding:'utf8',timeout:25000,maxBuffer:2000000});
const check=dir=>spawnSync(process.execPath,['--check','src/core.mjs'],{cwd:dir,encoding:'utf8',timeout:8000});
const scratch=mkdtempSync(join(tmpdir(),'ikant-k22-physical-'));const results=[];
try{
 for(const [id,before,after,oracle] of mutations){
  const dir=join(scratch,id);mkdirSync(dir,{recursive:true});
  for(const folder of ['src','test'])cpSync(join(root,folder),join(dir,folder),{recursive:true});
  for(const file of ['ontology.json','package.json'])cpSync(join(root,file),join(dir,file));
  const path=join(dir,'src/core.mjs'),s=readFileSync(path,'utf8');
  if(s.split(before).length!==2){results.push({id,result:'INVALID_MUTATION_ANCHOR'});continue;}
  const green=run(dir,oracle);
  if(green.error||green.status!==0||!/# pass [1-9]/.test(green.stdout)){
   results.push({id,result:'INVALID_BASELINE',exit:green.status,stderr:green.stderr?.slice(0,300)});continue;
  }
  writeFileSync(path,s.replace(before,after));
  if(check(dir).status!==0){results.push({id,result:'INVALID_SYNTAX'});continue;}
  const red=run(dir,oracle);
  results.push({id,result:red.status!==0&&/# fail [1-9]/.test(red.stdout)?'KILLED':'SURVIVED',exit:red.status,oracle});
 }
}finally{rmSync(scratch,{force:true,recursive:true});}
const killed=results.filter(x=>x.result==='KILLED').length;
console.log('K22_PHYSICAL_RESULTS='+JSON.stringify({schema:'ikant-k22-physical/1',total:mutations.length,killed,results}));
if(killed!==mutations.length)process.exitCode=1;
