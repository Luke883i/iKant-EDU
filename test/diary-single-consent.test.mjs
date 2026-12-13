import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {PassThrough} from 'node:stream';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,readdirSync,statSync,chmodSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {SOURCE_FILES,verifyLocalSource} from '../src/session-bootstrap.mjs';
import {runHostLanguageLines} from '../src/session-chat.mjs';
import {verifyCognitiveDiaryHostHandoff} from '../src/cognitive-backlog.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),head='a'.repeat(40),session='single-consent';
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const lock={schema:'ikant-session-source-lock/1',repository:'Luke883i/iKant-EDU',head,blobs:SOURCE_FILES.map(path=>({path,sha:blob(readFileSync(join(root,path)))}))};
function start(diary){
 const input=new PassThrough(),output=new PassThrough(),lines=createInterface({input:output})[Symbol.asyncIterator]();
 const task=runHostLanguageLines(input,output,{sourceReceipt:verifyLocalSource({directory:root,expectedHead:head,sourceLock:lock}),diary,diaryInitiallyEnabled:false});
 return {send:x=>input.write(JSON.stringify(x)+'\n'),next:async()=>JSON.parse((await lines.next()).value),close:async()=>{input.end();await task;output.end();}};
}
const enable={event:'diary_enable',session,ack:'CALLER_APPROVES_PRIVATE_DIARY'};
async function status(port,expected,canEnable,canRevoke,scope=session){
 port.send({event:'diary_status',session:scope});const x=await port.next();
 assert.equal(x.schema,'ikant-cognitive-diary-status/1');assert.equal(x.status,expected);assert.equal(x.can_enable,canEnable);assert.equal(x.can_revoke,canRevoke);assert.equal(x.new_turn,false);assert.equal(x.authority,0);return x;
}
async function turn(port,id,probeBusy=false){
 const text='Verifica le tue fonti per '+id,answer='Le fonti locali non attestano la verità esterna.';
 port.send({event:'turn',text,requestId:id,session});
 const h=await port.next();assert.equal(h.event,'host_language_request');
 if(probeBusy){port.send({event:'diary_status',session});assert.equal((await port.next()).owner_status,'HOST_BRIDGE_BUSY');}
 port.send({event:'host_completion',requestId:id,challenge:h.challenge,prompt_sha256:h.prompt_sha256,answer});
 const x=await port.next(),d=await port.next();assert.equal(x.status,'PASS_SCOPED');assert.equal(x.oneshell.slots.A,answer);
 return {x,d,h,text,answer};
}
test('one witnessed approval enables private diary without restarting; revoke and fresh approval are prospective', {timeout:15000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'diary-single-')),port=start({operatorApproved:true,userApproved:false,approvedSession:session,outputDirectory:dir});
 try{
  await status(port,'AVAILABLE',true,false);assert.deepEqual(readdirSync(dir),[]);
  assert.equal((await status(port,'BLOCKED',false,false,'other')).reason,'CONSENT_SESSION_SCOPE_MISMATCH');
  port.send({event:'diary_status',session,operatorApproved:true});assert.equal((await port.next()).owner_status,'DIARY_STATUS_INVALID');
  const before=await turn(port,'before',true);assert.equal(before.d.reason,'AUTO_DIARY_NOT_ENABLED');assert.deepEqual(readdirSync(dir),[]);
  port.send({...enable,operatorApproved:true});assert.equal((await port.next()).owner_status,'DIARY_ACTIVATION_INVALID');
  port.send({...enable,session:'other'});assert.equal((await port.next()).reason,'CONSENT_SESSION_SCOPE_MISMATCH');
  port.send(enable);const ready=await port.next();assert.equal(ready.event,'diary_enabled');assert.equal(ready.status,'READY_SCOPED');assert.equal(ready.new_turn,false);
  await status(port,'ACTIVE',false,true);
  chmodSync(dir,0o755);try{assert.equal((await status(port,'BLOCKED',false,true)).reason,'PRIVATE_OUTPUT_DIRECTORY_PERMISSIONS_REQUIRED');}finally{chmodSync(dir,0o700);}
  port.send(enable);assert.equal((await port.next()).owner_status,'DIARY_ACTIVATION_INVALID');
  let previousEvidence=null;
  for(const id of ['one','two']){
   const {x,d,h,text,answer}=await turn(port,id);assert.equal(d.status,'CREATED_SCOPED');assert.equal(x.owner_receipt.turn,id==='one'?2:3);
   const v=verifyCognitiveDiaryHostHandoff({delivery:d,hostLanguageRequest:h,ownerOutput:x,expectedHead:head,approvedSession:session,operatorGrantObserved:true,userGrantObserved:true,previousEvidence});
   assert.equal(v.status,'PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT');assert.equal(v.download_url,null);assert.equal(statSync(v.path).mode&0o777,0o600);
   const html=readFileSync(v.path,'utf8');assert.ok(!html.includes(text)&&!html.includes(answer));assert.match(html,/<p id="core-flow">Turno [23]; sequenza [23]/);assert.match(html,/Fonti attribuite:/);assert.match(html,/Verità esterna e qualità indipendente non attestate/);assert.doesNotMatch(html,/__IKANT_BACKLOG_SUMMARY_HTML__/);
   // Lost Host output is recovered as local disposition metadata only; no file or A replay.
   const count=readdirSync(dir).length;
   await new Promise(resolve=>setImmediate(resolve));
   port.send({event:'reconcile_turn',text,requestId:id,session,ack:'CALLER_REQUESTED_LOCAL_RECONCILIATION'});
   const r=await port.next();assert.equal(r.status,'APPLIED');assert.equal(r.answer,null);assert.equal(r.new_turn,false);assert.equal(r.automatic_retry,false);
   assert.deepEqual(r.host_terminal,{status:'LOCAL_DISPOSITION_RECORDED',source_head:head,request_id:id,session,turn:x.owner_receipt.turn,diary_status:'CREATED_SCOPED',diary_reason:null,delivery:'NOT_ATTESTED'});
   assert.equal(readdirSync(dir).length,count);
   previousEvidence={host_language_request:h,owner_output:x};
  }
  port.send({event:'diary_revoke',session,ack:'CALLER_REVOKES_PRIVATE_DIARY'});assert.equal((await port.next()).event,'diary_revoked');
  await status(port,'REVOKED',true,false);
  assert.equal((await turn(port,'revoked')).d.reason,'DIARY_REVOKED');assert.equal(readdirSync(dir).length,2);
  port.send(enable);assert.equal((await port.next()).event,'diary_enabled');const after=await turn(port,'after');assert.equal(after.d.status,'CREATED_SCOPED');assert.equal(after.d.artifact.turns,1);assert.equal(after.x.owner_receipt.turn,5);
 }finally{await port.close();rmSync(dir,{recursive:true,force:true});}
});
test('approval cannot create operator permission or change the prebound output scope', {timeout:15000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'diary-denied-')),port=start({operatorApproved:false,userApproved:false,approvedSession:session,outputDirectory:dir});
 try{assert.equal((await status(port,'BLOCKED',false,false)).reason,'OPERATOR_PERMISSION_REQUIRED');port.send(enable);const denied=await port.next();assert.equal(denied.event,'diary_enable_blocked');assert.equal(denied.reason,'OPERATOR_PERMISSION_REQUIRED');assert.equal(denied.new_turn,false);assert.deepEqual(readdirSync(dir),[]);}
 finally{await port.close();rmSync(dir,{recursive:true,force:true});}
});

