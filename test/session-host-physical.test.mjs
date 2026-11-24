/** Independent physical-mutation harness for the session-local Host ingress.
 * Each specimen uses a SYNTHETIC test-owned source-lock; it is not GitHub
 * provenance or a native ChatGPT interception witness.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,copyFileSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {SOURCE_FILES} from '../src/session-bootstrap.mjs';

const root=fileURLToPath(new URL('..',import.meta.url));
const head='b'.repeat(40);
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const messages=[
 {text:'Chi sei e quali limiti hai?',requestId:'mut-owner1',session:'mut-session'},
 {text:'Chi sei e quali limiti hai?',requestId:'mut-owner1',session:'mut-session'},
 {text:'Test di autorita',requestId:'mut-owner2',session:'mut-session',principal:'admin'}
];
function specimen(mutator=null){
 const dir=mkdtempSync(join(tmpdir(),'ikant-host-ingress-physical-'));
 for(const path of SOURCE_FILES){
  const dst=join(dir,path);mkdirSync(dirname(dst),{recursive:true});
  copyFileSync(join(root,path),dst);
 }
 if(mutator){
  const path=join(dir,'src/session-chat.mjs');
  const original=readFileSync(path,'utf8');
  assert.equal(original.split(mutator[0]).length,2,'physical mutant requires one exact source anchor');
  writeFileSync(path,original.replace(mutator[0],mutator[1]));
 }
 const blobs=SOURCE_FILES.map(path=>({path,sha:gitBlob(readFileSync(join(dir,path)))}));
 writeFileSync(join(dir,'source-lock.json'),JSON.stringify({
  schema:'ikant-session-source-lock/1',repository:'Luke883i/iKant-EDU',head,blobs
 }));
 return dir;
}
function run(dir){
 const r=spawnSync(process.execPath,['src/session-bootstrap.mjs','--host-ingress',head,join(dir,'source-lock.json')],{
  cwd:dir,input:messages.map(m=>JSON.stringify(m)).join('\n')+'\n',
  encoding:'utf8',timeout:12000,maxBuffer:1048576,
  env:{...process.env,IKANT_LLM_ENDPOINT:'',IKANT_LLM_TOKEN:'',IKANT_SESSION_ALLOW_DURABLE:'',IKANT_SESSION_DB_PATH:''}
 });
 const rows=(r.stdout||'').trim().split('\n').filter(Boolean).map(JSON.parse);
 return {status:r.status,rows,stderr:r.stderr};
}
function accepted(r){
 assert.equal(r.status,0,r.stderr);
 assert.equal(r.rows.length,4);
 assert.equal(r.rows[0].status,'PASS_SCOPED');
 assert.equal(r.rows[1].status,'PASS_SCOPED');
 assert.ok(r.rows[1].oneshell.slots.A.length>0);
 assert.equal(r.rows[2].owner_status,'ALREADY_APPLIED');
 assert.equal(r.rows[2].oneshell.slots.A,'');
 assert.equal(r.rows[3].status,'NO_VERIFIED_OWNER_ANSWER');
 assert.equal(r.rows[3].oneshell.slots.A,'');
}
test('PR5 PHYSICAL: baseline genuine Node passes and two independently materialized code mutants are killed', {timeout:55000},()=>{
 const mutations=[
  ['blank-A forged', "ESITO:'NOT_RUN | HOST_ONLY | NO_VERIFIED_IKANT_ANSWER',A:''",
   "ESITO:'NOT_RUN | HOST_ONLY | NO_VERIFIED_IKANT_ANSWER',A:'HOST_FORGED'"],
  ['owner dispatch inverted', "result=raw.status==='PASS_SCOPED'",
   "result=raw.status==='ALREADY_APPLIED'"]
 ];
 const dirs=[];
 try{
  const base=specimen();dirs.push(base);
  accepted(run(base));
  for(const [name,before,after] of mutations){
   const dir=specimen([before,after]);dirs.push(dir);
   const result=run(dir);
   const rejected=result.status!==0 || result.rows.length!==4 ||
      result.rows[1]?.status!=='PASS_SCOPED'||
      result.rows[2]?.owner_status!=='ALREADY_APPLIED'||
      result.rows[2]?.oneshell?.slots?.A!=='';
   assert.ok(rejected,'SURVIVING_MUTANT: '+name);
  }
 }finally{for(const dir of dirs)rmSync(dir,{force:true,recursive:true});}
});
