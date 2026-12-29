import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {request as httpRequest} from 'node:http';
import {startRenderIngress,validateRenderIngressConfig} from '../src/render-ingress.mjs';
import {M2_PROTOCOL_VERSION} from '../src/m2-loopback.mjs';
const HEAD='a'.repeat(40),HOST='ikant-example.onrender.com';
const ISSUER='https://issuer.example.test',AUDIENCE='https://ikant-example.onrender.com/mcp';
const ORIGIN='https://chatgpt.com',KID='authorized-key';
const keys=generateKeyPairSync('ed25519');
const pub=Buffer.from(keys.publicKey.export({type:'spki',format:'pem'})).toString('base64');
const base={PORT:'0',RENDER_EXTERNAL_HOSTNAME:HOST,
 RENDER_GIT_REPO_SLUG:'Luke883i/iKant-EDU',RENDER_GIT_BRANCH:'main',IS_PULL_REQUEST:'false',RENDER_GIT_COMMIT:HEAD,IKANT_RENDER_EXPECTED_HEAD:HEAD,
 IKANT_RENDER_MCP_MODE:'gated',IKANT_RENDER_OPERATOR_ACK:'EXTERNAL_REVIEW_REQUIRED_AND_ACCEPTED_BY_OPERATOR',
 IKANT_RENDER_TOKEN_ISSUER:ISSUER,IKANT_RENDER_TOKEN_AUDIENCE:AUDIENCE,
 IKANT_RENDER_TOKEN_KEY_ID:KID,IKANT_RENDER_TOKEN_PUBLIC_KEY_B64:pub,
 IKANT_RENDER_ALLOWED_ORIGIN:ORIGIN};
const b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
function token(subject='edu-test',claims={}){
 const now=Math.floor(Date.now()/1000),h=b64({alg:'EdDSA',typ:'at+jwt',kid:KID});
 const p=b64({iss:ISSUER,aud:AUDIENCE,sub:subject,iat:now-10,nbf:now-10,
  exp:now+240,scope:'ikant:turn',...claims});
 return h+'.'+p+'.'+sign(null,Buffer.from(h+'.'+p),keys.privateKey).toString('base64url');
}
const meta={'io.modelcontextprotocol/protocolVersion':M2_PROTOCOL_VERSION,
 'io.modelcontextprotocol/clientCapabilities':{}};
