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