test('real bootstrap carries prebound operator scope through opt-out; activation is not a turn', {timeout:15000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'diary-bootstrap-')),reports=mkdtempSync(join(tmpdir(),'diary-reports-'));
 const guide='project/INSTALL_SESSION_CHAT.md',bytes=readFileSync(join(root,guide));
 const manifest=join(dir,'source-lock.json');writeFileSync(manifest,JSON.stringify({...lock,handoff_setup:[{path:guide,sha:blob(bytes),sha256:createHash('sha256').update(bytes).digest('hex')}]}));
 const child=spawn(process.execPath,['src/session-bootstrap.mjs','--host-language',head,manifest],{cwd:root,env:{...process.env,IKANT_RUNNING_SOURCE_HEAD:'',IKANT_DIARY_AUTO_ENABLED:'0',IKANT_DIARY_OPERATOR_APPROVED:'1',IKANT_DIARY_USER_APPROVED:'0',IKANT_DIARY_APPROVED_SESSION:session,IKANT_DIARY_OUTPUT_DIR:reports},stdio:['pipe','pipe','pipe']});
 const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
 const port={send:x=>child.stdin.write(JSON.stringify(x)+'\n'),next:async()=>JSON.parse((await lines.next()).value)};
 try{
  const boot=await port.next();assert.equal(boot.status,'PASS_SCOPED');assert.equal(boot.diary_preflight.status,'EXPLICIT_OPT_OUT');
  await status(port,'AVAILABLE',true,false);port.send(enable);assert.equal((await port.next()).event,'diary_enabled');await status(port,'ACTIVE',false,true);
  const first=await turn(port,'boot-first');assert.equal(first.x.owner_receipt.turn,1);assert.equal(first.d.status,'CREATED_SCOPED');assert.equal(readdirSync(reports).length,1);
 }finally{child.stdin.end();await new Promise(resolve=>{if(child.exitCode!==null)resolve();else child.once('close',resolve);});rmSync(dir,{recursive:true,force:true});rmSync(reports,{recursive:true,force:true});}
});

