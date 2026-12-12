import test from 'node:test';
import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
test("Q0 durable snapshot, approval, integrity and deletion",async()=>{





const root=fileURLToPath(new URL('../',import.meta.url));
const {StateVault}=await import(pathToFileURL(join(root,'src/store.mjs')));
const {createSessionChatRuntime}=await import(pathToFileURL(join(root,'src/session-chat.mjs')));
const dir=mkdtempSync(join(tmpdir(),'r8-'));const path=join(dir,'state.db');
const rt=(principal='owner')=>createSessionChatRuntime({vault:new StateVault({dbPath:path}),principal,allowDurable:true});
const w=rt(),r=rt(),other=rt('other');const req=(i)=>({text:'Synthetic lesson number '+i,session:'s',requestId:'r'+i,persist:true});
const exp=x=>x.exportSession({session:'s',approved:true});const rows=[];const record=(id,ok,details)=>rows.push({id,ok,details});
try{
 r.vault.load('owner','s'); await w.turn(req(1));
 let x=exp(r);record('fresh-export',x.state.seq===1&&x.events.length===1,{seq:x.state.seq,events:x.events.length});
 record('cache-not-written',r.vault.cache.get('owner:s').seq===0,{seq:r.vault.cache.get('owner:s').seq});
 x=exp(other);record('scope-isolation',x.events.length===0&&x.state.seq===0,{seq:x.state.seq,events:x.events.length});
 let denied=false;try{r.exportSession({session:'s'});}catch(e){denied=/APPROVAL/.test(e.message);}record('approval',denied,{});
 r.vault.cache.clear();r.vault.load('owner','s');await w.turn(req(2));x=exp(r);record('stale-cache',x.state.seq===2&&x.events.length===2,{seq:x.state.seq,events:x.events.length});
 const fresh=rt();try{x=exp(fresh);record('restart',x.state.seq===2&&x.events.length===2,{seq:x.state.seq,events:x.events.length});}finally{fresh.close();}
 w.vault.db.prepare('UPDATE sessions SET state=state||? WHERE scope=?').run(' ','owner:s');let rejected=false;try{exp(r);}catch(e){rejected=/INTEGRITY/.test(e.message);}record('tampered-state',rejected,{});
 w.vault.deleteSession('owner','s',{approved:true});x=exp(r);record('post-delete',x.events.length===0&&x.state.seq===0&&!JSON.stringify(x.state).includes('Synthetic lesson'),{seq:x.state.seq,events:x.events.length});
 record('erasure-limit',x.secure_backup_erasure==='NOT_ATTESTED',{});
}finally{w.close();r.close();other.close();rmSync(dir,{recursive:true,force:true});}
assert.deepEqual(rows.filter(x=>!x.ok),[],JSON.stringify(rows));

});

