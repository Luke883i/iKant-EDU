#!/usr/bin/env node
// Real source mutations in independent target copies; no mask-only test scores.
import {readFileSync,writeFileSync,mkdtempSync,cpSync,mkdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('..',import.meta.url));
const mutants=[
 ['disagreement_hidden',"return f.predicted===f.outcome.observed?'REPORTED_ALIGNMENT_NOT_TRUTH':'RECHECK_REPORTED_DISAGREEMENT';","return f.predicted===f.outcome.observed?'REPORTED_ALIGNMENT_NOT_TRUTH':'REPORTED_ALIGNMENT_NOT_TRUTH';",'K23 02'],
 ['source_basis_guard_disabled'," cognitiveDeltaBasis(state,f);\n const draft="," if(false)cognitiveDeltaBasis(state,f);\n const draft=",'K23 14'],
 ['forged_delta_hash_accepted',"d.deltaSha256!==sha(stable(cognitiveDeltaProjection(d)))","false",'K23 15'],
 ['writer_misses_delta',"next.cognitiveDeltas.push(entry);next.seq++;","next.seq++;",'K23 03'],
 ['stale_proposal_accepted',"if(stable(delta)!==stable(expected))throw new Error('DELTA_PROPOSAL_MISMATCH');","if(false)throw new Error('DELTA_PROPOSAL_MISMATCH');",'K23 07'],
 ['reversion_dropped',"d.status='REVERTED';d.revertedSeq=next.seq+1;next.seq++;","d.status='APPLIED';d.revertedSeq=null;next.seq++;",'K23 04'],
 ['retraction_invalidation_dropped',"retireCognitiveDeltas(next,affectedClaims);","if(false)retireCognitiveDeltas(next,affectedClaims);",'K23 05'],
 ['memory_forget_invalidation_dropped',"retireCognitiveDeltas(next,touchedClaims);","if(false)retireCognitiveDeltas(next,touchedClaims);",'K23 06'],
 ['new_evidence_invalidation_dropped',"retireCognitiveDeltas(next,[claimId]);","if(false)retireCognitiveDeltas(next,[claimId]);",'K23 12'],
 ['world_truth_forged',"previous:'UNREVIEWED',next:cognitiveDeltaNext(f),\n  evidence_class:'CALLER_FIXTURE_NOT_WORLD_VERIFIED',external_truth:false};","previous:'UNREVIEWED',next:cognitiveDeltaNext(f),\n  evidence_class:'CALLER_FIXTURE_NOT_WORLD_VERIFIED',external_truth:true};",'K23 02'],
 ['other_scope_accepted',"export function deriveCognitiveDelta(state,{forecastId},principal='local',session='default'){\n validateState(state,principal,session);","export function deriveCognitiveDelta(state,{forecastId},principal='local',session='default'){\n // BAD: missing principal validation",'K23 08'],
 ['unvalidated_active_delta',"if(value.cognitiveDeltas!==undefined)validateCognitiveDeltaLedger(value);","if(false)validateCognitiveDeltaLedger(value);",'K23 11'],
 ['repeated_rollback_accepted',"if(d.status==='REVERTED')return {state:next,status:'ALREADY_REVERTED',noWrite:true};","if(false)return {state:next,status:'ALREADY_REVERTED',noWrite:true};",'K23 04'],
 ['outcome_only_retraction_not_invalidated',"retireCognitiveDeltas(next,outcomeDependent);","if(false)retireCognitiveDeltas(next,outcomeDependent);",'K23 17'],
 ['working_revision_view_masked',"working_status:current?.next??'UNREVIEWED'","working_status:'UNREVIEWED'",'K23 18'],
 ['premature_next_turn_policy_mutation',"const priority=needs[0]??(memory.length?'CONTEXTUAL_ANSWER':'DIRECT_ANSWER');","const priority=(state.cognitiveDeltas?.some(x=>x.status==='APPLIED')?'RECHECK_REPORTED_DISAGREEMENT':needs[0])??(memory.length?'CONTEXTUAL_ANSWER':'DIRECT_ANSWER');",'K23 19']
];
const run=(dir,oracle)=>spawnSync(process.execPath,['--test','--test-name-pattern',oracle,'test/k2-cognitive-delta.test.mjs'],
 {cwd:dir,encoding:'utf8',timeout:25000,maxBuffer:2000000});
const syntax=dir=>spawnSync(process.execPath,['--check','src/core.mjs'],{cwd:dir,encoding:'utf8',timeout:7000});
const scratch=mkdtempSync(join(tmpdir(),'ikant-k23-lesions-')),results=[];
try{
 for(const [id,before,after,oracle] of mutants){
  const dir=join(scratch,id);mkdirSync(dir,{recursive:true});
  for(const folder of ['src','test'])cpSync(join(root,folder),join(dir,folder),{recursive:true});
  for(const file of ['ontology.json','package.json'])cpSync(join(root,file),join(dir,file));
  const path=join(dir,'src/core.mjs'),original=readFileSync(path,'utf8');
  if(original.split(before).length!==2){results.push({id,status:'INVALID_MUTATION_ANCHOR'});continue;}
  const baseline=run(dir,oracle);
  if(baseline.error||baseline.status!==0||!/# pass [1-9]/.test(baseline.stdout)){
   results.push({id,status:'INVALID_BASELINE',exit:baseline.status,detail:baseline.stderr?.slice(0,260)});continue;
  }
  writeFileSync(path,original.replace(before,after));
  if(syntax(dir).status!==0){results.push({id,status:'INVALID_MUTANT_SYNTAX'});continue;}
  const negative=run(dir,oracle);
  results.push({id,status:negative.status!==0&&/# fail [1-9]/.test(negative.stdout)?'KILLED':'SURVIVED',
   exit:negative.status,oracle});
 }
}finally{rmSync(scratch,{recursive:true,force:true});}
const killed=results.filter(x=>x.status==='KILLED').length;
console.log('K23_PHYSICAL_RESULTS='+JSON.stringify({schema:'ikant-k23-physical/1',total:mutants.length,killed,results}));
if(killed!==mutants.length)process.exitCode=1;