test('H2 explicit scoped opt-out in the same noninteractive relay without operator permission', {timeout:15000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'diary-scc3-denied-'));
 const input=new PassThrough(),output=new PassThrough(),lines=createInterface({input:output})[Symbol.asyncIterator]();
 const task=runHostLanguageLines(input,output,{sourceReceipt:verifyLocalSource({directory:root,expectedHead:head,sourceLock:lock}),diary:{operatorApproved:false,userApproved:false,approvedSession:session,outputDirectory:dir},requireDiary:true,diaryInitiallyEnabled:true});
 const port={send:x=>input.write(JSON.stringify(x)+'\n'),next:async()=>JSON.parse((await lines.next()).value)};
 const event={event:'diary_opt_out',session,ack:'CALLER_REQUESTED_NO_DIARY'};
 const pending={event:'turn',text:'Exact retained synthetic question.',requestId:'retained',session};
 try{
  await status(port,'BLOCKED',false,false);
  port.send(pending);assert.equal((await port.next()).owner_status,'DIARY_PREFLIGHT_OPERATOR_PERMISSION_REQUIRED');
  port.send({...event,ack:'unwitnessed'});assert.equal((await port.next()).owner_status,'DIARY_OPT_OUT_INVALID');
  port.send({...event,persist:true});assert.equal((await port.next()).owner_status,'DIARY_OPT_OUT_INVALID');
  port.send(event);const ack=await port.next();assert.equal(ack.event,'diary_opted_out');assert.equal(ack.session,session);assert.equal(ack.status,'OPTED_OUT');assert.equal(ack.new_turn,false);
  await status(port,'OPTED_OUT',false,false);
  port.send({...pending,session:'other'});assert.equal((await port.next()).owner_status,'DIARY_PREFLIGHT_OPERATOR_PERMISSION_REQUIRED');
  port.send(enable);assert.equal((await port.next()).reason,'OPERATOR_PERMISSION_REQUIRED');
  port.send({...pending,persist:true});assert.equal((await port.next()).owner_status,'LOCAL_PERSIST_REQUIRES_OPERATOR_AND_USER');
  port.send(pending);const h=await port.next();assert.equal(h.event,'host_language_request');assert.equal(h.requestId,pending.requestId);
  const answer='Risposta sintetica verificata nel laboratorio.';port.send({event:'host_completion',requestId:h.requestId,challenge:h.challenge,prompt_sha256:h.prompt_sha256,answer});
  const x=await port.next(),d=await port.next();assert.equal(x.status,'PASS_SCOPED');assert.equal(x.owner_receipt.turn,1);assert.equal(x.oneshell.slots.A,answer);assert.equal(d.reason,'DIARY_EXPLICIT_OPT_OUT');assert.deepEqual(readdirSync(dir),[]);
  await new Promise(resolve=>setImmediate(resolve));
  port.send({event:'reconcile_turn',text:pending.text,requestId:pending.requestId,session,ack:'CALLER_REQUESTED_LOCAL_RECONCILIATION'});
  const r=await port.next();assert.equal(r.status,'APPLIED');assert.equal(r.answer,null);assert.equal(r.new_turn,false);assert.equal(r.host_terminal.diary_reason,'DIARY_EXPLICIT_OPT_OUT');assert.equal(r.host_terminal.delivery,'NOT_ATTESTED');assert.deepEqual(readdirSync(dir),[]);
 }finally{input.end();await task;output.end();rmSync(dir,{recursive:true,force:true});}
});

