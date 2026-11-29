import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,createHash} from 'node:crypto';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,cpSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn,execFileSync} from 'node:child_process';
import {buildRelease} from '../scripts/k1-build.mjs';
import {verifyRelease} from '../scripts/k1-verify-build.mjs';
import {verifyPinnedCandidate,validateLocalReleaseConfig} from '../src/k3-release-candidate.mjs';
import {M2_PROTOCOL_VERSION} from '../src/m2-loopback.mjs';
import {verifyK3ReleaseContract,verifyK3ReleaseFiles} from '../scripts/k3-release-check.mjs';

const root=new URL('../',import.meta.url).pathname;
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
const buf=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const keys=generateKeyPairSync('ed25519');
const issuer='https://k3-release-fixture.invalid',audience=issuer+'/mcp';
const config=Object.freeze({schema:'ikant-k3-local-release-config/1',host:'127.0.0.1',port:0,
 issuer,audience,keyId:'local-only-fixture',publicKeyPem:keys.publicKey.export({type:'spki',format:'pem'})});
const token=(sub,override={})=>{
 const now=Math.floor(Date.now()/1000);
 const header=buf({alg:'EdDSA',typ:'at+jwt',kid:config.keyId});
 const claims=buf({iss:issuer,aud:audience,sub,iat:now,nbf:now,exp:now+90,scope:'ikant:turn',...override});
 return header+'.'+claims+'.'+sign(null,Buffer.from(header+'.'+claims),keys.privateKey).toString('base64url');
};
let dir,dist,extracted,head,tree;
before(()=>{
 dir=mkdtempSync(join(tmpdir(),'ikant-k3-release-'));
 dist=join(dir,'dist');extracted=join(dir,'runtime');mkdirSync(extracted);
 head=git('rev-parse','HEAD');tree=git('rev-parse','HEAD^{tree}');
 buildRelease({outputDir:dist,expectedHead:head,expectedTree:tree});
 verifyRelease({directory:dist,expectedHead:head,expectedTree:tree});
 execFileSync('tar',['-xzf',join(dist,'ikant-edu-runtime.tar.gz'),'-C',extracted]);
});
after(()=>{if(dir)rmSync(dir,{recursive:true,force:true});});
function args(runtimeRoot=extracted,configPath=join(dir,'config.json'),overrideHead=head){
 return ['src/k3-release-candidate.mjs','--config='+configPath,'--root='+runtimeRoot,
  '--expected-head='+overrideHead,'--expected-tree='+tree];
}
async function childRun(runArgs){
 const child=spawn(process.execPath,runArgs,{cwd:extracted,stdio:['ignore','pipe','pipe']});
 let output='',errors='';child.stdout.on('data',x=>output+=x);child.stderr.on('data',x=>errors+=x);
 const result=await new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>{child.kill('SIGKILL');reject(Error('CHILD_TIMEOUT'));},8000);
  child.on('error',e=>{clearTimeout(timeout);reject(e)});
  child.once('exit',code=>{clearTimeout(timeout);resolve(code)});
 });
 return {code:result,output,errors};
}
async function withServer(fn){
 const configPath=join(dir,'config.json');writeFileSync(configPath,JSON.stringify(config));
 const child=spawn(process.execPath,args(),{cwd:extracted,stdio:['ignore','pipe','pipe']});
 let output='',errors='';child.stderr.on('data',x=>errors+=x);
 let ready;
 try{
  ready=await new Promise((res,rej)=>{
   const timer=setTimeout(()=>rej(Error('K3_STARTUP_TIMEOUT '+errors)),7500);
   child.once('error',rej);
   child.stdout.on('data',chunk=>{
    output+=chunk;
    if(output.includes('\n')){clearTimeout(timer);
     try{res(JSON.parse(output.split('\n')[0]));}catch(e){rej(e);}}
   });
   child.once('exit',code=>{clearTimeout(timer);rej(Error('K3_EARLY_EXIT '+code+' '+errors));});
  });
  return await fn({url:'http://127.0.0.1:'+ready.port,ready});
 }finally{
  if(child.exitCode===null){child.kill('SIGTERM');await new Promise(resolve=>{
   if(child.exitCode!==null)return resolve();
   const timer=setTimeout(()=>{child.kill('SIGKILL');resolve();},3500);
   child.once('exit',()=>{clearTimeout(timer);resolve()});
  });}
 }
}
async function rpc(url,method,params,credential){
 const response=await fetch(url+'/mcp',{method:'POST',headers:{
  'Content-Type':'application/json',Accept:'application/json, text/event-stream',
  'MCP-Protocol-Version':M2_PROTOCOL_VERSION,'Mcp-Method':method,
  ...(method==='tools/call'?{'Mcp-Name':params.name}:{}),
  ...(credential?{Authorization:'Bearer '+credential}:{})},body:JSON.stringify({
   jsonrpc:'2.0',id:1,method,params:{...params,_meta:{
    'io.modelcontextprotocol/protocolVersion':M2_PROTOCOL_VERSION,
    'io.modelcontextprotocol/clientCapabilities':{}}}})});
 let data=null;const body=await response.text();try{if(body)data=JSON.parse(body)}catch{}
 return {status:response.status,data,body};
}
test('K3R T01: K1 bundle is repeatable and independently verified before launch',()=>{
 assert.equal(verifyPinnedCandidate({root:extracted,expectedHead:head,expectedTree:tree}).source_head,head);
 const archive=readFileSync(join(dist,'ikant-edu-runtime.tar.gz'));
 const repeat=join(dir,'repeat');buildRelease({outputDir:repeat,expectedHead:head,expectedTree:tree});
 assert.equal(createHash('sha256').update(archive).digest('hex'),
  createHash('sha256').update(readFileSync(join(repeat,'ikant-edu-runtime.tar.gz'))).digest('hex'));
 assert.equal(verifyRelease({directory:repeat,expectedHead:head,expectedTree:tree}).status,'PASS_SCOPED_LOCAL_DIGEST_NOT_SIGNATURE');
});
test('K3R T02: forged source pin and mutated tracked bytes are rejected',()=>{
 assert.throws(()=>verifyPinnedCandidate({root:extracted,expectedHead:'f'.repeat(40),expectedTree:tree}),/K3_RELEASE_MANIFEST_PIN_DRIFT/);
 const altered=join(dir,'altered');cpSync(extracted,altered,{recursive:true});
 const path=join(altered,'src/m2-loopback.mjs');const tampered=readFileSync(path,'utf8');writeFileSync(path,(tampered[0]==='/'?'X':'/')+tampered.slice(1));
 assert.throws(()=>verifyPinnedCandidate({root:altered,expectedHead:head,expectedTree:tree}),/K3_RELEASE_SOURCE_BYTES_DRIFT/);
 const forgedManifest=join(dir,'forged-manifest');cpSync(extracted,forgedManifest,{recursive:true});
 const mp=join(forgedManifest,'release/manifest.json'),manifest=JSON.parse(readFileSync(mp,'utf8'));
 manifest.signature='ATTESTED_BY_SELF';writeFileSync(mp,JSON.stringify(manifest));
 assert.throws(()=>verifyPinnedCandidate({root:forgedManifest,expectedHead:head,expectedTree:tree}),/K3_RELEASE_MANIFEST_PIN_DRIFT/);
});
test('K3R T03: no public bind, extra capability or credential field enters config',()=>{
 assert.equal(validateLocalReleaseConfig(config).host,'127.0.0.1');
 for(const change of [{host:'0.0.0.0'},{host:'::'},{port:-1},{privateKey:'SENSITIVE'},
  {bearerToken:'SECRET'},{allowedOrigins:['https://public.invalid']},{publicKeyPem:'INVALID'}]){
  assert.throws(()=>validateLocalReleaseConfig({...config,...change}),/K3_RELEASE_LOCAL_CONFIG_DENIED/);
 }
});
test('K3R T04: executed extracted bundle exposes only authenticated MCP and bounded readiness',async()=>{
 await withServer(async({url,ready})=>{
  assert.equal(ready.status,'RUNNING_LOCAL_ONLY');assert.equal(ready.source_head,head);
  assert.equal(ready.oauth,'NOT_ATTESTED');assert.equal(ready.render,'NOT_DEPLOYED');
  assert.equal(ready.recovery,'EPHEMERAL');
  const live=await fetch(url+'/readyz');assert.equal(live.status,200);
  assert.deepEqual(await live.json(),{ready:true});
  assert.equal((await rpc(url,'tools/list',{})).status,401);
  assert.equal((await rpc(url,'tools/list',{},token('alice',{aud:'https://wrong.invalid'}))).status,401);
  const listed=await rpc(url,'tools/list',{},token('alice'));
  assert.equal(listed.status,200);
  assert.deepEqual(listed.data.result.tools.map(x=>x.name),['ikant_turn']);
  const hidden=await rpc(url,'tools/call',{name:'ikant_export',arguments:{}},token('alice'));
  assert.equal(hidden.status,404);
  const arg={name:'ikant_turn',arguments:{text:'Distingui una ipotesi da una prova.',requestId:'k3r_01',session:'local'}};
  const first=await rpc(url,'tools/call',arg,token('alice'));
  assert.equal(first.status,200);assert.equal(first.data.result.structuredContent.new_turn,true);
  const retry=await rpc(url,'tools/call',arg,token('alice'));
  assert.equal(retry.status,200);assert.equal(retry.data.result.structuredContent.status,'ALREADY_APPLIED');
  const bob=await rpc(url,'tools/call',arg,token('bob'));
  assert.equal(bob.status,200);assert.equal(bob.data.result.structuredContent.new_turn,true);
 });
});
test('K3R T05: startup refuses broken input without echoing sensitive content',async()=>{
 const configPath=join(dir,'rejected-config.json');
 writeFileSync(configPath,JSON.stringify({...config,host:'0.0.0.0',bearerToken:'TOP_SECRET'}));
 const invalid=await childRun(args(extracted,configPath));
 assert.notEqual(invalid.code,0);assert.match(invalid.errors,/K3_RELEASE_STARTUP_DENIED/);
 assert.doesNotMatch(invalid.errors,/TOP_SECRET|BEGIN PUBLIC KEY|bearerToken/);
 writeFileSync(configPath,JSON.stringify(config));
 const badPin=await childRun(args(extracted,configPath,'f'.repeat(40)));
 assert.notEqual(badPin.code,0);assert.match(badPin.errors,/K3_RELEASE_STARTUP_DENIED/);
});
test('K3R T06: process restart is not durable replay, no false staging claim',async()=>{
 const call={name:'ikant_turn',arguments:{text:'Primo turno.',requestId:'restart_key',session:'local'}};
 await withServer(async({url})=>{
  assert.equal((await rpc(url,'tools/call',call,token('alice'))).data.result.structuredContent.status,'PASS_SCOPED');
  assert.equal((await rpc(url,'tools/call',call,token('alice'))).data.result.structuredContent.status,'ALREADY_APPLIED');
 });
 await withServer(async({url,ready})=>{
  const again=await rpc(url,'tools/call',call,token('alice'));
  assert.equal(again.data.result.structuredContent.status,'PASS_SCOPED');
  assert.equal(ready.recovery,'EPHEMERAL');assert.equal(ready.render,'NOT_DEPLOYED');
 });
});

test('K3R S01: strict AND graph and single canonical non-deployment authority',()=>{
 const c=JSON.parse(readFileSync(new URL('../contracts/k3-release-candidate-dod.json',import.meta.url)));
 assert.deepEqual(verifyK3ReleaseContract(c),[]);
 assert.deepEqual(verifyK3ReleaseFiles(),[]);
 const forged=structuredClone(c);forged.global_k3='DEPLOYED';
 assert.match(verifyK3ReleaseContract(forged).join(','),/K3R_FALSE_EXTERNAL_PASS/);
 const leaf=structuredClone(c);leaf.leaves.pop();
 assert.match(verifyK3ReleaseContract(leaf).join(','),/K3R_LEAF_INVENTORY/);
});
