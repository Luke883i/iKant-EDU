import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {request as httpRequest} from 'node:http';
import {validateRenderIngressConfig,startRenderIngress} from '../src/render-ingress.mjs';
import {M2_PROTOCOL_VERSION} from '../src/m2-loopback.mjs';

const ISSUER='https://ikant.authkit.app',HOST='ikant-edu-mcp-staging.onrender.com';
const AUD='https://'+HOST+'/mcp',CLIENT='https://chatgpt.com/oauth/client.json',KID='test-rsa';
const key=generateKeyPairSync('rsa',{modulusLength:2048});
const jwk={...key.publicKey.export({format:'jwk'}),kid:KID,alg:'RS256',use:'sig'};
const fetcher=async()=>new Response(JSON.stringify({keys:[jwk]}),{status:200});
const env={PORT:'0',RENDER_EXTERNAL_HOSTNAME:HOST,
 RENDER_GIT_REPO_SLUG:'Luke883i/iKant-EDU',RENDER_GIT_BRANCH:'main',IS_PULL_REQUEST:'false',RENDER_GIT_COMMIT:'a'.repeat(40),IKANT_RENDER_EXPECTED_HEAD:'a'.repeat(40),
 IKANT_RENDER_MCP_MODE:'gated',IKANT_RENDER_OPERATOR_ACK:'EXTERNAL_REVIEW_REQUIRED_AND_ACCEPTED_BY_OPERATOR',
 IKANT_RENDER_AUTH_PROVIDER:'workos',IKANT_RENDER_WORKOS_CLIENT_ID:CLIENT,
 IKANT_RENDER_TOKEN_ISSUER:ISSUER,IKANT_RENDER_TOKEN_AUDIENCE:AUD,
 IKANT_RENDER_ALLOWED_ORIGIN:'https://chatgpt.com'};
const b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
function token(patch={}){
 const now=Math.floor(Date.now()/1000);
 const h=b64({alg:'RS256',typ:'JWT',kid:KID}),p=b64({iss:ISSUER,aud:AUD,
  client_id:CLIENT,sub:'user_1234',sid:'app_consent_1234',jti:'jti_12345',
  scope:'openid offline_access',iat:now-3,exp:now+200,...patch});
 return h+'.'+p+'.'+sign('RSA-SHA256',Buffer.from(h+'.'+p),key.privateKey).toString('base64url');
}
async function send(app,path,{method='GET',bearer,body,headers={}}={}){
 return new Promise((resolve,reject)=>{
  const req=httpRequest({hostname:'127.0.0.1',port:app.server.address().port,
   path,method,headers:{Host:HOST,...(bearer?{Authorization:'Bearer '+bearer}:{}),
    ...headers}},res=>{
    const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>{
     const raw=Buffer.concat(chunks).toString('utf8');
     let json=null;try{if(raw)json=JSON.parse(raw);}catch{}
     resolve({status:res.statusCode,json,headers:res.headers});
    });
   });
  req.on('error',reject);req.end(body);
 });
}
const meta={'io.modelcontextprotocol/clientCapabilities':{},
 'io.modelcontextprotocol/protocolVersion':M2_PROTOCOL_VERSION};
function toolRequest(){
 return JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list',params:{_meta:meta}});
}
const headers={'Content-Type':'application/json','Accept':'application/json, text/event-stream',
 'Mcp-Protocol-Version':M2_PROTOCOL_VERSION,'Mcp-Method':'tools/list'};
test('WorkOS E1: explicit provider config pin; no EdDSA collision or unreviewed issuer',()=>{
 const p=validateRenderIngressConfig(env);
 assert.equal(p.authProvider,'workos');
 assert.equal(p.workosClientId,CLIENT);
 assert.equal(p.verifier,null);
 for(const bad of [
  {...env,IKANT_RENDER_WORKOS_CLIENT_ID:'https://evil.example/oauth/client.json'},
  {...env,IKANT_RENDER_TOKEN_PUBLIC_KEY_B64:'ZmFrZQ=='},
  {...env,IKANT_RENDER_TOKEN_ISSUER:'https://evil.example/path'},
  {...env,IKANT_RENDER_AUTH_PROVIDER:'unknown'}
 ])assert.throws(()=>validateRenderIngressConfig(bad),/RENDER_INGRESS_/);
});
test('WorkOS E2: public HTTP discovery, invalid bearer 401 and one authorized tool',async()=>{
 const app=await startRenderIngress({env,workosFetcher:fetcher});
 try{
  const resource=await send(app,'/.well-known/oauth-protected-resource');
  assert.equal(resource.status,200);
  assert.deepEqual(resource.json,{resource:AUD,authorization_servers:[ISSUER],
   scopes_supported:['openid'],bearer_methods_supported:['header']});
  const raw=toolRequest();
  const invalid=await send(app,'/mcp',{method:'POST',body:raw,
   bearer:'invalid',headers});
  assert.equal(invalid.status,401);
  assert.match(invalid.headers['www-authenticate'],/scope="openid"/);
  const valid=await send(app,'/mcp',{method:'POST',body:raw,
   bearer:token(),headers});
  assert.equal(valid.status,200);
  assert.deepEqual(valid.json.result.tools.map(x=>x.name),['ikant_turn']);
  const replay=await send(app,'/mcp',{method:'POST',body:raw,
   bearer:token({scope:'profile'}),headers});
  assert.equal(replay.status,401);
 }finally{await app.close();}
});
test('WorkOS E3: network/JWKS failure blocks public gated start',async()=>{
 await assert.rejects(startRenderIngress({env,
  workosFetcher:async()=>{throw Error('offline')}}),/WORKOS_VERIFIER_JWKS_NETWORK_UNAVAILABLE/);
});
test('WorkOS E4: SEALED remains closed with any external WorkOS settings',async()=>{
 const app=await startRenderIngress({env:{...env,IKANT_RENDER_MCP_MODE:'sealed'},
  workosFetcher:async()=>{throw Error('must not fetch issuer while sealed')}});
 try{
  assert.equal((await send(app,'/healthz')).json.mode,'SEALED');
  assert.equal((await send(app,'/mcp',{method:'POST'})).status,503);
  assert.equal((await send(app,'/.well-known/oauth-protected-resource')).status,404);
 }finally{await app.close();}
});
