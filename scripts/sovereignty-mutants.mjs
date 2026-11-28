#!/usr/bin/env node
// Real physical lesions on isolated source copies; a named green preimage is
// required for every killed mutant. Source/target only, not external audit.
import {mkdtempSync,mkdirSync,cpSync,copyFileSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const CASES=[
 ['private_key_extractable','scripts/sovereign-state-reader.mjs',
  "subtle.generateKey({name:'Ed25519'},false,['sign','verify'])",
  "subtle.generateKey({name:'Ed25519'},true,['sign','verify'])",'S1 K1-K3'],
 ['arbitrary_sign_endpoint','scripts/sovereign-state-reader.mjs',
  "deny(request.op==='readback','ORIGIN_OPERATION_FORBIDDEN');",
  "deny(true,'ORIGIN_OPERATION_FORBIDDEN');",'S1 K1-K3'],
 ['reviewer_accepts_alien_key','scripts/sovereign-state-reader.mjs',
  "verify(null,Buffer.from(DOMAIN+canon(a)),key,Buffer.from(signature,'base64'))",
  "true",'S1 K1-K3'],
 ['reviewer_forged_digest','scripts/sovereign-state-reader.mjs',
  "scope,seq:row.seq,state_sha256:row.digest,audit_head:prev,",
  "scope,seq:row.seq,state_sha256:'0'.repeat(64),audit_head:prev,",'S2 O1-O3'],
 ['recovery_arbitrary_replay','scripts/sovereign-recovery.mjs',
  "plan.status==='REPLAY_EXACT'&&",
  "true&&",'S3 R1-R4'],
 ['recovery_wrong_provider_answer','scripts/sovereign-recovery.mjs',
  "answer:packet.answer,receipt:packet.receipt,proof,",
  "answer:'forged',receipt:packet.receipt,proof,",'S3 R1-R4'],
 ['writer_fence_bypassed','src/store.mjs',
  "const fence=this.db?this.db.prepare('SELECT * FROM witness_fences WHERE scope=?').get(scope):null;",
  "const fence=null;",'S4 B1-B4'],
 ['global_oracle_not_conjunctive','contracts/sovereignty-engineering-reticulum.json',
  '"E3_IDEMPOTENT_RECOVERY",',
  '"E3_DISABLED",','E-GLOBAL']
];
function stage(where){
 for(const dir of ['src','scripts','test','contracts','docs','project'])mkdirSync(join(where,dir),{recursive:true});
 for(const dir of ['src','contracts','docs','project'])cpSync(join(ROOT,dir),join(where,dir),{recursive:true});
 for(const path of ['ontology.json','package.json','test/sovereignty-engineering.test.mjs',
  'scripts/sovereign-state-reader.mjs','scripts/sovereign-recovery.mjs',
  'scripts/governance-witness.mjs','scripts/verify-governance.mjs']){
  copyFileSync(join(ROOT,path),join(where,path));
 }
}
function evaluate(cwd,name){
 const p=spawnSync(process.execPath,['--test','--test-name-pattern='+name,
  'test/sovereignty-engineering.test.mjs'],
  {cwd,encoding:'utf8',timeout:30000,maxBuffer:4000000});
 const all=(p.stdout??'')+(p.stderr??'');
 const appeared=all.split('\n').some(x=>(x.startsWith('ok ')||x.startsWith('not ok '))&&x.includes(name));
 const failing=all.split('\n').some(x=>x.startsWith('not ok ')&&x.includes(name));
 return {exit:p.status,appeared,failing,reason:p.error?.message??null,tail:all.slice(-500)};
}
let killed=0;const results=[];
for(const [name,path,needle,replacement,oracle] of CASES){
 const folder=mkdtempSync(join(tmpdir(),'ikant-sovereign-mutant-'));
 try{
  stage(folder);
  const pre=evaluate(folder,oracle);
  if(pre.exit!==0||!pre.appeared){results.push({name,status:'BROKEN_PREIMAGE',pre});continue;}
  const target=join(folder,path),old=readFileSync(target,'utf8');
  if(old.split(needle).length!==2){results.push({name,status:'INVALID_ANCHOR',occurrences:old.split(needle).length-1});continue;}
  writeFileSync(target,old.replace(needle,replacement));
  const post=evaluate(folder,oracle);
  if(post.exit!==0&&post.failing){killed++;results.push({name,status:'KILLED'});}
  else results.push({name,status:'SURVIVED',post});
 }finally{rmSync(folder,{recursive:true,force:true});}
}
const report={schema:'ikant-sovereignty-physical-mutations/1',
 tested:CASES.length,killed,failed:CASES.length-killed,results,
 status:killed===CASES.length?'PASS_SCOPED':'FAIL'};
process.stdout.write('RESULTS_JSON='+JSON.stringify(report)+'\n');
if(killed!==CASES.length)process.exitCode=1;
