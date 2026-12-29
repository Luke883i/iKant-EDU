import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {StateVault} from '../src/store.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {runM2Loopback,M2_PROTOCOL_VERSION,M2_TOOL} from '../src/m2-loopback.mjs';
import {normalizeSharedUX,compareSharedUX} from '../src/shared-ux-projection.mjs';

const principal='same_scope_user',session='same_scope_session';
const base={text:'Distingui prove e ipotesi senza inventare fonti.',requestId:'ux_001',session};
const meta={'io.modelcontextprotocol/protocolVersion':M2_PROTOCOL_VERSION,
 'io.modelcontextprotocol/clientCapabilities':{},
 'io.modelcontextprotocol/clientInfo':{name:'target-owned-parity-test',version:'1'}};
async function fixture(){
 const projectVault=new StateVault(),mcpVault=new StateVault();
 const project=createSessionChatRuntime({vault:projectVault,principal});
 const m2=runM2Loopback({vault:mcpVault,
  verifyAccessToken:async token=>{if(token!=='local-fixture')throw new Error('DENIED');
   return {principal,scopes:['ikant:turn']};}});
 await new Promise(resolve=>m2.server.once('listening',resolve));
 const url='http://127.0.0.1:'+m2.server.address().port+'/mcp';
 async function call(method,args={},requestId=1,token='local-fixture',ui=false){
  const m=ui?{...meta,'io.modelcontextprotocol/clientCapabilities':{extensions:{'io.modelcontextprotocol/ui':{mimeTypes:['text/html;profile=mcp-app']}}}}:meta;
  const body={jsonrpc:'2.0',id:requestId,method,params:{...args,_meta:m}};
  const response=await fetch(url,{method:'POST',headers:{
   'Content-Type':'application/json',Accept:'application/json, text/event-stream',
   'Mcp-Method':method,'MCP-Protocol-Version':M2_PROTOCOL_VERSION,
   ...(method==='tools/call'?{'Mcp-Name':args.name}:{}),
   Authorization:'Bearer '+token},body:JSON.stringify(body)});
  // Valid denials are permitted to return an empty body (401/403/404).
  // A nonempty malformed JSON body still fails instead of being hidden.
  const payload=await response.text();
  return {status:response.status,body:payload?JSON.parse(payload):null};
 }
 return {project,m2,projectVault,mcpVault,call,
  close:async()=>{project.close();await new Promise(resolve=>m2.server.close(resolve));}};
}
test('K4 UX source: exactly one M2 tool, independent manual Project handoff stays required',()=>{
 assert.equal(M2_TOOL.name,'ikant_turn');
 const prompt=readFileSync(new URL('../project/PROMPT.md',import.meta.url),'utf8');
 const guide=readFileSync(new URL('../project/INSTALL_SESSION_CHAT.md',import.meta.url),'utf8');
 const plugin=JSON.parse(readFileSync(new URL('../assets/ikant-cognitive-gateway/plugin.json',import.meta.url)));
 assert.match(prompt,/NO NATIVE CHATGPT HOOK/);
 assert.match(guide,/One manual handoff|manual handoff/i);
 assert.equal(plugin.name,'ikant-cognitive-gateway');
 assert.doesNotMatch(JSON.stringify(plugin),/https:\/\/[^"]+\/mcp/);
});
test('K4 UX runtime: two real M2 HTTP turns and Project Node turns share answer, receipts, state and normalized six-region UX',async()=>{
 const f=await fixture();
 try{
  // The internal inventory is the capability superset; the headless wire remains M1.
  assert.deepEqual(f.m2.exposedTools,['ikant_turn','ikant_render']);
  const headless=await f.call('tools/list');assert.equal(headless.status,200);
  assert.deepEqual(headless.body.result.tools.map(t=>t.name),['ikant_turn']);
  const ui=await f.call('tools/list',{},99,'local-fixture',true);assert.equal(ui.status,200);
  assert.deepEqual(ui.body.result.tools.map(t=>t.name),['ikant_turn','ikant_render']);
  assert.equal(ui.body.result.tools[0]._meta?.ui?.resourceUri,undefined);
  assert.match(ui.body.result.tools[1]._meta.ui.resourceUri,/^ui:\/\/ikant\/oneshell-/);
  for(const id of ['ux_001','ux_002']){
   const a={...base,requestId:id};
   const projectTurn=await f.project.turn(a);
   const http=await f.call('tools/call',{name:'ikant_turn',arguments:a},id);
   assert.equal(http.status,200);
   const wire=http.body.result;
   const uxP=normalizeSharedUX({route:'SESSION_CHAT_LOCAL_NODE',output:projectTurn});
   const uxM=normalizeSharedUX({route:'LOCAL_MCP_SOFTWARE',output:wire});
   assert.equal(compareSharedUX(uxP,uxM).equal,true);
   assert.deepEqual(uxP,uxM);
   assert.equal(uxP.slots.A,projectTurn.answer);
   assert.equal(uxP.slots.A,wire.structuredContent.answer);
   assert.deepEqual(projectTurn.receipt,wire.structuredContent.receipt);
   assert.deepEqual(f.projectVault.load(principal,session),f.mcpVault.load(principal,session));
  }
  assert.equal(f.projectVault.load(principal,session).seq,2);
  assert.equal(f.mcpVault.load(principal,session).seq,2);
  const a={...base,requestId:'ux_002'};
  const projectRetry=await f.project.turn(a);
  const mcpRetry=await f.call('tools/call',{name:'ikant_turn',arguments:a},100);
  assert.equal(mcpRetry.status,200);
  const uxP=normalizeSharedUX({route:'SESSION_CHAT_LOCAL_NODE',output:projectRetry});
  const uxM=normalizeSharedUX({route:'LOCAL_MCP_SOFTWARE',output:mcpRetry.body.result});
  assert.deepEqual(uxP,uxM);
  assert.equal(uxP.slots.A,'');
  assert.equal(f.projectVault.load(principal,session).seq,2);
  assert.equal(f.mcpVault.load(principal,session).seq,2);
 }finally{await f.close();}
});
test('K4 UX falsifiers: forged wire answer/receipt/status, invalid route and private tools cannot become accepted UX',async()=>{
 const f=await fixture();
 try{
  const a=base;
  const http=await f.call('tools/call',{name:'ikant_turn',arguments:a});
  assert.equal(http.status,200);
  const valid=http.body.result;
  const mutate=change=>{const x=structuredClone(valid);change(x);return x;};
  const attacks=[
   mutate(x=>x.structuredContent.answer+=' forged'),
   mutate(x=>x.structuredContent.receipt.state_sha256='0'.repeat(10)),
   mutate(x=>x.structuredContent.receipt.answer_sha256='f'.repeat(64)),
   mutate(x=>x.structuredContent.new_turn=false),
   mutate(x=>x.structuredContent.status='SUCCESS'),
   mutate(x=>x.isError=true),
   mutate(x=>delete x.structuredContent.receipt)
  ];
  for(const x of attacks)assert.throws(
   ()=>normalizeSharedUX({route:'LOCAL_MCP_SOFTWARE',output:x}),/SHARED_UX_/);
  assert.throws(()=>normalizeSharedUX({route:'HOST_ONLY',output:valid}),/SHARED_UX_/);
  const forgedProject=await f.project.turn(a);
  const bad=structuredClone(forgedProject);bad.oneshell.slots.A='host-spoof';
  assert.throws(()=>normalizeSharedUX({route:'SESSION_CHAT_LOCAL_NODE',output:bad}),/SHARED_UX_/);
  const denied=await f.call('tools/call',{name:'ikant_memory_view',arguments:{}},100);
  assert.equal(denied.status,404);
  const unauthorized=await f.call('tools/call',{name:'ikant_turn',arguments:{...a,requestId:'ux_unauthorized'}},101,'bad');
  assert.equal(unauthorized.status,401);
  assert.equal(f.mcpVault.load(principal,session).seq,1);
 }finally{await f.close();}
});