async function ready(env){
 const app=await startRenderIngress({env});
 const baseURL='http://127.0.0.1:'+app.server.address().port;
 return {app,baseURL,close:()=>app.close()};
}
async function exactHttp(root,body,headers){
 const address=new URL(root.baseURL);
 return await new Promise((resolve,reject)=>{
  const req=httpRequest({hostname:address.hostname,port:Number(address.port),path:'/mcp',method:'POST',headers},res=>{
   const out=[];res.on('data',x=>out.push(x));res.on('end',()=>{const text=Buffer.concat(out).toString('utf8');resolve({status:res.statusCode,body:text?JSON.parse(text):null,headers:res.headers});});
  });
  req.once('error',reject);req.end(body);
 });
}
async function send(root,method='tools/list',params={},opts={}){
 const m=opts.ui?{...meta,'io.modelcontextprotocol/clientCapabilities':{extensions:{'io.modelcontextprotocol/ui':{mimeTypes:['text/html;profile=mcp-app']}}}}:meta;
 const body={jsonrpc:'2.0',id:1,method,params:{...params,_meta:m}};
 const headers={'Host':opts.host??HOST,'Content-Type':'application/json',
  'Accept':'application/json, text/event-stream','Mcp-Protocol-Version':M2_PROTOCOL_VERSION,
  'Mcp-Method':method,'Authorization':'Bearer '+(opts.token??token()),
  ...(method==='tools/call'?{'Mcp-Name':params.name}:method==='resources/read'?{'Mcp-Name':params.uri}:{}),
  ...(opts.origin===false?{}:{Origin:opts.origin??ORIGIN})};
 return exactHttp(root,JSON.stringify(body),headers);
}
test('Render blueprint is manual-only, Node pinned, one instance and no embedded credentials',()=>{
 const blueprint=readFileSync(new URL('../render.yaml',import.meta.url),'utf8');
 const nodeVersion=readFileSync(new URL('../.node-version',import.meta.url),'utf8').trim();
 assert.equal(nodeVersion,'22.24.0');
 for(const required of ['type: web','runtime: node','branch: main','buildCommand: npm ci --ignore-scripts',
  'startCommand: node src/render-ingress.mjs','healthCheckPath: /healthz',
  'autoDeployTrigger: off','numInstances: 1'])
   assert.ok(blueprint.includes(required),required);
 assert.doesNotMatch(blueprint,/private.key|BEGIN PRIVATE|token:|Bearer |autoDeployTrigger: commit|IKANT_RENDER_MCP_MODE:/i);
});
test('Render sealed default binds 0.0.0.0:$PORT but serves no MCP',async()=>{
 const f=await ready({PORT:'0'});
 try{
  assert.equal(f.app.server.address().address,'0.0.0.0');
  assert.equal(f.app.mode,'sealed');assert.deepEqual(f.app.mcpTools,[]);
  const health=await fetch(f.baseURL+'/healthz');
  assert.equal(health.status,200);assert.deepEqual(await health.json(),{
   ready:true,mode:'SEALED',mcp:'DENIED'});
  const mcp=await fetch(f.baseURL+'/mcp',{method:'POST'});
  assert.equal(mcp.status,503);assert.deepEqual(await mcp.json(),{error:'MCP_NOT_ADMITTED'});
  for(const url of ['/','/admin','/readyz','/healthz?private=1']){
   const response=await fetch(f.baseURL+url);assert.equal(response.status,404,url);
  }
 }finally{await f.close();}
});
test('Render denies invalid mode, bogus operator admission, wrong SHA, and missing issuer',()=>{
 const invalid=[
  {...base,IKANT_RENDER_MCP_MODE:'production'},
  {...base,IKANT_RENDER_OPERATOR_ACK:''},
  {...base,RENDER_GIT_COMMIT:'b'.repeat(40)},
  {...base,IKANT_RENDER_EXPECTED_HEAD:''},
  {...base,RENDER_EXTERNAL_HOSTNAME:'unexpected..host'},
  {...base,IKANT_RENDER_TOKEN_ISSUER:'http://issuer.example.test'},
  {...base,IKANT_RENDER_TOKEN_PUBLIC_KEY_B64:''},
  {...base,IKANT_RENDER_ALLOWED_ORIGIN:'http://chatgpt.com'},
  {...base,IKANT_RENDER_TOKEN_KEY_ID:'forged spaces'}
 ];
 for(const cfg of invalid)assert.throws(()=>validateRenderIngressConfig(cfg),/RENDER_INGRESS_/);
 assert.throws(()=>validateRenderIngressConfig({PORT:'-1'}),/RENDER_INGRESS_PORT_INVALID/);
});
test('Render source channel rejects candidate, foreign repository and preview even with identical SHA',()=>{
 assert.equal(validateRenderIngressConfig(base).source,'PINNED_RENDER_COMMIT_NOT_SIGNED_ATTESTATION');
 for(const [key,value] of [['RENDER_GIT_BRANCH','feat/candidate'],['RENDER_GIT_BRANCH',undefined],['RENDER_GIT_REPO_SLUG','other/iKant-EDU'],['RENDER_GIT_REPO_SLUG',undefined],['IS_PULL_REQUEST','true'],['IS_PULL_REQUEST',undefined],['IS_PULL_REQUEST',false]])
  assert.throws(()=>validateRenderIngressConfig({...base,[key]:value}),/RENDER_INGRESS_SOURCE_CHANNEL_REQUIRED/,key+':'+value);
 assert.equal(validateRenderIngressConfig({}).mode,'sealed');
});
test('Render gated entry forwards one tool to *local* M2 and denies wrong host, origin, JWT and private tools',async()=>{
 const f=await ready(base);
 try{
  assert.equal(f.app.mode,'gated');assert.deepEqual(f.app.mcpTools,['ikant_turn','ikant_render']);
  const health=await fetch(f.baseURL+'/healthz');assert.equal(health.status,200);
  assert.equal((await health.json()).mode,'GATED');
  assert.equal((await send(f,'tools/list',{}, {host:'attacker.example.test'})).status,403);
  assert.equal((await send(f,'tools/list',{}, {origin:'https://evil.example.test'})).status,403);
  assert.equal((await send(f,'tools/list',{}, {token:'invalid'})).status,401);
  assert.equal((await send(f,'tools/list',{}, {token:token('user',{scope:'ikant:admin'})})).status,401);
  const listed=await send(f);assert.equal(listed.status,200);
  assert.deepEqual(listed.body.result.tools.map(x=>x.name),['ikant_turn']);
  const ui=await send(f,'tools/list',{}, {ui:true});assert.equal(ui.status,200);
  assert.deepEqual(ui.body.result.tools.map(t=>t.name),['ikant_turn','ikant_render']);
  const uri=ui.body.result.tools[1]._meta.ui.resourceUri;
  const resource=await send(f,'resources/read',{uri},{ui:true});assert.equal(resource.status,200);
  assert.equal(resource.body.result.contents[0].mimeType,'text/html;profile=mcp-app');
  assert.equal((await send(f,'resources/read',{uri:'ui://ikant/unknown'},{ui:true})).status,404);
  assert.equal((await send(f,'tools/call',{name:'ikant_render',arguments:{}},{})).status,404);
  const privateTool=await send(f,'tools/call',{name:'ikant_export',arguments:{}});
  assert.equal(privateTool.status,404);
  assert.equal((await fetch(f.baseURL+'/admin',{headers:{Host:HOST}})).status,404);
 }finally{await f.close();}
});
test('Render gates two real identity-scoped turns, replay without double commit and no persistence across restart',async()=>{
 const f=await ready(base),params={name:'ikant_turn',arguments:{text:'Distingui prova e opinione',requestId:'render_trial_1',session:'trial'}};
 try{
  const first=await send(f,'tools/call',params,{token:token('first')});
  assert.equal(first.status,200);assert.equal(first.body.result.structuredContent.status,'PASS_SCOPED');
  assert.ok(first.body.result.structuredContent.answer);
  const replay=await send(f,'tools/call',params,{token:token('first')});
  assert.equal(replay.status,200);assert.equal(replay.body.result.structuredContent.status,'ALREADY_APPLIED');
  const other=await send(f,'tools/call',params,{token:token('second')});
  assert.equal(other.status,200);assert.equal(other.body.result.structuredContent.status,'PASS_SCOPED');
  assert.notEqual(first.body.result.structuredContent.receipt.scope,other.body.result.structuredContent.receipt.scope);
 }finally{await f.close();}
 const restarted=await ready(base);
 try{
  const after=await send(restarted,'tools/call',params,{token:token('first')});
  assert.equal(after.status,200);assert.equal(after.body.result.structuredContent.status,'PASS_SCOPED');
  // This is a demonstrated limitation: do not claim restart-safe persistence.
 }finally{await restarted.close();}
});
test('Render rejects oversized HTTP payload without invoking the core',async()=>{
 const f=await ready(base);
 try{
  const resp=await exactHttp(f,'x'.repeat(17000),{Host:HOST,Origin:ORIGIN});
  assert.equal(resp.status,413);
 }finally{await f.close();}
});
