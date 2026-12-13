import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import * as core from '../src/core.mjs';

const hash=x=>createHash('sha256').update(x).digest('hex');
const ACK='CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY';
const T0='2026-11-28T10:00:00.000Z',T1='2026-11-29T10:00:00.000Z',T2='2026-11-29T11:00:00.000Z';
const claim='Domani piovera',source='Bolletino attribuito che prevede pioggia',outcome='Fixture locale: nessuna pioggia riportata';
const cmd=(action,data,requestId,session='lesson')=>({event:'k2_command',action,data,requestId,session,ack:ACK});
async function cycle(r,session='lesson'){
 const a=await r.command(cmd('ADD_EVIDENCE',{claimId:'weather',statement:claim,sourceId:'prior_doc',sourceType:'document',sourceBody:source,observedAt:T0},'add1',session));
 const b=await r.command(cmd('PRECOMMIT',{forecastId:'f1',claimId:'weather',committedAt:T0,resolveAfter:T1},'pre1',session));
 const c=await r.command(cmd('RECONCILE',{forecastId:'f1',claimId:'weather',observed:'NO',observedAt:T2,receivedAt:T2,sourceId:'later_doc',sourceBody:outcome},'rec1',session));
 const d=await r.command(cmd('APPLY_DELTA',{forecastId:'f1'},'apply1',session));
 return {a,b,c,d};
}
test('K2H 01: same existing StateVault accepts a full K2.1 -> K2.4 cycle, next turn consumes delta',async()=>{
 const r=createSessionChatRuntime();
 try{
  const {a,b,c,d}=await cycle(r);
  for(const x of [a,b,c,d]){
   assert.equal(x.status,'PASS_SCOPED');assert.equal(x.new_turn,false);
   assert.equal(x.answer,null);assert.equal(x.oneshell,null);
   assert.equal(x.external_truth,'NOT_ATTESTED');assert.equal(x.mcp_invoked,false);
  }
  assert.equal(b.projection.predicted,'YES');
  assert.equal(c.projection.status,'DISAGREES_AS_REPORTED');
  assert.equal(d.projection.status,'LOCAL_WORKING_REVISION_APPLIED');
  const s=r.vault.load('session-chat-local','lesson');
  const lesion=core.evaluateCognitiveDeltaAblation({state:s,intent:core.understandIntent(claim),psyche:s.psyche,now:T2});
  assert.equal(lesion.actual_mode,'VERIFY');assert.equal(lesion.lesion_mode,'ANSWER');
  const t=await r.turn({text:claim,requestId:'turn1',session:'lesson'});
  assert.equal(t.status,'PASS_SCOPED');assert.equal(t.oneshell.slots.A,t.answer);
  assert.equal(t.receipt.turn,1);assert.equal(t.native_chat_delivery,'NOT_ATTESTED');
  assert.equal(r.vault.load('session-chat-local','lesson').cognitiveDeltas[0].status,'APPLIED');
  const undo=await r.command(cmd('REVERT_DELTA',{deltaId:d.projection.delta_id},'undo1'));
  assert.equal(undo.status,'PASS_SCOPED');
  assert.equal(r.vault.load('session-chat-local','lesson').cognitiveDeltas[0].status,'REVERTED');
 }finally{r.close();}
});
test('K2H 02: retry never writes twice; reused ID different action is blocked',async()=>{
 const r=createSessionChatRuntime();
 try{
  const a=cmd('ADD_EVIDENCE',{claimId:'weather',statement:claim,sourceId:'prior_doc',sourceBody:source},'add1');
  assert.equal((await r.command(a)).status,'PASS_SCOPED');
  const seq=r.vault.load('session-chat-local','lesson').seq;
  assert.equal((await r.command(a)).status,'ALREADY_APPLIED');
  assert.equal(r.vault.load('session-chat-local','lesson').seq,seq);
  await assert.rejects(()=>r.command({...a,data:{...a.data,sourceId:'different'}}),/K2_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT/);
  assert.equal(r.vault.load('session-chat-local','lesson').seq,seq);
 }finally{r.close();}
});
test('K2H 03: forged fields, missing explicit request, circular outcome and cross-scope denied',async()=>{
 const r=createSessionChatRuntime();
 try{
  await assert.rejects(()=>r.command({...cmd('ADD_EVIDENCE',{claimId:'a'},'u'),ack:'YES'}),/K2_COMMAND_ACK_REQUIRED/);
  await assert.rejects(()=>r.command({...cmd('ADD_EVIDENCE',{claimId:'a'},'u'),extra:true}),/K2_COMMAND_INVALID/);
  await assert.rejects(()=>r.command(cmd('ADD_EVIDENCE',{claimId:'a',statement:'A',sourceId:'s',sourceBody:'x',unknown:true},'u')), /K2_COMMAND_INVALID/);
  await cycle(r);
  const seq=r.vault.load('session-chat-local','lesson').seq;
  await assert.rejects(()=>r.command(cmd('RECONCILE',{forecastId:'f1',claimId:'weather',observed:'YES',observedAt:T2,receivedAt:T2,sourceId:'old',sourceBody:outcome},'rec2')),/FORECAST_ALREADY_RECONCILED/);
  assert.equal(r.vault.load('session-chat-local','lesson').seq,seq);
  await assert.rejects(()=>r.command(cmd('APPLY_DELTA',{forecastId:'f1'},'cross1','other')),/DELTA_OUTCOME_NOT_RECONCILED/);
  assert.equal(r.vault.load('session-chat-local','other').cognitiveDeltas,undefined);
 }finally{r.close();}
});
test('K2H 04: family withdrawal retires causal delta, tombstone blocks reinstatement',async()=>{
 const r=createSessionChatRuntime();
 try{
  await cycle(r);
  const removed=await r.command(cmd('REVOKE_FAMILY',{sourceFingerprint:hash(outcome)},'rev1'));
  assert.equal(removed.status,'PASS_SCOPED');
  const s=r.vault.load('session-chat-local','lesson');
  assert.equal(s.cognitiveDeltas[0].status,'REVERTED');
  assert.equal(core.evaluateCognitiveDeltaAblation({state:s,intent:core.understandIntent(claim),psyche:s.psyche,now:T2}).decision_changed,false);
  await assert.rejects(()=>r.command(cmd('ADD_EVIDENCE',{claimId:'new',statement:'Reintroduced',sourceId:'new',sourceBody:outcome},'add2')),/SOURCE_FAMILY_REVOKED/);
  const read=await r.command({event:'k2_command',action:'FAMILY_SUMMARY',data:{now:T2},session:'lesson',requestId:'summary'});
  assert.equal(read.new_turn,false);assert.equal(read.status,'PASS_SCOPED');
 }finally{r.close();}
});

