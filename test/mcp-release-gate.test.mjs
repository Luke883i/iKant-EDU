import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MCP_PROTOCOL_VERSION,TOOLS,createMcpRuntime,runHttp} from '../src/server.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
const c=JSON.parse(readFileSync(new URL('../archive/legacy/contracts/mcp-release-roadmap-r10.json',import.meta.url),'utf8'));
test('MCP R10: root release and human gates are strict AND, not averaged',()=>{
 assert.equal(c.root,'GLOBAL_MCP_CONNECTED');
 assert.deepEqual(c.gates[c.root],['SOURCE','TARGET_RUNTIME','EXTERNAL_CONNECTION']);
 for(const id of ['R02','R03','R05','R06','R07','E00','E01'])assert.equal(c.leaves.find(x=>x.id===id)?.status,id.startsWith('E')?'BLOCKED_EXTERNAL':'NOT_RUN');
 assert.deepEqual(c.gates.EXTERNAL_CONNECTION,['E00','E01']);
 assert.ok(c.leaves.filter(x=>x.kind==='EXTERNAL').every(x=>x.status==='BLOCKED_EXTERNAL'));
 assert.equal(c.provenance.mcp_status,'LOCAL_STDIO_AND_LOOPBACK_HTTP_ONLY');
});
test('MCP R10: 11 real tools, one resource, 2025 legacy protocol; no invented remote support',async()=>{
 assert.equal(MCP_PROTOCOL_VERSION,'2025-06-18');
 assert.equal(TOOLS.length,11);assert.equal(new Set(TOOLS.map(x=>x.name)).size,11);
 const r=createMcpRuntime({principal:'mcp_retail'});
 try{
  const listed=await r.handle({jsonrpc:'2.0',id:1,method:'tools/list'});
  assert.deepEqual(listed.result.tools.map(x=>x.name),TOOLS.map(x=>x.name));
  const resources=await r.handle({jsonrpc:'2.0',id:2,method:'resources/list'});
  assert.deepEqual(resources.result.resources.map(x=>x.uri),['ikant://ontology']);
  const init=await r.handle({jsonrpc:'2.0',id:3,method:'initialize'});
  assert.equal(init.result.protocolVersion,MCP_PROTOCOL_VERSION);
  assert.ok(!r.handleStatus);
 }finally{r.vault.close();}
});
test('MCP R10: local and session chat share answer core and idempotency while transport evidence remains distinct',async()=>{
 const principal='r10_user',session='same',text='Quali fonti posso verificare?';
 const m=createMcpRuntime({principal}),s=createSessionChatRuntime({principal});
 try{
  const mcp=await m.callTool('ikant_turn',{session,text,requestId:'same-id'});
  const chat=await s.turn({session,text,requestId:'same-id'});
  assert.equal(mcp.answer,chat.answer);
  assert.equal(mcp.oneshell.slots.A,chat.oneshell.slots.A);
  assert.equal(mcp.receipt.answer_sha256,chat.receipt.answer_sha256);
  assert.equal(chat.native_chat_delivery,'NOT_ATTESTED');
  assert.equal(TOOLS.find(x=>x.name==='ikant_turn').inputSchema.required.includes('requestId'),true);
  await assert.rejects(s.turn({session,text}),/LOCAL_REQUEST_ID_REQUIRED/);
  const retry=await m.callTool('ikant_turn',{session,text,requestId:'same-id'});
  assert.equal(retry.oneshell,null);assert.equal(retry.oneshell_status,'READ_ONLY_RETRY_NO_ANSWER');
  assert.equal((await s.turn({session,text,requestId:'same-id'})).answer,null);
 }finally{m.vault.close();s.close();}
});
test('MCP R10 negative: public Render bind rejected, no opportunistic insecure deployment',()=>{
 assert.throws(()=>runHttp({host:'0.0.0.0',token:'random-token-32-characters-long'}),/EXTERNAL_BIND_UNSUPPORTED_IN_LOCAL_CANDIDATE/);
 assert.throws(()=>runHttp({host:'127.0.0.1',token:'short'}),/HTTP_REQUIRES_STRONG_BEARER_TOKEN/);
});
test('MCP R10 negative: readiness currently requires token and endpoint remains loopback-only',async()=>{
 const {server,runtime}=runHttp({port:0,host:'127.0.0.1',token:'0123456789abcdefABCDEF3210'});
 try{
  await new Promise((resolve,reject)=>server.listening?resolve():server.once('listening',resolve).once('error',reject));
  const url=`http://127.0.0.1:${server.address().port}`;
  const noAuth=await fetch(url+'/healthz');assert.equal(noAuth.status,401);
  const auth=await fetch(url+'/healthz',{headers:{Authorization:'Bearer 0123456789abcdefABCDEF3210'}});
  assert.equal(auth.status,200);assert.equal((await auth.json()).alive,true);
  const forbidden=await fetch(url+'/mcp',{method:'POST',headers:{Origin:'https://untrusted.invalid',Authorization:'Bearer 0123456789abcdefABCDEF3210'}});
  assert.equal(forbidden.status,403);
 }finally{await new Promise(res=>server.close(res));runtime?.vault?.close();}
});
test('MCP R10 negative: undeclared model permission and external export cannot be authorized',async()=>{
 const r=createMcpRuntime({principal:'mcp_negative'});
 try{
  await assert.rejects(r.callTool('ikant_turn',{text:'ciao',principal:'other'}),/UNDECLARED_TOOL_ARGUMENT/);
  await assert.rejects(r.callTool('ikant_export',{session:'default'}),/EXPORT_NOT_AUTHORIZED_OR_NOT_RECORDED/);
  await assert.rejects(r.callTool('ikant_turn',{text:'ciao',remember:true,requestId:'m1-privacy'}),/OPERATOR_PERSISTENCE_CONSENT_REQUIRED/);
 }finally{r.vault.close();}
});
