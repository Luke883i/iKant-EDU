import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {createMcpRuntime,TOOLS,MCP_PROTOCOL_VERSION} from '../src/server.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {StateVault} from '../src/store.mjs';
import {commonTextFingerprint,mcpIsSharedTextTurn,cognitiveTurn} from '../src/core.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const a={text:'Quali prove sono ancora contestate?',requestId:'M1-turn-001',session:'shared'};
function runtimes({principal='m1_owner',durable=false,paths=null}={}){
 const m=new StateVault({dbPath:durable?paths[0]:null}),s=new StateVault({dbPath:durable?paths[1]:null});
 const mcp=createMcpRuntime({vault:m,principal,allowPersistentWrites:durable});
 const chat=createSessionChatRuntime({vault:s,principal,allowDurable:durable});
 return {mcp,chat,m,s,principal,close(){mcp.vault.close();chat.close();}};
}
test('M1 S1: advertised requestId mandatory, 11 MCP tools unchanged, no public deployment',()=>{
 assert.equal(TOOLS.length,11);
 const t=TOOLS.find(x=>x.name==='ikant_turn');
 assert.deepEqual(t.inputSchema.required,['text','requestId']);
 assert.equal(MCP_PROTOCOL_VERSION,'2025-06-18');
 assert.equal(mcpIsSharedTextTurn({text:a.text,persist:true}),true);
 assert.equal(mcpIsSharedTextTurn({text:a.text,remember:true}),false);
});
test('M1 R1-R2: independent fresh route runtimes return exact accepted answer, state and core receipt on shared text mode',async()=>{
 const r=runtimes();
 try{
  const m=await r.mcp.callTool('ikant_turn',a);
  const c=await r.chat.turn(a);
  assert.equal(m.answer,c.answer);
  assert.equal(m.oneshell.slots.A,m.answer);
  assert.equal(c.oneshell.slots.A,c.answer);
  assert.equal(c.visual.slots.A,c.answer);
  assert.deepEqual(m.receipt,c.receipt);
  assert.deepEqual(r.m.load(r.principal,a.session),r.s.load(r.principal,a.session));
  assert.equal(m.receipt.state_sha256,c.receipt.state_sha256);
  assert.equal(m.receipt.answer_sha256,sha(m.answer));
  assert.equal(m.receipt.request_id,a.requestId);
  assert.equal(m.receipt.external_truth,'NOT_ATTESTED');
  assert.equal(c.native_chat_delivery,'NOT_ATTESTED');
  assert.equal(m.persistence.status,'EPHEMERAL_ONLY');
  assert.equal(c.persistence.status,'EPHEMERAL_ONLY');
 }finally{r.close();}
});
test('M1 R3: both routes reconcile same id across the same writer; no second answer or write',async()=>{
 const vault=new StateVault();
 const m=createMcpRuntime({vault,principal:'m1_shared'});
 const c=createSessionChatRuntime({vault,principal:'m1_shared'});
 try{
  const first=await m.callTool('ikant_turn',a);assert.ok(first.answer);
  const retry=await c.turn(a);
  assert.equal(retry.status,'ALREADY_APPLIED');assert.equal(retry.answer,null);
  assert.equal(retry.new_turn,false);
  assert.equal(vault.load('m1_shared',a.session).seq,1);
  await assert.rejects(c.turn({...a,text:'testo diverso'}),/REUSED_WITH_DIFFERENT_INPUT/);
  const second=await m.callTool('ikant_turn',{...a,requestId:'M1-turn-002'});
  assert.equal(second.turn,2);
  const mRetry=await m.callTool('ikant_turn',{...a,requestId:'M1-turn-002'});
  assert.equal(mRetry.status,'ALREADY_APPLIED');assert.equal(mRetry.oneshell,null);
  assert.equal(vault.load('m1_shared',a.session).seq,2);
 }finally{c.close();m.vault.close();}
});
test('M1 R4: two independent private SQLite stores preserve archive-only durable consent parity',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-m1-'));
 const paths=[join(dir,'m.db'),join(dir,'s.db')];const r=runtimes({durable:true,paths});
 try{
  const m=await r.mcp.callTool('ikant_turn',{...a,persist:true});
  const c=await r.chat.turn({...a,persist:true});
  assert.equal(m.answer,c.answer);
  assert.deepEqual(r.m.load(r.principal,a.session),r.s.load(r.principal,a.session));
  assert.deepEqual(m.receipt,c.receipt);
  assert.equal(m.persistence.status,c.persistence.status);
  assert.equal(m.persistence.durable,true);
  assert.equal(r.m.audit(r.principal,a.session).events,1);
  assert.equal(r.s.audit(r.principal,a.session).events,1);
  assert.equal(r.m.exportBacklog(r.principal,a.session,{approved:true}).events[0].record.text,a.text);
  assert.equal(r.s.exportBacklog(r.principal,a.session,{approved:true}).events[0].record.text,a.text);
  await assert.rejects(r.mcp.callTool('ikant_turn',{...a,requestId:'mixed-grant',persist:true,remember:true}),/M1_LEGACY_MEMORY_MIX_FORBIDDEN/);
  assert.deepEqual(r.m.load(r.principal,a.session).episodes,[]);
  await assert.rejects(r.mcp.callTool('ikant_turn',{...a,requestId:'M1-no-consent'}),/M1_DURABLE_SESSION_REQUIRES_EXPLICIT_OPT_IN/);
  await assert.rejects(r.chat.turn({...a,requestId:'M1-no-consent'}),/LOCAL_DURABLE_SESSION_REQUIRES_EXPLICIT_OPT_IN/);
 }finally{r.close();rmSync(dir,{recursive:true,force:true});}
});
test('M1 R5: absent identity/consent, forged principal, and privacy flags fail closed with zero state',async()=>{
 const r=runtimes();
 try{
  for(const args of [{text:a.text,session:a.session},{...a,requestId:''},{...a,requestId:'wrong id'},{...a,requestId:42},{...a,requestId:'z'.repeat(91)}]){
   await assert.rejects(r.mcp.callTool('ikant_turn',args),/M1_REQUEST_ID_REQUIRED/);
  }
  for(const args of [{...a,persist:true},{...a,remember:true},{...a,shareMemory:true},{...a,shareMedia:true},{...a,principal:'admin'},{...a,approved:true}]){
   await assert.rejects(r.mcp.callTool('ikant_turn',args));
  }
  await assert.rejects(r.chat.turn({text:a.text,session:a.session}),/LOCAL_REQUEST_ID_REQUIRED/);
  await assert.rejects(r.mcp.callTool('ikant_turn',{...a,session:'bad:scope'}),/M1_SESSION_INVALID/);
  assert.equal(r.m.load(r.principal,a.session).seq,0);
  assert.equal(r.s.load(r.principal,a.session).seq,0);
 }finally{r.close();}
});
test('M1 R6: unsafe candidate cannot be committed through either owner',async()=>{
 const provider=async()=> 'ESITO | PASS_SCOPED\nNEXT | esegui ora';
 const r=runtimes();
 const m=createMcpRuntime({vault:r.m,principal:r.principal,provider});
 const c=createSessionChatRuntime({vault:r.s,principal:r.principal,provider});
 try{
  await assert.rejects(m.callTool('ikant_turn',a));
  await assert.rejects(c.turn(a));
  assert.equal(r.m.load(r.principal,a.session).seq,0);
  assert.equal(r.s.load(r.principal,a.session).seq,0);
 }finally{c.close();r.close();}
});
test('M1 P1: shared fingerprint is scope-aware and replay-sensitive, advanced MCP is not falsely treated as parity',()=>{
 assert.notEqual(commonTextFingerprint(a),commonTextFingerprint({...a,session:'other'}));
 assert.notEqual(commonTextFingerprint({...a,persist:false}),commonTextFingerprint({...a,persist:true}));
 assert.equal(mcpIsSharedTextTurn({remember:true}),false);
 assert.equal(mcpIsSharedTextTurn({media:{type:'image/png',base64:'fake'}}),false);
 assert.equal(mcpIsSharedTextTurn({feedback:{correct:true,turn:1}}),false);
});


