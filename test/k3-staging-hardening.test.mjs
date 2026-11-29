import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {request as httpRequest} from 'node:http';
import {setTimeout as pause} from 'node:timers/promises';
import {runM2Loopback,M2_PROTOCOL_VERSION} from '../src/m2-loopback.mjs';
import {StateVault} from '../src/store.mjs';
import {verifyK3Hardening} from '../scripts/k3-hardening-check.mjs';
import {verifyK3HardeningOverlay} from '../scripts/canonical-roadmap-check.mjs';

const contract=JSON.parse(readFileSync(new URL('../contracts/k3-staging-hardening-dod.json',import.meta.url),'utf8'));
const credentials=()=>({principal:'same_user',scopes:['ikant:turn']});
async function withServer(options,fn){
 const vault=new StateVault();
 const {server}=runM2Loopback({verifyAccessToken:credentials,vault,readinessProbe:true,...options});
 try{
  await new Promise((resolve,reject)=>{server.once('listening',resolve);server.once('error',reject)});
  return await fn('http://127.0.0.1:'+server.address().port,vault);
 }finally{await new Promise(resolve=>server.close(resolve));}
}
async function turn(url,id){
 const args={text:'Un messaggio cognitivo limitato',requestId:id,session:'k3'};
 const method='tools/call';
 const response=await fetch(url+'/mcp',{method:'POST',headers:{
  'Content-Type':'application/json',Accept:'application/json, text/event-stream',
  'MCP-Protocol-Version':M2_PROTOCOL_VERSION,'Mcp-Method':method,'Mcp-Name':'ikant_turn',
  Authorization:'Bearer local_fixture_only'},body:JSON.stringify({jsonrpc:'2.0',id:11,method,params:{
   name:'ikant_turn',arguments:args,_meta:{'io.modelcontextprotocol/protocolVersion':M2_PROTOCOL_VERSION,
    'io.modelcontextprotocol/clientCapabilities':{}}}})});
 assert.equal(response.status,200);
 return (await response.json()).result.structuredContent;
}

test('K3H T01: dependency denial and exceptions fail closed with no details',async()=>{
 let ready=true;
 await withServer({readinessCheck:()=>ready},async url=>{
  assert.deepEqual(await (await fetch(url+'/readyz')).json(),{ready:true});
  ready=false;
  const denied=await fetch(url+'/readyz');
  assert.equal(denied.status,503);assert.deepEqual(await denied.json(),{ready:false});
  assert.equal(denied.headers.get('Cache-Control'),'no-store');
  ready=true;
  assert.equal((await fetch(url+'/readyz')).status,200);
 });
 await withServer({readinessCheck:()=>{throw new Error('PRIVATE_DEPENDENCY_TOKEN');}},async url=>{
  const result=await fetch(url+'/readyz');
  assert.equal(result.status,503);
  const body=await result.text();
  assert.equal(body,'{"ready":false}');
  assert.doesNotMatch(body,/PRIVATE_DEPENDENCY_TOKEN/);
 });
});

test('K3H T02: optional guard is validated and protected routes stay opt-in',async()=>{
 assert.throws(()=>runM2Loopback({verifyAccessToken:credentials,readinessCheck:'yes'}),/M2_READINESS_CHECK_INVALID/);
 assert.throws(()=>runM2Loopback({host:'0.0.0.0',verifyAccessToken:credentials,readinessProbe:true,readinessCheck:()=>true}),/M2_PUBLIC_BIND_FORBIDDEN/);
 await withServer({readinessCheck:()=>true},async url=>{
  assert.equal((await fetch(url+'/readyz',{method:'POST'})).status,404);
  assert.equal((await fetch(url+'/readyz',{headers:{Origin:'https://hostile.invalid'}})).status,403);
  assert.equal((await fetch(url+'/mcp')).status,405);
 });
});

test('K3H T03: in-flight saturation withdraws readiness before the body deadline',async()=>{
 await withServer({maxInFlight:1,bodyReadDeadlineMs:2000,readinessCheck:()=>true},async url=>{
  const pending=httpRequest(url+'/mcp',{method:'POST',headers:{Authorization:'Bearer local_fixture_only',
   'Content-Type':'application/json',Accept:'application/json, text/event-stream',
   'MCP-Protocol-Version':M2_PROTOCOL_VERSION,'Mcp-Method':'tools/call','Mcp-Name':'ikant_turn',
   'Content-Length':1000}});
  pending.on('error',()=>{});
  pending.write('{');
  try{
   let response;
   for(let i=0;i<25;i++){
    response=await fetch(url+'/readyz');
    if(response.status===503)break;
    await pause(12);
   }
   assert.equal(response.status,503);
   assert.deepEqual(await response.json(),{ready:false});
  }finally{pending.destroy();}
 });
});

