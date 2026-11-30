import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyK23} from '../scripts/k2-cognitive-delta-check.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const contract=()=>JSON.parse(read('contracts/k2-cognitive-delta-dod.json'));
const verify=x=>verifyK23(x,JSON.parse(read('contracts/audit4-reflection2-source.json')),
 JSON.parse(read('contracts/canonical-roadmap.json')),read('test/k2-cognitive-delta.test.mjs'),read('src/core.mjs'));
test('K23 CONTRACT 01: entire backward AND reticulum has eight owned leaves and five intermediates',()=>{
 assert.deepEqual(verify(contract()),[]);
});
test('K23 CONTRACT 02: dropped local or intermediate DoD is not averaged away',()=>{
 const x=contract();x.local.splice(3,1);assert.match(verify(x).join('|'),/K23_MISSING_LOCAL_OR_INTERMEDIATE_DOD/);
});
test('K23 CONTRACT 03: external issuer, causal consumer or world truth cannot be self-attested',()=>{
 const x=contract();x.global_and[2].status='PASS_GLOBAL';
 assert.match(verify(x).join('|'),/K23_EXTERNAL_TRUTH_OR_NEXT_CHOICE_FORGED/);
 x.global_and[2].status='BLOCKED_EXTERNAL';x.confines.decision_consumer='IMPLEMENTED_AND_VERIFIED';
 assert.match(verify(x).join('|'),/K23_EXTERNAL_TRUTH_OR_NEXT_CHOICE_FORGED/);
});
test('K23 CONTRACT 04: inherited AUDIT4 R11-R12-R13 and independent X08 owners survive',()=>{
 const x=contract();x.inherited_audit4.not_promoted=['R12'];
 assert.match(verify(x).join('|'),/K23_AUDIT4_OWNER_DRIFT/);
});
