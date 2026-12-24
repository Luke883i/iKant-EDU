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

import {createHash} from 'node:crypto';
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {buildFromGit,stagePayload} from '../scripts/build-session-handoff.mjs';
import {verifyDeliveredSession} from '../scripts/verify-delivered-session.mjs';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
test('Delivery recipient: exact downloaded payload and coherent forged setup are discriminated',async()=>{
 const d=mkdtempSync(join(tmpdir(),'ikant-recipient-test-'));
 try{
  const {head,payload}=buildFromGit(),stage=join(d,'stage');
  stagePayload(payload,stage);
  const zip=(name)=>{const file=join(d,name+'.zip');execFileSync('python3',['scripts/test-handoff-zip.py',stage,file,'valid']);return {archive:file,head,digest:sha(readFileSync(file))};};
  const positive=zip('original'),report=await verifyDeliveredSession(positive);
  assert.equal(report.turns,2);assert.equal(report.native_chat,'NOT_ATTESTED');
  assert.deepEqual(report.qualified,{status:'PASS_SCOPED',turns:3,bounded_io_direct:true,identity_direct:true,duplicate_transitions:0,missing_operator_denied:true,private_diary:'READBACK_VERIFIED',native_chat:'NOT_ATTESTED'});
  await assert.rejects(verifyDeliveredSession({...positive,digest:'0'.repeat(64)}),/ARCHIVE_DIGEST_MISMATCH/);
  const lock=JSON.parse(readFileSync(join(stage,'source-lock.json'),'utf8'));
  const entry=lock.handoff_setup.find(x=>x.path==='project/PROMPT.md');
  const bytes=Buffer.concat([readFileSync(join(stage,entry.path)),Buffer.from('\nForged instruction fixture\n')]);
  writeFileSync(join(stage,entry.path),bytes);
  entry.sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  entry.sha256=sha(bytes);
  writeFileSync(join(stage,'source-lock.json'),JSON.stringify(lock,null,2)+'\n');
  // The self-consistent ZIP and digest pass the supplier-agnostic verifier;
  // the recipient independently holding the Git tree must refuse the change.
  const forged=zip('forged');
  await assert.rejects(verifyDeliveredSession(forged),/DELIVERED_GIT_BYTES_MISMATCH/);
 }finally{rmSync(d,{recursive:true,force:true});}
});

function call(app,text,requestId,session,bearer,extra={}){
 const name='ikant_turn';
 return send(app,'/mcp',{method:'POST',bearer,
  headers:{...headers,'Mcp-Method':'tools/call','Mcp-Name':name},
  body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{_meta:meta,name,arguments:{text,requestId,session,...extra}}})});
}
test('Delivery conversation: 100 local HTTP turns with signed fixture identities, scoped retries, denial and sealed rollback',{timeout:120000},async()=>{
 const app=await startRenderIngress({env,workosFetcher:fetcher});
 const scopes=new Set();
 try{
  const list=await send(app,'/mcp',{method:'POST',bearer:token(),body:toolRequest(),headers});
  assert.equal(list.status,200);assert.deepEqual(list.json.result.tools.map(x=>x.name),['ikant_turn']);
  let accepted=0,retries=0;
  for(const subject of ['user_1234','user_5678'])for(let s=0;s<5;s++){
   const session='delivery'+s;let scope;
   for(let turn=1;turn<=10;turn++){
    const bearer=token({sub:subject}),id='request'+turn,text='Distingui prova e opinione '+turn;
    const a=await call(app,text,id,session,bearer);
    assert.equal(a.status,200);
    const row=a.json.result.structuredContent;
    assert.equal(row.status,'PASS_SCOPED');assert.equal(row.new_turn,true);
    assert.equal(row.receipt.turn,turn);assert.ok(row.answer.trim());
    if(turn===1){scope=row.receipt.scope;assert.ok(scope);assert.ok(!scopes.has(scope));scopes.add(scope);}
    else assert.equal(row.receipt.scope,scope);
    const replay=await call(app,text,id,session,bearer);
    assert.equal(replay.status,200);
    assert.deepEqual(replay.json.result.structuredContent,{status:'ALREADY_APPLIED',answer:null,new_turn:false});
    accepted++;retries++;
   }
  }
  assert.equal(accepted,100);assert.equal(retries,100);assert.equal(scopes.size,10);
  const now=Math.floor(Date.now()/1000);
  for(const bearer of ['invalid',token({aud:'https://foreign.example/mcp'}),token({sid:'no-consent'}),token({iat:now-100,exp:now-1}),token({scope:'profile'})]){
   assert.equal((await call(app,'Prova','denied','delivery0',bearer)).status,401);
  }
  assert.notEqual((await call(app,'Prova','durable','delivery0',token(),{persist:true})).status,200);
 }finally{await app.close();}
 const sealed=await startRenderIngress({env:{...env,IKANT_RENDER_MCP_MODE:'sealed'},workosFetcher:async()=>{throw Error('must not fetch while sealed');}});
 try{
  assert.equal((await send(sealed,'/healthz')).json.mode,'SEALED');
  assert.equal((await call(sealed,'Prova','sealed','delivery0',token())).status,503);
 }finally{await sealed.close();}
});
