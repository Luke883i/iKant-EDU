import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {PassThrough} from 'node:stream';
import {createInterface} from 'node:readline';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,chmodSync,statSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {SOURCE_FILES,verifyLocalSource} from '../src/session-bootstrap.mjs';
import {runHostLanguageLines} from '../src/session-chat.mjs';
import {verifyCognitiveDiaryHostHandoff} from '../src/cognitive-backlog.mjs';

// Synthetic turn content and per-process source lock are NOT authenticated
// GitHub transport or a witnessed ChatGPT UI attachment.
const ROOT=dirname(dirname(fileURLToPath(import.meta.url)));
const HEAD='2192e4479e2bf737ffb634094e9d40d777d87f2f';
const sha=b=>createHash('sha256').update(b).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
function source(){
 const lock={schema:'ikant-session-source-lock/1',repository:'Luke883i/iKant-EDU',head:HEAD,
  blobs:SOURCE_FILES.map(path=>({path,sha:blob(readFileSync(join(ROOT,path)))}))};
 return verifyLocalSource({directory:ROOT,expectedHead:HEAD,sourceLock:lock});
}
function start(diary,requireDiary=false){
 const input=new PassThrough(),out=new PassThrough(),queue=[],waiters=[];
 createInterface({input:out}).on('line',line=>{
  const value=JSON.parse(line);if(waiters.length)waiters.shift()(value);else queue.push(value);
 });
 const next=()=>queue.length?Promise.resolve(queue.shift()):new Promise((resolve,reject)=>{
  const id=setTimeout(()=>reject(new Error('DIARY_NO_EVENT')),4000);
  waiters.push(x=>{clearTimeout(id);resolve(x)});
 });
 const task=runHostLanguageLines(input,out,{sourceReceipt:source(),diary,requireDiary});
 return {send:x=>input.write(JSON.stringify(x)+'\n'),next,
  close:async()=>{input.end();await task;}};
}
async function accepted(port,id,session='unit'){
 port.send({event:'turn',text:'Verifica le tue fonti per '+id,requestId:id,session});
 const hostRequest=await port.next();assert.equal(hostRequest.event,'host_language_request');
 const answer='Risposta sintetica: le fonti locali non attestano la verita esterna.';
 port.send({event:'host_completion',requestId:id,challenge:hostRequest.challenge,
  prompt_sha256:hostRequest.prompt_sha256,answer});
 const ownerOutput=await port.next();assert.equal(ownerOutput.status,'PASS_SCOPED');
 assert.equal(ownerOutput.oneshell.slots.A,answer);
 const delivery=await port.next();assert.equal(delivery.schema,'ikant-cognitive-diary-delivery/1');
 assert.equal(delivery.request_id,id);
 return {ownerOutput,hostRequest,delivery,answer};
}
const evidence=x=>({host_language_request:x.hostRequest,owner_output:x.ownerOutput});
const handoff=(x,overrides={})=>verifyCognitiveDiaryHostHandoff({
 delivery:x.delivery,hostLanguageRequest:x.hostRequest,
 ownerOutput:x.ownerOutput,expectedHead:HEAD,
 approvedSession:'unit',operatorGrantObserved:true,userGrantObserved:true,...overrides});

test('DoD LOCAL: two scoped accepted turns create two readback-verified reports and Host-ready handoffs',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-attachment-'));
 const port=start({operatorApproved:true,userApproved:true,approvedSession:'unit',outputDirectory:dir});
 try{
  let prior=null;
  for(let i=1;i<=2;i++){
   const x=await accepted(port,'deliver-'+i);
   assert.equal(x.delivery.status,'CREATED_SCOPED');
   const verified=handoff(x,{previousEvidence:prior});prior=evidence(x);
   assert.equal(verified.status,'PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT');
   assert.equal(verified.request_id,'deliver-'+i);
   assert.equal(verified.turn,i);
   assert.equal(verified.sha256,sha(readFileSync(verified.path)));
   assert.equal(statSync(verified.path).mode&0o777,0o600);
   assert.ok(!readFileSync(verified.path,'utf8').includes(x.answer));
   assert.equal(verified.chat_attachment,'NOT_ATTESTED');
   assert.equal(verified.download_url,null);
   assert.equal(x.delivery.download_url,null);
   assert.equal(x.delivery.automatic_chat_hook,false);
   assert.equal(x.delivery.artifact.turns,i);
  }
  assert.equal(readdirSync(dir).length,2);
  // Exact retry is not a new turn or a second diary.
  port.send({event:'turn',text:'Verifica le tue fonti per deliver-2',requestId:'deliver-2',session:'unit'});
  const retry=await port.next();assert.equal(retry.owner_status,'ALREADY_APPLIED');
  assert.equal(readdirSync(dir).length,2);
 }finally{await port.close();rmSync(dir,{recursive:true,force:true});}
});

