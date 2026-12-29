import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {request as httpRequest} from 'node:http';
import {createPinnedEdDsaVerifier} from '../src/m2-identity.mjs';
import {runM2Loopback,M2_PROTOCOL_VERSION,M2_TOOL} from '../src/m2-loopback.mjs';
import {StateVault} from '../src/store.mjs';
const keys=generateKeyPairSync('ed25519');
const issuedAt=1900000000;
const iss='https://issuer.example.test',aud='https://m2.example.test/mcp',kid='m2-test-key';
const verifier=createPinnedEdDsaVerifier({issuer:iss,audience:aud,keyId:kid,
 publicKeyPem:keys.publicKey.export({type:'spki',format:'pem'}),now:()=>issuedAt*1000});
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
function token(subject='student-one',claims={},header={}){
 const h=b64({alg:'EdDSA',typ:'at+jwt',kid,...header});
 const p=b64({iss,aud,sub:subject,iat:issuedAt-1,nbf:issuedAt-1,exp:issuedAt+240,scope:'ikant:turn',...claims});
 const sig=sign(null,Buffer.from(h+'.'+p),keys.privateKey).toString('base64url');
 return h+'.'+p+'.'+sig;
}
const meta={'io.modelcontextprotocol/protocolVersion':M2_PROTOCOL_VERSION,
 'io.modelcontextprotocol/clientCapabilities':{},'io.modelcontextprotocol/clientInfo':{name:'native-regression',version:'1.0'}};
