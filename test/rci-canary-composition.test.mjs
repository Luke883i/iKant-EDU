import test from 'node:test';
import assert from 'node:assert/strict';
import {cognitiveTurn,initialState,verifyLocalTurnReceipt} from '../src/core.mjs';
import {configure,fixture,stateFor,P,S,TEXT,NOW} from './rci-canary-fixture.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {createMcpRuntime,runHttp,MCP_PROTOCOL_VERSION} from '../src/server.mjs';
import {runM2Loopback,M2_PROTOCOL_VERSION} from '../src/m2-loopback.mjs';
import {StateVault} from '../src/store.mjs';
import {once} from 'node:events';
import {randomBytes} from 'node:crypto';
const model='Devo decidere: B richiede 10 minuti; A costa 10 euro; B costa 20 euro; A richiede 20 minuti; C costa 15 euro; C richiede 15 minuti.';
const cases=[
 [model+' Priorità: costo o tempo.',/conta di più il costo o il tempo\?/],
 [model+' Priorità: tempo.',/B è preferibile/],
 ['Spiega il ragionamento: A implica B; B; obiezione: non A; dunque A?',/conclusione A è indeterminata/],
 ['Spiega il ragionamento: A implica B; B; non A; dunque A?',/conclusione A è confutata/],
 ['Spiega il ragionamento: [il progetto è finanziato] implica [il progetto parte]; [il progetto è finanziato]; dunque [il progetto parte]?',/è necessaria/]
];
async function sample(mode,text){
 configure(mode);process.env.IKANT_CHARACTER_MODE='RCI_PRAGMATIC';process.env.IKANT_NECESSITY_MODE='OFF';
 let calls=0;const state=initialState(P,S);const x=await cognitiveTurn({text,state,principal:P,session:S,now:NOW,requestId:'same',provider:async()=>{calls++;return 'Synthetic provider fallback, not evidence.';}});
 assert(verifyLocalTurnReceipt({...x,text,principal:P,session:S}));return {x,calls};
}
for(const [i,[q,re]] of cases.entries())test('CANARY denied retains native V9.2/V9.3 direct answer '+i,async()=>{
 try{const a=await sample('SHADOW',q),b=await sample('CANARY',q);assert.equal(a.calls,0);assert.match(a.x.result.answer,re);assert.deepEqual(b,a);}
 finally{configure();}
});
const req={text:TEXT,session:S,requestId:'surface',persist:false};
const rpc=(name,args,id=1)=>({jsonrpc:'2.0',id,method:'tools/call',params:{name,arguments:args}});
const assertAnswer=x=>{assert.equal(x.plan.mode,'ANSWER');assert.match(x.answer,/Attributed evidence conflicts: verify before concluding/);assert.equal(x.oneshell.slots.A,x.answer);assert.deepEqual(x.permissions,{material_action:false,external_execution:false});};
test('CANARY synthetic exact ticket: Session Chat and MCP share one decision and replay rules',async()=>{
 const f=fixture(),s=stateFor(),m=new StateVault(),c=new StateVault();const rt=createSessionChatRuntime({vault:c,principal:P}),mcp=createMcpRuntime({vault:m,principal:P});
 try{m.commit(P,S,s);c.commit(P,S,s);const now=new Date().toISOString();f.install(s,TEXT,{now,nonce:'session'});const x=await rt.turn(req);assert.equal(x.status,'PASS_SCOPED');assert.equal(x.answer,x.oneshell.slots.A);assert.equal(x.answer,x.visual.slots.A);assert.equal(c.load(P,S).last.mode,'ANSWER');f.install(s,TEXT,{now,nonce:'mcp'});const y=await mcp.callTool('ikant_turn',req);assertAnswer(y);assert.equal(y.answer,x.answer);assert.equal(y.receipt.answer_sha256,x.receipt.answer_sha256);assert.deepEqual(m.load(P,S),c.load(P,S));assert.equal((await mcp.callTool('ikant_turn',req)).status,'ALREADY_APPLIED');assert.equal(f.count(),2);}
 finally{rt.close();m.close();f.close();}
});
test('CANARY synthetic exact ticket through actual MCP HTTP, unauthenticated request and replay denied',async()=>{
 const f=fixture(),s=stateFor(),token=randomBytes(32).toString('hex');let h;
 try{f.install(s,TEXT,{now:new Date().toISOString(),nonce:'http'});h=runHttp({principal:P,token});await once(h.server,'listening');h.runtime.vault.commit(P,S,s);
 const url='http://127.0.0.1:'+h.server.address().port+'/mcp';const send=async(auth=token)=>fetch(url,{method:'POST',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json',Accept:'application/json, text/event-stream','MCP-Protocol-Version':MCP_PROTOCOL_VERSION},body:JSON.stringify(rpc('ikant_turn',req))});
 assert.equal((await send('invalid')).status,401);assert.equal(f.count(),0);const a=await send();assert.equal(a.status,200);const x=(await a.json()).result.structuredContent;assertAnswer(x);assert.equal(h.runtime.vault.load(P,S).last.mode,'ANSWER');const b=await send();assert.equal((await b.json()).result.structuredContent.status,'ALREADY_APPLIED');assert.equal(f.count(),1);
 }finally{if(h)await new Promise(r=>h.server.close(r));f.close();}
});
test('CANARY synthetic M2 loopback uses authenticated principal and rejects cross-principal ticket',async()=>{
 const f=fixture(),s=stateFor(),vault=new StateVault(),t1=randomBytes(32).toString('hex'),t2=randomBytes(32).toString('hex');let h;
 try{f.install(s,TEXT,{now:new Date().toISOString(),nonce:'m2'});vault.commit(P,S,s);h=runM2Loopback({vault,verifyAccessToken:t=>t===t1?{principal:P,scopes:['ikant:turn']}:t===t2?{principal:'other-principal',scopes:['ikant:turn']}:null});await once(h.server,'listening');
 const url='http://127.0.0.1:'+h.server.address().port+'/mcp';const meta={'io.modelcontextprotocol/protocolVersion':M2_PROTOCOL_VERSION,'io.modelcontextprotocol/clientCapabilities':{},'io.modelcontextprotocol/clientInfo':{name:'synthetic-lab',version:'1'}};
 const send=async token=>fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json, text/event-stream','MCP-Protocol-Version':M2_PROTOCOL_VERSION,'Mcp-Method':'tools/call','Mcp-Name':'ikant_turn'},body:JSON.stringify({...rpc('ikant_turn',{text:TEXT,session:S,requestId:'m2'}),params:{name:'ikant_turn',arguments:{text:TEXT,session:S,requestId:'m2'},_meta:meta}})});
 assert.equal((await send('invalid')).status,401);const other=await send(t2);assert.equal(other.status,200);assert.equal(f.count(),0);const a=await send(t1);assert.equal(a.status,200);const x=(await a.json()).result.structuredContent;assert.equal(x.status,'PASS_SCOPED');assert.match(x.answer,/Attributed evidence conflicts: verify before concluding/);assert.equal(vault.load(P,S).last.mode,'ANSWER');assert.equal(f.count(),1);const b=await send(t1);assert.equal((await b.json()).result.structuredContent.status,'ALREADY_APPLIED');
 }finally{if(h)await new Promise(r=>h.server.close(r));else vault.close();f.close();}
});