test('DoD FALSIFY: forged delivery links, mismatched scope/source, wrong hash and modified bytes fail closed',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-handoff-negative-'));
 const port=start({operatorApproved:true,userApproved:true,approvedSession:'unit',outputDirectory:dir});
 try{
  const x=await accepted(port,'negative-1');
  assert.equal(x.delivery.status,'CREATED_SCOPED');
  assert.throws(()=>handoff(x,{userGrantObserved:false}),/HANDOFF_CONSENT_NOT_OBSERVED/);
  assert.throws(()=>handoff(x,{operatorGrantObserved:false}),/HANDOFF_CONSENT_NOT_OBSERVED/);
  assert.throws(()=>handoff(x,{approvedSession:'foreign'}),/HANDOFF_SESSION_INVALID/);
  assert.throws(()=>handoff(x,{expectedHead:'f'.repeat(40)}),/HANDOFF_|UNVERIFIED_TURN_SOURCE/);
  assert.throws(()=>handoff({...x,delivery:{...x.delivery,request_id:'other'}}),/HANDOFF_EVENT_MISMATCH/);
  assert.throws(()=>handoff({...x,delivery:{...x.delivery,download_url:'https://fake.invalid/diary'}}),/HANDOFF_EVENT_MISMATCH/);
  assert.throws(()=>handoff({...x,delivery:{...x.delivery,chat_attachment:'ATTESTED'}}),/HANDOFF_EVENT_MISMATCH/);
  assert.throws(()=>handoff({...x,delivery:{...x.delivery,artifact:{...x.delivery.artifact,sha256:'0'.repeat(64)}}}),/HANDOFF_ARTIFACT_SHA_MISMATCH/);
  // A valid new SHA on substituted report content is NOT adequate evidence.
  const original=readFileSync(x.delivery.artifact.path,'utf8');
  const token='"request_id":"negative-1"';
  assert.ok(original.includes(token));
  const substituted=original.replace(token,'"request_id":"fabricated"');
  writeFileSync(x.delivery.artifact.path,substituted);
  assert.throws(()=>handoff({...x,delivery:{...x.delivery,
   artifact:{...x.delivery.artifact,sha256:sha(substituted)}}}),/HANDOFF_CONTENT_IDENTITY_MISMATCH/);
  // The trusted original event, not the HTML, selects the native evidence gate.
  const marker='<script>const MODEL=',start=original.indexOf(marker)+marker.length,end=original.indexOf(';\n',start);
  const model=JSON.parse(original.slice(start,end));delete model.turns[0].observation;model.turns[0].as_is={forged:'invented cognition'};
  const stripped=original.slice(0,start)+JSON.stringify(model)+original.slice(end);
  writeFileSync(x.delivery.artifact.path,stripped);
  assert.throws(()=>handoff({...x,delivery:{...x.delivery,artifact:{...x.delivery.artifact,sha256:sha(stripped)}}}),/HANDOFF_CONTENT_IDENTITY_MISMATCH/);
  writeFileSync(x.delivery.artifact.path,original);
  assert.equal(x.ownerOutput.diary_observation_sha256,sha(JSON.stringify(x.ownerOutput.diary_observation)));
  for(const [key,value] of [['sources',999],['retrieved',999],['conflicts',999],['reflection_operations',999],['method','FORGED_METHOD'],['decision','FORGED_DECISION']]){
   const event=structuredClone(x.ownerOutput);event.diary_observation[key]=value;
   assert.throws(()=>handoff({...x,ownerOutput:event}),/UNVERIFIED_TURN_SOURCE/,key);
  }
  const downgrade=structuredClone(x.ownerOutput);delete downgrade.diary_observation;delete downgrade.diary_observation_sha256;
  assert.throws(()=>handoff({...x,ownerOutput:downgrade}),/HANDOFF_CONTENT_IDENTITY_MISMATCH/);
  assert.equal(handoff(x).status,'PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT');
  writeFileSync(x.delivery.artifact.path,original+'X');
  assert.throws(()=>handoff(x),/HANDOFF_ARTIFACT_SHA_MISMATCH/);
 }finally{await port.close();rmSync(dir,{recursive:true,force:true});}
});

