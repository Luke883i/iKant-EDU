import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyK2H} from '../scripts/k2-handoff-contract-check.mjs';
import {verifyLocalDeliveryOverlay,renderCanonicalRoadmap} from '../scripts/canonical-roadmap-check.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const contract=()=>load('contracts/k2-handoff-closure-dod.json');
const roadmap=()=>load('contracts/canonical-roadmap.json');
test('K2H CONTRACT: backwards AND has 7 findings, 3 global, 5 intermediate, 12 local and exact owner anchors',()=>{
 assert.deepEqual(verifyK2H(),[]);
 assert.deepEqual(verifyLocalDeliveryOverlay(roadmap()),[]);
 assert.match(renderCanonicalRoadmap(roadmap()),/Avanzamento locale K2/);
});
test('K2H EXTERNAL: neither native ChatGPT hook nor GitHub human ZIP download can be asserted by local tests',()=>{
 const a=contract();a.global_and[2].status='PASS_SCOPED';
 assert.ok(verifyK2H(a).includes('K2H_EXTERNAL_AUTHORITY_FORGED'));
 const b=roadmap();b.local_delivery.external_gates.native_chatgpt_dispatch='PASS';
 assert.ok(verifyK2H(contract(),b).includes('K2_LOCAL_EXTERNAL_AUTHORITY_PROMOTION'));
});
test('K2H GUIDANCE: missing setup inventory or absent Project dispatch instructions are rejected at source gate',()=>{
 const a=contract();a.findings[5].positive_anchor='THIS_TEST_DOES_NOT_EXIST';
 assert.ok(verifyK2H(a).includes('K2H_ORACLE_ANCHOR_MISSING:F6'));
 const b=contract();b.findings.splice(4,1);
 assert.ok(verifyK2H(b).includes('K2H_FINDING_COVERAGE_DRIFT'));
});
test('K2H CONTRACT: changing parent revision, roadmap local stage or K2 global acceptance is rejected',()=>{
 const a=roadmap();a.local_delivery.completed_locally[0].status='GLOBAL_ACCEPTED';
 assert.ok(verifyK2H(contract(),a).includes('K2_LOCAL_IMPLEMENTATION_DRIFT'));
 const b=roadmap();b.local_delivery.current_candidate.status='MERGED';
 assert.ok(verifyK2H(contract(),b).includes('K2_LOCAL_HANDOFF_FALSE_COMPLETION'));
 const c=roadmap();c.local_delivery.parent_main_head='f'.repeat(40);
 assert.ok(verifyK2H(contract(),c).includes('K2H_CONTRACT_SOURCE_DRIFT'));
});