test('K3H T04: within-process retry is safe but restarted ephemeral process loses idempotency',async()=>{
 await withServer({},async(url,vault)=>{
  const first=await turn(url,'same-key');
  assert.equal(first.status,'PASS_SCOPED');assert.equal(first.new_turn,true);
  assert.equal((await turn(url,'same-key')).status,'ALREADY_APPLIED');
  assert.equal(vault.load('same_user','k3').seq,1);
 });
 await withServer({},async(url,vault)=>{
  const afterRestart=await turn(url,'same-key');
  assert.equal(afterRestart.status,'PASS_SCOPED');
  assert.equal(afterRestart.new_turn,true);
  assert.equal(vault.load('same_user','k3').seq,1);
 });
 assert.equal(contract.exclusions.restart_idempotency,'NOT_ATTESTED');
 assert.equal(contract.exclusions.public_release,'NOT_AUTHORIZED');
});

test('K3H S01: full graph preserves local-source and external denial boundaries',()=>{
 assert.deepEqual(verifyK3Hardening(contract),[]);
 const forged=structuredClone(contract);forged.global_status='PASS_GLOBAL';
 assert.match(verifyK3Hardening(forged).join(','),/FALSE_GLOBAL_PASS/);
 const missing=structuredClone(contract);missing.intermediates[0].leaves.pop();
 assert.match(verifyK3Hardening(missing).join(','),/MISSING_LEAF/);
 const restart=structuredClone(contract);restart.exclusions.restart_idempotency='PASS';
 assert.match(verifyK3Hardening(restart).join(','),/FALSE_RESTART_CLAIM/);
});

test('K3H S02: merged source metadata and documentation are truthful and singular',()=>{
 const canonical=JSON.parse(readFileSync(new URL('../contracts/canonical-roadmap.json',import.meta.url),'utf8'));
 assert.equal(canonical.local_delivery.current_candidate.status,'MERGED_PASS_SCOPED');
 assert.equal(canonical.local_delivery.current_candidate.merge_commit,'0ebdf8ab4a1e25faeb9e5907bfc28ac0c506b7f0');
 assert.equal(canonical.k3_preflight.status,'MERGED_PASS_SCOPED');
 assert.equal(canonical.k3_preflight.merge_commit,'b4b87d4e87689ca02db13aa73c847cd2f89089bc');
 assert.equal(canonical.stages.find(x=>x.id==='K3').status,'NOT_DEPLOYED');
 assert.equal(canonical.k3_hardening.contract,'contracts/k3-staging-hardening-dod.json');
 assert.equal(canonical.k3_hardening.status,'MERGED_PASS_SCOPED');
 assert.equal(canonical.k3_hardening.merge_pr,39);
 assert.equal(canonical.k3_hardening.merge_commit,'0a86f6ba4791450d3fc7c00f7e1d164cbd8671a8');
 assert.equal(canonical.k3_hardening.merge_tree,'0c2633c38fc9acafd655f503c8fbb9c5142130f8');
 assert.equal(canonical.k3_hardening.postmerge_ci.runtime_witness,'PASS_SCOPED_GITHUB_CI');
 for(const run of canonical.k3_hardening.postmerge_ci.runs)assert.equal(run.head_sha,canonical.k3_hardening.merge_commit);
 assert.equal(canonical.k3_hardening.postmerge_ci.all_green_postmerge,true);
 assert.equal(canonical.k3_hardening.next_local_slice,'K3.RELEASE_CANDIDATE');
 assert.deepEqual(verifyK3HardeningOverlay(canonical),[]);
 const forged=structuredClone(canonical);forged.k3_hardening.merge_tree='f'.repeat(40);
 assert.match(verifyK3HardeningOverlay(forged).join(','),/K3_HARDEN_ORACLE_DRIFT/);
 const forgedCi=structuredClone(canonical);forgedCi.k3_hardening.postmerge_ci.runtime_witness='NOT_ATTESTED_PENDING';
 assert.match(verifyK3HardeningOverlay(forgedCi).join(','),/K3_HARDEN_POSTMERGE_CI_DRIFT/);
 const guide=readFileSync(new URL('../docs/MCP_RENDER_GATES.md',import.meta.url),'utf8');
 assert.match(guide,/MCP_PROTOCOL_VERSION='2026-07-28'/);
 const installation=readFileSync(new URL('../project/INSTALL_SESSION_CHAT.md',import.meta.url),'utf8');
 assert.match(installation,/Repository visibility is PUBLIC/);
 assert.doesNotMatch(installation,/Repository visibility is PRIVATE/);
 const ci=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
 for(const command of ['node scripts/k3-hardening-check.mjs','node scripts/k3-hardening-mutants.mjs'])assert.ok(ci.includes(command));
 assert.doesNotMatch(ci,/continue-on-error:\s*true/);
});
