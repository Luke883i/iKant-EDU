#!/usr/bin/env node
// Physical source lesions with independently green named target native preimages.
// No synthetic masks, no external issuer, no claim of K2 global acceptance.
import {readFileSync,writeFileSync,mkdtempSync,cpSync,mkdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('..',import.meta.url));
const mutants=[
 ['alias_double_count','accepted.map(e=>familyKey(e))','accepted.map(e=>e.key)','K21 02 SOURCE FAMILY'],
 ['turn_consumer_ignores_family','map(e=>e.familyKey??e.key)','map(e=>e.key)','K21 02 SOURCE FAMILY'],
 ['source_id_family_rebind','if(e.key===key&&(e.sourceFingerprint??null)!==sourceFingerprint)','if(false&&e.key===key&&(e.sourceFingerprint??null)!==sourceFingerprint)','K21 03 FAMILY IDENTITY'],
 ['family_withdrawal_dropped','c.supports=c.supports.filter(e=>familyKey(e)!==key);','c.supports=c.supports.filter(e=>true);','K21 04 selective retract'],
 ['revoke_tombstone_disabled','if(sourceFingerprint!==null&&(next.revokedSourceFingerprints??[]).includes(sourceFingerprint))','if(false&&sourceFingerprint!==null&&(next.revokedSourceFingerprints??[]).includes(sourceFingerprint))','K21 04 selective retract'],
 ['source_expiry_disabled','if(e.expiresAt!==undefined&&e.expiresAt!==null&&nowMs>finiteDate(e.expiresAt))','if(false&&e.expiresAt!==undefined&&e.expiresAt!==null&&nowMs>finiteDate(e.expiresAt))','K21 05 freshness'],
 ['contradiction_retraction_guard_off','c.contradictions=c.contradictions.filter(e=>familyKey(e)!==key);','c.contradictions=c.contradictions.filter(e=>true);','K21 11 contradictory family removal'],
 ['fake_external_attestation','const item={key,sourceId,sourceType,observedAt,verified_external:false};','const item={key,sourceId,sourceType,observedAt,verified_external:true};','K21 08 no forged external identity'],
 ['source_body_hash_mismatch_guard_off',"if(contentFingerprint!==null&&sourceFingerprint!==null&&contentFingerprint!==sourceFingerprint)throw new Error('SOURCE_FINGERPRINT_BODY_MISMATCH');","if(false)throw new Error('SOURCE_FINGERPRINT_BODY_MISMATCH');",'K21 10 document bytes fingerprint'],
 ['retired_alias_rebound',"if((next.revokedSourceAliases??[]).includes(key))throw new Error('SOURCE_ALIAS_REVOKED');","if(false)throw new Error('SOURCE_ALIAS_REVOKED');",'K21 12 revoked alias cannot be rebound']
];
const run=(folder,name)=>spawnSync(process.execPath,['--test','--test-name-pattern',name,'test/k2-lineage.test.mjs'],{cwd:folder,encoding:'utf8',timeout:20000,maxBuffer:2000000});
const syntax=folder=>spawnSync(process.execPath,['--check','src/core.mjs'],{cwd:folder,encoding:'utf8',timeout:8000});
const tmp=mkdtempSync(join(tmpdir(),'ikant-k2-lineage-mutant-'));
const results=[];
try{
 for(const [id,before,after,oracle] of mutants){
  const dir=join(tmp,id);mkdirSync(dir,{recursive:true});
  for(const folder of ['src','test'])cpSync(join(root,folder),join(dir,folder),{recursive:true});
  for(const file of ['ontology.json','package.json'])cpSync(join(root,file),join(dir,file));
  const path=join(dir,'src/core.mjs'),s=readFileSync(path,'utf8');
  if(s.split(before).length!==2){results.push({id,status:'INVALID_MUTATION_ANCHOR'});continue;}
  const green=run(dir,oracle);
  if(green.error||green.status!==0||!/# pass [1-9]/.test(green.stdout)){results.push({id,status:'BROKEN_POSITIVE_PREIMAGE',stderr:green.stderr?.slice(0,200)});continue;}
  writeFileSync(path,s.replace(before,after));
  if(syntax(dir).status!==0){results.push({id,status:'INVALID_MUTANT_SYNTAX'});continue;}
  const red=run(dir,oracle);
  results.push({id,status:red.status!==0&&/# fail [1-9]/.test(red.stdout)?'KILLED':'SURVIVED',oracle,exit:red.status});
 }
}finally{rmSync(tmp,{recursive:true,force:true});}
const killed=results.filter(r=>r.status==='KILLED').length;
console.log('K21_PHYSICAL_RESULTS='+JSON.stringify({schema:'ikant-k2-lineage-physical/1',total:mutants.length,killed,results}));
if(killed!==mutants.length)process.exitCode=1;