// E3.0bis: an already-satisfied domain command is not an unbound accepted key.
import {StateVault} from '../src/store.mjs';
import {createMcpRuntime, runHttp, TOOLS, MCP_PROTOCOL_VERSION} from '../src/server.mjs';
import {mkdtempSync, rmSync, lstatSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync, execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
const e3P='session-chat-local',e3S='lesson',e3F=hash('E3 synthetic source');
const e3Revoke=(id,f=e3F,session=e3S,persist=false)=>({...cmd('REVOKE_FAMILY',{sourceFingerprint:f},id,session),persist});
const e3Add=(id,session=e3S,persist=false)=>({...cmd('ADD_EVIDENCE',{claimId:'e3_claim',statement:'Synthetic source',sourceId:'e3_alias',sourceFingerprint:e3F},id,session),persist});
const e3Summary=(id,session=e3S,persist=false)=>({event:'k2_command',action:'FAMILY_SUMMARY',data:{now:T2},requestId:id,session,persist});
const e3NoAnswer=x=>{assert.equal(x.new_turn,false);assert.equal(x.answer,null);assert.equal(x.oneshell,null);};
function e3ReceiptOnly(before,after,id,fingerprint){
 assert.equal(after.seq,before.seq+1);assert.equal(after.turns,before.turns);
 assert.deepEqual(after.k2CommandKeys,[...(before.k2CommandKeys??[]),{id,fingerprint,seq:after.seq}]);
 assert.deepEqual({...after,seq:before.seq,k2CommandKeys:before.k2CommandKeys},before);
}
const e3Fingerprint=a=>hash(JSON.stringify([a.action,a.data,a.session??'default',a.persist??false]));
function e3Tmp(t){const p=mkdtempSync(join(tmpdir(),'e3bis-'));t.after(()=>rmSync(p,{recursive:true,force:true}));return p;}
async function e3AssertFresh(r,request,domainStatus){
 const before=r.vault.load(e3P,request.session);const x=await r.command(request);e3NoAnswer(x);
 assert.equal(x.status,'PASS_SCOPED');assert.equal(x.projection.status,domainStatus);
 const after=r.vault.load(e3P,request.session);assert.equal(x.state_seq,after.seq);
 e3ReceiptOnly(before,after,request.requestId,e3Fingerprint(request));
 const retry=await r.command(request);e3NoAnswer(retry);assert.equal(retry.status,'ALREADY_APPLIED');assert.equal(retry.projection,null);
 assert.deepEqual(r.vault.load(e3P,request.session),after);return after;
}
test('E3B01 core no-op is pure even for a historical absent optional alias list',()=>{
 const s=core.initialState(e3P,e3S),first=core.retractSourceFamily(s,{sourceFingerprint:e3F},e3P,e3S);
 assert.equal(first.status,'SOURCE_FAMILY_REVOKED');assert.notEqual(first.noWrite,true);assert.equal(first.state.seq,s.seq+1);
 const historic=structuredClone(first.state);delete historic.revokedSourceAliases;
 const noop=core.retractSourceFamily(historic,{sourceFingerprint:e3F},e3P,e3S);
 assert.equal(noop.status,'ALREADY_REVOKED');assert.equal(noop.noWrite,true);assert.deepEqual(noop.state,historic);
});
test('E3B02 fresh revocation no-op binds key, exact retry does not write, conflicts fail',async()=>{
 const r=createSessionChatRuntime();try{
  await r.command(e3Add('add'));await r.command(e3Revoke('revoke'));
  const after=await e3AssertFresh(r,e3Revoke('noop'),'ALREADY_REVOKED');
  await assert.rejects(()=>r.command(e3Revoke('noop',hash('other family'))),/K2_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT/);
  await assert.rejects(()=>r.command(e3Add('noop')),/K2_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT/);
  await assert.rejects(()=>r.command(e3Add('reintroduce')),/SOURCE_FAMILY_REVOKED/);
  assert.deepEqual(r.vault.load(e3P,e3S),after);
  const turn=await r.turn({text:'Explain the available evidence.',requestId:'turn1',session:e3S});
  assert.equal(turn.status,'PASS_SCOPED');assert.equal(turn.receipt.turn,1);assert.equal(turn.answer,turn.oneshell.slots.A);
  assert.equal((await r.turn({text:'Explain the available evidence.',requestId:'turn1',session:e3S})).status,'ALREADY_APPLIED');
 }finally{r.close();}
});
test('E3B03 same contract applies to REVERT_DELTA; cross-action collision denied',async()=>{
 const r=createSessionChatRuntime();try{
  const {d}=await cycle(r);const deltaId=d.projection.delta_id;
  await r.command(cmd('REVERT_DELTA',{deltaId},'undo1'));
  const after=await e3AssertFresh(r,cmd('REVERT_DELTA',{deltaId},'undo2'),'ALREADY_REVERTED');
  await assert.rejects(()=>r.command(e3Revoke('undo2')),/K2_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT/);
  assert.deepEqual(r.vault.load(e3P,e3S),after);
 }finally{r.close();}
});
test('E3B04 read-only summary never reserves a mutating key; session/principal scope isolated',async()=>{
 const vault=new StateVault();const r=createSessionChatRuntime({vault}),other=createSessionChatRuntime({vault,principal:'other'});
 try{
  await r.command(e3Revoke('first'));const after=await e3AssertFresh(r,e3Revoke('same'),'ALREADY_REVOKED');
  const before=structuredClone(after);assert.equal((await r.command(e3Summary('free'))).status,'PASS_SCOPED');assert.deepEqual(vault.load(e3P,e3S),before);
  assert.equal((await r.command(e3Revoke('free',hash('fresh family')))).status,'PASS_SCOPED');
  assert.equal((await r.command(e3Revoke('same',hash('fresh family'),'other'))).status,'PASS_SCOPED');
  assert.equal((await other.command(e3Revoke('same',hash('fresh family')))).status,'PASS_SCOPED');
  assert.equal(vault.load(e3P,e3S).turns,0);
 }finally{r.close();}
});
test('E3B05 durable restart preserves no-op key and no new revocation generation',async t=>{
 const dbPath=join(e3Tmp(t),'state.sqlite');let r=createSessionChatRuntime({vault:new StateVault({dbPath}),allowDurable:true});
 const original=e3Revoke('rev1',e3F,e3S,true),noop=e3Revoke('rev2',e3F,e3S,true);
 try{await r.command(e3Add('add',e3S,true));await r.command(original);const before=r.vault.captureContinuity(e3P,e3S);
  const after=await e3AssertFresh(r,noop,'ALREADY_REVOKED');const snap=r.vault.captureContinuity(e3P,e3S);
  assert.equal(snap.row.seq,before.row.seq+1);assert.equal(r.vault.audit(e3P,e3S).events,3);
  assert.ok(before.generation);assert.equal(snap.generation,before.generation);
  assert.equal(after.turns,0);
 }finally{r.close();}
 r=createSessionChatRuntime({vault:new StateVault({dbPath}),allowDurable:true});try{
  const before=r.vault.captureContinuity(e3P,e3S);assert.equal((await r.command(noop)).status,'ALREADY_APPLIED');
  await assert.rejects(()=>r.command(e3Revoke('rev2',hash('different'),e3S,true)),/K2_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT/);
  await assert.rejects(()=>r.command({...noop,persist:false}),/LOCAL_DURABLE_SESSION_REQUIRES_EXPLICIT_OPT_IN/);
  assert.deepEqual(r.vault.captureContinuity(e3P,e3S),before);
 }finally{r.close();}
});
test('E3B06 bounded ledger refuses new key at capacity but permits exact retry and read-only summary',async()=>{
 const r=createSessionChatRuntime();try{
  await r.command(e3Revoke('first'));for(let i=1;i<256;i++)await r.command(e3Revoke('noop'+i));
  const before=r.vault.load(e3P,e3S);assert.equal(before.k2CommandKeys.length,256);
  await assert.rejects(()=>r.command(e3Revoke('overflow')),/K2_COMMAND_LEDGER_CAPACITY/);
  assert.equal((await r.command(e3Revoke('noop255'))).status,'ALREADY_APPLIED');
  assert.equal((await r.command(e3Summary('overflow'))).status,'PASS_SCOPED');
  assert.deepEqual(r.vault.load(e3P,e3S),before);
 }finally{r.close();}
});
test('E3B07 K2 MCP and EDU share one bound ledger; no public capability grant',async()=>{
 const vault=new StateVault();const r=createSessionChatRuntime({vault});const m=createMcpRuntime({vault,principal:e3P,allowLocalK2:true});
 const disabled=createMcpRuntime({vault,principal:e3P});const rpc=(runtime,a)=>runtime.handle({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'ikant_k2',arguments:a}});
 try{
  assert.equal(TOOLS.length,11);assert.ok((await rpc(disabled,e3Revoke('denied'))).error);assert.equal(vault.load(e3P,e3S).seq,0);
  await r.command(e3Revoke('first'));
  const before=vault.load(e3P,e3S),a=e3Revoke('cross');const x=await rpc(m,a);assert.ok(!x.error,JSON.stringify(x));
  const v=x.result.structuredContent;assert.equal(v.status,'PASS_SCOPED');assert.equal(v.projection.status,'ALREADY_REVOKED');assert.equal(v.mcp_invoked,true);e3NoAnswer(v);
  const after=vault.load(e3P,e3S);e3ReceiptOnly(before,after,a.requestId,e3Fingerprint(a));
  assert.equal((await r.command(a)).status,'ALREADY_APPLIED');
  assert.match((await rpc(m,e3Revoke('cross',hash('different')))).error.message,/K2_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT/);
  assert.deepEqual(vault.load(e3P,e3S),after);
  assert.ok((await rpc(m,{...e3Revoke('bad'),principal:'other'})).error);
  assert.ok((await rpc(m,e3Revoke('durable',e3F,e3S,true))).error);
 }finally{r.close();}
});
const e3Env=()=>({PATH:process.env.PATH,HOME:process.env.HOME,IKANT_DIARY_AUTO_ENABLED:'0',IKANT_SESSION_ALLOW_DURABLE:'0',IKANT_SESSION_PROVIDER_ENABLED:'0',IKANT_LOCAL_K2:'1'});
const e3Events=()=>[e3Revoke('first'),e3Revoke('noop'),e3Revoke('noop'),e3Revoke('noop',hash('different')),e3Summary('read')];
function e3CarrierAssertions(out){assert.equal(out.length,5);assert.equal(out[0].status,'PASS_SCOPED');assert.equal(out[1].status,'PASS_SCOPED');assert.equal(out[1].projection.status,'ALREADY_REVOKED');assert.equal(out[1].state_seq,out[0].state_seq+1);assert.equal(out[2].status,'ALREADY_APPLIED');assert.equal(out[2].state_seq,out[1].state_seq);for(const x of [out[0],out[1],out[2],out[4]])e3NoAnswer(x);assert.equal(out[4].status,'PASS_SCOPED');}
for(const mode of ['--run','--host-ingress','--host-language'])test('E3B08 actual Node carrier '+mode,()=>{
 const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const res=spawnSync(process.execPath,['src/session-bootstrap.mjs',mode,head],{input:e3Events().map(x=>JSON.stringify(x)).join('\n')+'\n',encoding:'utf8',env:e3Env(),timeout:15000,maxBuffer:2**20});
 assert.equal(res.status,0,res.stderr);const [boot,...out]=res.stdout.trim().split('\n').map(JSON.parse);assert.equal(boot.status,'PASS_SCOPED');assert.equal(boot.expected_head,head);e3CarrierAssertions(out);
 assert.equal(out[3].error_code??out[3].diagnostic?.code??out[3].owner_status,'K2_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT');
 assert.equal(out[3].new_turn,false);if(out[3].oneshell)assert.equal(out[3].oneshell.slots.A,'');
});
test('E3B09 actual local MCP stdio preserves no-op and rejects collision',()=>{
 const input=e3Events().map((a,i)=>JSON.stringify({jsonrpc:'2.0',id:i+1,method:'tools/call',params:{name:'ikant_k2',arguments:a}})).join('\n')+'\n';
 const res=spawnSync(process.execPath,['src/server.mjs','stdio'],{input,encoding:'utf8',env:e3Env(),timeout:15000,maxBuffer:2**20});
 assert.equal(res.status,0,res.stderr);const replies=res.stdout.trim().split('\n').map(JSON.parse);assert.equal(replies.length,5);
 const out=replies.map(x=>x.result?.structuredContent??x.error);e3CarrierAssertions(out);assert.match(out[3].message,/K2_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT/);for(const i of [0,1,2,4])assert.equal(out[i].mcp_invoked,true);
});
test('E3B10 SCC low-level move keeps the bound key without new authority',async t=>{
 const dir=e3Tmp(t),a=join(dir,'a.sqlite'),b=join(dir,'b.sqlite');const v=new StateVault({dbPath:a}),w=new StateVault({dbPath:b});
 const r=createSessionChatRuntime({vault:v,allowDurable:true}),dest=createSessionChatRuntime({vault:w,allowDurable:true});
 try{await r.command(e3Revoke('first',e3F,e3S,true));const noop=e3Revoke('bound',e3F,e3S,true);await e3AssertFresh(r,noop,'ALREADY_REVOKED');
  const snapshot=v.captureContinuity(e3P,e3S),st=lstatSync(b),transferId=randomUUID();
  const moved=v.moveContinuity(e3P,e3S,{snapshot,destination:b,transferId,destinationIdentity:{dev:st.dev,ino:st.ino}});
  assert.equal(moved.status,'LOCAL_MOVE_COMMITTED');assert.equal(moved.authority,'NO_GRANTS');assert.throws(()=>v.load(e3P,e3S),/SCC_SOURCE_RETIRED/);
  const before=w.captureContinuity(e3P,e3S);assert.equal((await dest.command(noop)).status,'ALREADY_APPLIED');
  await assert.rejects(()=>dest.command(e3Revoke('bound',hash('different'),e3S,true)),/K2_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT/);
  assert.deepEqual(w.captureContinuity(e3P,e3S),before);
 }finally{r.close();dest.close();}
});
test('E3B11 competing accepted key across independent durable writers cannot acquire a second meaning',async t=>{
 const dbPath=join(e3Tmp(t),'state.sqlite'),v=new StateVault({dbPath}),w=new StateVault({dbPath});
 const r=createSessionChatRuntime({vault:v,allowDurable:true}),other=createSessionChatRuntime({vault:w,allowDurable:true});
 try{
  await r.command(e3Revoke('first',e3F,e3S,true));
  const a=e3Revoke('same',e3F,e3S,true),b=e3Revoke('same',hash('other'),e3S,true);
  const [x,y]=await Promise.allSettled([r.command(a),other.command(b)]);
  assert.equal([x,y].filter(z=>z.status==='fulfilled').length,1);
  const rejected=[x,y].find(z=>z.status==='rejected');assert.match(rejected.reason.message,/CONCURRENT_WRITER|SESSION_GENERATION_REVOKED|K2_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT/);
  const chosen=x.status==='fulfilled'?a:b,losing=chosen===a?b:a;
  const after=v.captureContinuity(e3P,e3S);assert.equal((await other.command(chosen)).status,'ALREADY_APPLIED');
  await assert.rejects(()=>r.command(losing),/K2_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT/);
  assert.deepEqual(v.captureContinuity(e3P,e3S),after);assert.equal(v.audit(e3P,e3S).events,2);
 }finally{r.close();other.close();}
});
test('E3B12 legacy HTTP loopback does not advertise or admit K2',async()=>{
 const token='synthetic-inert-token-for-loopback-only';
 const {server,runtime}=runHttp({token,host:'127.0.0.1'});
 try{
  if(!server.listening)await new Promise((ok,fail)=>{server.once('listening',ok);server.once('error',fail);});
  const url=`http://127.0.0.1:${server.address().port}/mcp`;
  const send=async(method,params)=>{const response=await fetch(url,{method:'POST',headers:{authorization:`Bearer ${token}`,'content-type':'application/json',accept:'application/json, text/event-stream','mcp-protocol-version':MCP_PROTOCOL_VERSION},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(3000)});assert.equal(response.status,200);return response.json();};
  const list=await send('tools/list');assert.equal(list.result.tools.length,11);assert.ok(!list.result.tools.some(x=>x.name==='ikant_k2'));
  const x=await send('tools/call',{name:'ikant_k2',arguments:e3Revoke('denied')});assert.equal(x.error.code,-32601);assert.equal(runtime.vault.load('http-local',e3S).seq,0);
 }finally{await new Promise(ok=>server.close(ok));}
});

