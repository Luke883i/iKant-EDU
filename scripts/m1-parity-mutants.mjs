#!/usr/bin/env node
// Target-native physical source mutants, green preimage + red named owner test.
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync,mkdirSync,copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const CASES=[
 ['id_required_schema','src/server.mjs',"['text','requestId'])},","['text'])},",'M1 S1'],
 ['mcp_required_id_guard','src/server.mjs',"if(typeof a.requestId!=='string'||!M1_ID.test(a.requestId))",'if(false)','M1 R5'],
 ['mcp_common_fingerprint','src/server.mjs',"commonTextFingerprint({text:a.text,session,persist:a.persist===true})","commonTextFingerprint({text:a.text,session:'drifted',persist:a.persist===true})",'M1 R1-R2'],
 ['session_common_fingerprint','src/session-chat.mjs','const fingerprint=a=>commonTextFingerprint(a);',"const fingerprint=a=>commonTextFingerprint({...a,session:'drifted'});",'M1 R1-R2'],
 ['mcp_replay_disabled','src/server.mjs','if(known){','if(false&&known){','M1 R3'],
 ['mcp_persist_archive_lost','src/server.mjs','archive:a.remember===true||a.persist===true?', 'archive:a.remember===true?', 'M1 R4'],
 ['mcp_operator_consent_disabled','src/server.mjs','if(a.persist===true && (!allowPersistentWrites||!vault.db))','if(a.persist===true && false)', 'M1 R5'],
 ['mcp_mixed_persist_memory_guard','src/server.mjs',"if(a.persist===true&&a.remember===true)","if(false)",'M1 R4'],
 ['durable_refresh_bypassed','src/store.mjs','if(durable)this.refreshDurableSnapshot(principal,session);','if(false&&durable)this.refreshDurableSnapshot(principal,session);','M1 R7'],
 ['ephemeral_fork_not_tracked','src/store.mjs','if(this.db && !durable)this.ephemeralBranches.add(scope);','if(false&&this.db && !durable)this.ephemeralBranches.add(scope);','M1 R8'],
 ['direct_writer_fork_guard_off','src/store.mjs','if(durable && this.ephemeralBranches.has(scope))','if(false&&durable && this.ephemeralBranches.has(scope))','M1 R8']
];
function clone(where){
 for(const dir of ['src','test','contracts','docs','project','.github'])cpSync(join(ROOT,dir),join(where,dir),{recursive:true});
 for(const name of ['ontology.json','package.json'])copyFileSync(join(ROOT,name),join(where,name));
 for(const dir of ['scripts'])mkdirSync(join(where,dir));
 copyFileSync(join(ROOT,'scripts/m1-parity-contract-check.mjs'),join(where,'scripts/m1-parity-contract-check.mjs'));
}
function run(where,oracle){
 const p=spawnSync(process.execPath,['--test','--test-name-pattern='+oracle,'test/m1-parity.test.mjs'],{cwd:where,encoding:'utf8',timeout:25000,maxBuffer:2000000});
 const output=(p.stdout??'')+(p.stderr??'');
 const lines=output.split('\n');
 const found=lines.some(x=>(x.startsWith('ok ')||x.startsWith('not ok '))&&x.includes(oracle));
 const failed=lines.some(x=>x.startsWith('not ok ')&&x.includes(oracle));
 return {exit:p.status,found,failed,error:p.error?.message??null,tail:output.slice(-550)};
}
const results=[];
for(const [name,path,needle,replace,oracle] of CASES){
 const dir=mkdtempSync(join(tmpdir(),'ikant-m1-mut-'));
 try{
  clone(dir);const baseline=run(dir,oracle);
  if(baseline.exit!==0||!baseline.found){results.push({name,status:'BROKEN_BASELINE',baseline});continue;}
  const target=join(dir,path),input=readFileSync(target,'utf8');
  if(input.split(needle).length!==2){results.push({name,status:'INVALID_ANCHOR',occurrences:input.split(needle).length-1});continue;}
  writeFileSync(target,input.replace(needle,replace));
  const lesion=run(dir,oracle);
  results.push({name,status:lesion.exit!==0&&lesion.failed?'KILLED':'SURVIVED',...(lesion.exit!==0&&lesion.failed?{}:{lesion})});
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const report={schema:'ikant-m1-physical-mutations/1',total:results.length,killed:results.filter(x=>x.status==='KILLED').length,
 survivors:results.filter(x=>x.status!=='KILLED'),results};
console.log('RESULTS_JSON='+JSON.stringify(report));
if(report.survivors.length)process.exitCode=1;