test("Q0 durable export excludes opt-out and MCP ephemeral data",async()=>{



const root=fileURLToPath(new URL('../',import.meta.url));const {initialState}=await import(pathToFileURL(join(root,'src/core.mjs')));const {StateVault}=await import(pathToFileURL(join(root,'src/store.mjs')));const {createSessionChatRuntime}=await import(pathToFileURL(join(root,'src/session-chat.mjs')));const {createMcpRuntime}=await import(pathToFileURL(join(root,'src/server.mjs')));
const dir=mkdtempSync(join(tmpdir(),'r9-privacy-')),db=join(dir,'private.db');const v=new StateVault({dbPath:db}),r=createSessionChatRuntime({vault:v,principal:'owner',allowDurable:true}),other=createSessionChatRuntime({vault:new StateVault({dbPath:db}),principal:'owner',allowDurable:true});
const m=createMcpRuntime({vault:v,principal:'owner',allowExport:true,exportAuthorizer:async()=>true});const denied=createMcpRuntime({vault:v,principal:'owner',allowExport:true});
const rows=[];const turn=(session,requestId,persist,text)=>r.turn({session,requestId,persist,text});
const snapshot=()=>JSON.stringify({db:v.db.prepare('SELECT * FROM sessions ORDER BY scope').all(),events:v.db.prepare('SELECT * FROM events ORDER BY scope,seq').all(),cache:[...v.cache],branches:[...v.ephemeralBranches]});
const add=(id,ok,details)=>rows.push({id,ok,details});
function check(id,x,s,seq,events){const raw=JSON.stringify(x);const row=v.db.prepare('SELECT seq,state FROM sessions WHERE scope=?').get('owner:'+s);const eq=row?isDeepStrictEqual(JSON.parse(row.state),x.state):isDeepStrictEqual(x.state,initialState('owner',s));const leaked=raw.includes('PRIVATE_OPT_OUT')||raw.includes('optoutkey');add(id,x.state.seq===seq&&x.events.length===events&&!leaked&&eq,{state_seq:x.state.seq,events:x.events.length,durable_seq:row?.seq??0,optout_marker:leaked,state_matches_db:eq});}
try{
 await turn('mixed','durablekey',true,'Synthetic durable lesson');let refused=false;try{await turn('mixed','optoutkey',false,'PRIVATE_OPT_OUT mixed');}catch(e){refused=/LOCAL_DURABLE_SESSION_REQUIRES_EXPLICIT_OPT_IN/.test(e.message);}add('mixed-chat-denied',refused,{});
 await m.callTool('ikant_evidence',{session:'mixed',claimId:'optoutkey',statement:'PRIVATE_OPT_OUT evidence',sourceId:'synthetic-source',remember:false});
 await turn('only','optoutkey2',false,'PRIVATE_OPT_OUT only');const before=snapshot();
 check('mixed-evidence',r.exportSession({session:'mixed',approved:true}),'mixed',1,1);
 check('optout-only',r.exportSession({session:'only',approved:true}),'only',0,0);
 check('other-reader',other.exportSession({session:'mixed',approved:true}),'mixed',1,1);
 const x=await m.callTool('ikant_export',{session:'mixed'});check('mcp-export',x,'mixed',1,1);
 let rejection=false;try{await denied.callTool('ikant_export',{session:'mixed'});}catch(e){rejection=/APPROVAL/.test(e.message);}add('denied',rejection,{});
 add('read-only',snapshot()===before,{});
 let noPromotion=false;try{await turn('only','badpromotion',true,'Should not be persisted');}catch(e){noPromotion=/EPHEMERAL_STATE_CANNOT_BECOME_DURABLE/.test(e.message);}add('no-promotion',noPromotion,{});
}finally{r.close();other.close();rmSync(dir,{recursive:true,force:true});}
assert.deepEqual(rows.filter(x=>!x.ok),[],JSON.stringify(rows));

});