import {PassThrough} from 'node:stream';
import {createInterface} from 'node:readline';
import {readFileSync,readdirSync} from 'node:fs';
import {runHostLanguageLines} from '../src/session-chat.mjs';
import {verifyLocalSource} from '../src/session-bootstrap.mjs';
import {verifyCognitiveDiaryHostHandoff,inspectContinuityArchive} from '../src/cognitive-backlog.mjs';
import {randomBytes} from 'node:crypto';
test('E3B13 private diary follows actual turns, not receipt-only events',async t=>{
 const dir=e3Tmp(t),head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const input=new PassThrough(),output=new PassThrough();const queue=[],waiters=[];
 const reader=createInterface({input:output});reader.on('line',l=>{const x=JSON.parse(l);if(waiters.length)waiters.shift()(x);else queue.push(x);});
 const next=()=>queue.length?Promise.resolve(queue.shift()):new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('DIARY_NO_EVENT')),4000);waiters.push(x=>{clearTimeout(timer);resolve(x);});});
 const send=x=>input.write(JSON.stringify(x)+'\n');
 const task=runHostLanguageLines(input,output,{sourceReceipt:verifyLocalSource({expectedHead:head}),diary:{operatorApproved:true,userApproved:true,approvedSession:e3S,outputDirectory:dir},requireDiary:true});
 async function turn(id){send({event:'turn',text:'Verifica le tue fonti per '+id,requestId:id,session:e3S});const request=await next();assert.equal(request.event,'host_language_request',JSON.stringify(request));
  const answer='Risposta sintetica: le fonti locali non attestano la verita esterna.';send({event:'host_completion',requestId:id,challenge:request.challenge,prompt_sha256:request.prompt_sha256,answer});const owner=await next();assert.equal(owner.status,'PASS_SCOPED');assert.equal(owner.oneshell.slots.A,answer);const delivery=await next();assert.equal(delivery.status,'CREATED_SCOPED',JSON.stringify(delivery));return {request,owner,delivery,answer};}
 const check=(x,previousEvidence=null)=>verifyCognitiveDiaryHostHandoff({delivery:x.delivery,hostLanguageRequest:x.request,ownerOutput:x.owner,expectedHead:head,approvedSession:e3S,operatorGrantObserved:true,userGrantObserved:true,previousEvidence});
 try{const a=await turn('first');assert.equal(check(a).status,'PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT');
  for(const [command,status] of [[e3Revoke('revoke'),'PASS_SCOPED'],[e3Revoke('noop'),'PASS_SCOPED'],[e3Revoke('noop'),'ALREADY_APPLIED']]){send(command);const x=await next();assert.equal(x.status,status);e3NoAnswer(x);assert.equal(readdirSync(dir).length,1);}
  const b=await turn('second');assert.equal(b.owner.owner_receipt.turn,2);assert.equal(b.owner.owner_receipt.seq,4);const verified=check(b,{host_language_request:a.request,owner_output:a.owner});assert.equal(verified.status,'PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT');assert.equal(verified.chat_attachment,'NOT_ATTESTED');assert.equal(b.delivery.artifact.turns,2);assert.equal(readdirSync(dir).length,2);assert.equal(lstatSync(b.delivery.artifact.path).mode&0o777,0o600);assert.ok(!readFileSync(b.delivery.artifact.path,'utf8').includes(b.answer));
 }finally{input.end();await task;reader.close();output.end();}
});
test('E3B14 governed SCC archive and move retain no-op key with new approval only',async t=>{
 const dir=e3Tmp(t),a=join(dir,'a.sqlite'),b=join(dir,'b.sqlite');const v=new StateVault({dbPath:a}),w=new StateVault({dbPath:b});const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();const password=randomBytes(32);let approve=false;const intents=[];
 const r=createSessionChatRuntime({vault:v,allowDurable:true,allowExport:true,allowContinuity:true,sourceReceipt:verifyLocalSource({expectedHead:head}),continuityAuthorizer:async x=>{intents.push(x.purpose);return approve;}});const dest=createSessionChatRuntime({vault:w,allowDurable:true});
 try{await r.command(e3Revoke('first',e3F,e3S,true));const noop=e3Revoke('bound',e3F,e3S,true);await e3AssertFresh(r,noop,'ALREADY_REVOKED');const before=v.captureContinuity(e3P,e3S);
  await assert.rejects(()=>r.continuity('export',{session:e3S,password}),/SCC_TRUSTED_APPROVAL_REQUIRED/);assert.deepEqual(v.captureContinuity(e3P,e3S),before);
  approve=true;const x=await r.continuity('export',{session:e3S,password});assert.equal(x.status,'ENCRYPTED_ARCHIVE');const inspected=inspectContinuityArchive(x.bytes,password);assert.equal(inspected.resume,false);assert.equal(inspected.authority,'NONE');assert.equal(inspected.snapshot.row.seq,before.row.seq);assert.throws(()=>inspectContinuityArchive(x.bytes,randomBytes(32)));
  approve=false;const transferId=randomUUID();const args={session:e3S,password,bytes:x.bytes,destination:b,transferId};await assert.rejects(()=>r.continuity('move',args),/SCC_TRUSTED_APPROVAL_REQUIRED/);assert.deepEqual(v.captureContinuity(e3P,e3S),before);
  approve=true;const moved=await r.continuity('move',args);assert.equal(moved.status,'LOCAL_MOVE_COMMITTED');assert.equal(moved.authority,'NO_GRANTS');assert.throws(()=>v.load(e3P,e3S),/SCC_SOURCE_RETIRED/);
  const after=w.captureContinuity(e3P,e3S);assert.equal((await dest.command(noop)).status,'ALREADY_APPLIED');await assert.rejects(()=>dest.command(e3Revoke('bound',hash('different'),e3S,true)),/K2_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT/);assert.deepEqual(w.captureContinuity(e3P,e3S),after);assert.deepEqual(intents,['SCC_EXPORT_HISTORY_INCLUDES_REVOKED_ARCHIVES','SCC_EXPORT_HISTORY_INCLUDES_REVOKED_ARCHIVES','SCC_LOCAL_MOVE_RETIRE_SOURCE','SCC_LOCAL_MOVE_RETIRE_SOURCE']);
 }finally{r.close();dest.close();}
});

