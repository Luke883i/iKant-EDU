#!/usr/bin/env node
// Linux kernel isolation mutants. Each baseline must pass. A lesion must fail.
import {mkdtempSync,copyFileSync,readFileSync,writeFileSync,rmSync,chmodSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
const source=new URL('./sovereignty-posix-isolation.sh',import.meta.url);
const CASES=[
 ['key_file_exported_to_generator',
  'sudo chmod 0600 "$SECRET"',
  'sudo chmod 0644 "$SECRET"\nsudo chmod 0755 "$KEYDIR"'],
 ['raw_sql_opened_to_generator',
  'sudo chmod 0640 "$DB"',
  'sudo chmod 0666 "$DB"\nsudo chmod 0755 "$STATE"']
];
function run(path){
 const p=spawnSync('bash',[path],{encoding:'utf8',timeout:40000,maxBuffer:500000});
 return {exit:p.status,signal:p.signal,stdout:p.stdout??'',stderr:p.stderr??'',error:p.error?.message??null};
}
let count=0;const results=[];
for(const [name,needle,lesion] of CASES){
 const temp=mkdtempSync(join(tmpdir(),'ikant-posix-lesion-'));
 try{
  const target=join(temp,'test.sh');
  copyFileSync(source,target);chmodSync(target,0o700);
  const pre=run(target);
  if(pre.exit!==0){results.push({name,status:'BROKEN_PREIMAGE',diagnostic:pre});continue;}
  const s=readFileSync(target,'utf8');
  if(s.split(needle).length!==2){results.push({name,status:'INVALID_ANCHOR'});continue;}
  writeFileSync(target,s.replace(needle,lesion),{mode:0o700});
  const post=run(target);
  if(post.exit!==0){count++;results.push({name,status:'KILLED'});}
  else results.push({name,status:'SURVIVED',diagnostic:post});
 }finally{rmSync(temp,{recursive:true,force:true});}
}
const out={schema:'ikant-sovereignty-posix-mutants/1',
 tested:CASES.length,killed:count,results,status:count===CASES.length?'PASS_SCOPED':'FAIL'};
console.log('RESULTS_JSON='+JSON.stringify(out));
if(count!==CASES.length)process.exitCode=1;
