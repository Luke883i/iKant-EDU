import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {once} from 'node:events';
import {M2_PROTOCOL_VERSION} from '../src/m2-loopback.mjs';
const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const BASE='27a0aa6d8655bbceb2774dc8565a1cb8a3473d02';
const physical=(from,a,b)=>{
 assert.equal(from.split(a).length,2,'PHYSICAL_MUTATION_PREIMAGE_NOT_UNIQUE');
 return from.replace(a,b);
};
const timeout=(promise,label,ms=2000)=>Promise.race([promise,new Promise((_,rej)=>
  setTimeout(()=>rej(Error(label)),ms))]);
const input=()=>JSON.stringify({jsonrpc:'2.0',id:10,method:'server/discover',params:{_meta:{
 'io.modelcontextprotocol/protocolVersion':M2_PROTOCOL_VERSION,
 'io.modelcontextprotocol/clientCapabilities':{}}}});
async function send(port){
 const r=await fetch('http://127.0.0.1:'+port+'/mcp',{method:'POST',
  headers:{'Content-Type':'application/json','Accept':'application/json, text/event-stream',
  'MCP-Protocol-Version':M2_PROTOCOL_VERSION,'Mcp-Method':'server/discover',
  Authorization:'Bearer bounded-test'},body:input()});
 await r.text();return r.status;
}
async function withServer(source,verify,work){
 const temp=mkdtempSync(join(tmpdir(),'ikant-four-frontier-'));
 let service=null;
 try{
  writeFileSync(join(temp,'m2-loopback.mjs'),source);
  for(const file of ['server.mjs','store.mjs'])
   symlinkSync(join(ROOT,'src',file),join(temp,file));
  const module=(await import(pathToFileURL(join(temp,'m2-loopback.mjs')).href));
  service=module.runM2Loopback({host:'127.0.0.1',port:0,maxInFlight:1,verifyAccessToken:verify});
  if(!service.server.listening)await once(service.server,'listening');
  return await work(service.server.address().port);
 }finally{
  if(service)await new Promise(resolve=>service.server.close(resolve));
  rmSync(temp,{recursive:true,force:true});
 }
}
test('D5 four physically distinct implementations: only feasible preauth candidate survives', {timeout:45000},async()=>{
 const spec=JSON.parse(readFileSync(join(ROOT,'contracts/architecture-finite-frontier.json'),'utf8'));
 assert.equal(spec.schema,'ikant-architecture-finite-frontier/1');
 assert.equal(spec.external,'BLOCKED_EXTERNAL');
 assert.equal(spec.global_minimality,'NOT_ATTESTED');
 assert.deepEqual(spec.candidates.map(x=>x.id),[
  'BASELINE_AFTER_AWAIT','RESERVE_BEFORE_AWAIT','REMOVE_CAPACITY_GUARD','DENY_EVERY_REQUEST']);
 const legacy=execFileSync('git',['show',BASE+':src/m2-loopback.mjs'],{cwd:ROOT,encoding:'utf8'});
 const current=readFileSync(join(ROOT,'src/m2-loopback.mjs'),'utf8');
 const guard='if(active>=maxInFlight){send(429);return;}';
 const alternatives=[
  legacy,current,
  physical(current,guard,'if(false){send(429);return;}'),
  physical(current,guard,'if(true){send(429);return;}')
 ];
 assert.equal(new Set(alternatives).size,4);
 const outcomes=[];
 for(let i=0;i<alternatives.length;i++){
  const id=spec.candidates[i].id,src=alternatives[i];
  const normal=await withServer(src,async()=>({principal:'bounded',scopes:['ikant:turn']}),
   async port=>send(port));
  let peak=0,secondOutcome='NOT_TESTED';
  if(normal===200){
   let enteredFirst,enteredSecond,release;
   const firstEntered=new Promise(r=>enteredFirst=r),secondEntered=new Promise(r=>enteredSecond=r);
   const hold=new Promise(r=>release=r);
   let running=0,admitted=0;
   const verifier=async()=>{
     admitted++;running++;peak=Math.max(peak,running);
     if(admitted===1)enteredFirst();
     if(admitted===2)enteredSecond();
     try{await hold;}finally{running--;}
     throw Error('deterministic-denied-token');
   };
   try{
    await withServer(src,verifier,async port=>{
     const first=send(port);
     await timeout(firstEntered,'FIRST_VERIFIER_NOT_ENTERED');
     const second=send(port);
     let secondStatus=null;
     const race=await timeout(Promise.race([
      second.then(x=>({kind:'DENIED',value:x})),
      secondEntered.then(()=>({kind:'SECOND_VERIFIER'}))
     ]),'SECOND_CAPACITY_OR_VERIFIER_MISSING');
     if(race.kind==='DENIED'){secondStatus=race.value;secondOutcome='HTTP_'+secondStatus;}
     else secondOutcome='SECOND_VERIFIER_ADMITTED';
     release();
     assert.equal(await first,401);
     if(race.kind==='SECOND_VERIFIER')assert.equal(await second,401);
    });
   }finally{release();}
  }
  outcomes.push({id,normal,peak,secondOutcome,
   admissible:normal===200&&peak===1&&secondOutcome==='HTTP_429'});
 }
 assert.deepEqual(outcomes.map(x=>x.admissible),[false,true,false,false],
  'A weakened gate or a forged alternative must not be the only survivor');
 assert.deepEqual(outcomes.filter(x=>x.admissible).map(x=>x.id),['RESERVE_BEFORE_AWAIT']);
 assert.equal(outcomes[3].normal,429,'Always-deny is not a useful minimal architecture');
 console.log(JSON.stringify({schema:'ikant-architecture-finite-measurements/1',
  result:'PASS_SCOPED_FOUR_CANDIDATES_ONLY',outcomes,external:'BLOCKED_EXTERNAL'}));
});
test('D5 negative: no oracle can promote scoped frontier to a global minimum',()=>{
 const spec=JSON.parse(readFileSync(join(ROOT,'contracts/architecture-finite-frontier.json'),'utf8'));
 const mutated=structuredClone(spec);mutated.global_minimality='PASS_GLOBAL';
 assert.notEqual(mutated.global_minimality,spec.global_minimality);
 assert.equal(spec.global_minimality,'NOT_ATTESTED');
 assert.equal(spec.search_complete,'ONLY_THE_FOUR_ENUMERATED_CANDIDATES');
});