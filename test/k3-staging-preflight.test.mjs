import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runM2Loopback} from '../src/m2-loopback.mjs';
import {runK3StagingPreflight} from '../scripts/k3-staging-preflight.mjs';
import {verifyK3Contract} from '../scripts/k3-contract-check.mjs';
import {verifyK3PreflightOverlay} from '../scripts/canonical-roadmap-check.mjs';

const contract=JSON.parse(readFileSync(new URL('../contracts/k3-staging-preflight-dod.json',import.meta.url),'utf8'));
async function loopback(ready,fn){
 const server=runM2Loopback({port:0,host:'127.0.0.1',verifyAccessToken:()=>({principal:'fixture',scopes:['ikant:turn']}),readinessProbe:ready}).server;
 try{
  await new Promise(resolve=>server.once('listening',resolve));
  await fn('http://127.0.0.1:'+server.address().port);
 }finally{await new Promise(resolve=>server.close(resolve));}
}
test('K3 S01: one canonical, nondeployable strict AND graph with all 16 leaves',()=>{
 assert.deepEqual(verifyK3Contract(contract),[]);
 assert.deepEqual(contract.global_gates.map(x=>x.layer),['SOURCE','TARGET_RUNTIME','EXTERNAL']);
 assert.equal(contract.global_result,'BLOCKED_EXTERNAL_NOT_DEPLOYED');
});
test('K3 S02: missing leaf, false external pass, forged pin and second roadmap rejected',()=>{
 const missing=structuredClone(contract);missing.intermediate_gates[1].leaves.pop();
 assert.match(verifyK3Contract(missing).join(','),/UNREACHABLE_LEAVES/);
 const forged=structuredClone(contract);forged.local_leaves.find(x=>x.id==='E02').status='PASS_SCOPED';
 assert.match(verifyK3Contract(forged).join(','),/FALSE_ACCEPTANCE/);
 const pin=structuredClone(contract);pin.base_main='f'.repeat(40);
 assert.match(verifyK3Contract(pin).join(','),/PIN/);
 const second=structuredClone(contract);second.authority='SECOND_ACTIVE_ROADMAP';
 assert.match(verifyK3Contract(second).join(','),/AUTHORITY/);
});
test('K3 T01: readiness is opt-in, minimal, loopback-only and GET-only',async()=>{
 await loopback(false,async url=>{
  assert.equal((await fetch(url+'/readyz')).status,404);
 });
 await loopback(true,async url=>{
  const ready=await fetch(url+'/readyz');
  assert.equal(ready.status,200);
  assert.deepEqual(await ready.json(),{ready:true});
  assert.equal(ready.headers.get('Cache-Control'),'no-store');
  assert.equal((await fetch(url+'/readyz',{method:'POST'})).status,404);
  assert.equal((await fetch(url+'/readyz',{headers:{Origin:'https://hostile.example'}})).status,403);
  assert.equal((await fetch(url+'/mcp')).status,405);
 });
 assert.throws(()=>runM2Loopback({host:'127.0.0.1',readinessProbe:'true',verifyAccessToken:()=>true}),/M2_READINESS_PROBE_INVALID/);
 assert.throws(()=>runM2Loopback({host:'0.0.0.0',readinessProbe:true,verifyAccessToken:()=>true}),/M2_PUBLIC_BIND_FORBIDDEN/);
});
test('K3 T02: wire-level candidate/rollback denies private calls, rotation and duplicate writes',async()=>{
 const result=await runK3StagingPreflight();
 assert.equal(result.schema,'ikant-k3-staging-preflight/1');
 assert.equal(result.status,'PASS_SCOPED');
 assert.deepEqual(result.observed.tool_names,['ikant_turn']);
 assert.equal(result.observed.public_bind,'DENIED');
 assert.equal(result.observed.tenant_replay,'SCOPED');
 assert.equal(result.observed.local_policy_rollback,'RESTORED');
 assert.equal(result.exclusions.render,'NOT_DEPLOYED');
 assert.equal(result.exclusions.oauth,'BLOCKED_EXTERNAL');
 assert.equal(result.exclusions.rollback_of_deployed_image,'NOT_RUN');
 assert.equal(JSON.stringify(result).includes('PRIVATE KEY'),false);
});
test('K3 S03: existing M2 owner and CI must retain voting preflight and physical falsifiers',()=>{
 const source=readFileSync(new URL('../src/m2-loopback.mjs',import.meta.url),'utf8');
 assert.match(source,/M2_PUBLIC_BIND_FORBIDDEN/);
 assert.match(source,/if\(!readinessProbe\|\|req\.method!=='GET'\)/);
 const ci=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
 for(const s of ['node scripts/k3-contract-check.mjs','node scripts/k3-staging-preflight.mjs','node scripts/k3-preflight-mutants.mjs'])assert.ok(ci.includes(s));
 assert.doesNotMatch(ci,/continue-on-error:\s*true/);
});

test('K3 S04: canonical single-plan overlay blocks forged staging or human authorization',()=>{
 const canonical=JSON.parse(readFileSync(new URL('../contracts/canonical-roadmap.json',import.meta.url),'utf8'));
 assert.deepEqual(verifyK3PreflightOverlay(canonical),[]);
 assert.equal(canonical.stages.find(x=>x.id==='K3').status,'NOT_DEPLOYED');
 const forged=structuredClone(canonical);forged.k3_preflight.global_k3='PASS_GLOBAL';
 assert.match(verifyK3PreflightOverlay(forged).join(','),/K3_EXTERNAL_FALSE_PASS/);
 const orphan=structuredClone(canonical);orphan.k3_preflight.contract='contracts/other-roadmap.json';
 assert.match(verifyK3PreflightOverlay(orphan).join(','),/K3_LOCAL_SCOPE_DRIFT/);
});
