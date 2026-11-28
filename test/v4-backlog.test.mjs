import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {StateVault} from '../src/store.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {createMcpRuntime} from '../src/server.mjs';
const withDB=async fn=>{
 const dir=mkdtempSync(join(tmpdir(),'v4backlog-')),path=join(dir,'state.db');
 try{await fn(path);}finally{rmSync(dir,{recursive:true,force:true});}
};
test('V4 archive: two actual opted-in turns survive restart, keep full text, and bind receipt hashes',async()=>withDB(async path=>{
 let rt=createSessionChatRuntime({vault:new StateVault({dbPath:path}),principal:'alpha',allowDurable:true});
 const a=await rt.turn({text:'Ciao. Sono Ada e sto imparando.',session:'s1',requestId:'r1',persist:true});
 const b=await rt.turn({text:'Quale limite ha la memoria?',session:'s1',requestId:'r2',persist:true});
 assert.equal(a.new_turn,true);assert.equal(b.new_turn,true);rt.close();
 rt=createSessionChatRuntime({vault:new StateVault({dbPath:path}),principal:'alpha',allowDurable:true});
 assert.throws(()=>rt.exportSession({session:'s1'}),/EXPORT_EXPLICIT_APPROVAL/);
 const x=rt.exportSession({session:'s1',approved:true});
 assert.equal(x.complete,true);assert.equal(x.events.length,2);assert.deepEqual(x.events.map(e=>e.seq),[1,2]);
 assert.equal(x.events[0].record.text,'Ciao. Sono Ada e sto imparando.');
 assert.equal(x.events[1].record.text,'Quale limite ha la memoria?');
 assert.equal(x.events[0].record.answer,a.answer);
 assert.equal(x.events[1].record.answer,b.answer);
 assert.equal(x.state.turns,2);assert.equal(x.proof.events,2);
 assert.equal(rt.exportSession({session:'other',approved:true}).events.length,0);
 rt.close();
}));
test('V4 archive: a historical durable event without source text declares a gap, never reconstructs a fake turn',async()=>withDB(async path=>{
 const v=new StateVault({dbPath:path});
 // State transition from the legacy writer (no content archive) is still valid metadata.
 const {cognitiveTurn}=await import('../src/core.mjs');
 await v.transact('owner','prior',state=>cognitiveTurn({text:'Historical question',state,principal:'owner',session:'prior'}),{durable:true,eventType:'TURN'});
 const x=v.exportBacklog('owner','prior',{approved:true});
 assert.equal(x.complete,false);assert.deepEqual(x.gaps,[{seq:1,reason:'HISTORICAL_OR_NON_ARCHIVED_TURN_CONTENT_UNAVAILABLE'}]);
 assert.equal(x.events[0].record,null);v.close();
}));
test('V4 archive: tampering source text fails closed; deletion clears records',async()=>withDB(async path=>{
 const rt=createSessionChatRuntime({vault:new StateVault({dbPath:path}),principal:'alpha',allowDurable:true});
 await rt.turn({text:'Dati privati destinati al diario',session:'s1',requestId:'r1',persist:true});
 rt.vault.db.prepare("UPDATE turn_archive SET payload='tampered' WHERE scope='alpha:s1'").run();
 assert.throws(()=>rt.exportSession({session:'s1',approved:true}),/TURN_ARCHIVE_TAMPER_DETECTED/);
 rt.vault.db.prepare("DELETE FROM turn_archive WHERE scope='alpha:s1'").run();
 assert.throws(()=>rt.exportSession({session:'s1',approved:true}),/TURN_ARCHIVE_TAMPER_DETECTED/);
 rt.vault.deleteSession('alpha','s1',{approved:true});
 assert.equal(rt.exportSession({session:'s1',approved:true}).events.length,0);
 rt.close();
}));
test('V4 archive: MCP export is denied without a distinct trusted authorization callback and per-principal access',async()=>withDB(async path=>{
 const vault=new StateVault({dbPath:path});
 const alice=createMcpRuntime({vault,principal:'alice',allowPersistentWrites:true,allowExport:true});
 const bob=createMcpRuntime({vault,principal:'bob',allowExport:true,exportAuthorizer:async()=>true});
 await alice.callTool('ikant_turn',{text:'My secret lesson',session:'s1',remember:true,requestId:'m1-archive'});
 await assert.rejects(()=>alice.callTool('ikant_export',{session:'s1'}),/EXPORT_TRUSTED_USER_APPROVAL_REQUIRED/);
 const onlyBob=await bob.callTool('ikant_export',{session:'s1'});
 assert.equal(onlyBob.scope,'bob:s1');assert.equal(onlyBob.events.length,0);
 const approved=createMcpRuntime({vault,principal:'alice',allowExport:true,exportAuthorizer:async ({principal,session})=>principal==='alice'&&session==='s1'});
 const x=await approved.callTool('ikant_export',{session:'s1'});
 assert.equal(x.events[0].record.text,'My secret lesson');
 await assert.rejects(()=>approved.callTool('ikant_export',{session:'other'}),/EXPORT_TRUSTED_USER_APPROVAL_REQUIRED/);
 vault.close();
}));
test('V4 source rollback: legacy two-table database upgrades without rewriting old event hashes',async()=>withDB(async path=>{
 const {DatabaseSync}=await import('node:sqlite');
 const {createHash}=await import('node:crypto');
 const old=new DatabaseSync(path);
 old.exec('CREATE TABLE sessions(scope TEXT PRIMARY KEY, seq INTEGER NOT NULL, digest TEXT NOT NULL, state TEXT NOT NULL); CREATE TABLE events(scope TEXT NOT NULL, seq INTEGER NOT NULL, event_type TEXT NOT NULL, state_digest TEXT NOT NULL, prev_hash TEXT NOT NULL, event_hash TEXT NOT NULL, PRIMARY KEY(scope,seq));');
 old.close();
 const rt=createSessionChatRuntime({vault:new StateVault({dbPath:path}),principal:'alpha',allowDurable:true});
 await rt.turn({text:'Il diario deve poter essere esportato.',session:'v4',requestId:'r1',persist:true});
 const row=rt.vault.db.prepare('SELECT * FROM events WHERE scope=?').get('alpha:v4');
 const preimage=JSON.stringify({digest:row.state_digest,prev:'0'.repeat(64),scope:'alpha:v4',seq:row.seq,type:row.event_type});
 assert.equal(row.event_hash,createHash('sha256').update(preimage).digest('hex'));
 assert.equal(rt.exportSession({session:'v4',approved:true}).complete,true);
 rt.close();
}));