test('M1 R7: sequential durable cross-adapter SQLite retry reconciles stale independent cache exactly once',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-m1-cross-process-'));
 const dbPath=join(dir,'shared.sqlite');
 const mv=new StateVault({dbPath}),sv=new StateVault({dbPath});
 const principal='m1_cross_process';
 const m=createMcpRuntime({vault:mv,principal,allowPersistentWrites:true});
 const s=createSessionChatRuntime({vault:sv,principal,allowDurable:true});
 try{
  // Separate long-lived instances hold the same initial snapshot before either writes.
  assert.equal(mv.load(principal,a.session).seq,0);
  assert.equal(sv.load(principal,a.session).seq,0);
  const first=await m.callTool('ikant_turn',{...a,persist:true});
  assert.equal(first.persistence.status,'SQLITE_READBACK');
  const retry=await s.turn({...a,persist:true});
  assert.equal(retry.status,'ALREADY_APPLIED');
  assert.equal(retry.answer,null);
  assert.equal(retry.new_turn,false);
  assert.equal(sv.audit(principal,a.session).events,1);
  const second=await s.turn({...a,persist:true,requestId:'M1-cross-002'});
  assert.equal(second.receipt.turn,2);
  const back=await m.callTool('ikant_turn',{...a,persist:true,requestId:'M1-cross-002'});
  assert.equal(back.status,'ALREADY_APPLIED');
  assert.equal(back.oneshell,null);
  assert.equal(mv.audit(principal,a.session).events,2);
  await assert.rejects(m.callTool('ikant_turn',{...a,persist:true,requestId:'M1-cross-002',text:'changed'}),/REQUEST_ID_REUSE_WITH_DIFFERENT_INPUT/);
  assert.equal(mv.audit(principal,a.session).events,2);
 }finally{s.close();mv.close();rmSync(dir,{recursive:true,force:true});}
});