// T3: explicit durable forgetting fences stale private branches without erasing
// archived turns or granting a data-subject request. Uses synthetic fixtures only.
test('T3 durable forget fences stale ephemeral readers, pending writes and previous backups',async()=>{
 const {StateVault}=await import('../src/store.mjs');
 const {createSessionChatRuntime}=await import('../src/session-chat.mjs');
 const {createMcpRuntime}=await import('../src/server.mjs');
 const {forgetMemory,recordMemory}=await import('../src/core.mjs');
 const {copyFileSync}=await import('node:fs');
 const dir=mkdtempSync(join(tmpdir(),'t3-forget-')),db=join(dir,'live.db'),backup=join(dir,'old.db');
 const p='owner',s='privacy',marker='SYNTHETIC_T3_MAP_413';
 const writer=new StateVault({dbPath:db});
 const rt=createSessionChatRuntime({vault:writer,principal:p,allowDurable:true,allowAdvanced:true});
 const reader=new StateVault({dbPath:db}),pending=new StateVault({dbPath:db}),pendingRead=new StateVault({dbPath:db}),other=new StateVault({dbPath:db});
 const m=createMcpRuntime({vault:reader,principal:p});
 let release,entered,task,releaseRead,enteredRead,taskRead;
 try{
  await rt.advancedTurn({text:'Ricorda la mappa geografica '+marker,session:s,requestId:'first',remember:true});
  const initial=writer.load(p,s),id=initial.episodes.find(e=>e.text.includes(marker)).id;
  await writer.transact(p,'other',x=>recordMemory(x,{text:'Unrelated synthetic memory'},p,'other'),{durable:true,eventType:'MEMORY'});
  await m.callTool('ikant_evidence',{session:s,claimId:'local-only',statement:'A synthetic private branch',sourceId:'local',remember:false});
  assert.ok(reader.ephemeralBranches.has(p+':'+s));
  assert.ok((await m.callTool('ikant_memory_view',{session:s})).episodes.some(e=>e.id===id));
  const otherState=other.load(p,'other');
  const gen=()=>writer.db.prepare('SELECT * FROM session_revocations ORDER BY scope_hash').all();
  const oldGen=gen();
  const start=new Promise(r=>{entered=r}); const wait=new Promise(r=>{release=r});
  task=pending.transact(p,s,async x=>{entered();await wait;return recordMemory(x,{text:'Pending synthetic operation'},p,s);},{durable:false,eventType:'MEMORY'});
  // Avoid an unhandled rejection while the operator finishes forgetting.
  const settled=task.then(()=>({accepted:true}),e=>({accepted:false,error:e.message}));
  await start;
  const startRead=new Promise(r=>{enteredRead=r});const waitRead=new Promise(r=>{releaseRead=r});
  taskRead=pendingRead.transact(p,s,async x=>{enteredRead();await waitRead;return {state:x,noWrite:true};},{durable:false,eventType:'READ'});
  const settledRead=taskRead.then(()=>({accepted:true}),e=>({accepted:false,error:e.message}));await startRead;
  copyFileSync(db,backup);
  const out=await writer.transact(p,s,x=>forgetMemory(x,id,p,s),{durable:true,eventType:'FORGET'});
  assert.equal(out.status,'FORGOTTEN_LOGICAL');
  release();releaseRead();const pendingResult=await settled,pendingReadResult=await settledRead;
  const view=await m.callTool('ikant_memory_view',{session:s});
  assert.equal(view.episodes.some(e=>e.id===id),false,'T3_STALE_MEMORY_VIEW');
  assert.equal(reader.ephemeralBranches.has(p+':'+s),false,'T3_STALE_BRANCH');
  assert.deepEqual(pendingResult,{accepted:false,error:'SESSION_GENERATION_REVOKED'},'T3_PENDING_OPERATION');
  assert.deepEqual(pendingReadResult,{accepted:false,error:'SESSION_GENERATION_REVOKED'},'T3_PENDING_READ_ONLY');
  assert.notDeepEqual(gen(),oldGen,'T3_FORGET_GENERATION');
  const old=new StateVault({dbPath:backup});try{assert.ok(old.load(p,s).episodes.some(e=>e.id===id));assert.deepEqual(old.db.prepare('SELECT * FROM session_revocations ORDER BY scope_hash').all(),oldGen);}finally{old.close();}
  assert.deepEqual(other.load(p,'other'),otherState,'T3_OTHER_SCOPE');
  assert.ok(JSON.stringify(writer.exportBacklog(p,s,{approved:true}).events).includes(marker),'T3_ARCHIVE_PRESERVED');
  assert.equal(writer.exportBacklog(p,s,{approved:true}).secure_backup_erasure,'NOT_ATTESTED');
  assert.equal(writer.load(p,s).episodes.some(e=>e.id===id),false);
  const before=gen();await rt.turn({text:'A new ordinary turn',session:s,requestId:'next',persist:true});assert.deepEqual(gen(),before,'T3_ORDINARY_TURN_GENERATION');
 }finally{release?.();releaseRead?.();if(task)await task.catch(()=>{});if(taskRead)await taskRead.catch(()=>{});rt.close();reader.close();pending.close();pendingRead.close();other.close();rmSync(dir,{recursive:true,force:true});}
});