const baseArgs={text:'Distingui evidenza e inferenza',requestId:'m2_turn_1',session:'edu'};
async function fixture(run={}){
 const vault=new StateVault();
 const x=runM2Loopback({vault,verifyAccessToken:verifier,allowedOrigins:['https://approved.example.test'],...run});
 await new Promise(resolve=>x.server.once('listening',resolve));
 const url='http://127.0.0.1:'+x.server.address().port+'/mcp';
 const post=async(method='server/discover',params={},opts={})=>{
  const body={jsonrpc:'2.0',id:opts.id??1,method,params:{...params,_meta:{...meta,...opts.metadata}}};
  const h={'Content-Type':'application/json',Accept:'application/json, text/event-stream',
   'MCP-Protocol-Version':opts.version??M2_PROTOCOL_VERSION,
   'Mcp-Method':opts.methodHeader??method,
   Authorization:'Bearer '+(opts.auth??token(opts.subject)),
   ...(method==='tools/call'||opts.nameHeader?{'Mcp-Name':opts.nameHeader??params.name}:{}) ,
   ...(opts.origin?{Origin:opts.origin}:{})};
  if(opts.headers)Object.assign(h,opts.headers);
  const res=await fetch(url,{method:'POST',headers:h,body:JSON.stringify(body)});
  const text=await res.text();return {status:res.status,body:text?JSON.parse(text):null,headers:res.headers};
 };
 return {vault,x,url,post,close:()=>new Promise(resolve=>x.server.close(resolve))};
}
test('M2 P01: stateless 2026-07-28 discovery and exactly one minimal tool',async()=>{
 const f=await fixture();
 try{
  assert.equal(M2_TOOL.name,'ikant_turn');
  assert.deepEqual(M2_TOOL.inputSchema.required,['text','requestId']);
  const d=await f.post();assert.equal(d.status,200);
  assert.equal(d.body.result.resultType,'complete');
  assert.deepEqual(d.body.result.supportedVersions,['2026-07-28']);
  assert.equal(d.body.result._meta['io.modelcontextprotocol/serverInfo'].name,'iKant-EDU M2 local candidate');
  const tools=await f.post('tools/list');assert.equal(tools.status,200);
  assert.equal(tools.body.result.resultType,'complete');
  assert.deepEqual(tools.body.result.tools.map(x=>x.name),['ikant_turn']);
  assert.deepEqual(Object.keys(tools.body.result.tools[0].inputSchema.properties).sort(),['requestId','session','text']);
 }finally{await f.close();}
});
test('M2 I01: forged EdDSA, expired, wrong audience, issuer and scope all denied',async()=>{
 const f=await fixture();
 try{
  const valid=await f.post();assert.equal(valid.status,200);
  const cases=[
   token('student-one',{iat:issuedAt-300,nbf:issuedAt-300,exp:issuedAt-10}),
   token('student-one',{aud:'https://foreign.example.test/mcp'}),
   token('student-one',{iss:'https://foreign-issuer.example.test'}),
   token('student-one',{scope:'ikant:admin'}),
   token('student-one',{}, {alg:'HS256'}),
   token('student-one').slice(0,-2)+'zz'
  ];
  for(const auth of cases){const p=await f.post('server/discover',{}, {auth});assert.equal(p.status,401);}
  assert.equal(f.vault.cache.size,0);
 }finally{await f.close();}
});
test('M2 I02: two signed subjects have separate principal and replay scopes',async()=>{
 const f=await fixture();
 try{
  const pa=verifier(token('student-one')).principal,pb=verifier(token('student-two')).principal;
  assert.notEqual(pa,pb);
  const params={name:'ikant_turn',arguments:baseArgs};
  const a=await f.post('tools/call',params,{subject:'student-one'}),b=await f.post('tools/call',params,{subject:'student-two'});
  assert.equal(a.status,200);assert.equal(b.status,200);
  assert.ok(a.body.result.structuredContent.answer);
  assert.ok(b.body.result.structuredContent.answer);
  assert.equal(f.vault.load(pa,'edu').seq,1);
  assert.equal(f.vault.load(pb,'edu').seq,1);
  assert.notEqual(a.body.result.structuredContent.receipt.scope,b.body.result.structuredContent.receipt.scope);
  assert.ok(!JSON.stringify(a.body).includes('student-two'));
  assert.ok(!JSON.stringify(b.body).includes('student-one'));
 }finally{await f.close();}
});
test('M2 I03: discovery and calls require valid trusted bearer, JSON cannot select identity',async()=>{
 const f=await fixture();
 try{
  const direct=await fetch(f.url,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream'}});
  assert.equal(direct.status,401);
  const fake=await f.post('tools/call',{name:'ikant_turn',arguments:{...baseArgs,principal:'admin'}});
  assert.equal(fake.status,400);assert.equal(fake.body.error.code,-32602);
  assert.equal(f.vault.cache.size,0);
 }finally{await f.close();}
});
test('M2 P02: required mirrored method/name/version headers reject mismatches',async()=>{
 const f=await fixture();
 try{
  const params={name:'ikant_turn',arguments:baseArgs};
  const cases=[
   await f.post('tools/call',params,{methodHeader:'tools/list'}),
   await f.post('tools/call',params,{nameHeader:'ikant_export'}),
   await f.post('tools/call',params,{headers:{'Mcp-Method':''}}),
   await f.post('tools/call',params,{metadata:{'io.modelcontextprotocol/protocolVersion':'2025-06-18'}})
  ];
  for(const r of cases){assert.equal(r.status,400);assert.equal(r.body.error.code,-32020);}
  const unsupported=await f.post('tools/list',{}, {version:'2025-06-18',metadata:{'io.modelcontextprotocol/protocolVersion':'2025-06-18'}});
  assert.equal(unsupported.status,400);assert.equal(unsupported.body.error.code,-32022);
  assert.deepEqual(unsupported.body.error.data.supported,['2026-07-28']);
  assert.equal(f.vault.cache.size,0);
 }finally{await f.close();}
});
test('M2 P03: hostile origin, host and oversized body never reach tool writer',async()=>{
 const f=await fixture();
 try{
  const origin=await f.post('server/discover',{}, {origin:'https://untrusted.example.test'});
  assert.equal(origin.status,403);
  const hostileHost=await new Promise((resolve,reject)=>{
   const u=new URL(f.url);
   const req=httpRequest({hostname:'127.0.0.1',port:Number(u.port),path:'/mcp',method:'POST',
    headers:{Host:'untrusted.example.test','Content-Type':'application/json',
      Accept:'application/json, text/event-stream'}},res=>{
    res.resume();res.once('end',()=>resolve(res.statusCode));
   });
   req.once('error',reject);req.end('{}');
  });
  assert.equal(hostileHost,403);
  const good=await f.post('server/discover',{}, {origin:'https://approved.example.test'});
  assert.equal(good.status,200);
  const tooBig=await f.post('tools/call',{name:'ikant_turn',arguments:{...baseArgs,text:'x'.repeat(16600)}});
  assert.equal(tooBig.status,413);
  assert.equal(f.vault.cache.size,0);
  assert.throws(()=>runM2Loopback({host:'0.0.0.0',verifyAccessToken:verifier}),/M2_PUBLIC_BIND_FORBIDDEN/);
 }finally{await f.close();}
});
test('M2 T01: exposed tool denies unlisted endpoints and private flags',async()=>{
 const f=await fixture();
 try{
  const missing=await f.post('tools/call',{name:'ikant_export',arguments:baseArgs});
  assert.equal(missing.status,404);assert.equal(missing.body.error.code,-32601);
  for(const extra of [{remember:false},{persist:true},{media:{type:'image/png',base64:'eA=='}},
    {shareMemory:false},{feedback:{correct:true,turn:1}},{approved:true}]){
   const x=await f.post('tools/call',{name:'ikant_turn',arguments:{...baseArgs,...extra}});
   assert.equal(x.status,400);assert.equal(x.body.error.code,-32602);
  }
  const wrong=await f.post('resources/list');
  assert.equal(wrong.status,404);
  assert.equal(f.vault.cache.size,0);
 }finally{await f.close();}
});
test('M2 T02: same signed principal/requestId replays read-only with no second answer',async()=>{
 const f=await fixture();
 try{
  const params={name:'ikant_turn',arguments:baseArgs};
  const first=await f.post('tools/call',params);
  assert.equal(first.status,200);assert.equal(first.body.result.resultType,'complete');
  assert.equal(first.body.result.structuredContent.new_turn,true);
  assert.equal(first.body.result.structuredContent.persistence.durable,false);
  const retry=await f.post('tools/call',params,{id:2});
  assert.equal(retry.status,200);assert.equal(retry.body.result.structuredContent.status,'ALREADY_APPLIED');
  assert.equal(retry.body.result.structuredContent.answer,null);
  assert.equal(retry.body.result.structuredContent.new_turn,false);
  const principal=verifier(token()).principal;
  assert.equal(f.vault.load(principal,'edu').seq,1);
  const diff=await f.post('tools/call',{name:'ikant_turn',arguments:{...baseArgs,text:'different'}});
  assert.equal(diff.status,400);assert.equal(f.vault.load(principal,'edu').seq,1);
 }finally{await f.close();}
});

test('M2 P04: media types and Accept quality are parsed, not accepted as substrings',async()=>{
 const f=await fixture();
 try{
  const args={name:'ikant_turn',arguments:{...baseArgs,requestId:'m2_media_safe'}};
  for(const invalid of ['application/json-extended','application/jsonx','text/plain','application/json; charset=iso-8859-1']){
   const result=await f.post('tools/call',args,{headers:{'Content-Type':invalid}});
   assert.equal(result.status,415,'invalid request media type '+invalid);
  }
  for(const invalid of ['application/json;q=0, text/event-stream','application/json, text/event-stream;q=0',
    'application/json;q=0.000,text/event-stream;q=1','application/json, text/event-stream;q=bogus']){
   const result=await f.post('tools/call',args,{headers:{Accept:invalid}});
   assert.equal(result.status,406,'unacceptable quality '+invalid);
  }
  const valid=await f.post('server/discover',{}, {headers:{
   'Content-Type':'application/json; charset=utf-8',
   Accept:'application/json; q=1, text/event-stream; q=0.5'
  }});
  assert.equal(valid.status,200);
  assert.equal(f.vault.cache.size,0);
 }finally{await f.close();}
});
test('M2 P05: incomplete authenticated body times out, releases its only slot and preserves later legitimate turn', {timeout:5000},async()=>{
 const f=await fixture({bodyReadDeadlineMs:500,maxInFlight:1});
 let unfinished;
 try{
  unfinished=new Promise((resolve,reject)=>{
   const endpoint=new URL(f.url);
   const req=httpRequest({
    hostname:endpoint.hostname,port:Number(endpoint.port),path:endpoint.pathname,method:'POST',
    headers:{
     'Content-Type':'application/json',Accept:'application/json, text/event-stream',
     'MCP-Protocol-Version':M2_PROTOCOL_VERSION,'Mcp-Method':'server/discover',
     Authorization:'Bearer '+token('slow-client'),'Content-Length':'512'
    }
   },res=>{res.resume();res.once('end',()=>resolve(res.statusCode));});
   const timer=setTimeout(()=>{req.destroy();resolve(0);},1400);
   req.once('error',e=>{clearTimeout(timer);reject(e);});
   req.once('close',()=>clearTimeout(timer));
   req.write('{');req.flushHeaders();
  });
  await new Promise(resolve=>setTimeout(resolve,60));
  const busy=await f.post('server/discover');
  assert.equal(busy.status,429,'an authenticated partial request holds exactly one slot');
  const expired=await unfinished;
  assert.equal(expired,408,'the incomplete body receives an absolute read deadline');
  const after=await f.post('tools/call',{name:'ikant_turn',arguments:{...baseArgs,requestId:'after_read_deadline'}});
  assert.equal(after.status,200,'deadline must free the slot for a normal caller');
  assert.equal(after.body.result.structuredContent.new_turn,true);
  const slowPrincipal=verifier(token('slow-client')).principal;
  assert.equal(f.vault.load(slowPrincipal,'edu').seq,0,'incomplete body cannot commit');
 }finally{await f.close();}
});

test('M2 P06: pending verifier consumes capacity; denied verifier releases it',async()=>{
 let entered,release,arrivals=0;
 const enteredPromise=new Promise(r=>entered=r), gate=new Promise(r=>release=r);
 const f=await fixture({maxInFlight:1,verifyAccessToken:async t=>{
  arrivals++; if(t==='pending'){entered();await gate;throw Error('denied');}
  return {principal:'one',scopes:['ikant:turn']};
 }});
 let first;
 try{
  first=f.post('tools/list',{}, {auth:'pending'}); await enteredPromise;
  // With the first verification still pending, second request must not reach it.
  const second=await f.post('tools/list',{}, {auth:'valid'});
  assert.equal(second.status,429,'preauth capacity');assert.equal(arrivals,1);
  release();assert.equal((await first).status,401);
  assert.equal((await f.post('tools/list',{}, {auth:'valid'})).status,200);
  assert.equal(arrivals,2);
 }finally{release();await first?.catch(()=>{});await f.close();}
});

test('M2 UI01: one negotiated resource, two tools, current original only and read-only recovery',async()=>{
 const f=await fixture();
 const metadata={'io.modelcontextprotocol/clientCapabilities':{extensions:{'io.modelcontextprotocol/ui':{mimeTypes:['text/html;profile=mcp-app']}}}};
 const ui=(method,args={},opts={})=>f.post(method,args,{metadata,...opts});
 const call=(name,args,opts={})=>ui('tools/call',{name,arguments:args},opts);
 try{
  const headless=(await f.post('tools/list')).body.result.tools;
  assert.deepEqual(headless.map(t=>t.name),['ikant_turn']);
  const tools=(await ui('tools/list')).body.result.tools;
  assert.deepEqual(tools.map(t=>t.name),['ikant_turn','ikant_render']);
  assert.ok(tools.every(t=>t.outputSchema?.type==='object'&&JSON.stringify(t._meta.ui.visibility)==='["model"]'));
  assert.equal(tools[0]._meta.ui.resourceUri,undefined);
  const uri=tools[1]._meta.ui.resourceUri;
  assert.deepEqual((await ui('resources/list')).body.result.resources.map(r=>r.uri),[uri]);
  assert.equal((await ui('resources/read',{uri},{nameHeader:uri})).body.result.contents[0].mimeType,'text/html;profile=mcp-app');
  assert.equal((await ui('resources/read',{uri},{nameHeader:'wrong'})).status,400);
  assert.equal((await ui('resources/read',{uri:'ui://foreign'},{nameHeader:'ui://foreign'})).status,404);
  assert.equal((await f.post('resources/read',{uri},{nameHeader:uri})).status,404);
  const first=(await call('ikant_turn',baseArgs)).body.result.structuredContent;
  assert.equal(first.new_turn,true);assert.ok(first.view_ref);
  const args={viewRef:first.view_ref,session:baseArgs.session,requestId:baseArgs.requestId,host:{B:'Host note'}};
  const r=await call('ikant_render',args);assert.equal(r.status,200);
  const {view_ref,...original}=first;
  assert.deepEqual(r.body.result.structuredContent.original,original);
  assert.equal(r.body.result.structuredContent.new_turn,false);
  assert.deepEqual((await call('ikant_render',args)).body.result,r.body.result);
  assert.equal((await call('ikant_render',{...args,host:{A:'forged'}})).status,400);
  assert.equal((await call('ikant_render',args,{subject:'foreign'})).status,404);
  assert.equal((await f.post('tools/call',{name:'ikant_render',arguments:args})).status,404);
  const second=await call('ikant_turn',{...baseArgs,requestId:'m2_turn_2'});assert.equal(second.status,200);
  assert.equal(second.body.result.structuredContent.receipt.seq,first.receipt.seq+1);
  assert.equal((await call('ikant_render',args)).status,404);
  const repeat=(await call('ikant_turn',baseArgs)).body.result.structuredContent;
  assert.equal(repeat.status,'ALREADY_APPLIED');assert.equal(repeat.answer,null);assert.equal(repeat.new_turn,false);
 }finally{await f.close();}
});
