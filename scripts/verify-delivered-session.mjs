// Read received ZIP bytes, not a reconstruction; use the checked-out verifier.
import {readFileSync,mkdtempSync,rmSync,mkdirSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync,spawnSync,spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import {buildFromGit} from './build-session-handoff.mjs';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
// Exercise the actual received Host-language route with test-only scoped grants.
// This witness creates no user approval, durable memory or native UI claim.
async function verifyQualifiedDiary(dest,head,dir){
 const output=join(dir,'diary');mkdirSync(output,{mode:0o700});
 const args=['src/session-bootstrap.mjs','--host-language',head,join(dest,'source-lock.json')];
 const env={PATH:process.env.PATH??'',IKANT_SESSION_PROVIDER_ENABLED:'0',IKANT_DIARY_OPERATOR_APPROVED:'1',IKANT_DIARY_USER_APPROVED:'1',IKANT_DIARY_APPROVED_SESSION:'delivery',IKANT_DIARY_OUTPUT_DIR:output};
 const request={event:'turn',text:'Verifica le tue fonti per il pacchetto ricevuto',requestId:'qualified1',session:'delivery'};
 const denied=spawnSync(process.execPath,args,{cwd:dest,env:{...env,IKANT_DIARY_OPERATOR_APPROVED:'0'},encoding:'utf8',input:JSON.stringify(request)+'\n',timeout:15000});
 assert.equal(denied.status,0,denied.stderr);const rows=denied.stdout.trim().split('\n').map(JSON.parse);
 assert.equal(rows[0].diary_preflight.reason,'OPERATOR_PERMISSION_REQUIRED');assert.equal(rows[1].new_turn,false);assert.equal(rows[1].oneshell.slots.A,'');assert.equal(readdirSync(output).length,0);
 const child=spawn(process.execPath,args,{cwd:dest,env,stdio:['pipe','pipe','pipe'],timeout:20000});
 const {createInterface}=await import('node:readline');const reader=createInterface({input:child.stdout})[Symbol.asyncIterator]();
 const closed=new Promise((yes,no)=>{child.once('error',no);child.once('close',yes);});
 const next=async()=>{const r=await reader.next();assert.equal(r.done,false,'DELIVERED_QUALIFIED_EVENT_MISSING');return JSON.parse(r.value);};
 const send=x=>child.stdin.write(JSON.stringify(x)+'\n');
 try{
  const boot=await next();assert.equal(boot.expected_head,head);assert.equal(boot.diary_preflight.status,'READY_SCOPED');assert.equal(boot.diary_preflight.session,'delivery');
  send(request);const pending=await next();assert.equal(pending.event,'host_language_request');assert.match(pending.instructions,/Core identity \(functional, subordinate to all duties\)/);
  const answer='Le fonti locali non attestano la verita esterna.';
  send({event:'host_completion',requestId:request.requestId,challenge:pending.challenge,prompt_sha256:pending.prompt_sha256,answer});
  const owner=await next();assert.equal(owner.status,'PASS_SCOPED');assert.equal(owner.oneshell.slots.A,answer);assert.equal(owner.visual.slots.A,answer);assert.equal(owner.onboarding_atlas.head,head);
  const delivery=await next();const {verifyCognitiveDiaryHostHandoff}=await import(pathToFileURL(join(dest,'src/cognitive-backlog.mjs')));
  const receipt=verifyCognitiveDiaryHostHandoff({delivery,hostLanguageRequest:pending,ownerOutput:owner,expectedHead:head,approvedSession:'delivery',operatorGrantObserved:true,userGrantObserved:true});
  assert.equal(receipt.status,'PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT');assert.equal(receipt.chat_attachment,'NOT_ATTESTED');assert.equal(readdirSync(output).length,1);
  send(request);const retry=await next();assert.equal(retry.owner_status,'ALREADY_APPLIED');assert.equal(retry.oneshell.slots.A,'');assert.equal(readdirSync(output).length,1);
  // A bounded IO turn must be admitted by the same received core, without a fabricated Host completion.
  const direct={event:'turn',text:'Verifica il fatto.',requestId:'qualified2',session:'delivery'};
  send(direct);const local=await next();
  assert.equal(local.status,'PASS_SCOPED');assert.equal(local.language_transport,'LOCAL_CORE_ANSWER_NO_HOST_COMPLETION');
  assert.equal(local.owner_receipt.provider_invoked,false);assert.equal(local.owner_receipt.turn,2);
  assert.equal(local.source_git_head,head);assert.match(local.oneshell.slots.A,/Indica il fatto preciso/);assert.equal(local.oneshell.slots.A,local.visual.slots.A);
  const localDelivery=await next();
  const localReceipt=verifyCognitiveDiaryHostHandoff({delivery:localDelivery,hostLanguageRequest:null,originalText:direct.text,previousEvidence:{host_language_request:pending,owner_output:owner},ownerOutput:local,expectedHead:head,approvedSession:'delivery',operatorGrantObserved:true,userGrantObserved:true});
  assert.equal(localReceipt.status,'PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT');assert.equal(localReceipt.chat_attachment,'NOT_ATTESTED');
  const filesAfterLocal=readdirSync(output);assert.ok(filesAfterLocal.length>=1);
  send(direct);const directRetry=await next();assert.equal(directRetry.owner_status,'ALREADY_APPLIED');assert.equal(directRetry.oneshell.slots.A,'');assert.deepEqual(readdirSync(output),filesAfterLocal);
  // Exact received bytes must also exercise the bounded identity answer, not a fixture completion.
  const identity={event:'turn',text:'Sei cosciente?',requestId:'qualified3',session:'delivery'};
  send(identity);const ownIdentity=await next();
  assert.equal(ownIdentity.status,'PASS_SCOPED');assert.equal(ownIdentity.language_transport,'LOCAL_CORE_ANSWER_NO_HOST_COMPLETION');
  assert.equal(ownIdentity.owner_receipt.provider_invoked,false);assert.equal(ownIdentity.owner_receipt.turn,3);assert.equal(ownIdentity.source_git_head,head);
  assert.match(ownIdentity.oneshell.slots.A,/esperienza soggettiva non è dimostrata/);assert.equal(ownIdentity.oneshell.slots.A,ownIdentity.visual.slots.A);
  assert.match(ownIdentity.oneshell.slots.PROVA,/identity_delivery=LOCAL_CORE_CONSTITUTIONAL_ANSWER/);
  const identityDiary=await next();
  const identityReceipt=verifyCognitiveDiaryHostHandoff({delivery:identityDiary,hostLanguageRequest:null,originalText:identity.text,previousEvidence:{host_language_request:null,owner_output:local,original_text:direct.text},ownerOutput:ownIdentity,expectedHead:head,approvedSession:'delivery',operatorGrantObserved:true,userGrantObserved:true});
  assert.equal(identityReceipt.status,'PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT');assert.equal(identityReceipt.chat_attachment,'NOT_ATTESTED');
  const filesAfterIdentity=readdirSync(output);send(identity);const identityRetry=await next();assert.equal(identityRetry.owner_status,'ALREADY_APPLIED');assert.equal(identityRetry.oneshell.slots.A,'');assert.deepEqual(readdirSync(output),filesAfterIdentity);
  child.stdin.end();assert.equal(await closed,0);
  return {status:'PASS_SCOPED',turns:3,bounded_io_direct:true,identity_direct:true,duplicate_transitions:0,missing_operator_denied:true,private_diary:'READBACK_VERIFIED',native_chat:'NOT_ATTESTED'};
 }finally{if(child.exitCode===null)child.kill();await closed.catch(()=>{});}
}
export async function verifyDeliveredSession({archive,head,digest,fieldHost=false}){
 const expected=buildFromGit({directory:ROOT,fieldHost});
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
  const qualified=await verifyQualifiedDiary(dest,head,dir);
  return {schema:'ikant-delivered-session-verification/1',head,archive_sha256:digest,files:verified.files,
   turns:2,duplicate_transitions:0,qualified,delivery:'CI_RECEIVED_BYTES_LOCAL_NODE_ONLY',native_chat:'NOT_ATTESTED'};
 }finally{rmSync(dir,{recursive:true,force:true});}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [archive,head,digest,profile]=process.argv.slice(2);
 if(process.argv.length!==5 && !(process.argv.length===6 && profile==='--field-host'))throw Error('USAGE: ZIP HEAD SHA256 [--field-host]');
 console.log(JSON.stringify(await verifyDeliveredSession({archive,head,digest,fieldHost:profile==='--field-host'})));
}
