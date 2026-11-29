import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {once} from 'node:events';
import {runM2Loopback as proposed,M2_PROTOCOL_VERSION} from '../src/m2-loopback.mjs';
const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const BASE='27a0aa6d8655bbceb2774dc8565a1cb8a3473d02';
function baselineSource(){return execFileSync('git',['show',BASE+':src/m2-loopback.mjs'],{cwd:ROOT,encoding:'utf8'});}
function proposedPatch(src){
 const a='  const auth=req.headers.authorization;';
 const b='  active++;\n  let id=null;';
 const c='  finally{active--;}\n });';
 for(const x of [a,b,c])assert.equal(src.split(x).length,2,'M2_SOURCE_PREIMAGE_NOT_UNIQUE');
 return src.replace(a,'  // Reserve capacity before the async verifier. All early exits release it.\n  active++;\n  try{\n  const auth=req.headers.authorization;')
   .replace(b,'  let id=null;').replace(c,'  }finally{active--;}\n });');
}
test('D4 exact diff: production change is only the preauth capacity fix',()=>{
 assert.equal(readFileSync(join(ROOT,'src/m2-loopback.mjs'),'utf8'),proposedPatch(baselineSource()));
});
function request(port,method='tools/list',token=true,validBody=true){
 const body={jsonrpc:'2.0',id:1,method,params:{_meta:{
  'io.modelcontextprotocol/protocolVersion':M2_PROTOCOL_VERSION,
  'io.modelcontextprotocol/clientCapabilities':{}}}};
 return fetch('http://127.0.0.1:'+port+'/mcp',{method:'POST',
  headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream',
   'MCP-Protocol-Version':M2_PROTOCOL_VERSION,'Mcp-Method':method,
   ...(token?{Authorization:'Bearer local-fixture'}:{})},
  body:validBody?JSON.stringify(body):''}).then(async r=>({status:r.status,text:await r.text()}));
}
async function gateway(start,verify){
 const g=start({host:'127.0.0.1',port:0,maxInFlight:1,verifyAccessToken:verify});
 if(!g.server.listening)await once(g.server,'listening');
 return {g,port:g.server.address().port,close:()=>new Promise(done=>g.server.close(done))};
}
async function withBaseline(run){
 const dir=mkdtempSync(join(tmpdir(),'ikant-d4-baseline-'));let prev;
 try{
  writeFileSync(join(dir,'m2-loopback.mjs'),baselineSource());
  for(const file of ['store.mjs','server.mjs'])symlinkSync(join(ROOT,'src',file),join(dir,file));
  prev=(await import(pathToFileURL(join(dir,'m2-loopback.mjs')).href)).runM2Loopback;
  return await run(prev);
 }finally{rmSync(dir,{recursive:true,force:true});}
}
test('D4 behavioral parity: discovery, tool-list, missing token, invalid body',{timeout:20000},async()=>{
 await withBaseline(async baseline=>{
  const verify=async()=>({principal:'local',scopes:['ikant:turn']});
  const a=await gateway(baseline,verify),b=await gateway(proposed,verify);
  try{
   for(const [method,token,body] of [['server/discover',true,true],['tools/list',true,true],
    ['tools/list',false,true],['tools/list',true,false]]){
    const left=await request(a.port,method,token,body),right=await request(b.port,method,token,body);
    assert.equal(right.status,left.status,method);
    assert.deepEqual(JSON.parse(right.text||'null'),JSON.parse(left.text||'null'),method);
   }
  }finally{await a.close();await b.close();}
 });
});
test('D5 bounded 2-choice frontier: original fails capacity while candidate satisfies it',{timeout:20000},async()=>{
 await withBaseline(async baseline=>{
  for(const [start,expected] of [[baseline,'BASELINE_UNBOUNDED'],[proposed,'CANDIDATE_BOUNDED']]){
   let resolving;const hold=new Promise(r=>resolving=r);
   let firstEnter,secondEnter;
   const entered1=new Promise(r=>firstEnter=r),entered2=new Promise(r=>secondEnter=r);
   let started=0,peak=0,running=0;
   const verify=async()=>{started++;running++;peak=Math.max(peak,running);
    if(started===1)firstEnter();if(started===2)secondEnter();
    try{await hold;}finally{running--;}throw Error('test-only deny');};
   const g=await gateway(start,verify);
   try{
    const first=request(g.port,'tools/list',true,false);await entered1;
    const second=request(g.port,'tools/list',true,false);
    if(expected==='CANDIDATE_BOUNDED'){
      const r=await Promise.race([second,new Promise((_,reject)=>setTimeout(()=>reject(Error('CAPACITY_STALL')),1500))]);
      assert.equal(r.status,429);assert.equal(peak,1);
      resolving();assert.equal((await first).status,401);
    }else{
      await Promise.race([entered2,new Promise((_,reject)=>setTimeout(()=>reject(Error('BASELINE_DID_NOT_ADMIT_SECOND')),1500))]);
      assert.equal(peak,2);
      resolving();assert.equal((await first).status,401);
      assert.equal((await second).status,401);
    }
   }finally{resolving();await g.close();}
  }
 });
});