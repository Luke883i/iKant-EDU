import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyK24} from '../scripts/k2-cognitive-consumer-check.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const c=()=>JSON.parse(read('contracts/k2-cognitive-consumer-dod.json'));
const verify=x=>verifyK24(x,JSON.parse(read('contracts/audit4-reflection2-source.json')),
 JSON.parse(read('contracts/canonical-roadmap.json')),
 read('test/k2-cognitive-consumer.test.mjs'),read('src/core.mjs'));
test('K24 CONTRACT 01: backward AND retains three global, five intermediate and eight local leaves',()=>{
 assert.deepEqual(verify(c()),[]);
});
test('K24 CONTRACT 02: remove local DoD and prove acceptance is forbidden',()=>{
 const x=c();x.local.pop();assert.match(verify(x).join('|'),/K24_BACKWARD_DOD_LEAF_LOSS/);
});
test('K24 CONTRACT 03: external issuer and independent blinded benefit remain blocked',()=>{
 const x=c();x.global_and[2].status='PASS';
 assert.match(verify(x).join('|'),/K24_TRUTH_OR_APPROVAL_FORGED/);
 x.global_and[2].status='BLOCKED_EXTERNAL';x.global_and[2].requires=[];
 assert.match(verify(x).join('|'),/K24_GLOBAL_AND_LOSS/);
});
test('K24 CONTRACT 04: R12/R13 owner or canonical prerequisite may not disappear',()=>{
 const x=c();x.inherited_audit4.local_prototype=['R12'];
 assert.match(verify(x).join('|'),/K24_AUDIT4_OWNER_MISSING/);
});
