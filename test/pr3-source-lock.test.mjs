import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {SOURCE_FILES,verifyLocalSource,probeHostCapabilities} from '../src/session-bootstrap.mjs';
import {fixtureFiles,fixtureLock} from './fixtures/session-source-lock.mjs';
const root=new URL('../',import.meta.url);
function specimen(){
 const dir=mkdtempSync(join(tmpdir(),'pr3-lock-oracle-'));
 for(const path of fixtureFiles){
  const bytes=readFileSync(new URL('../'+path,import.meta.url));
  mkdirSync(dirname(join(dir,path)),{recursive:true});
  writeFileSync(join(dir,path),bytes);
 }
 return {dir,lock:fixtureLock(dir,'a'.repeat(40))};
}
test('PR3 LOCK negative: SHA HEAD and altered byte are rejected without a Git repository',()=>{
 const {dir,lock}=specimen();
 try{
  assert.equal(verifyLocalSource({directory:dir,expectedHead:lock.head,sourceLock:lock}).files_checked,SOURCE_FILES.length);
  assert.throws(()=>verifyLocalSource({directory:dir,expectedHead:'b'.repeat(40),sourceLock:lock}),/SOURCE_LOCK_INVALID/);
  const corrupt={...lock,blobs:lock.blobs.map((x,i)=>i===1?{...x,sha:'c'.repeat(40)}:x)};
  assert.throws(()=>verifyLocalSource({directory:dir,expectedHead:lock.head,sourceLock:corrupt}),/SOURCE_LOCK_BLOB_MISMATCH/);
  const p=join(dir,'src','core.mjs');
  writeFileSync(p,readFileSync(p,'utf8')+'\ncorruption');
  assert.throws(()=>verifyLocalSource({directory:dir,expectedHead:lock.head,sourceLock:lock}),/SOURCE_LOCK_BLOB_MISMATCH/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
test('PR3 LOCK probe: actual Node and bounded capabilities rather than guessed availability',()=>{
 const p=probeHostCapabilities();
 assert.equal(p.node_compatible,true);
 assert.equal(p.runner_executed,true);
 assert.equal(p.host_chat_delivery,'NOT_ATTESTED');
});