test('DoD CONSENT: missing human grant, wrong session, disabled feature and public folder yield reason, never document',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-permission-negative-'));
 try{
  const scenarios=[
   [{operatorApproved:false,userApproved:true,approvedSession:'unit',outputDirectory:dir},'OPERATOR_PERMISSION_REQUIRED'],
   [{operatorApproved:true,userApproved:false,approvedSession:'unit',outputDirectory:dir},'EXPLICIT_USER_APPROVAL_REQUIRED'],
   [{operatorApproved:true,userApproved:true,approvedSession:'foreign',outputDirectory:dir},'CONSENT_SESSION_SCOPE_MISMATCH'],
   [null,'AUTO_DIARY_NOT_ENABLED']
  ];
  for(let i=0;i<scenarios.length;i++){
   const [diary,reason]=scenarios[i],port=start(diary);
   try{
    const x=await accepted(port,'blocked-'+i);
    assert.equal(x.delivery.status,'DOCUMENT_NOT_CREATED');
    assert.equal(x.delivery.reason,reason);
    assert.equal(x.delivery.artifact,null);assert.equal(x.ownerOutput.diary_observation,undefined);
    assert.throws(()=>handoff(x),/HANDOFF_EVENT_MISMATCH/);
   }finally{await port.close();}
  }
  chmodSync(dir,0o755);
  const port=start({operatorApproved:true,userApproved:true,approvedSession:'unit',outputDirectory:dir});
  try{
   const x=await accepted(port,'unsafe-directory');
   assert.equal(x.delivery.status,'DOCUMENT_NOT_CREATED');
   assert.equal(x.delivery.reason,'PRIVATE_OUTPUT_DIRECTORY_PERMISSIONS_REQUIRED');
  }finally{await port.close();}
  assert.deepEqual(readdirSync(dir),[]);
 }finally{chmodSync(dir,0o700);rmSync(dir,{recursive:true,force:true});}
});


test('DoD STRESS: one per-session grant automatically yields 100/100 private diaries in one Node process',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-diary-100-'));
 const port=start({operatorApproved:true,userApproved:true,approvedSession:'unit',outputDirectory:dir});
 try{
  const names=new Set();let prior=null;
  for(let i=1;i<=100;i++){
   const x=await accepted(port,'sequence-'+i);
   assert.equal(x.delivery.status,'CREATED_SCOPED');
   const ready=handoff(x,{previousEvidence:prior});prior=evidence(x);
   assert.equal(ready.turn,i);
   assert.equal(ready.request_id,'sequence-'+i);
   assert.ok(!names.has(ready.path));names.add(ready.path);
   assert.equal(ready.chat_attachment,'NOT_ATTESTED');
  }
  assert.equal(names.size,100);
  assert.equal(readdirSync(dir).length,100);
 }finally{await port.close();rmSync(dir,{recursive:true,force:true});}
});

// Native counterexample, not a synthetic mask: accepted direct answer after K2
// mutations, prior report verification and scoped revocation in the same process.
test('DoD successor: relay, K2 sequence gap, direct response, redaction, prior integrity and revocation',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-diary-successor-'));
 const oldEnv={...process.env};Object.assign(process.env,{IKANT_COGNITION_MODE:'COMPLETE',IKANT_DIALOGUE_KNOWLEDGE_MODE:'ON',IKANT_COMPOSITION_MODE:'ON',IKANT_DOCUMENTATION_MODE:'OFF',IKANT_FOCUS_MODE:'OFF'});
 const port=start({operatorApproved:true,userApproved:true,approvedSession:'unit',outputDirectory:dir});
 try{
  const first=await accepted(port,'private-first');assert.equal(first.delivery.status,'CREATED_SCOPED');assert.equal(first.ownerOutput.diary_observation.turn,1);
  assert.doesNotMatch(readFileSync(first.delivery.artifact.path,'utf8'),/Verifica le tue fonti per private-first/);
  for(const [id,statement] of [['e1','In model laboratory, valve depends on spring.'],['e2','In model laboratory, spring depends on seat.']]){
   port.send({event:'k2_command',action:'ADD_EVIDENCE',data:{claimId:id,statement,sourceId:id,sourceType:'document',sourceBody:statement},requestId:id,session:'unit',ack:'CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY'});
   const event=await port.next();assert.equal(event.status,'PASS_SCOPED');assert.equal(event.new_turn,false);
  }
  const text='In transitive model laboratory, does valve depend on seat?';port.send({event:'turn',text,requestId:'direct',session:'unit'});
  const ownerOutput=await port.next();assert.equal(ownerOutput.status,'PASS_SCOPED');assert.equal(ownerOutput.owner_receipt.provider_invoked,false);assert.equal(ownerOutput.owner_receipt.turn,2);assert.equal(ownerOutput.owner_receipt.seq,4);assert.equal(ownerOutput.diary_observation.sources,2);
  const delivery=await port.next();assert.equal(delivery.status,'CREATED_SCOPED');assert.equal(delivery.artifact.turns,2);
  const x={ownerOutput,hostRequest:null,delivery};const args={originalText:text,previousEvidence:evidence(first)};
  assert.equal(handoff(x,args).status,'PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT');
  assert.throws(()=>handoff(x,{...args,previousEvidence:null}),/HANDOFF_CONTENT_IDENTITY_MISMATCH/);
  assert.throws(()=>handoff(x,{...args,originalText:'forged'}),/COGNITIVE_BACKLOG_/);
  const original=readFileSync(delivery.artifact.path,'utf8');const altered=original.replace('"request_id":"private-first"','"request_id":"fabricated-prior"');assert.notEqual(altered,original);writeFileSync(delivery.artifact.path,altered);
  assert.throws(()=>handoff({...x,delivery:{...delivery,artifact:{...delivery.artifact,sha256:sha(altered)}}},args),/HANDOFF_CONTENT_IDENTITY_MISMATCH/);
  writeFileSync(delivery.artifact.path,original);
  const after=await accepted(port,'after-evidence');assert.equal(after.ownerOutput.owner_receipt.seq,5);assert.equal(after.delivery.status,'CREATED_SCOPED');
  assert.equal(handoff(after,{previousEvidence:{host_language_request:null,owner_output:ownerOutput,original_text:text}}).status,'PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT');
  port.send({event:'diary_revoke',session:'unit',ack:'CALLER_REVOKES_PRIVATE_DIARY'});assert.equal((await port.next()).event,'diary_revoked');
  const revoked=await accepted(port,'after-revocation');assert.equal(revoked.delivery.reason,'DIARY_REVOKED');assert.equal(revoked.ownerOutput.diary_observation,undefined);assert.equal(readdirSync(dir).length,3);
 }finally{await port.close();for(const k of Object.keys(process.env))if(!(k in oldEnv))delete process.env[k];Object.assign(process.env,oldEnv);rmSync(dir,{recursive:true,force:true});}
});