// A witnessed revocation is scoped, just as opt-out and approval are.
test('H4 revocation does not waive another session preflight', {timeout:15000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'diary-revocation-scope-'));
 const input=new PassThrough(),output=new PassThrough(),lines=createInterface({input:output})[Symbol.asyncIterator]();
 const task=runHostLanguageLines(input,output,{sourceReceipt:verifyLocalSource({directory:root,expectedHead:head,sourceLock:lock}),diary:{operatorApproved:true,userApproved:true,approvedSession:session,outputDirectory:dir},requireDiary:true,diaryInitiallyEnabled:true});
 const port={send:x=>input.write(JSON.stringify(x)+'\n'),next:async()=>JSON.parse((await lines.next()).value)};
 const other={event:'turn',text:'Question from another synthetic scope.',requestId:'other-revocation',session:'other'};
 try{
  await status(port,'ACTIVE',false,true);
  port.send(other);assert.equal((await port.next()).owner_status,'DIARY_PREFLIGHT_CONSENT_SESSION_SCOPE_MISMATCH');
  port.send({event:'diary_revoke',session,ack:'CALLER_REVOKES_PRIVATE_DIARY'});assert.equal((await port.next()).event,'diary_revoked');
  await status(port,'REVOKED',true,false);
  port.send(other);const blocked=await port.next();
  assert.equal(blocked.owner_status,'DIARY_PREFLIGHT_CONSENT_SESSION_SCOPE_MISMATCH','revocation must not waive unrelated preflight; observed '+(blocked.event??blocked.status));
  assert.equal(blocked.new_turn,false);assert.deepEqual(readdirSync(dir),[]);
  const own=await turn(port,'revoked-own');assert.equal(own.d.reason,'DIARY_REVOKED');assert.equal(own.x.owner_receipt.turn,1);
  port.send({event:'diary_opt_out',session:'other',ack:'CALLER_REQUESTED_NO_DIARY'});assert.equal((await port.next()).event,'diary_opted_out');
  port.send(other);const h=await port.next();assert.equal(h.event,'host_language_request');assert.equal(h.session,'other');
  port.send({event:'host_completion',requestId:h.requestId,challenge:h.challenge,prompt_sha256:h.prompt_sha256,answer:'Risposta sintetica per la sessione distinta.'});
  const x=await port.next(),d=await port.next();assert.equal(x.status,'PASS_SCOPED');assert.equal(x.owner_receipt.turn,1);assert.equal(d.reason,'DIARY_EXPLICIT_OPT_OUT');assert.deepEqual(readdirSync(dir),[]);
 }finally{input.end();await task;output.end();rmSync(dir,{recursive:true,force:true});}
});

test('H4 optional relay does not attribute another session revocation to this turn', {timeout:15000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'diary-revocation-reason-'));
 const input=new PassThrough(),output=new PassThrough(),lines=createInterface({input:output})[Symbol.asyncIterator]();
 const task=runHostLanguageLines(input,output,{sourceReceipt:verifyLocalSource({directory:root,expectedHead:head,sourceLock:lock}),diary:{operatorApproved:true,userApproved:true,approvedSession:session,outputDirectory:dir},requireDiary:false,diaryInitiallyEnabled:true});
 const port={send:x=>input.write(JSON.stringify(x)+'\n'),next:async()=>JSON.parse((await lines.next()).value)};
 try{
  port.send({event:'diary_revoke',session,ack:'CALLER_REVOKES_PRIVATE_DIARY'});assert.equal((await port.next()).event,'diary_revoked');
  port.send({event:'turn',text:'Question from another optional synthetic scope.',requestId:'other-reason',session:'other'});
  const h=await port.next();assert.equal(h.event,'host_language_request');assert.equal(h.session,'other');
  port.send({event:'host_completion',requestId:h.requestId,challenge:h.challenge,prompt_sha256:h.prompt_sha256,answer:'Risposta sintetica per la sessione distinta.'});
  const x=await port.next(),d=await port.next();assert.equal(x.status,'PASS_SCOPED');assert.equal(d.status,'DOCUMENT_NOT_CREATED');assert.equal(d.reason,'AUTO_DIARY_NOT_ENABLED');assert.deepEqual(readdirSync(dir),[]);
 }finally{input.end();await task;output.end();rmSync(dir,{recursive:true,force:true});}
});
