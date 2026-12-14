import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,symlinkSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {SOURCE_FILES,probeHostCapabilities,verifyLocalSource} from '../src/session-bootstrap.mjs';
import {fixtureFiles,fixtureLock} from './fixtures/session-source-lock.mjs';
const root=resolve(new URL('..',import.meta.url).pathname);
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
function materialize(){
 const dir=mkdtempSync(join(tmpdir(),'ikant-pr3-snapshot-'));
 const head=git('rev-parse','HEAD');
 for(const path of fixtureFiles){
  const bytes=readFileSync(join(root,path));
  mkdirSync(dirname(join(dir,path)),{recursive:true});
  writeFileSync(join(dir,path),bytes);
 }
 return {dir,head,lock:fixtureLock(dir,head)};
}
test('PR3 BOOT source: actual Git tree, pinned HEAD and exact live blob readback',()=>{
 const expectedHead=git('rev-parse','HEAD');
 const r=verifyLocalSource({directory:root,expectedHead});
 assert.equal(r.expected_head,expectedHead);
 assert.equal(r.source_kind,'LOCAL_GIT_TREE_AND_BLOBS_REOPENED');
 assert.equal(r.files_checked,SOURCE_FILES.length);
 assert.equal(r.native_chat_delivery,'NOT_ATTESTED');
 const p=probeHostCapabilities({directory:root});
 assert.equal(p.node_compatible,true);
 assert.equal(p.source_readable,true);
 assert.equal(p.private_temp_write,true);
});
test('PR3 BOOT negative: HEAD drift, source corruption, and forged source-lock rejected',()=>{
 const a=materialize();
 try{
  assert.equal(verifyLocalSource({directory:a.dir,expectedHead:a.head,sourceLock:a.lock}).files_checked,SOURCE_FILES.length);
  assert.throws(()=>verifyLocalSource({directory:a.dir,expectedHead:'0'.repeat(40),sourceLock:a.lock}),/SOURCE_LOCK_INVALID/);
  assert.throws(()=>verifyLocalSource({directory:a.dir,expectedHead:a.head,sourceLock:{...a.lock,head:'f'.repeat(40)}}),/SOURCE_LOCK_INVALID/);
  const p=join(a.dir,'src/core.mjs');
  writeFileSync(p,readFileSync(p,'utf8')+'\n// tampered\n');
  assert.throws(()=>verifyLocalSource({directory:a.dir,expectedHead:a.head,sourceLock:a.lock}),/SOURCE_LOCK_BLOB_MISMATCH/);
  rmSync(p);
  symlinkSync(join(root,'src/core.mjs'),p);
  assert.throws(()=>verifyLocalSource({directory:a.dir,expectedHead:a.head,sourceLock:a.lock}));
 }finally{rmSync(a.dir,{recursive:true,force:true})}
});
test('PR3 BOOT real process: first-run source receipt precedes owner A; no MCP',{timeout:30000},async()=>{
 const head=git('rev-parse','HEAD');
 const child=spawn(process.execPath,['src/session-bootstrap.mjs','--run',head],{cwd:root,stdio:['pipe','pipe','pipe']});
 let out='',err='';
 child.stdout.on('data',x=>out+=x);child.stderr.on('data',x=>err+=x);
 child.stdin.end(JSON.stringify({text:'Come funziona iKant EDU?',requestId:'pr3bootstrap1'})+'\n');
 const code=await new Promise((res,rej)=>{child.on('error',rej);child.on('close',res)});
 assert.equal(code,0,err);
 const lines=out.trim().split('\n').map(x=>JSON.parse(x));
 assert.equal(lines.length,2);
 assert.equal(lines[0].status,'PASS_SCOPED');
 assert.equal(lines[0].runtime_executed,false);
 assert.equal(lines[1].status,'PASS_SCOPED');
 assert.equal(lines[1].source_git_head,head);
 assert.equal(lines[1].source_image_kind,'LOCAL_GIT_TREE_AND_BLOBS_REOPENED');
 assert.equal(lines[1].oneshell.slots.A,lines[1].answer);
 assert.equal(lines[1].mcp_invoked,false);
});
