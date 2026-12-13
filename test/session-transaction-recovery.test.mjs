import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync,execFileSync} from 'node:child_process';
import {PassThrough,Readable} from 'node:stream';
import {createInterface} from 'node:readline';
import {StateVault} from '../src/store.mjs';
import {createSessionChatRuntime,runLocalSessionLines,runHostIngressLines,runHostLanguageLines} from '../src/session-chat.mjs';
import {verifyLocalSource} from '../src/session-bootstrap.mjs';

const principal='recovery-owner';
const text='Spiega la tua cognizione e i tuoi limiti';
const answer='Sono iKant, software educativo che descrive gli elementi cognitivi verificabili senza rivendicare coscienza.';
const request=(persist=false)=>({text,requestId:'recovery-one',session:'recovery',persist});
const query=(a=request())=>({event:'reconcile_turn',ack:'CALLER_REQUESTED_LOCAL_RECONCILIATION',...a});
const result=(r,status,evidence)=>{assert.equal(r.status,status);assert.equal(r.evidence,evidence);
 assert.equal(r.automatic_retry,false);assert.equal(r.new_turn,false);assert.equal(r.answer,null);
 assert.equal(r.oneshell,null);assert.equal(r.original_answer,'NOT_REDELIVERED');
 assert.equal(r.delivery,'NOT_ATTESTED');assert.equal(r.native_chat_delivery,'NOT_ATTESTED');};
const tmp=()=>mkdtempSync(join(tmpdir(),'ikant-transaction-recovery-'));
const runtime=(vault=new StateVault(),extra={})=>createSessionChatRuntime({vault,principal,provider:async()=>answer,...extra});
const source=()=>verifyLocalSource({expectedHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()});

test('Recovery ephemeral: exact scope and request, no provider replay, no fresh absence proof',async()=>{
 let calls=0;
 const rt=runtime(new StateVault(),{provider:async()=>{calls++;return answer;}});
 try{
  result(rt.reconcile(query()),'INDETERMINATE','NO_COMMIT_WITNESS');
  assert.equal(rt.vault.cache.size,0);
  await rt.turn(request());
  const before=rt.vault.load(principal,'recovery');
  const recovered=rt.reconcile(query());
  result(recovered,'APPLIED','PROCESS_LOCAL_STATE');assert.equal(recovered.turn,1);assert.equal(recovered.state_seq,before.seq);
  assert.deepEqual(rt.vault.load(principal,'recovery'),before);assert.equal(calls,1);
  result(rt.reconcile(query({...request(),text:'different request'})),'INDETERMINATE','NO_COMMIT_WITNESS');
  result(rt.reconcile(query({...request(),requestId:'unknown-id'})),'INDETERMINATE','NO_COMMIT_WITNESS');
  result(rt.reconcile(query({...request(),session:'other'})),'INDETERMINATE','NO_COMMIT_WITNESS');
  assert.throws(()=>rt.reconcile({...query(),principal:'other'}),/LOCAL_RECONCILIATION_ARGUMENT_INVALID/);
  assert.throws(()=>rt.reconcile({...query(),ack:false}),/LOCAL_RECONCILIATION_ARGUMENT_INVALID/);
  assert.equal((await rt.turn(request())).status,'ALREADY_APPLIED');assert.equal(calls,1);
 }finally{rt.close();}
 const fresh=runtime();
 try{result(fresh.reconcile(query()),'INDETERMINATE','NO_COMMIT_WITNESS');}
 finally{fresh.close();}
});

test('Recovery pending: in-flight turn cannot be mistaken for an absent or applied commit',async()=>{
 let release,entered;
 const started=new Promise(resolve=>{entered=resolve;});
 const wait=new Promise(resolve=>{release=resolve;});
 const rt=runtime(new StateVault(),{provider:async()=>{entered();await wait;return answer;}});
 const task=rt.turn(request());await started;
 try{const r=rt.reconcile(query());result(r,'INDETERMINATE','NO_COMMIT_WITNESS');assert.equal(r.reason,'REQUEST_SCOPE_BUSY');}
 finally{release();await task;rt.close();}
});

