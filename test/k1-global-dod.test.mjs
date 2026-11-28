import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
const canonical=JSON.parse(readFileSync(new URL('../contracts/canonical-roadmap.json',import.meta.url),'utf8'));
const load=()=>JSON.parse(readFileSync(new URL('../contracts/k1-global-dod.json',import.meta.url),'utf8'));
test('K1 RED: explicit global AND graph includes receipt, deterministic artifact, CycloneDX, real signer and independent verifier',()=>{
 const c=load();
 assert.equal(c.schema,'ikant-k1-engineering-reticulum/1');
 assert.deepEqual(c.root,['K1a','K1b']);
 assert.equal(c.status,'NOT_ATTESTED_UNTIL_RUNNER_AND_EXTERNAL_CHECK');
 assert.ok(c.leaves.length>=12);
});
test('K1a R01 RED: modifying normative public fields without updating the original receipt is rejected',async()=>{
 const text='Spiega perche la fonte locale non garantisce verita esterna';
 const r=await cognitiveTurn({text,principal:'k1',session:'audited',requestId:'k1_r01_1'});
 const verify=result=>verifyLocalTurnReceipt({state:r.state,result,text,principal:'k1',session:'audited'});
 assert.equal(verify(r.result),true);
 for(const [name,change] of [
  ['permissions.material_action',x=>x.permissions.material_action=true],
  ['permissions.external_execution',x=>x.permissions.external_execution=true],
  ['native_chat_actor',x=>x.native_chat_actor='CHATGPT_VERIFIED'],
  ['external_benefit',x=>x.external_benefit='INDEPENDENTLY_PROVEN'],
  ['privacy.raw_user_traits_persisted',x=>x.privacy.raw_user_traits_persisted=true],
  ['world.body',x=>x.world.body='CAMERA'],
  ['epistemic_limits',x=>x.epistemic_limits=[]],
  ['provider_memory_shared',x=>x.provider_memory_shared=true]
 ]){
  const x=structuredClone(r.result);change(x);
  assert.equal(verify(x),false,'R01_UNBOUND_PUBLIC_FIELD:'+name);
 }
 assert.match(r.result.receipt.public_projection_sha256,/^[a-f0-9]{64}$/);
});
test('K1b RED: signed-release scripts exist before claiming build provenance',()=>{
 for(const path of ['scripts/k1-build.mjs','scripts/k1-verify-build.mjs','scripts/k1-build-mutants.mjs','.github/workflows/k1-provenance.yml']){
  assert.equal(existsSync(new URL('../'+path,import.meta.url)),true,'K1B_ABSENT:'+path);
 }
});