// E3B15/16: prove receipt-only K2 commits do not weaken the existing writer.
import {generateKeyPairSync,sign} from 'node:crypto';
import {governanceHash} from '../src/witness-fence.mjs';
test('E3B15 injected audit insert failure rolls back the receipt and leaves key available',async t=>{
 const dbPath=join(e3Tmp(t),'state.sqlite'),v=new StateVault({dbPath});
 const r=createSessionChatRuntime({vault:v,allowDurable:true});
 try{
  await r.command(e3Revoke('first',e3F,e3S,true));
  const before=v.captureContinuity(e3P,e3S),beforeAudit=v.audit(e3P,e3S),noop=e3Revoke('newkey',e3F,e3S,true);
  v.db.exec("CREATE TEMP TRIGGER e3b15_fail BEFORE INSERT ON events WHEN NEW.event_type='K2_COGNITIVE' BEGIN SELECT RAISE(ABORT,'E3B15_INJECTED_AUDIT_FAILURE'); END;");
  try{await assert.rejects(()=>r.command(noop),/E3B15_INJECTED_AUDIT_FAILURE/);}finally{v.db.exec('DROP TRIGGER e3b15_fail');}
  assert.deepEqual(v.captureContinuity(e3P,e3S),before);assert.deepEqual(v.audit(e3P,e3S),beforeAudit);
  assert.ok(!v.load(e3P,e3S).k2CommandKeys.some(x=>x.id==='newkey'));
  await e3AssertFresh(r,noop,'ALREADY_REVOKED');
  assert.equal(v.audit(e3P,e3S).events,beforeAudit.events+1);
 }finally{r.close();}
});
test('E3B16 signed writer fence rejects a fresh receipt-only key but allows exact read-only retry',async t=>{
 const dbPath=join(e3Tmp(t),'state.sqlite'),v=new StateVault({dbPath}),r=createSessionChatRuntime({vault:v,allowDurable:true});
 try{
  const first=e3Revoke('first',e3F,e3S,true);await r.command(first);
  const state=v.load(e3P,e3S),{publicKey,privateKey}=generateKeyPairSync('ed25519');
  const event={schema:'ikant-witness-genesis/1',scope:state.scope,witness_key_sha256:hash(publicKey.export({type:'spki',format:'der'})),genesis_state_sha256:governanceHash(state),policy_id:'e3b16_test',minimum_revision:1};
  const canonical=JSON.stringify(event,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b))):x);
  const genesis={event,signature_base64:sign(null,Buffer.from('IKANT_WITNESS_V1\0'+canonical),privateKey).toString('base64')};
  assert.equal(v.enrollWitnessFence(e3P,e3S,{trustedWitnessPublicKeyPem:publicKey.export({type:'spki',format:'pem'}),genesis}).status,'ENROLLED_IN_DURABLE_SCOPE');
  const before=v.captureContinuity(e3P,e3S),fence=v.witnessFenceInfo(e3P,e3S);
  await assert.rejects(()=>r.command(e3Revoke('newkey',e3F,e3S,true)),/WRITER_FENCE_PERMIT_REQUIRED/);
  assert.equal((await r.command(first)).status,'ALREADY_APPLIED');
  assert.deepEqual(v.captureContinuity(e3P,e3S),before);assert.deepEqual(v.witnessFenceInfo(e3P,e3S),fence);
 }finally{r.close();}
});