test('Recovery durable: independent readers, stale caches, consent, corruption and deletion',async()=>{
 const dir=tmp(),dbPath=join(dir,'state.sqlite');
 const writer=runtime(new StateVault({dbPath}),{allowDurable:true});
 const reader=runtime(new StateVault({dbPath}),{allowDurable:true});
 try{
  reader.vault.load(principal,'recovery');
  await writer.turn(request(true));
  const recovered=reader.reconcile(query(request(true)));
  result(recovered,'APPLIED','SQLITE_VERIFIED_READBACK');assert.equal(recovered.turn,1);
  assert.equal(reader.vault.cache.get(principal+':recovery').seq,0,'RECONCILIATION_MUST_NOT_WRITE_CACHE');
  assert.equal(reader.vault.load(principal,'recovery').seq,1,'ORDINARY_READ_REFRESHES_DURABLE_HEAD');
  result(reader.reconcile(query(request(false))),'INDETERMINATE','NO_COMMIT_WITNESS');
  result(reader.reconcile(query({...request(true),session:'other'})),'INDETERMINATE','NO_COMMIT_WITNESS');
  const foreign=createSessionChatRuntime({vault:new StateVault({dbPath}),principal:'foreign-owner',allowDurable:true});
  try{result(foreign.reconcile(query(request(true))),'INDETERMINATE','NO_COMMIT_WITNESS');}finally{foreign.close();}
  const denied=runtime(new StateVault({dbPath}));
  try{assert.throws(()=>denied.reconcile(query(request(true))),/LOCAL_PERSIST_REQUIRES_OPERATOR_AND_USER/);}finally{denied.close();}
  const stored=writer.vault.db.prepare('SELECT state FROM sessions WHERE scope=?').get(principal+':recovery');
  // Valid JSON with unchanged semantics but modified bytes must still be rejected.
  writer.vault.db.prepare('UPDATE sessions SET state=? WHERE scope=?').run(stored.state+' ',principal+':recovery');
  result(reader.reconcile(query(request(true))),'INDETERMINATE','NO_COMMIT_WITNESS');
  writer.vault.deleteSession(principal,'recovery',{approved:true});
  result(reader.reconcile(query(request(true))),'INDETERMINATE','NO_COMMIT_WITNESS');
 }finally{writer.close();reader.close();rmSync(dir,{recursive:true,force:true});}
});

