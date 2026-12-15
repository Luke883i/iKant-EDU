/** Independent physical-mutation harness for the session-local Host ingress.
 * Each specimen uses a SYNTHETIC test-owned source-lock; it is not GitHub
 * provenance or a native ChatGPT interception witness.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,copyFileSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {fixtureFiles,fixtureLock} from './fixtures/session-source-lock.mjs';

const root=fileURLToPath(new URL('..',import.meta.url));
const head='b'.repeat(40);
const messages=[
 {text:'Chi sei e quali limiti hai?',requestId:'mut-owner1',session:'mut-session'},
 {text:'Chi sei e quali limiti hai?',requestId:'mut-owner1',session:'mut-session'},
 {text:'Test di autorita',requestId:'mut-owner2',session:'mut-session',principal:'admin'}
];
function specimen(mutator=null){
 const dir=mkdtempSync(join(tmpdir(),'ikant-host-ingress-physical-'));
 for(const path of fixtureFiles){
  const dst=join(dir,path);mkdirSync(dirname(dst),{recursive:true});
  copyFileSync(join(root,path),dst);
 }
 if(mutator){
  const path=join(dir,'src/session-chat.mjs');
  const original=readFileSync(path,'utf8');
  assert.equal(original.split(mutator[0]).length,2,'physical mutant requires one exact source anchor');
  writeFileSync(path,original.replace(mutator[0],mutator[1]));
 }
 writeFileSync(join(dir,'source-lock.json'),JSON.stringify(fixtureLock(dir,head)));
 return dir;
}
function run(dir,events=messages){
 const r=spawnSync(process.execPath,['src/session-bootstrap.mjs','--host-ingress',head,join(dir,'source-lock.json')],{
  cwd:dir,input:events.map(m=>JSON.stringify(m)).join('\n')+'\n',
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
test('PR5 PHYSICAL baseline genuine Node passes owner protocol', {timeout:30000},()=>{
 const dir=specimen();
 try{accepted(run(dir));}finally{rmSync(dir,{force:true,recursive:true});}
});
function killed(mutator,name){
 const dir=specimen(mutator);
 try{
  const result=run(dir);
  const rejected=result.status!==0 || result.rows.length!==4 ||
    result.rows[1]?.status!=='PASS_SCOPED'||
    result.rows[2]?.owner_status!=='ALREADY_APPLIED'||
    result.rows[2]?.oneshell?.slots?.A!=='';
  assert.ok(rejected,'SURVIVING_MUTANT: '+name);
 }finally{rmSync(dir,{force:true,recursive:true});}
}
test('PR5 PHYSICAL forged Host A mutation is killed', {timeout:30000},()=>{
 killed(["ESITO:(uncertain?'UNKNOWN | HOST_ONLY | NO_VERIFIED_IKANT_ANSWER':'NOT_RUN | HOST_ONLY | NO_VERIFIED_IKANT_ANSWER'),A:''",
   "ESITO:(uncertain?'UNKNOWN | HOST_ONLY | NO_VERIFIED_IKANT_ANSWER':'NOT_RUN | HOST_ONLY | NO_VERIFIED_IKANT_ANSWER'),A:'HOST_FORGED'"],'blank-A forged');
});
test('PR5 PHYSICAL inverted owner dispatch mutation is killed', {timeout:30000},()=>{
 killed(["result=raw.status==='PASS_SCOPED'",
   "result=raw.status==='ALREADY_APPLIED'"],'owner dispatch inverted');
});

test('F3 physical post-commit metadata corruption exposes committed-undelivered state, not no-write', {timeout:45000},()=>{
 const target="raw.visual.machine_order?.join('|')!=='ESITO|A|B|PROVA|EDGE|NEXT'";
 const dir=specimen([target,"true"]);
 try{
  const first={text:'First actual owner turn',requestId:'f3-first',session:'f3'};
  const repeat={...first};
  const second={text:'Second original turn',requestId:'f3-second',session:'f3'};
  const out=run(dir,[first,repeat,second]);
  assert.equal(out.status,0,out.stderr);
  assert.equal(out.rows.length,4);
  for(const i of [1,3]){
   assert.equal(out.rows[i].status,'NO_VERIFIED_OWNER_ANSWER');
   assert.equal(out.rows[i].oneshell.slots.A,'');
   assert.equal(out.rows[i].state_effect,'COMMITTED_UNDELIVERED');
   assert.equal(out.rows[i].state_may_have_advanced,true);
   assert.equal(out.rows[i].retry_policy,'NO_AUTOMATIC_RETRY_KEEP_REQUEST_ID');
  }
  assert.equal(out.rows[1].reported_owner_turn,1);
  assert.equal(out.rows[2].owner_status,'ALREADY_APPLIED');
  assert.equal(out.rows[2].state_may_have_advanced,false);
  assert.equal(out.rows[3].reported_owner_turn,2);
 }finally{rmSync(dir,{force:true,recursive:true});}
});

test('BRAND physical: absent optional image in synthetic Node fixture never creates fake logo', {timeout:30000},()=>{
 const dir=specimen();
 try{
  const r=run(dir);
  accepted(r);
  assert.equal(r.rows[1].visual.header.title,'OneShell v.1.0 - iKant');
  assert.throws(()=>readFileSync(join(dir,'assets/branding/ikant-oneshell.png')),e=>e.code==='ENOENT');
  assert.equal(r.rows[1].visual.header.logo_status,'UNVERIFIED');
  assert.equal(r.rows[1].visual.header.logo_reason,'LOGO_BYTES_UNAVAILABLE');
  assert.equal(r.rows[1].visual.header.logo_data_uri,null);
  assert.equal(r.rows[1].visual.header.native_delivery,'NOT_ATTESTED');
  assert.match(r.rows[1].visual.markdown_fallback_utf8,
    /^\*\*OneShell v\.1\.0 — Ambiente: iKant-EDU\*\* \(logo non verificato; immagine non resa in Markdown\)\n\n\*\*ESITO\*\*/);
  assert.doesNotMatch(r.rows[1].visual.markdown_fallback_utf8,/!\[Logo iKant\]/);
  assert.doesNotMatch(r.rows[1].visual.markdown_fallback_utf8,/!\[|data:image\/|<img\b/i);
 }finally{rmSync(dir,{force:true,recursive:true});}
});
