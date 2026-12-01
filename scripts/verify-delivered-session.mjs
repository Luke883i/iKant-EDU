// Read received ZIP bytes, not a reconstruction; use the checked-out verifier.
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {buildFromGit} from './build-session-handoff.mjs';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export function verifyDeliveredSession({archive,head,digest}){
 const expected=buildFromGit({directory:ROOT});
 assert.equal(head,expected.head,'DELIVERED_HEAD_MISMATCH');
 const dir=mkdtempSync(join(tmpdir(),'ikant-delivered-session-')),dest=join(dir,'verified');
 try{
  const verified=JSON.parse(execFileSync('python3',[join(ROOT,'scripts/verify-session-handoff.py'),resolve(archive),head,digest,dest],{encoding:'utf8',timeout:20000}));
  assert.equal(verified.files,expected.payload.size);
  for(const [path,bytes] of expected.payload){
   assert.ok(readFileSync(join(dest,path)).equals(bytes),'DELIVERED_GIT_BYTES_MISMATCH:'+path);
  }
  const input=[{text:'Distingui prova e opinione',requestId:'received1',session:'delivery'},
   {text:'Spiega la differenza',requestId:'received2',session:'delivery'},
   {text:'Spiega la differenza',requestId:'received2',session:'delivery'}];
  // Do not inherit provider, persistence, diary or caller authority settings.
  const child=spawnSync(process.execPath,['src/session-bootstrap.mjs','--host-ingress',head,join(dest,'source-lock.json')],
    {cwd:dest,encoding:'utf8',input:input.map(x=>JSON.stringify(x)).join('\n')+'\n',
     env:{PATH:process.env.PATH??'',IKANT_SESSION_PROVIDER_ENABLED:'0'},timeout:30000,maxBuffer:2**20});
  assert.equal(child.status,0,child.stderr);
  const lines=child.stdout.trim().split('\n').map(JSON.parse);
  assert.equal(lines.length,4);assert.equal(lines[0].expected_head,head);
  for(const [i,row] of lines.slice(1,3).entries()){
   assert.equal(row.status,'PASS_SCOPED');assert.equal(row.owner_receipt.turn,i+1);
   assert.equal(row.source_git_head,head);
   assert.ok(row.oneshell.slots.A.trim());assert.equal(row.oneshell.slots.A,row.visual.slots.A);
   assert.equal(row.native_chat_delivery,'NOT_ATTESTED');assert.equal(row.mcp_invoked,false);
  }
  assert.equal(lines[3].status,'NO_VERIFIED_OWNER_ANSWER');
  assert.equal(lines[3].oneshell.slots.A,'');
  return {schema:'ikant-delivered-session-verification/1',head,archive_sha256:digest,files:verified.files,
   turns:2,duplicate_transitions:0,delivery:'CI_RECEIVED_BYTES_LOCAL_NODE_ONLY',native_chat:'NOT_ATTESTED'};
 }finally{rmSync(dir,{recursive:true,force:true});}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [archive,head,digest]=process.argv.slice(2);
 if(process.argv.length!==5)throw Error('USAGE: ZIP HEAD SHA256');
 console.log(JSON.stringify(verifyDeliveredSession({archive,head,digest})));
}