test('Recovery process crash: precommit absence and postcommit readback are distinct',()=>{
 const dir=tmp();
 try{
  for(const committed of [false,true]){
   const dbPath=join(dir,committed?'after.sqlite':'before.sqlite');
   const code=`
import {StateVault} from './src/store.mjs';
import {createSessionChatRuntime} from './src/session-chat.mjs';
class FaultVault extends StateVault {
 commit(...args){if(!${committed})process.exit(74);super.commit(...args);process.exit(73);}
}
const rt=createSessionChatRuntime({vault:new FaultVault({dbPath:${JSON.stringify(dbPath)}}),principal:${JSON.stringify(principal)},allowDurable:true,provider:async()=>${JSON.stringify(answer)}});
await rt.turn(${JSON.stringify(request(true))});
process.exit(99);`;
   const crash=spawnSync(process.execPath,['--input-type=module','-e',code],{cwd:new URL('..',import.meta.url),encoding:'utf8',timeout:15000});
   assert.equal(crash.status,committed?73:74,crash.stderr);
   const rt=runtime(new StateVault({dbPath}),{allowDurable:true});
   try{
    result(rt.reconcile(query(request(true))),committed?'APPLIED':'INDETERMINATE',committed?'SQLITE_VERIFIED_READBACK':'NO_COMMIT_WITNESS');
    assert.equal(rt.vault.audit(principal,'recovery').events,committed?1:0);
   }finally{rt.close();}
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('Recovery in-memory SQLite cannot attest persistence across restart',async()=>{
 const rt=runtime(new StateVault({dbPath:':memory:'}),{allowDurable:true});
 try{await rt.turn(request(true));result(rt.reconcile(query(request(true))),'APPLIED','SQLITE_PROCESS_LOCAL_READBACK');}
 finally{rt.close();}
});

test('Recovery transport: local and Host ingress dispatch metadata without a new turn',async()=>{
 const receipt=source();
 for(const run of [runLocalSessionLines,runHostIngressLines]){
  const output=new PassThrough();let data='';output.on('data',x=>{data+=x;});
  await run(Readable.from([JSON.stringify(query())+'\n']),output,{sourceReceipt:receipt});
  const r=JSON.parse(data.trim());result(r,'INDETERMINATE','NO_COMMIT_WITNESS');
 }
 const input=new PassThrough(),output=new PassThrough(),queue=[],waiters=[];
 const lines=createInterface({input:output,crlfDelay:Infinity});
 lines.on('line',line=>{const x=JSON.parse(line);if(waiters.length)waiters.shift()(x);else queue.push(x);});
 const take=()=>queue.length?Promise.resolve(queue.shift()):new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('RECOVERY_TRANSPORT_TIMEOUT')),5000);
  waiters.push(x=>{clearTimeout(timer);resolve(x);});});
 const send=x=>input.write(JSON.stringify(x)+'\n');
 const task=runHostLanguageLines(input,output,{sourceReceipt:receipt,replyTimeoutMs:10000});
 try{
  send({event:'turn',...request()});const pending=await take();
  assert.equal(pending.event,'host_language_request');
  send({event:'host_completion',requestId:request().requestId,challenge:pending.challenge,prompt_sha256:pending.prompt_sha256,answer});
  const accepted=await take();assert.equal(accepted.status,'PASS_SCOPED');
  assert.equal((await take()).kind,'HOST_POST_TELEMETRY');
  send(query());const recovered=await take();result(recovered,'APPLIED','PROCESS_LOCAL_STATE');
  assert.equal(recovered.turn,accepted.owner_receipt.turn);
  assert.deepEqual(recovered.host_terminal,{status:'LOCAL_DISPOSITION_RECORDED',source_head:receipt.expected_head,
   request_id:request().requestId,session:request().session,turn:accepted.owner_receipt.turn,
   diary_status:'DOCUMENT_NOT_CREATED',diary_reason:'AUTO_DIARY_NOT_ENABLED',delivery:'NOT_ATTESTED'});
  // An exact state readback is necessary; a matching ID alone is insufficient.
  for(const wrong of [{...request(),text:'Different request'},{...request(),session:'other'},{...request(),requestId:'missing'}]){
   send(query(wrong));const observed=await take();result(observed,'INDETERMINATE','NO_COMMIT_WITNESS');assert.equal(observed.host_terminal,null);
  }
  send({event:'turn',...request()});const duplicate=await take();assert.equal(duplicate.owner_status,'ALREADY_APPLIED');assert.equal(duplicate.new_turn,false);
  // The in-process test reader sees stdout before the task finally releases active.
  await new Promise(resolve=>setImmediate(resolve));
  const second={...request(),requestId:'recovery-two'};
  send({event:'turn',...second});let next=await take();
  if(next.event==='host_language_request'){send({event:'host_completion',requestId:second.requestId,challenge:next.challenge,prompt_sha256:next.prompt_sha256,answer});next=await take();}
  assert.equal(next.status,'PASS_SCOPED',next.owner_status);assert.equal(next.owner_receipt.turn,2);await take();
  await new Promise(resolve=>setImmediate(resolve));
  send(query());const old=await take();result(old,'APPLIED','PROCESS_LOCAL_STATE');assert.equal(old.host_terminal,null);
  send(query(second));const current=await take();assert.equal(current.host_terminal.request_id,second.requestId);assert.equal(current.host_terminal.turn,2);
  const foreign={...request(),session:'other'};
  send({event:'turn',...foreign});let foreignOwner=await take();
  if(foreignOwner.event==='host_language_request'){send({event:'host_completion',requestId:foreign.requestId,challenge:foreignOwner.challenge,prompt_sha256:foreignOwner.prompt_sha256,answer});foreignOwner=await take();}
  assert.equal(foreignOwner.status,'PASS_SCOPED');assert.equal(foreignOwner.owner_receipt.turn,1);await take();
  await new Promise(resolve=>setImmediate(resolve));
  send(query());const sameIdOtherScope=await take();result(sameIdOtherScope,'APPLIED','PROCESS_LOCAL_STATE');assert.equal(sameIdOtherScope.host_terminal,null);
  send(query(foreign));assert.equal((await take()).host_terminal.session,'other');
 }finally{input.end();await task;lines.close();}
});

test('Recovery contract preserves exact metrics and explicit unknown historical facts',()=>{
 const c=JSON.parse(readFileSync(new URL('../contracts/session-transaction-recovery.json',import.meta.url),'utf8'));
 assert.equal(c.base,'2e2073e423cbb4db4fa0ea49eca68c7bf8c3ebb6');assert.equal(c.external,'BLOCKED_EXTERNAL');
 assert.equal(c.historical_incident,'UNKNOWN');assert.equal(c.acceptance,'SOURCE_AND_TARGET_RUNTIME_AND_EXTERNAL');
 assert.deepEqual(c.metrics.map(x=>[x.id,x.target]),[
 ['duplicate_transitions',0],['automatic_replays',0],['false_nonapplication_claims',0],['unauthorized_reads',0],
 ['new_writers',0],['private_payload_disclosures',0],['required_scenarios_covered',1],['surviving_selected_mutants',0],['native_regressions',0]]);
 assert.equal(c.checklist.length,9);assert.ok(c.checklist.every(x=>x.oracle&&x.falsifier&&x.status==='PENDING_FINAL_SHA'));
});