test('T3 durable forget rolls back state, event and generation together on fence write failure',async()=>{
 const {StateVault}=await import('../src/store.mjs');const {forgetMemory,recordMemory}=await import('../src/core.mjs');
 const dir=mkdtempSync(join(tmpdir(),'t3-atomic-')),v=new StateVault({dbPath:join(dir,'db')});const p='owner',s='privacy';
 try{
  const original=await v.transact(p,s,x=>recordMemory(x,{text:'Synthetic atomic memory'},p,s),{durable:true,eventType:'MEMORY'});
  const before=v.load(p,s),audit=v.audit(p,s);
  v.db.exec("CREATE TRIGGER reject_generation BEFORE INSERT ON session_revocations BEGIN SELECT RAISE(ABORT,'T3_GENERATION_FAILURE'); END;");
  await assert.rejects(v.transact(p,s,x=>forgetMemory(x,original.episode_id,p,s),{durable:true,eventType:'FORGET'}),/T3_GENERATION_FAILURE/);
  assert.deepEqual(v.load(p,s),before,'T3_ATOMIC_STATE');assert.deepEqual(v.audit(p,s),audit,'T3_ATOMIC_AUDIT');
  assert.equal(v.db.prepare('SELECT count(*) n FROM session_revocations').get().n,0,'T3_ATOMIC_GENERATION');
  v.db.exec('DROP TRIGGER reject_generation');
  await v.transact(p,s,x=>forgetMemory(x,original.episode_id,p,s),{durable:true,eventType:'FORGET'});
  assert.equal(v.load(p,s).episodes.length,0);assert.equal(v.db.prepare('SELECT count(*) n FROM session_revocations').get().n,1);
 }finally{v.close();rmSync(dir,{recursive:true,force:true});}
});

test('T3 durable source family withdrawal invalidates stale summary without rotating on ordinary evidence',async()=>{
 const {StateVault}=await import('../src/store.mjs');const {createSessionChatRuntime}=await import('../src/session-chat.mjs');const {createMcpRuntime}=await import('../src/server.mjs');const {createHash}=await import('node:crypto');
 const dir=mkdtempSync(join(tmpdir(),'t3-family-')),db=join(dir,'db'),p='owner',s='privacy';
 const w=new StateVault({dbPath:db}),r=new StateVault({dbPath:db});
 const writer=createSessionChatRuntime({vault:w,principal:p,allowDurable:true});const reader=createMcpRuntime({vault:r,principal:p});
 const f=createHash('sha256').update('synthetic family').digest('hex');
 const command=(action,data,requestId)=>writer.command({event:'k2_command',action,data,requestId,session:s,persist:true,ack:'CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY'});
 const gen=()=>w.db.prepare('SELECT * FROM session_revocations ORDER BY scope_hash').all();
 try{
  await command('ADD_EVIDENCE',{claimId:'one',statement:'A synthetic statement',sourceId:'one',sourceType:'document',sourceFingerprint:f},'first');
  assert.equal(gen().length,0,'T3_ORDINARY_EVIDENCE_NO_FENCE');
  await reader.callTool('ikant_evidence',{session:s,claimId:'branch',statement:'An ephemeral statement',sourceId:'branch',remember:false});
  assert.ok(r.load(p,s).claims.one);
  await command('REVOKE_FAMILY',{sourceFingerprint:f},'revoke');
  assert.equal(r.load(p,s).claims.one,undefined,'T3_STALE_FAMILY');
  assert.ok(r.load(p,s).revokedSourceFingerprints.includes(f),'T3_FAMILY_TOMBSTONE');
  assert.equal(r.ephemeralBranches.has(p+':'+s),false);
  const before=gen();assert.equal(before.length,1);
  await command('REVOKE_FAMILY',{sourceFingerprint:f},'revoke');assert.deepEqual(gen(),before,'T3_FAMILY_RETRY');
 }finally{writer.close();r.close();rmSync(dir,{recursive:true,force:true});}
});
