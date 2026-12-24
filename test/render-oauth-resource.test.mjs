// K3 post-PR44: real HTTP resource-server discovery, synthetic EdDSA identity only.
// Does not witness an external issuer, a Render deploy or a ChatGPT grant.
import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {request as httpRequest} from 'node:http';
import {readFileSync} from 'node:fs';
import {startRenderIngress,validateRenderIngressConfig} from '../src/render-ingress.mjs';
import {M2_PROTOCOL_VERSION} from '../src/m2-loopback.mjs';
const HOST='ikant-edu-example.onrender.com',ISSUER='https://issuer.example.test';
const AUDIENCE='https://'+HOST+'/mcp';
const keys=generateKeyPairSync('ed25519');
const pub=Buffer.from(keys.publicKey.export({type:'spki',format:'pem'})).toString('base64');
const gate={PORT:'0',IKANT_RENDER_MCP_MODE:'gated',
 IKANT_RENDER_OPERATOR_ACK:'EXTERNAL_REVIEW_REQUIRED_AND_ACCEPTED_BY_OPERATOR',
 IKANT_RENDER_EXPECTED_HEAD:'a'.repeat(40),RENDER_GIT_REPO_SLUG:'Luke883i/iKant-EDU',RENDER_GIT_BRANCH:'main',IS_PULL_REQUEST:'false',RENDER_GIT_COMMIT:'a'.repeat(40),
 RENDER_EXTERNAL_HOSTNAME:HOST,IKANT_RENDER_TOKEN_ISSUER:ISSUER,
 IKANT_RENDER_TOKEN_AUDIENCE:AUDIENCE,IKANT_RENDER_TOKEN_KEY_ID:'key1',
 IKANT_RENDER_TOKEN_PUBLIC_KEY_B64:pub,IKANT_RENDER_ALLOWED_ORIGIN:'https://chatgpt.com'};
async function send(app,path,{method='GET',host=HOST,origin,headers={},body=''}={}){
 return new Promise((resolve,reject)=>{
  const req=httpRequest({hostname:'127.0.0.1',port:app.server.address().port,path,method,
   headers:{Host:host,...(origin?{Origin:origin}:{}),...headers}},res=>{
    const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>{
     const raw=Buffer.concat(chunks).toString('utf8');
     let json=null;try{if(raw)json=JSON.parse(raw);}catch{}
     resolve({status:res.statusCode,headers:res.headers,json,raw});
    });
   });
  req.once('error',reject);req.end(body);
 });
}
test('sealed Render denies both OAuth PRM paths and all MCP calls',async()=>{
 const app=await startRenderIngress({env:{PORT:'0'}});
 try{
  assert.equal((await send(app,'/healthz')).status,200);
  assert.equal((await send(app,'/.well-known/oauth-protected-resource')).status,404);
  assert.equal((await send(app,'/.well-known/oauth-protected-resource/mcp')).status,404);
  assert.equal((await send(app,'/mcp',{method:'POST'})).status,503);
 }finally{await app.close();}
});
test('only explicitly gated mode advertises the real external resource and issuer',async()=>{
 const app=await startRenderIngress({env:gate});
 try{
  for(const path of ['/.well-known/oauth-protected-resource','/.well-known/oauth-protected-resource/mcp']){
   const r=await send(app,path);
   assert.equal(r.status,200);
   assert.deepEqual(r.json,{resource:AUDIENCE,authorization_servers:[ISSUER],
    scopes_supported:['ikant:turn'],bearer_methods_supported:['header']});
   assert.equal(r.headers['cache-control'],'no-store');
  }
  assert.equal((await send(app,'/.well-known/oauth-protected-resource',{host:'evil.example'})).status,403);
  assert.equal((await send(app,'/.well-known/oauth-protected-resource',{origin:'https://evil.example'})).status,403);
  assert.equal((await send(app,'/.well-known/oauth-protected-resource',{method:'POST'})).status,405);
  assert.equal((await send(app,'/.well-known/oauth-protected-resource?x=1')).status,404);
  assert.equal((await send(app,'/.well-known/oauth-authorization-server')).status,404);
 }finally{await app.close();}
});
test('unauthorized MCP response gives RFC9728 resource_metadata challenge',async()=>{
 const app=await startRenderIngress({env:gate});
 try{
  const body=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list',params:{
   _meta:{'io.modelcontextprotocol/protocolVersion':M2_PROTOCOL_VERSION,
   'io.modelcontextprotocol/clientCapabilities':{}}}});
  const r=await send(app,'/mcp',{method:'POST',body,headers:{
   'Content-Type':'application/json','Accept':'application/json, text/event-stream',
   'Mcp-Protocol-Version':M2_PROTOCOL_VERSION,'Mcp-Method':'tools/list',
   Authorization:'Bearer invalid'}});
  assert.equal(r.status,401);
  assert.equal(r.headers['www-authenticate'],
   'Bearer resource_metadata="https://'+HOST+'/.well-known/oauth-protected-resource", scope="ikant:turn"');
 }finally{await app.close();}
});
test('gated startup rejects wrong hostname audience and insecure issuer',()=>{
 assert.throws(()=>validateRenderIngressConfig({...gate,IKANT_RENDER_TOKEN_AUDIENCE:'https://other.example/mcp'}),/ISSUER_OR_AUDIENCE_INVALID/);
 assert.throws(()=>validateRenderIngressConfig({...gate,IKANT_RENDER_TOKEN_AUDIENCE:'https://'+HOST+'/admin'}),/ISSUER_OR_AUDIENCE_INVALID/);
 assert.throws(()=>validateRenderIngressConfig({...gate,IKANT_RENDER_TOKEN_ISSUER:'http://issuer.test'}),/ISSUER_OR_AUDIENCE_INVALID/);
});
test('Blueprint fixes Frankfurt Free without automatic admission',()=>{
 const yaml=readFileSync(new URL('../render.yaml',import.meta.url),'utf8');
 for(const x of ['region: frankfurt','plan: free','autoDeployTrigger: off','numInstances: 1','healthCheckPath: /healthz'])assert.ok(yaml.includes(x),x);
 assert.doesNotMatch(yaml,/IKANT_RENDER_MCP_MODE|Bearer|private.?key/i);
});