// Same process, original request ID, no provider or state write before readiness.
test('DoD PREFLIGHT: required private diary blocks unauthorized or unsafe new turns before provider, recovers once',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-required-diary-'));
 const good={operatorApproved:true,userApproved:true,approvedSession:'unit',outputDirectory:dir};
 const send=(port,session='unit')=>port.send({event:'turn',text:'Verifica le tue fonti per readiness',requestId:'readiness',session});
 const blocked=(row,reason)=>{assert.equal(row.status,'NO_VERIFIED_OWNER_ANSWER');assert.equal(row.owner_status,'DIARY_PREFLIGHT_'+reason);assert.equal(row.oneshell.slots.A,'');assert.equal(row.new_turn,false);assert.equal(row.state_effect,'NO_NEW_WRITE_ATTESTED');};
 try{
  for(const [options,session,reason] of [[{...good,operatorApproved:false},'unit','OPERATOR_PERMISSION_REQUIRED'],[{...good,userApproved:false},'unit','EXPLICIT_USER_APPROVAL_REQUIRED'],[good,'foreign','CONSENT_SESSION_SCOPE_MISMATCH'],[{...good,outputDirectory:join(dir,'missing')},'unit','PRIVATE_OUTPUT_DIRECTORY_UNAVAILABLE']]){
   const port=start(options,true);try{send(port,session);blocked(await port.next(),reason);}finally{await port.close();}
   assert.deepEqual(readdirSync(dir),[]);
  }
  const port=start(good,true);try{
   chmodSync(dir,0o755);send(port);blocked(await port.next(),'PRIVATE_OUTPUT_DIRECTORY_PERMISSIONS_REQUIRED');
   chmodSync(dir,0o700);const first=await accepted(port,'readiness');assert.equal(first.ownerOutput.owner_receipt.turn,1);assert.equal(first.delivery.status,'CREATED_SCOPED');assert.equal(handoff(first).status,'PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT');
   chmodSync(dir,0o500);port.send({event:'turn',text:'Next question',requestId:'next',session:'unit'});blocked(await port.next(),'PRIVATE_OUTPUT_DIRECTORY_PERMISSIONS_REQUIRED');
   chmodSync(dir,0o700);port.send({event:'diary_revoke',session:'unit',ack:'CALLER_REVOKES_PRIVATE_DIARY'});assert.equal((await port.next()).event,'diary_revoked');
   const next=await accepted(port,'revoked');assert.equal(next.ownerOutput.owner_receipt.turn,2);assert.equal(next.delivery.reason,'DIARY_REVOKED');assert.equal(readdirSync(dir).length,1);
  }finally{await port.close();}
 }finally{chmodSync(dir,0o700);rmSync(dir,{recursive:true,force:true});}
});