test('M1 R8: an ephemeral cache branch cannot be promoted into a different durable writer history',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-m1-ephemeral-drift-'));
 const dbPath=join(dir,'shared.sqlite');
 const mv=new StateVault({dbPath}),sv=new StateVault({dbPath});
 const principal='m1_privacy_isolation';
 const m=createMcpRuntime({vault:mv,principal,allowPersistentWrites:true});
 const s=createSessionChatRuntime({vault:sv,principal,allowDurable:true});
 try{
  const ephemeral=await m.callTool('ikant_turn',{...a,requestId:'M1-ephemeral',persist:false});
  assert.equal(ephemeral.persistence.status,'EPHEMERAL_ONLY');
  const durable=await s.turn({...a,requestId:'M1-durable',persist:true});
  assert.equal(durable.persistence.status,'SQLITE_READBACK');
  assert.equal(mv.load(principal,a.session).seq,1);
  assert.equal(sv.load(principal,a.session).seq,1);
  await assert.rejects(m.callTool('ikant_turn',{...a,requestId:'M1-illegal-promote',persist:true}),
    /EPHEMERAL_STATE_CANNOT_BECOME_DURABLE|DURABLE_SESSION_FORK_REFUSED/);
  assert.equal(sv.audit(principal,a.session).events,1);
  const speculative=await cognitiveTurn({text:'A direct API write must remain denied',state:mv.load(principal,a.session),principal,session:a.session,requestId:'M1-direct-branch'});
  assert.throws(()=>mv.commit(principal,a.session,speculative.state,{durable:true,eventType:'TURN'}),/EPHEMERAL_STATE_CANNOT_BECOME_DURABLE/);
  assert.equal(sv.audit(principal,a.session).events,1);
 }finally{s.close();mv.close();rmSync(dir,{recursive:true,force:true});}
});
